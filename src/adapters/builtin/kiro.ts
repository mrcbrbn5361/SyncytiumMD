import type { AgentAdapter, CanonicalContext, GeneratedFile } from '../../core/types.js';
import {
  formatBanner,
  ruleFileId,
  compileHandoffSummary,
  makeFile
} from '../base.js';

export class KiroAdapter implements AgentAdapter {
  readonly id = 'kiro';
  readonly name = 'Amazon Kiro';
  readonly category = 'ide' as const;
  readonly description = 'Amazon Kiro steering files (.kiro/steering/*.md)';
  readonly defaultTargetFiles = ['.kiro/steering/'];

  async generate(context: CanonicalContext): Promise<GeneratedFile[]> {
    const files: GeneratedFile[] = [];

    for (const rule of context.rules) {
      files.push(
        makeFile(
          `.kiro/steering/${ruleFileId(rule)}.md`,
          `${formatBanner()}\n# ${rule.title}\n\n${rule.content}\n`,
          `Kiro steering rule: ${rule.title}`,
          this.id
        )
      );
    }

    files.push(
      makeFile(
        '.kiro/steering/handoff.md',
        `${formatBanner()}\n# Syncytium Active Handoff State\n\n${compileHandoffSummary(context)}\n`,
        'Kiro handoff steering file',
        this.id
      )
    );

    if (context.architecture?.trim()) {
      files.push(
        makeFile(
          '.kiro/steering/architecture.md',
          `${formatBanner()}\n# Syncytium Architecture Blueprint\n\n${context.architecture.trim()}\n`,
          'Kiro architecture steering file',
          this.id
        )
      );
    }

    return files;
  }
}
