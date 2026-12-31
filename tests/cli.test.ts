import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createSyncytiumMcpServer, CustomAdapterSchema, SyncytiumEngine } from '../dist/index.js';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const CLI = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..', 'dist', 'cli', 'index.js');

async function tmpdir(): Promise<string> {
  return fs.mkdtemp(path.join(os.tmpdir(), 'syncytium-epipe-'));
}

/**
 * Runs the CLI with a stdout pipe that is destroyed as soon as the first chunk
 * arrives, mimicking `syncytium init | head -1` / `| findstr /B 1:`.
 */
function runWithClosedPipe(args: string[], cwd: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    let stderr = '';
    child.stderr.on('data', chunk => {
      stderr += String(chunk);
    });

    child.stdout.once('data', () => {
      // The reader goes away mid-write, exactly like `head -1` does.
      child.stdout.destroy();
    });

    child.on('error', reject);
    child.on('close', code => {
      if (stderr.includes('EPIPE') || stderr.includes('write after end')) {
        reject(new Error(`CLI crashed on EPIPE:\n${stderr}`));
        return;
      }
      resolve(code ?? -1);
    });
  });
}

describe('CLI stdout robustness', () => {
  test('init still creates the workspace when stdout is closed early', async () => {
    const dir = await tmpdir();
    try {
      const code = await runWithClosedPipe(['init', 'Piped'], dir);
      assert.equal(code, 0, 'the process must exit cleanly, not crash');

      // The point of the fix: the side effect happens even though nobody
      // consumed the output. Previously the process died on an unhandled
      // EPIPE after printing its first line, leaving a half-written folder.
      const config = path.join(dir, '.syncytium', 'syncytium.config.json');
      await fs.access(config);
      const parsed = JSON.parse(await fs.readFile(config, 'utf-8'));
      assert.equal(parsed.projectName, 'Piped');

      for (const rel of [
        '.syncytium/rules/code-style.md',
        '.syncytium/architecture.md',
        '.syncytium/HANDOFF.md',
        '.syncytium/memory/decisions.md'
      ]) {
        await fs.access(path.join(dir, rel));
      }
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test('sync still writes every bridge file when stdout is closed early', async () => {
    const dir = await tmpdir();
    try {
      await runWithClosedPipe(['init', 'Piped'], dir);
      const code = await runWithClosedPipe(['sync'], dir);
      assert.equal(code, 0);

      const cursorRules = await fs.readdir(path.join(dir, '.cursor', 'rules'));
      assert.ok(cursorRules.length >= 4, 'expected generated .mdc files');
      await fs.access(path.join(dir, 'CLAUDE.md'));
      await fs.access(path.join(dir, 'AGENTS.md'));
      await fs.access(path.join(dir, 'GEMINI.md'));
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test('without a closed pipe nothing changes', async () => {
    const dir = await tmpdir();
    try {
      const output = await new Promise<string>((resolve, reject) => {
        const child = spawn(process.execPath, [CLI, 'init', 'Normal'], { cwd: dir });
        let data = '';
        child.stdout.on('data', c => {
          data += String(c);
        });
        child.on('error', reject);
        child.on('close', () => resolve(data));
      });
      assert.match(output, /Initializing SyncytiumMD/);
      await fs.access(path.join(dir, '.syncytium', 'syncytium.config.json'));
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test('honors NO_COLOR and FORCE_COLOR environment variables', async () => {
    const dir = await tmpdir();
    try {
      const runInitWithEnv = (env: NodeJS.ProcessEnv) =>
        new Promise<string>((resolve, reject) => {
          const child = spawn(process.execPath, [CLI, 'init', 'ColorCheck'], {
            cwd: dir,
            env
          });
          let data = '';
          child.stdout.on('data', c => {
            data += String(c);
          });
          child.on('error', reject);
          child.on('close', () => resolve(data));
        });

      const noColorEnv: NodeJS.ProcessEnv = { ...process.env, NO_COLOR: '1' };
      delete noColorEnv.FORCE_COLOR;
      const plainOutput = await runInitWithEnv(noColorEnv);
      assert.match(plainOutput, /Initializing SyncytiumMD/);
      assert.doesNotMatch(plainOutput, /\x1b\[[0-9;]*m/);

      const forceColorEnv: NodeJS.ProcessEnv = { ...process.env, FORCE_COLOR: '1' };
      delete forceColorEnv.NO_COLOR;
      const coloredOutput = await runInitWithEnv(forceColorEnv);
      assert.match(coloredOutput, /\x1b\[[0-9;]*m/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

describe('sync target validation', () => {
  const run = promisify(execFile);

  test('CLI and MCP reject mixed adapter targets before writing bridges', async () => {
    const dir = await tmpdir();
    const engine = new SyncytiumEngine(dir);
    const { server } = createSyncytiumMcpServer(dir);
    const client = new Client({ name: 'sync-target-probe', version: '1.0.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    try {
      await engine.init('Sync targets', 'generic');
      await engine.sync(['agents']);
      const bridge = path.join(dir, 'AGENTS.md');
      const original = await fs.readFile(bridge, 'utf8');
      await engine.handoff({ goal: 'Unsynced update', autoSync: false });

      await assert.rejects(
        run(process.execPath, [CLI, 'sync', '--target', 'agents', 'missing-adapter', '--json'], { cwd: dir }),
        (error: { code: number; stdout: string }) => {
          assert.equal(error.code, 1);
          assert.match(JSON.parse(error.stdout).error, /Unknown adapter: "missing-adapter"/);
          return true;
        }
      );
      assert.equal(await fs.readFile(bridge, 'utf8'), original);

      await server.connect(serverTransport);
      await client.connect(clientTransport);
      const result = await client.callTool({
        name: 'syncytium_sync',
        arguments: { targets: ['agents', 'missing-adapter'] }
      });
      assert.equal(result.isError, true);
      assert.match(JSON.stringify(result.content), /missing-adapter/);
      assert.equal(await fs.readFile(bridge, 'utf8'), original);
    } finally {
      await client.close();
      await server.close();
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  test('explicit sync and diff targets resolve an adapter declared in config', async () => {
    const dir = await tmpdir();
    try {
      const engine = new SyncytiumEngine(dir);
      await engine.init('Configured adapter', 'generic');
      const config = await engine.storage.loadConfig();
      config.enabledAdapters = ['local-tool'];
      config.customAdapters = [
        CustomAdapterSchema.parse({ id: 'local-tool', name: 'Local tool', targetFile: 'LOCAL.md' })
      ];
      await engine.storage.saveConfig(config);

      const result = await run(process.execPath, [CLI, 'sync', '--target', 'local-tool', '--json'], { cwd: dir });
      assert.deepEqual(JSON.parse(result.stdout).paths, ['LOCAL.md']);
      assert.match(await fs.readFile(path.join(dir, 'LOCAL.md'), 'utf8'), /SyncytiumMD/);
      const diff = await run(process.execPath, [CLI, 'diff', '--target', 'local-tool', '--check', '--json'], { cwd: dir });
      assert.equal(JSON.parse(diff.stdout).hasDrift, false);
      const report = await new SyncytiumEngine(dir).doctor();
      assert.equal(report.checks.find(check => check.id === 'adapters')?.status, 'ok');

      await engine.sync(['local-tool']);
      config.customAdapters = [];
      config.enabledAdapters = ['agents'];
      await engine.storage.saveConfig(config);
      await assert.rejects(engine.sync(['local-tool']), /Unknown adapter: "local-tool"/);

      const context = await engine.storage.loadCanonicalContext();
      const partial = await engine.registry.generateAll(context, ['agents', 'local-tool'], { continueOnError: true });
      assert.deepEqual(partial.files.map(file => file.relativePath), ['AGENTS.md']);
      assert.match(partial.errors['local-tool'].message, /Unknown adapter/);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

test('handoff reports saved state and sync repairs partial bridges without another history entry', async () => {
  const dir = await tmpdir();
  const engine = new SyncytiumEngine(dir);
  const writeFiles = engine.registry.writeFiles.bind(engine.registry);
  try {
    await engine.init('Handoff recovery', 'generic');
    await engine.sync();
    const historyBefore = await engine.getHandoffHistory();

    engine.registry.writeFiles = async (root, files, options) => {
      await writeFiles(root, files.slice(0, 1), options);
      throw new Error('injected bridge write failure');
    };
    await assert.rejects(
      engine.handoff({ activeAgent: 'codex', goal: 'Continue after bridge repair' }),
      (error: Error) => {
        assert.match(error.message, /handoff.*history.*saved/i);
        assert.match(error.message, /syncytium sync/);
        assert.match(error.message, /injected bridge write failure/);
        return true;
      }
    );
    assert.equal((await engine.storage.loadHandoff()).goal, 'Continue after bridge repair');
    const historyAfter = await engine.getHandoffHistory();
    assert.equal(historyAfter.length, historyBefore.length + 1);
    assert.equal((await engine.diff()).hasDrift, true);

    engine.registry.writeFiles = writeFiles;
    await engine.sync();
    assert.equal((await engine.diff()).hasDrift, false);
    assert.deepEqual(await engine.getHandoffHistory(), historyAfter);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
