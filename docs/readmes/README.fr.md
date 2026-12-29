<div align="center">
# 🧬 SyncytiumMD
**Un seul contexte. Tous les outils de codage IA. Des agents coordonnés. Zéro dérive.**
*AGENTS.md est le standard d'instructions. SyncytiumMD est l'infrastructure
de workflow qui l'entoure.*
[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)
[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)
> Note : cette traduction est une ébauche générée par IA. Une relecture par un locuteur natif est bienvenue.
</div>
---
![Deux agents entrent en collision ; le bail refuse le second](../assets/collision.gif)
*Le mode d'échec réel pour lequel cela existe : Cursor détient l'espace de
travail, Claude Code le demande et reçoit un **`🚫` avec exit 1** au lieu de
modifier silencieusement les mêmes fichiers. Il lit alors qui détient le bail,
attend le relais, puis prend la main avec le véritable état « fait / à faire ».*
<details>
<summary>Et la visite complète des fonctionnalités (init → sync → handoff → drift gate)</summary>
![SyncytiumMD en action](../assets/demo.gif)
*Un seul `init` met en place `.syncytium/`, `sync` génère les fichiers de pont
de chaque outil, `handoff` transmet le relais, et `diff --check` fait échouer la
CI dès qu'un fichier généré s'écarte de la source de vérité.*
</details>
---
## Le problème
Vous utilisez **Cursor** au travail, **Claude Code** dans le terminal,
**Copilot** dans les pull requests, et trois agents CLI en CI. Chacun veut son
propre fichier d'instructions. Vous maintenez donc quatre copies des mêmes
règles, elles dérivent, et aucun agent ne sait ce que les autres ont fait hier.
## L'idée
Conservez les règles **une seule fois**, dans `.syncytium/`, et *transpilez*-les
dans le format natif de chaque outil.
```
.syncytium/          canonical, human-authored, git-tracked
  rules/*.md         code style, security, testing, architecture, …
  memory/decisions.md  ADRs — why the project is the way it is
  HANDOFF.md         live agent baton: who has it, what's next
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```
Chaque fichier généré porte une bannière indiquant sa provenance, et
`syncytium diff --check` fait échouer votre CI si l'un d'eux dérive.
`syncytium clean` ne supprime que les fichiers marqués par la bannière — vos
règles écrites à la main ne sont jamais touchées.
## Ce que ça fait réellement
Cinq capacités en une seule CLI. Adoptez-les une par une ; chacune fonctionne
seule.
### 1. Un contexte canonique unique, transpilé dans chaque outil
`.syncytium/` est le seul endroit que vous modifiez :

