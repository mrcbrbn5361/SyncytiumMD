<div align="center">

# 🧬 SyncytiumMD

**Um único contexto. Cada ferramenta de IA para código. Agentes coordenados. Zero deriva.**

*AGENTS.md é o padrão de instruções. SyncytiumMD é a infraestrutura de fluxo de trabalho ao redor dele.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> Nota: esta tradução é um rascunho gerado por IA. Revisão por falante nativo é bem-vinda.

</div>

---

![Dois agentes colidem; o lease recusa o segundo](./docs/assets/collision.gif)

*O modo de falha real: o Cursor detém o workspace, o Claude Code pede acesso e recebe **`🚫` + exit 1** em vez de editar silenciosamente os mesmos arquivos. Depois lê o lease, espera o bastão e assume com o estado real de "feito / próximo".*

<details>
<summary>Tour completo de recursos (init → sync → handoff → porta de deriva)</summary>

![SyncytiumMD em ação](./docs/assets/demo.gif)

*Um `init` cria `.syncytium/`, `sync` gera os arquivos de ponte, `handoff` passa o bastão e `diff --check` falha o CI quando há deriva.*

</details>

---

## O problema

Você usa **Cursor**, **Claude Code**, **Copilot** e agentes CLI no CI. Cada ferramenta quer seu próprio arquivo de instruções. As regras se duplicam, divergem e nenhum agente sabe o que os outros fizeram.

## A ideia

Manter as regras **uma única vez** em `.syncytium/` e *transpilar* para o formato nativo de cada ferramenta.

```
.syncytium/          canônico, escrito por humanos, rastreado pelo git
  rules/*.md         estilo de código, segurança, testes, arquitetura, …
  memory/decisions.md  ADRs — por que o projeto é assim
  HANDOFF.md         bastão ao vivo: quem trabalha, o que vem a seguir
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

## O que realmente faz

1. **Um contexto canônico** em `.syncytium/` (rules, decisions, HANDOFF, architecture, config) → `syncytium sync` gera arquivos nativos.
2. **Coordenação multiagente**: bastão de handoff + lease de workspace (`lock acquire/heartbeat/status/release`).
3. **Porta de deriva**: `syncytium diff --check` (exit 1), `doctor` com 11 verificações.
4. **Servidor MCP**: 24 ferramentas (zod, anotações de segurança, rate limit, dry-run + lixeira/restauração).
5. **Mapa 3D do contexto**: `syncytium graph` (local, 127.0.0.1, segredos protegidos).

## Por que não só AGENTS.md?

AGENTS.md é útil, mas não responde: quem detém o workspace? o que realmente terminou? uma cópia gerada foi editada à mão? SyncytiumMD adiciona bastão, lease e porta de deriva em CI.

## Início rápido

```bash
npx -y -p syncytium-md syncytium init
npx -y -p syncytium-md syncytium sync
npx -y -p syncytium-md syncytium graph
```

Requer Node.js 20+.

## Compatibilidade

| Superfície | Suporte |
|---|---|
| **Adaptadores integrados (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md · GEMINI.md |
| **Outras ferramentas** | Adaptador personalizado em `syncytium.config.json` |
| **Clientes MCP** | Qualquer cliente MCP stdio |
| **Plataformas** | Windows, macOS, Linux |

## Comandos principais

`init`, `sync`, `watch`, `diff --check`, `doctor`, `lint`, `validate`, `handoff`, `lock`, `graph`, `mcp`, `ci`, `hook`, `import`, `export`.

## MCP

```jsonc
{
  "mcpServers": {
    "syncytium": {
      "command": "npx",
      "args": ["--ignore-scripts", "-y", "-p", "syncytium-md@0.4.1", "syncytium-mcp"],
      "cwd": "${workspaceFolder}"
    }
  }
}
```

## FAQ

**O lock bloqueia fisicamente edições?** Não. Coordenação opt-in. `enforceLock: true` pode bloquear `sync`.

**Meu código é enviado para algum lugar?** Não. Sem telemetria, sem nuvem. UI em 127.0.0.1.

## Desenvolvimento

```bash
npm install
npm run verify
```

**Cores.** A saída do terminal usa `picocolors` e respeita [`NO_COLOR`](https://no-color.org/) / `FORCE_COLOR`.

## Licença

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
