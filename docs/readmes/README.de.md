<div align="center">

# 🧬 SyncytiumMD

**Ein Kontext. Jedes KI-Coding-Tool. Koordinierte Agenten. Kein Drift.**

*AGENTS.md ist der Instruktionsstandard. SyncytiumMD ist die Workflow-Infrastruktur drumherum.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> Hinweis: Diese Übersetzung ist ein KI-Entwurf. Eine Prüfung durch Muttersprachler ist willkommen.

</div>

---

![Zwei Agenten kollidieren; der Lease lehnt den zweiten ab](./docs/assets/collision.gif)

*Der eigentliche Fehlerfall: Cursor hält den Workspace, Claude Code fragt danach und bekommt **`🚫` + exit 1**, statt dieselben Dateien still zu bearbeiten. Danach liest es den Lease, wartet auf den Staffelstab und übernimmt mit dem echten „erledigt / als Nächstes“-Status.*

<details>
<summary>Komplette Feature-Tour (init → sync → handoff → Drift-Gate)</summary>

![SyncytiumMD in Aktion](./docs/assets/demo.gif)

*Ein `init` erstellt `.syncytium/`, `sync` erzeugt die Bridge-Dateien, `handoff` gibt den Staffelstab weiter und `diff --check` lässt CI bei Drift fehlschlagen.*

</details>

---

## Das Problem

Du nutzt **Cursor**, **Claude Code**, **Copilot** und weitere CLI-Agenten. Jedes Tool will eigene Instruktionsdateien. Regeln werden kopiert, driften auseinander, und kein Agent weiß, was gestern passiert ist.

## Die Idee

Regeln **einmal** in `.syncytium/` halten und in das native Format jedes Tools *transpilieren*.

```
.syncytium/          kanonisch, von Menschen geschrieben, git-tracked
  rules/*.md         Code-Stil, Sicherheit, Tests, Architektur, …
  memory/decisions.md  ADRs — warum das Projekt so ist
  HANDOFF.md         Live-Staffelstab: wer arbeitet, was ist als Nächstes
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

## Was es wirklich tut

1. **Ein kanonischer Kontext** in `.syncytium/` (rules, decisions, HANDOFF, architecture, config) → `syncytium sync` erzeugt native Dateien für jedes Tool.
2. **Multi-Agent-Koordination**: Handoff-Staffelstab + Workspace-Lease (`lock acquire/heartbeat/status/release`).
3. **Drift-Gate**: `syncytium diff --check` (Exit 1 bei Drift), `doctor` mit 11 Checks.
4. **MCP-Server**: 24 Tools (zod-validiert, Safety-Annotationen, Rate-Limits, Dry-Run + Papierkorb/Restore).
5. **3D-Kontextkarte**: `syncytium graph` (lokal, 127.0.0.1, keine Secrets).

## Warum nicht nur AGENTS.md?

AGENTS.md ist wichtig — aber beantwortet nicht: Wer hat den Workspace? Was wurde wirklich fertig? Wurde eine generierte Kopie manuell geändert? SyncytiumMD liefert dafür Staffelstab, Lease-Lock und CI-Drift-Gate.

## Schnellstart

```bash
npx -y -p syncytium-md syncytium init
npx -y -p syncytium-md syncytium sync
npx -y -p syncytium-md syncytium graph
```

Node.js 20+ erforderlich.

## Kompatibilität

| Bereich | Unterstützung |
|---|---|
| **Integrierte Adapter (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md · GEMINI.md |
| **Andere Tools** | Custom Adapter in `syncytium.config.json` |
| **MCP-Clients** | Jeder stdio MCP-Client |
| **Plattformen** | Windows, macOS, Linux |

## Wichtige Befehle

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

**Blockiert der Lock Bearbeitungen physisch?** Nein. Opt-in-Koordination. `enforceLock: true` kann `sync` blockieren.

**Werden Daten gesendet?** Nein. Keine Telemetrie, kein Cloud-Dienst. UI bindet an 127.0.0.1.

## Entwicklung

```bash
npm install
npm run verify
```

**Farben:** Terminalausgabe nutzt `picocolors` und respektiert [`NO_COLOR`](https://no-color.org/) / `FORCE_COLOR`.

## Lizenz

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
