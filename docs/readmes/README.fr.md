<div align="center">

# 🧬 SyncytiumMD

**Un seul contexte. Chaque outil de code IA. Des agents coordonnés. Zéro dérive.**

*AGENTS.md est le standard d'instructions. SyncytiumMD est l'infrastructure de workflow autour.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> Note : cette traduction est une ébauche générée par IA. Une relecture par un locuteur natif est bienvenue.

</div>

---

![Deux agents entrent en collision ; le bail refuse le second](./docs/assets/collision.gif)

*Le vrai mode d'échec : Cursor détient l'espace de travail, Claude Code le demande et reçoit **`🚫` + exit 1** au lieu de modifier les mêmes fichiers en silence. Il lit ensuite le bail, attend le relais et reprend avec l'état réel « terminé / suivant ».*

<details>
<summary>Visite complète des fonctionnalités (init → sync → handoff → garde de dérive)</summary>

![SyncytiumMD en action](./docs/assets/demo.gif)

*Un `init` crée `.syncytium/`, `sync` génère les fichiers ponts, `handoff` passe le relais et `diff --check` fait échouer la CI en cas de dérive.*

</details>

---

## Le problème

Vous utilisez **Cursor**, **Claude Code**, **Copilot** et des agents CLI en CI. Chaque outil veut son propre fichier d'instructions. Les règles se dupliquent, dérivent, et aucun agent ne sait ce que les autres ont fait.

## L'idée

Garder les règles **une seule fois** dans `.syncytium/` et les *transpiler* vers le format natif de chaque outil.

```
.syncytium/          canonique, écrit par des humains, suivi par git
  rules/*.md         style de code, sécurité, tests, architecture, …
  memory/decisions.md  ADR — pourquoi le projet est ainsi
  HANDOFF.md         relais en direct : qui travaille, quelle est la suite
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

## Ce que ça fait réellement

1. **Un contexte canonique** dans `.syncytium/` (rules, decisions, HANDOFF, architecture, config) → `syncytium sync` génère les fichiers natifs.
2. **Coordination multi-agents** : relais de handoff + bail d'espace de travail (`lock acquire/heartbeat/status/release`).
3. **Garde de dérive** : `syncytium diff --check` (exit 1), `doctor` avec 11 vérifications.
4. **Serveur MCP** : 24 outils (zod, annotations de sécurité, limites de débit, dry-run + corbeille/restauration).
5. **Carte 3D du contexte** : `syncytium graph` (local, 127.0.0.1, secrets protégés).

## Pourquoi pas seulement AGENTS.md ?

AGENTS.md est utile, mais ne répond pas : qui détient l'espace de travail ? qu'est-ce qui est vraiment terminé ? une copie générée a-t-elle été modifiée à la main ? SyncytiumMD apporte le relais, le bail et la garde CI.

## Démarrage rapide

```bash
npx -y -p syncytium-md syncytium init
npx -y -p syncytium-md syncytium sync
npx -y -p syncytium-md syncytium graph
```

Node.js 20+ requis.

## Compatibilité

| Surface | Support |
|---|---|
| **Adaptateurs intégrés (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md · GEMINI.md |
| **Autres outils** | Adaptateur personnalisé dans `syncytium.config.json` |
| **Clients MCP** | Tout client MCP stdio |
| **Plateformes** | Windows, macOS, Linux |

## Commandes principales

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

**Le verrou bloque-t-il physiquement les modifications ?** Non. Coordination opt-in. `enforceLock: true` peut bloquer `sync`.

**Le code est-il envoyé quelque part ?** Non. Pas de télémétrie, pas de cloud. UI liée à 127.0.0.1.

## Développement

```bash
npm install
npm run verify
```

**Couleurs.** La sortie terminal utilise `picocolors` et respecte [`NO_COLOR`](https://no-color.org/) / `FORCE_COLOR`.

## Licence

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