| Fichier | Ce qu'il contient |
|---|---|
| `rules/*.md` | Vos standards — style de code, sécurité, tests, architecture… avec frontmatter (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADR : pourquoi le projet est tel qu'il est |
| `HANDOFF.md` | Le relais en direct : qui travaille, ce qui est fait, ce qui vient ensuite |
| `architecture.md` | La carte du système que chaque outil peut voir |
| `syncytium.config.json` | Adaptateurs activés et options |

`syncytium sync` écrit les fichiers natifs de chaque outil activé (26 dans ce
dépôt : des règles `.mdc` pour Cursor, du YAML pour Cline/Roo, des
`.instructions.md` pour Copilot, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`,
`.windsurfrules`, …). Comme `.syncytium/` est du Markdown simple dans git, un
changement de règle se relit comme n'importe quel autre diff, et chaque agent
lit le même texte.
- **Démarrez depuis votre stack :** `init` génère des règles et une carte
  d'architecture pour TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP,
  Ruby, .NET, Swift, Elixir ou un projet générique.
- **Vous avez déjà des configs ?** `syncytium import` migre à l'envers les
  `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … existants vers `.syncytium/`.
- **Besoin d'exclure un outil ?** `.syncytiumignore` prend en charge toute la
  syntaxe gitignore (`**`, `?`, motifs de répertoire, négation `!`) pour `sync`
  comme pour `diff`.
- **Outil non pris en charge ?** Déclarez-le dans `syncytium.config.json` comme
  adaptateur personnalisé — sans écrire de code (voir
  [Adaptateurs personnalisés](#adaptateurs-personnalisés)).
### 2. Coordination multi-agents : le relais et le bail
Deux mécanismes répondent à « qui travaille en ce moment, et où en est-il resté » :
- **Relais de handoff** — `syncytium handoff` enregistre l'objectif, le travail
  terminé, les tâches en attente, les fichiers touchés et les notes, propage
  l'état dans chaque fichier de pont, et l'ajoute à une piste d'audit de 100
  entrées (`syncytium log`). L'agent suivant repart d'un état réel au lieu de
  deviner.
- **Bail d'espace de travail** — `syncytium lock acquire --agent "Cursor"` prend
  un bail à durée limitée (30 min par défaut, renouvelable avec `heartbeat`,
  récupérable une fois expiré). `lock status` montre qui le détient, sur quel
  hôte/PID, et quand il expire. Les baux expirés ne bloquent jamais un espace
  de travail.
La force avec laquelle chaque commande l'applique est documentée précisément dans
[Dans quelle mesure le verrou s'applique-t-il réellement ?](#dans-quelle-mesure-le-verrou-sapplique-t-il-réellement)
— `lock acquire` et `handoff` refusent avec exit 1, `sync` avertit par défaut et
refuse avec `enforceLock: true`. Le bail coordonne les agents qui y participent ;
ce n'est pas un bac à sable.
### 3. Une barrière anti-dérive qui peut réellement échouer
Les copies générées dérivent dès que quelqu'un en modifie une à la main.
`syncytium diff` affiche de vrais patchs unifiés par fichier, et `diff --check`
sort avec le code 1 en cas de dérive ou d'orphelin, ce qui le rend utilisable
en CI :

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

`syncytium doctor` exécute 11 contrôles de santé (répertoire, config,
adaptateurs, règles, ADR, handoff, fichiers de pont, verrou, hook git, barrière
CI, lint) et affiche un indice `fix:` actionnable pour chaque problème. `lint` et
`validate` vérifient le frontmatter des règles, le schéma des ADR et la config,
et `--fix` répare ce qui est mécaniquement corrigeable.

### 4. Un serveur MCP que les agents peuvent piloter eux-mêmes

Au lieu que l'humain exécute chaque commande, l'agent le peut : le serveur MCP
expose **24 outils** (`syncytium_get_context`, `syncytium_handoff`,
`syncytium_sync`, `syncytium_diff`, `syncytium_lock_acquire`, …). Chaque entrée
est validée par zod et fermée, chaque outil déclare des annotations de sécurité
MCP honnêtes, et le serveur applique des limites de débit par outil en
processus. Les outils destructifs sont en dry-run par défaut et les suppressions
sont archivées dans une corbeille depuis laquelle vous pouvez restaurer.
### 5. Une carte 3D de tout le contexte
`syncytium graph` ouvre un cosmos WebGL local de votre espace de travail : règles
colorées par catégorie, adaptateurs, fichiers générés, nœuds de handoff et d'ADR.
Cliquez sur un nœud pour lire le Markdown sous-jacent ; les cibles de type
répertoire deviennent des nœuds navigables ; les adaptateurs affichent `USED` ou
`EMPTY` selon l'état réel du disque. Il se lie à `127.0.0.1`, rejette les
en-têtes `Host` non loopback et refuse de servir les secrets à la racine.

## Pourquoi ne pas simplement utiliser AGENTS.md ?

Vous devriez utiliser AGENTS.md — c'est le bon standard pour des *instructions
partagées*, et SyncytiumMD le génère pour vous (aux côtés de tous les autres
formats). Mais un fichier standard ne peut pas répondre à ces questions :

- **Quel agent détient l'espace de travail en ce moment ?** Cursor et Claude Code
  modifiant le même fichier en même temps produisent des conflits silencieux et
  coûteux.
- **Qu'est-ce que le dernier agent a réellement terminé — et qu'a-t-il laissé
  pour moi ?**
- **Quelqu'un a-t-il modifié à la main une copie générée et oublié les autres ?**

SyncytiumMD est la couche de workflow qui y répond : un **relais de handoff**, un
**verrou basé sur un bail**, et une **barrière anti-dérive en CI** — le tout
local-first, suivi par git, exposé comme outils MCP pour que les agents puissent
les piloter eux-mêmes.

| Capacité | AGENTS.md seul | SyncytiumMD |
|---|---|---|
| Instructions partagées entre outils | ✅ (un fichier, les agents par outil le relisent) | ✅ (le format natif de chaque outil, depuis une source unique) |
| Handoff d'agent avec piste d'audit | ❌ | ✅ |
| Verrou d'espace de travail basé sur un bail | ❌ | ✅ |
| Barrière anti-dérive en CI (vrais diffs unifiés, exit 1) | ❌ | ✅ |
| Serveur MCP pour que les agents se servent eux-mêmes | ❌ | ✅ (24 outils validés par zod) |
| Suppression récupérable des règles/ADR | ❌ | ✅ (corbeille + restauration) |
| Graphe de connaissances 3D de tout le contexte | ❌ | ✅ |
| Ré-import des configs existantes | ❌ | ✅ |

## En quoi est-ce différent de Rulesync, Ruler ou conforme ?

Ces outils (et leurs semblables) sont d'excellents **compilateurs de règles** :
une source, de nombreuses configs d'outils. SyncytiumMD génère aussi des configs
— mais le pari est différent : **le vrai problème multi-agents n'est pas de
*formater* les instructions, c'est de *coordonner les agents qui les lisent*.**
Personne d'autre dans cet espace ne livre un relais de handoff audité, un bail
d'espace de travail renouvelable par l'agent, un serveur MCP qui opère le
contexte canonique lui-même, et une vue 3D de tout le contexte de l'espace de
travail dans une seule CLI. Rulesync a 66 cibles d'outils et aucune
coordination ; SyncytiumMD a 11 adaptateurs et la coordination que les leaders
omettent. Si la couverture d'outils est tout ce dont vous avez besoin,
utilisez-les — et `syncytium import` absorbera volontiers ce qu'ils ont généré.

## Démarrage rapide

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

Nécessite **Node.js 20+**.

## Fonctionne avec

| Surface | Pris en charge |
|---|---|
| **Adaptateurs intégrés (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex et tout outil AGENTS.md) · GEMINI.md |
| **Tout autre outil** | Un [adaptateur personnalisé](#adaptateurs-personnalisés) dans `syncytium.config.json` (sans code) — par ex. Zed, Aider, Continue |
| **Clients MCP** | Tout client MCP stdio : Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Plateformes** | Windows, macOS et Linux ; la CI vérifie Ubuntu sur Node 22 et 24 |
| **Comme bibliothèque** | TypeScript / JavaScript (ESM) : `import { SyncytiumEngine } from 'syncytium-md'` |

## Ce que vous obtenez

| | |
|---|---|
| **11 adaptateurs intégrés** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Amorces adaptées à la stack** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, générique |
| **Sécurité multi-agents** | Un verrou d'espace de travail basé sur un bail avec heartbeat, un relais de handoff et une piste d'audit de 100 entrées. Le verrou bloque `handoff` directement et bloque `sync` lorsque vous définissez `enforceLock: true` (avertissement consultatif par défaut — voir [Application](#dans-quelle-mesure-le-verrou-sapplique-t-il-réellement)) |
| **Détection de dérive** | De vrais diffs unifiés, détection des orphelins, et un flag `--check` qui sort réellement avec un code non nul |
| **Graphe 3D en direct** | Cosmos de connaissances WebGL, explorateur de coffre, lecteur de documents Markdown — lié à `127.0.0.1` |
| **Serveur MCP** | 24 outils avec entrées validées par zod, annotations de sécurité honnêtes, limites de débit intégrées et suppressions récupérables |
| **CI + hooks git** | `syncytium ci` et `syncytium hook install` bloquent tous deux en cas de dérive |
| **`--json` partout** | Chaque commande émet une sortie lisible par machine pour les agents et la CI |

## Commandes

Exécutez `syncytium --help` pour la liste complète.

### Contexte

| Commande | Ce qu'elle fait |
|---|---|
| `init [name]` | Met en place `.syncytium/`. `--template <stack>`, `--force` |
| `sync` | Régénère tous les fichiers de pont. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | Resynchronise automatiquement à chaque changement. `-a/--agent` détient et renouvelle aussi le verrou |
| `diff` | Affiche la dérive avec de vrais patchs. **`--check`** sort 1 en CI, `--full` pour des hunks complets |
| `doctor` | 11 contrôles de santé, chacun avec un indice `fix:` actionnable. `--strict` |
| `lint` | Valide les règles, le frontmatter et le schéma des ADR. `--fix` corrige le kebab-case et les titres manquants |
| `validate` | Valide `syncytium.config.json` et chaque règle selon le schéma. `--fix` |
| `clean` | Supprime uniquement les fichiers marqués par la bannière. `--dry-run` |
| `export` | Un bundle Markdown portable que vous pouvez coller n'importe où. `--html`, `--max-rule-chars` |
| `import` | Migre à l'envers les `CLAUDE.md`, `.cursorrules`, … existants vers `.syncytium/`. `--dry-run` |
| `adapters` | Liste chaque adaptateur enregistré et ses cibles |
| `status` | Résumé du projet + handoff + verrou sur un seul écran |

### Règles et décisions

```bash
syncytium rules [query]                       # search the catalog
syncytium rule add --title "..." --body "..." # add a canonical rule
syncytium rule show <id>                      # inspect one
syncytium rule update <id> --body-file x.md   # edit in place
syncytium rule remove <id>                    # delete + prune generated files

syncytium adr list                            # architectural decisions
syncytium adr add --title "..." --context "..." \
                  --decision "..." --consequences "..."
syncytium adr show ADR-006
syncytium adr remove ADR-006
```

### Coordination multi-agents

```bash
syncytium lock acquire --agent "Cursor" --goal "Refactor auth"
syncytium lock heartbeat --agent "Cursor"    # extend the lease
syncytium lock status
syncytium lock release --agent "Cursor"

syncytium handoff -i                          # interactive wizard
syncytium handoff --from "Cursor" --to "Claude" \
  -s ready_for_review -g "Ship v1" -d "…" -t "…"
syncytium log -n 20                           # baton audit trail
```

### Dans quelle mesure le verrou s'applique-t-il réellement ?

Précisément, car « cela coordonne les agents » n'est pas la même affirmation que
« cela les arrête » :

| Commande | Bail détenu par quelqu'un d'autre |
|---|---|
| `lock acquire` | **Refusé, exit 1** (`--force` surcharge) |
| `handoff` | **Refusé, exit 1** — vous libérez, puis transmettez le relais |
| `sync` | Avertit par défaut ; **refusé, exit 1** avec `"enforceLock": true` |
| `watch` / le reste | Avertit ; le bail est consultatif pour eux |

`enforceLock` est **désactivé par défaut volontairement**. Un agent planté ne
doit jamais figer un espace de travail, donc les baux expirent (30 min par
défaut) et les baux expirés sont récupérables ; bloquer durement chaque écriture
par défaut échange une collision contre un interblocage qui nécessite un humain.
Le verrou coordonne les agents qui y participent — ce n'est **pas un bac à
sable** et il n'empêche pas un agent qui l'ignore (ou lance `--force`) de
modifier des fichiers. Git et votre processus de revue restent le vrai filet de
sécurité.

### Gardes-fous

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

Dans GitHub Actions, `syncytium diff --check --format=github` émet des
annotations cliquables sur chaque fichier ayant dérivé (le workflow installé par
`syncytium ci` utilise ce format). Utilisez `--format=json` pour une sortie
lisible par machine.

### Graphe de connaissances

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![Graphe de connaissances 3D SyncytiumMD](../assets/graph.png)

*Le vrai cosmos `syncytium graph` pour un projet généré : nœuds de règles
colorés par catégorie, adaptateurs, fichiers générés, nœuds de handoff et d'ADR
— cliquez sur n'importe quel nœud pour ouvrir le Markdown sous-jacent.*

Le serveur se lie à `127.0.0.1` et rejette les en-têtes `Host` non loopback
(garde anti-rebinding DNS). Il refuse de servir `.env*`, `*.pem`, `*.key`,
`.git/**` et autres secrets à la racine.

Cliquer sur un outil dans la galaxie 3D ouvre les **fichiers Markdown réels**
qu'il génère : les cibles de type répertoire comme `.cursor/rules/` deviennent
des nœuds de répertoire qui listent leurs règles `.mdc`, chaque fichier s'ouvre
dans le panneau de document et est mis en évidence en 3D, et les adaptateurs sont
marqués `USED` ou `EMPTY` selon que leurs cibles existent sur le disque.

### MCP

```jsonc
{
  "mcpServers": {
    "syncytium": {
      "command": "npx",
      "args": ["--ignore-scripts", "-y", "-p", "syncytium-md@0.4.1", "syncytium-mcp"],
      "cwd": "${workspaceFolder}",
      "env": {
        "SYNCYTIUM_TOKEN": "${SYNCYTIUM_TOKEN}"
      }
    }
  }
}
```

Notes de durcissement : épinglez la version exacte du paquet au lieu de
`@latest`, passez `--ignore-scripts` lors du lancement via `npx`, ne gardez que
les 3 à 5 connecteurs MCP dont un espace de travail a réellement besoin, et
passez tout identifiant éphémère en lecture seule via le bloc `env` plutôt que
par les arguments de commande.

Ou `syncytium mcp` si vous avez déjà la CLI installée. Le serveur expose
24 outils, dont `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` et plus encore.
Chaque entrée est validée par zod et fermée avec `additionalProperties: false` ;
chaque propriété est documentée ; chaque outil de lecture stable déclare un
`outputSchema` et renvoie un `structuredContent` correspondant.

**Sécurité MCP intégrée.** Chaque outil annonce les annotations MCP
`readOnlyHint`, `destructiveHint`, `idempotentHint` et `openWorldHint`, et le
serveur applique une limite de débit par fenêtre glissante et par outil (par
exemple 5 appels destructifs par minute). Les outils destructifs sont en
`dryRun: true` par défaut ; supprimer nécessite `dryRun: false` **et**
`confirm: true`. Les règles et les ADR sont archivées sous
`.syncytium/memory/trash/` avant suppression, afin que `syncytium_restore`
puisse annuler l'opération. `syncytium_doctor` est strictement en lecture seule.
Ces limites sont appliquées côté serveur, elles tiennent donc même lorsqu'un
client ignore les annotations.

**Registre MCP.** La racine du dépôt contient un manifeste `server.json` (format
officiel `registry.modelcontextprotocol.io`) décrivant le paquet npm, le
transport stdio et l'argument de lancement `mcp`. Le workflow
`discoverability` régénère `llms.txt` et `llms-full.txt`, vérifie le manifeste
par rapport au paquet (y compris `mcpName`), et le publie avec GitHub OIDC -
aucun secret stocké et aucune étape manuelle. Un test unitaire épingle la
version du manifeste à `package.json` afin que le registre n'annonce jamais des
métadonnées obsolètes.

## `.syncytiumignore`

Exclut les cibles générées de `sync` et de `diff`. Syntaxe gitignore complète,
y compris `**`, `?`, les motifs limités aux répertoires et la négation `!` :

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## Adaptateurs personnalisés

Déclarez n'importe quel outil dans `syncytium.config.json` — sans écrire de code :

```jsonc
{
  "customAdapters": [
    {
      "id": "zed",
      "name": "Zed",
      "targetFile": ".rules/zed.md",
      "includeHandoff": true,
      "includeArchitecture": true
    }
  ],
  "enabledAdapters": ["cursor", "claude", "zed"]
}
```

## Utilisation comme bibliothèque

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**Le verrou empêche-t-il un autre agent de modifier mes fichiers ?**
Non, et c'est délibéré. Il coordonne les agents qui y participent :
`lock acquire` et `handoff` refusent tant que quelqu'un d'autre détient le bail,
`sync` peut être configuré pour refuser avec `enforceLock: true`, et un agent
qui ignore le bail (ou lance `--force`) n'est pas physiquement bloqué. Le
périmètre honnête est dans
[Dans quelle mesure le verrou s'applique-t-il réellement ?](#dans-quelle-mesure-le-verrou-sapplique-t-il-réellement).

**SyncytiumMD envoie-t-il mon code quelque part ?**
Non. Il n'y a pas de télémétrie ni de service cloud ; le contexte vit dans votre
dépôt et le serveur UI se lie à `127.0.0.1`. L'accès réseau se limite à
l'installation npm unique (et au chargement par le navigateur de Three.js depuis
un CDN pour le graphe 3D).

**J'ai déjà `CLAUDE.md` / `.cursorrules`. Dois-je recommencer à zéro ?**
Non. `syncytium import` les migre à l'envers vers `.syncytium/`, puis `sync` les
réécrit dans tous les formats.

**Puis-je l'utiliser avec un outil qu'il ne prend pas en charge ?**
Oui. Ajoutez un adaptateur personnalisé à `syncytium.config.json` (id, fichier
cible, en-tête optionnel) et il sera généré comme les intégrés.

**Est-ce juste AGENTS.md avec des étapes en plus ?**
AGENTS.md est l'une des sorties. L'extra, c'est le workflow autour : relais de
handoff, bail d'espace de travail, barrière anti-dérive, serveur MCP et graphe.

**Est-ce que ça fonctionne hors ligne ?**
Oui, une fois installé.

## Développement

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Couleurs.** La sortie terminal utilise `picocolors` et respecte les variables
d'environnement standard [`NO_COLOR`](https://no-color.org/) et `FORCE_COLOR` :
définissez `NO_COLOR=1` en CI ou dans les scripts pour supprimer toutes les
séquences de couleur ANSI, ou `FORCE_COLOR=1` (avec `NO_COLOR` non défini) pour
forcer la sortie colorée lors d'un piping.

Les ressources de démo sont reproductibles et enregistrent la **vraie** CLI —
rien n'est simulé :

- `npm run demo` — la visite des fonctionnalités (init → sync → handoff → drift gate) et le
  graphe 3D en direct
- `npm run demo:collision` — la collision entre deux agents en haut de ce README

Les deux vérifient le code de sortie de chaque étape, de sorte qu'une régression
du bail ou de la barrière anti-dérive fait échouer l'enregistrement au lieu de
produire silencieusement un GIF plus joli.
Nécessite ffmpeg + un Chromium local ; voir le commentaire d'en-tête dans chaque
script.

Voir [CONTRIBUTING.md](../../CONTRIBUTING.md) et
[`../../.syncytium/architecture.md`](../../.syncytium/architecture.md).

## Histoire

Ce projet est né en travaillant sur une application YouTube Music, avec zéro
budget. Passer d'un outil IA à l'autre dans une configuration à auteur unique et
à faibles ressources a rendu la copie des mêmes règles dans chaque outil
insoutenable. L'idée `memory.md` d'un ami s'est transformée en une couche de
mémoire partagée unique : garder les règles une seule fois dans `.syncytium/` et
les transpiler dans le format propre à chaque outil.

SyncytiumMD est né de ce besoin : une seule source, un relais de handoff et un
verrou pour la coordination multi-agents, et `diff --check` pour arrêter la CI en
cas de dérive.

## ⭐ Si cela vous évite une collision

Si SyncytiumMD vous évite un conflit silencieux entre deux agents — ou une heure
à copier-coller les mêmes règles entre outils — une étoile aide d'autres
développeurs à le trouver. Idées, bugs et demandes d'adaptateurs sont les
bienvenus dans
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) et
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions).

## Licence

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
