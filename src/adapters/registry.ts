import fs from 'node:fs/promises';
import path from 'node:path';
import type { AgentAdapter, CanonicalContext, GeneratedFile, SyncytiumConfig } from '../core/types.js';
import { BANNER_MARKER } from '../core/templates.js';
import { isInsideRoot, toPosix, MAX_MANAGED_SCAN_DEPTH } from '../core/paths.js';
import { mergeExternalPluginBlocks, mergeUserSection } from './base.js';
import { CursorAdapter } from './builtin/cursor.js';
import { ClaudeCodeAdapter } from './builtin/claude.js';
import { GitHubCopilotAdapter } from './builtin/copilot.js';
import { ClineAdapter } from './builtin/cline.js';
import { AntigravityAdapter } from './builtin/antigravity.js';
import { WindsurfAdapter } from './builtin/windsurf.js';
import { TraeAdapter } from './builtin/trae.js';
import { OpenCodeAdapter } from './builtin/opencode.js';
import { AgentsAdapter } from './builtin/agents.js';
import { GeminiAdapter } from './builtin/gemini.js';
import { KiroAdapter } from './builtin/kiro.js';
import { GenericAdapter, type GenericAdapterConfig } from './builtin/generic.js';

export interface WriteOptions {
  /** Keep content the user appended below the generated section. */
  preserveUserSections?: boolean;
}

export interface GenerateAllOptions {
  /** When true, collect per-adapter errors instead of failing fast. Default false. */
  continueOnError?: boolean;
}

export interface GenerateAllResult {
  files: GeneratedFile[];
  byAdapter: Record<string, GeneratedFile[]>;
  errors: Record<string, Error>;
}

export class AdapterRegistry {
  private adapters = new Map<string, AgentAdapter>();
  private configuredAdapters = new Map<string, AgentAdapter>();
  private customIds = new Set<string>();

  constructor() {
    this.registerDefaults();
  }

  private registerDefaults(): void {
    this.register(new CursorAdapter());
    this.register(new ClaudeCodeAdapter());
    this.register(new GitHubCopilotAdapter());
    this.register(new ClineAdapter());
    this.register(new AntigravityAdapter());
    this.register(new WindsurfAdapter());
    this.register(new TraeAdapter());
    this.register(new OpenCodeAdapter());
    this.register(new AgentsAdapter());
    this.register(new GeminiAdapter());
    this.register(new KiroAdapter());
  }

  register(adapter: AgentAdapter): void {
    const id = adapter.id.toLowerCase();
    this.configuredAdapters.delete(id);
    this.adapters.set(id, adapter);
  }

  /** Registers (or replaces) a user-declared adapter from the config file. */
  registerCustom(config: GenericAdapterConfig): AgentAdapter {
    const id = config.id.toLowerCase();
    const adapter = new GenericAdapter(config);
    this.register(adapter);
    this.customIds.add(id);
    return adapter;
  }

  isCustom(id: string): boolean {
    const key = id.toLowerCase();
    return this.configuredAdapters.has(key) || this.customIds.has(key);
  }

  /** Installs every `customAdapters` entry declared in a validated config. */
  applyConfig(config: SyncytiumConfig): void {
    // Keep the disk configuration separate from programmatic registrations
    // so a long-running process forgets adapters removed from the config.
    this.configuredAdapters = new Map(
      (config.customAdapters ?? []).map(custom => [
        custom.id.toLowerCase(), new GenericAdapter(custom)
      ])
    );
  }

  registerGeneric(config: GenericAdapterConfig): void {
    this.register(new GenericAdapter(config));
  }

  get(id: string): AgentAdapter | undefined {
    const key = id.toLowerCase();
    return this.configuredAdapters.get(key) ?? this.adapters.get(key);
  }

  list(): AgentAdapter[] {
    return Array.from(new Map([...this.adapters, ...this.configuredAdapters]).values());
  }

  async generateAll(
    context: CanonicalContext,
    enabledIds?: string[],
    options?: GenerateAllOptions
  ): Promise<GenerateAllResult> {
    const allFiles: GeneratedFile[] = [];
    const byAdapter: Record<string, GeneratedFile[]> = {};
    const requested = enabledIds && enabledIds.length > 0 ? enabledIds : this.list().map(adapter => adapter.id);
    const targetAdapters: AgentAdapter[] = [];
    const unresolved: Array<[string, Error]> = [];
    // Resolve every target before invoking any adapter in fail-fast mode.
    for (const id of requested) {
      const adapter = this.get(id);
      if (adapter) {
        targetAdapters.push(adapter);
      } else {
        const error = new Error(`Unknown adapter: ${JSON.stringify(id)}`);
        if (options?.continueOnError !== true) throw error;
        unresolved.push([id, error]);
      }
    }
    const errors: Record<string, Error> = Object.fromEntries(unresolved);

    for (const adapter of targetAdapters) {
      try {
        const files = await adapter.generate(context);
        const stamped = files.map(file => ({ ...file, adapterId: adapter.id }));
        byAdapter[adapter.id] = stamped;
        allFiles.push(...stamped);
      } catch (err) {
        const cause = err instanceof Error ? err : new Error(String(err));
        // Fail fast by default so a partial bridge set never looks successful.
        if (options?.continueOnError !== true) {
          throw new Error(`Failed to generate files for adapter "${adapter.id}": ${cause.message}`, {
            cause
          });
        }
        errors[adapter.id] = cause;
        console.error(`Error generating files for adapter ${adapter.id}:`, cause);
      }
    }

    return { files: allFiles, byAdapter, errors };
  }

  /**
   * Writes generated files.
   *
   * Paths are resolved against `rootDir` and verified to stay inside it, so a
   * hostile rule id can never escape the workspace.
   */
  async writeFiles(
    rootDir: string,
    files: GeneratedFile[],
    options?: WriteOptions
  ): Promise<string[]> {
    const writtenPaths: string[] = [];
    const resolvedRoot = path.resolve(rootDir);

    for (const file of files) {
      const fullPath = path.resolve(resolvedRoot, file.relativePath);
      if (!isInsideRoot(resolvedRoot, fullPath)) {
        throw new Error(`Refusing to write outside the workspace: ${file.relativePath}`);
      }

      let content = file.content;
      // External plugin blocks (harness-injected) are always preserved so
      // `sync` never strips what the harness re-adds. User sections still
      // honour the preserveUserSections flag.
      const previous = await fs.readFile(fullPath, 'utf-8').catch(() => null);
      if (previous) {
        if (options?.preserveUserSections) content = mergeUserSection(file.content, previous);
        content = mergeExternalPluginBlocks(content, previous);
      }

      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, content, 'utf-8');
      writtenPaths.push(toPosix(file.relativePath));
    }
    return writtenPaths;
  }

  /**
   * Removes generated files while leaving hand-written content alone.
   *
   * Directories are only emptied file-by-file: a user's own
   * `.cursor/rules/my-rule.mdc` must survive `syncytium clean`.
   */
  async cleanManagedFiles(rootDir: string, enabledIds?: string[]): Promise<string[]> {
    const cleaned: string[] = [];
    const requested = enabledIds && enabledIds.length > 0 ? enabledIds : [...this.adapters.keys()];
    const targets = requested
      .map(id => this.get(id))
      .filter((a): a is AgentAdapter => a !== undefined)
      .flatMap(a => a.defaultTargetFiles);

    for (const target of [...new Set(targets)]) {
      const fullPath = path.join(rootDir, target);
      let stat;
      try {
        stat = await fs.stat(fullPath);
      } catch {
        continue;
      }

      if (!stat.isDirectory()) {
        const content = await fs.readFile(fullPath, 'utf-8').catch(() => null);
        if (content?.includes(BANNER_MARKER)) {
          await fs.unlink(fullPath);
          cleaned.push(toPosix(target));
        }
        continue;
      }

      // Directory target: delete only banner-tagged files, then prune empties.
      const managed = await this.collectManagedFiles(fullPath, rootDir);
      for (const rel of managed) {
        const file = path.join(rootDir, rel);
        const content = await fs.readFile(file, 'utf-8').catch(() => null);
        if (content?.includes(BANNER_MARKER)) {
          await fs.unlink(file);
          cleaned.push(rel);
        }
      }
      await this.removeEmptyDirs(fullPath, rootDir);
    }

    return cleaned;
  }

  private async collectManagedFiles(dir: string, base: string, depth = 0): Promise<string[]> {
    if (depth > MAX_MANAGED_SCAN_DEPTH) return [];
    let entries: string[];
    try {
      entries = await fs.readdir(dir);
    } catch {
      return [];
    }

    const found: string[] = [];
    for (const entry of entries.sort()) {
      const full = path.join(dir, entry);
      let stat;
      try {
        stat = await fs.stat(full);
      } catch {
        continue;
      }
      if (stat.isDirectory()) {
        if (entry === 'node_modules' || entry === '.git') continue;
        found.push(...(await this.collectManagedFiles(full, base, depth + 1)));
        continue;
      }
      const content = await fs.readFile(full, 'utf-8').catch(() => null);
      if (content?.includes(BANNER_MARKER)) {
        found.push(toPosix(path.relative(base, full)));
      }
    }
    return found;
  }

  /** Removes now-empty directories bottom-up, stopping at `root`. */
  private async removeEmptyDirs(dir: string, root: string): Promise<void> {
    let entries: string[];
    try {
      entries = await fs.readdir(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry);
      try {
        if ((await fs.stat(full)).isDirectory()) await this.removeEmptyDirs(full, root);
      } catch {
        // skip
      }
    }
    try {
      if ((await fs.readdir(dir)).length === 0) await fs.rmdir(dir);
    } catch {
      // Not empty: keep it, the user owns those files.
    }
  }
}
