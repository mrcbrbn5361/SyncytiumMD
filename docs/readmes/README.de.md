<div align="center">

# 🧬 SyncytiumMD
**Ein Kontext. Jedes KI-Coding-Tool. Koordinierte Agenten. Null Drift.**
*AGENTS.md ist der Anweisungsstandard. SyncytiumMD ist die Workflow-
Infrastruktur darum herum.*
[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)
[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)
</div>
> Hinweis: Diese Übersetzung ist ein KI-Entwurf. Eine Prüfung durch Muttersprachler ist willkommen.
---
![Zwei Agenten kollidieren; die Lease lehnt den zweiten ab](../assets/collision.gif)
*Der tatsächliche Fehlerfall, für den dieses Projekt existiert: Cursor hält den
Workspace, Claude Code fragt danach und bekommt ein **`🚫` mit Exit-Code 1**,
anstatt still dieselben Dateien zu bearbeiten. Danach liest es, wer die Lease
hält, wartet auf den Staffelstab und übernimmt mit dem echten „Erledigt /
Als Nächstes“-Status.*
<details>
<summary>Und die vollständige Feature-Tour (init → sync → handoff → drift gate)</summary>
![SyncytiumMD in Aktion](../assets/demo.gif)
*Ein einzelnes `init` legt `.syncytium/` an, `sync` erzeugt die Bridge-Dateien
jedes Tools, `handoff` übergibt den Staffelstab, und `diff --check` lässt CI in
dem Moment fehlschlagen, in dem eine generierte Datei von der Source of Truth
abweicht.*
</details>
---

## Das Problem
Du nutzt **Cursor** bei der Arbeit, **Claude Code** im Terminal, **Copilot** in
Pull Requests und drei CLI-Agenten in CI. Jeder will seine eigene
Anweisungsdatei. Also pflegst du vier Kopien derselben Regeln, sie driften
auseinander, und kein Agent weiß, was die anderen gestern gemacht haben.

## Die Idee
Behalte die Regeln **einmal** in `.syncytium/` und *transpiliere* sie in das
native Format jedes Tools.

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
Jede generierte Datei trägt einen Banner, der angibt, woher sie stammt, und
`syncytium diff --check` lässt deine CI fehlschlagen, wenn eine davon abweicht.
`syncytium clean` entfernt nur Dateien mit Banner-Tag — deine handgeschriebenen
Regeln werden niemals angefasst.

## Was es tatsächlich tut
Fünf Fähigkeiten in einer CLI. Übernimm sie nach und nach; jede funktioniert
für sich allein.

### 1. Ein kanonischer Kontext, in jedes Tool transpiliert
`.syncytium/` ist der einzige Ort, den du bearbeitest:
| Datei | Was dort liegt |
|---|---|
| `rules/*.md` | Deine Standards — Code-Stil, Sicherheit, Tests, Architektur … mit Frontmatter (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADRs: warum das Projekt so ist, wie es ist |
| `HANDOFF.md` | Der Live-Staffelstab: wer arbeitet, was erledigt ist, was als Nächstes kommt |
| `architecture.md` | Die Systemkarte, die jedes Tool zu sehen bekommt |
| `syncytium.config.json` | Aktivierte Adapter und Optionen |
`syncytium sync` schreibt die nativen Dateien jedes aktivierten Tools (in diesem
Repository sind es 26: `.mdc`-Regeln für Cursor, YAML für Cline/Roo,
`.instructions.md` für Copilot, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`,
`.windsurfrules`, …). Da `.syncytium/` einfaches Markdown in Git ist, ist eine
Regeländerung wie jeder andere Diff reviewbar, und jeder Agent liest denselben
Text.
- **Starte mit deinem Stack:** `init` legt Regeln und eine Architekturkarte für
  TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP, Ruby, .NET, Swift,
  Elixir oder ein generisches Projekt an.
- **Du hast schon Konfigurationen?** `syncytium import` migriert bestehende
  `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … rückwärts nach `.syncytium/`.
- **Ein Tool ausschließen?** `.syncytiumignore` unterstützt die volle
  gitignore-Syntax (`**`, `?`, Verzeichnismuster, `!`-Negation) sowohl für `sync`
  als auch für `diff`.
- **Nicht unterstütztes Tool?** Deklariere es in `syncytium.config.json` als
  Custom-Adapter — ohne Code (siehe [Benutzerdefinierte Adapter](#benutzerdefinierte-adapter)).

### 2. Multi-Agenten-Koordination: Staffelstab und Lease
Zwei Mechanismen beantworten die Frage „Wer arbeitet gerade, und wo hat er
aufgehört?":
- **Handoff-Staffelstab** — `syncytium handoff` erfasst Ziel, erledigte Arbeit,
  offene Aufgaben, berührte Dateien und Notizen, propagiert den Status in jede
  Bridge-Datei und hängt einen Eintrag an einen Audit-Trail mit 100 Einträgen an
  (`syncytium log`). Der nächste Agent startet mit dem echten Zustand statt zu
  raten.
- **Workspace-Lease** — `syncytium lock acquire --agent "Cursor"` nimmt eine
  zeitlich begrenzte Lease (Standard 30 Min., verlängerbar mit `heartbeat`,
  übernehmbar, sobald sie abgelaufen ist). `lock status` zeigt, wer sie hält, auf
  welchem Host/PID und wann sie abläuft. Abgelaufene Leases frieren niemals einen
  Workspace ein.
Wie strikt jeder Befehl das durchsetzt, ist präzise dokumentiert in
[Wie stark erzwingt der Lock das eigentlich?](#wie-stark-erzwingt-der-lock-das-eigentlich)
— `lock acquire` und `handoff` lehnen mit Exit-Code 1 ab, `sync` warnt
standardmäßig und lehnt mit `enforceLock: true` ab. Die Lease koordiniert
Agenten, die mitmachen; sie ist keine Sandbox.

### 3. Ein Drift-Gate, das tatsächlich fehlschlagen kann
Generierte Kopien driften in dem Moment auseinander, in dem jemand eine davon
manuell bearbeitet. `syncytium diff` zeigt echte vereinheitlichte Patches pro
Datei, und `diff --check` beendet sich mit Code 1 bei jeder Abweichung oder jedem
verwaisten Objekt — genau das macht es in CI nutzbar:

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```
`syncytium doctor` führt 11 Gesundheitsprüfungen aus (Verzeichnis, Config,
Adapter, Regeln, ADRs, Handoff, Bridge-Dateien, Lock, Git-Hook, CI-Gate, Lint)
und gibt für jedes Problem einen umsetzbaren `fix:`-Hinweis aus. `lint` und
`validate` prüfen Regel-Frontmatter, ADR-Schema und die Config, und `--fix`
repariert, was sich mechanisch beheben lässt.

### 4. Ein MCP-Server, den die Agenten selbst bedienen können
Statt dass der Mensch jeden Befehl ausführt, kann es der Agent: Der MCP-Server
stellt **24 Tools** bereit (`syncytium_get_context`, `syncytium_handoff`,
`syncytium_sync`, `syncytium_diff`, `syncytium_lock_acquire`, …). Jede Eingabe
ist zod-validiert und geschlossen, jedes Tool deklariert ehrliche
MCP-Sicherheitsannotationen, und der Server erzwingt prozessintern
Ratenbegrenzungen pro Tool. Destruktive Tools sind standardmäßig im Dry-Run, und
Löschungen werden in einen wiederherstellbaren Papierkorb archiviert.

### 5. Eine 3D-Karte des gesamten Kontexts

`syncytium graph` öffnet einen lokalen WebGL-Kosmos deines Workspaces: Regeln
nach Kategorie eingefärbt, Adapter, generierte Dateien, Handoff- und ADR-Knoten.
Klicke auf einen Knoten, um das zugrunde liegende Markdown zu lesen;
Verzeichnisziele werden zu durchsuchbaren Knoten; Adapter zeigen `USED` oder
`EMPTY` basierend auf dem tatsächlichen Festplattenzustand. Er bindet an
`127.0.0.1`, lehnt nicht-loopback `Host`-Header ab und weigert sich,
In-Root-Secrets auszuliefern.

## Warum nicht einfach AGENTS.md verwenden?
Du solltest AGENTS.md verwenden — es ist der richtige Standard für *gemeinsame
Anweisungen*, und SyncytiumMD generiert es für dich (zusammen mit jedem anderen
Format). Aber eine Standarddatei kann diese Fragen nicht beantworten:
- **Welcher Agent hat den Workspace gerade?** Wenn Cursor und Claude Code
  gleichzeitig dieselbe Datei bearbeiten, entstehen stille, teure Konflikte.
- **Was hat der letzte Agent tatsächlich abgeschlossen — und was hat er mir
  hinterlassen?**
- **Hat jemand eine generierte Kopie manuell bearbeitet und die anderen
  vergessen?**
SyncytiumMD ist die Workflow-Schicht, die diese Fragen beantwortet: ein
**Handoff-Staffelstab**, ein **Lease-basierter Lock** und ein **CI-Drift-Gate** —
alles lokal zuerst, alles in Git nachverfolgt, alles als MCP-Tools verfügbar,
damit die Agenten sie selbst bedienen können.
| Fähigkeit | Nur AGENTS.md | SyncytiumMD |
|---|---|---|
| Gemeinsame Anweisungen über Tools hinweg | ✅ (eine Datei, pro Tool wird sie neu gelesen) | ✅ (natives Format jedes Tools, aus einer Quelle) |
| Agenten-Handoff mit Audit-Trail | ❌ | ✅ |
| Lease-basierter Workspace-Lock | ❌ | ✅ |
| CI-Drift-Gate (echte vereinheitlichte Diffs, Exit 1) | ❌ | ✅ |
| MCP-Server, damit Agenten sich selbst bedienen | ❌ | ✅ (24 zod-validierte Tools) |
| Wiederherstellbares Löschen von Regeln/ADRs | ❌ | ✅ (Papierkorb + Wiederherstellung) |
| 3D-Wissensgraph des gesamten Kontexts | ❌ | ✅ |
| Reverse-Import bestehender Konfigurationen | ❌ | ✅ |

## Worin unterscheidet sich das von Rulesync, Ruler oder conforme?

Diese Tools (und ähnliche) sind hervorragende **Regel-Compiler**: eine Quelle,
viele Tool-Konfigurationen. Auch SyncytiumMD generiert Konfigurationen — aber
die Wette ist eine andere: **Das harte Multi-Agenten-Problem ist nicht das
*Formatieren* von Anweisungen, sondern das *Koordinieren* der Agenten, die sie
lesen.** Niemand sonst in diesem Bereich liefert in einer CLI einen
auditierbaren Handoff-Staffelstab, eine von Agenten verlängerbare
Workspace-Lease, einen MCP-Server, der den kanonischen Kontext selbst bedient,
und eine 3D-Ansicht des gesamten Workspace-Kontexts. Rulesync hat 66
Tool-Ziele und keine Koordination; SyncytiumMD hat 11 Adapter und die
Koordination, die die Platzhirsche auslassen. Wenn du nur Tool-Abdeckung
brauchst, nutze sie — und `syncytium import` übernimmt gerne, was sie erzeugt
haben.

## Schnellstart

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```
Erfordert **Node.js 20+**.

## Kompatibel mit

| Oberfläche | Unterstützt |
|---|---|
| **Eingebaute Adapter (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex und jedes AGENTS.md-Tool) · GEMINI.md |
| **Jedes andere Tool** | Ein [benutzerdefinierter Adapter](#benutzerdefinierte-adapter) in `syncytium.config.json` (kein Code) — z. B. Zed, Aider, Continue |
| **MCP-Clients** | Jeder stdio-MCP-Client: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Plattformen** | Windows, macOS und Linux; CI prüft Ubuntu auf Node 22 und 24 |
| **Als Bibliothek** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## Was du bekommst

| | |
|---|---|
| **11 eingebaute Adapter** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Stack-bewusste Starter** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, generic |
| **Multi-Agenten-Sicherheit** | Ein Lease-basierter Workspace-Lock mit Heartbeat, ein Handoff-Staffelstab und ein Audit-Trail mit 100 Einträgen. Der Lock blockiert `handoff` direkt und blockiert `sync`, wenn du `enforceLock: true` setzt (standardmäßig nur warnend — siehe [Durchsetzung](#wie-stark-erzwingt-der-lock-das-eigentlich)) |
| **Drift-Erkennung** | Echte vereinheitlichte Diffs, Erkennung verwaister Dateien und ein `--check`-Flag, das wirklich einen Exit-Code ungleich Null liefert |
| **Live-3D-Graph** | WebGL-Wissenskosmos, Vault-Explorer, Markdown-Dokumentenleser — gebunden an `127.0.0.1` |
| **MCP-Server** | 24 Tools mit zod-validierten Eingaben, ehrlichen Sicherheitsannotationen, eingebauten Ratenbegrenzungen und wiederherstellbaren Löschungen |
| **CI + Git-Hooks** | `syncytium ci` und `syncytium hook install` prüfen beide auf null Drift |
| **`--json` überall** | Jeder Befehl liefert maschinenlesbare Ausgabe für Agenten und CI |

## Befehle

Führe `syncytium --help` aus, um die vollständige Liste zu sehen.

### Kontext

| Befehl | Was er tut |
|---|---|
| `init [name]` | Legt `.syncytium/` an. `--template <stack>`, `--force` |
| `sync` | Generiert alle Bridge-Dateien neu. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | Automatischer Sync bei jeder Änderung. `-a/--agent` hält und erneuert auch den Lock |
| `diff` | Zeigt Drift mit echten Patches. **`--check`** beendet sich in CI mit 1, `--full` für vollständige Hunks |
| `doctor` | 11 Gesundheitsprüfungen, jeweils mit einem umsetzbaren `fix:`-Hinweis. `--strict` |
| `lint` | Validiert Regeln, Frontmatter und ADR-Schema. `--fix` repariert kebab-case und fehlende Titel |
| `validate` | Validiert `syncytium.config.json` und jede Regel gegen das Schema. `--fix` |
| `clean` | Löscht nur Dateien mit Banner-Tag. `--dry-run` |
| `export` | Ein portables Markdown-Bundle, das du überall einfügen kannst. `--html`, `--max-rule-chars` |
| `import` | Migriert bestehende `CLAUDE.md`, `.cursorrules`, … rückwärts nach `.syncytium/`. `--dry-run` |
| `adapters` | Listet jeden registrierten Adapter und seine Ziele auf |
| `status` | Projekt- + Handoff- + Lock-Zusammenfassung auf einen Blick |

### Regeln & Entscheidungen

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

### Multi-Agenten-Koordination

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

### Wie stark erzwingt der Lock das eigentlich?

Präzise formuliert, denn „er koordiniert Agenten" ist nicht dieselbe Aussage wie
„er stoppt sie":
| Befehl | Lease wird von jemand anderem gehalten |
|---|---|
| `lock acquire` | **Abgelehnt, Exit 1** (`--force` überschreibt) |
| `handoff` | **Abgelehnt, Exit 1** — du gibst frei und übergibst dann den Staffelstab |
| `sync` | Standardmäßig Warnung; **abgelehnt, Exit 1** mit `"enforceLock": true` |
| `watch` / der Rest | Warnt; die Lease ist für sie nur beratend |
`enforceLock` ist **absichtlich standardmäßig aus**. Ein abgestürzter Agent darf
niemals einen Workspace einfrieren, deshalb laufen Leases ab (Standard 30 Min.)
und abgelaufene Leases sind übernehmbar; jedes Schreiben standardmäßig hart zu
blockieren, tauscht eine Kollision nur gegen einen Deadlock, der einen Menschen
braucht. Der Lock koordiniert Agenten, die mitmachen — er ist **keine Sandbox**
und verhindert nicht, dass ein Agent, der ihn ignoriert (oder `--force`
ausführt), Dateien bearbeitet. Git und dein Review-Prozess bleiben die echte
Absicherung.

### Schutzmechanismen

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```
In GitHub Actions gibt `syncytium diff --check --format=github` anklickbare
Annotationen für jede abweichende Datei aus (der von `syncytium ci` installierte
Workflow nutzt dieses Format). Verwende `--format=json` für maschinenlesbare
Ausgabe.

### Wissensgraph

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```
![SyncytiumMD 3D-Wissensgraph](../assets/graph.png)
*Der echte `syncytium graph`-Kosmos für ein generiertes Projekt: Regelknoten nach
Kategorie eingefärbt, Adapter, generierte Dateien, Handoff- und ADR-Knoten —
klicke auf einen beliebigen Knoten, um das zugrunde liegende Markdown zu öffnen.*
Der Server bindet an `127.0.0.1` und lehnt nicht-loopback `Host`-Header ab
(Schutz vor DNS-Rebinding). Er weigert sich, `.env*`, `*.pem`, `*.key`,
`.git/**` und andere In-Root-Secrets auszuliefern.

Ein Klick auf ein Tool in der 3D-Galaxie öffnet die **tatsächlichen
Markdown-Dateien**, die es generiert: Verzeichnisziele wie `.cursor/rules/`
werden zu Verzeichnisknoten, die ihre `.mdc`-Regeln auflisten, jede Datei öffnet
sich im Dokumentenbereich und wird in 3D hervorgehoben, und Adapter sind je
nachdem, ob ihre Ziele auf der Festplatte existieren, als `USED` oder `EMPTY`
markiert.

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

Hinweise zur Härtung: Pinne die exakte Paketversion statt `@latest`, übergib
`--ignore-scripts`, wenn du über `npx` startest, behalte nur die 3–5
MCP-Konnektoren, die ein Workspace wirklich braucht, und übergib kurzlebige,
schreibgeschützte Zugangsdaten über den `env`-Block statt über
Kommandozeilenargumente.

Oder `syncytium mcp`, wenn du die CLI bereits installiert hast. Der Server stellt
24 Tools bereit, darunter `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` und mehr.
Jede Eingabe ist zod-validiert und mit `additionalProperties: false` geschlossen;
jede Eigenschaft ist dokumentiert; jedes stabile Lese-Tool deklariert ein
`outputSchema` und liefert passendes `structuredContent`.

**Eingebaute MCP-Sicherheit.** Jedes Tool gibt MCP-Annotationen
`readOnlyHint`, `destructiveHint`, `idempotentHint` und `openWorldHint` an, und
der Server erzwingt eine gleitende Ratenbegrenzung pro Tool (zum Beispiel 5
destruktive Aufrufe pro Minute). Destruktive Tools sind standardmäßig
`dryRun: true`; Löschen erfordert `dryRun: false` **und** `confirm: true`.
Regeln und ADRs werden vor dem Entfernen unter `.syncytium/memory/trash/`
archiviert, sodass `syncytium_restore` den Vorgang rückgängig machen kann.
`syncytium_doctor` ist strikt schreibgeschützt. Diese Grenzen werden
serverseitig durchgesetzt und gelten daher auch dann, wenn ein Client die
Annotationen ignoriert.

**MCP Registry.** Das Repository-Root enthält ein `server.json`-Manifest
(offizielles Format von `registry.modelcontextprotocol.io`), das das
npm-Paket, den stdio-Transport und das Startargument `mcp` beschreibt. Der
Workflow `discoverability` generiert `llms.txt` und `llms-full.txt` neu,
prüft das Manifest gegen das Paket (einschließlich `mcpName`) und
veröffentlicht es mit GitHub OIDC – ohne gespeichertes Secret und ohne
manuellen Schritt. Ein Unit-Test pinnt die Manifest-Version an `package.json`,
damit die Registry niemals veraltete Metadaten ausliefert.

## `.syncytiumignore`

Schließt generierte Ziele sowohl von `sync` als auch von `diff` aus. Volle
gitignore-Syntax, einschließlich `**`, `?`, reinen Verzeichnismustern und
`!`-Negation:

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## Benutzerdefinierte Adapter

Deklariere jedes Tool in `syncytium.config.json` — kein Code nötig:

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

## Verwendung als Bibliothek

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**Verhindert der Lock, dass ein anderer Agent meine Dateien bearbeitet?**
Nein, und das ist beabsichtigt. Er koordiniert Agenten, die mitmachen:
`lock acquire` und `handoff` lehnen ab, solange jemand anderes die Lease hält,
`sync` kann mit `enforceLock: true` zum Ablehnen gebracht werden, und ein Agent,
der die Lease ignoriert (oder `--force` ausführt), wird nicht physisch blockiert.
Der ehrliche Geltungsbereich steht in
[Wie stark erzwingt der Lock das eigentlich?](#wie-stark-erzwingt-der-lock-das-eigentlich).

**Sendet SyncytiumMD meinen Code irgendwohin?**
Nein. Es gibt keine Telemetrie und keinen Cloud-Dienst; der Kontext liegt in
deinem Repository und der UI-Server bindet an `127.0.0.1`. Netzwerkzugriff gibt
es nur bei der einmaligen npm-Installation (und beim Laden von Three.js aus
einem CDN durch den Browser für den 3D-Graphen).

**Ich habe bereits `CLAUDE.md` / `.cursorrules`. Muss ich von vorne anfangen?**
Nein. `syncytium import` migriert sie rückwärts nach `.syncytium/`, danach
schreibt `sync` sie in jedem Format zurück.

**Kann ich es mit einem Tool verwenden, das nicht unterstützt wird?**
Ja. Füge einen benutzerdefinierten Adapter in `syncytium.config.json` hinzu
(id, Zieldatei, optionaler Header), und er wird wie die eingebauten generiert.

**Ist das nur AGENTS.md mit Extra-Schritten?**
AGENTS.md ist eines der Outputs. Das Extra ist der Workflow drumherum:
Handoff-Staffelstab, Workspace-Lease, Drift-Gate, MCP-Server und Graph.

**Funktioniert es offline?**
Ja, sobald es installiert ist.

## Entwicklung

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Farben.** Die Terminalausgabe verwendet `picocolors` und berücksichtigt die
Standard-Umgebungsvariablen [`NO_COLOR`](https://no-color.org/) und
`FORCE_COLOR`: Setze `NO_COLOR=1` in CI oder Skripten, um alle
ANSI-Farbsequenzen zu entfernen, oder `FORCE_COLOR=1` (bei nicht gesetztem
`NO_COLOR`), um farbige Ausgabe beim Piping zu erzwingen.

Demo-Assets sind reproduzierbar und zeichnen die **echte** CLI auf — nichts wird
gemockt:

- `npm run demo` — die Feature-Tour (init → sync → handoff → drift gate) und der
  Live-3D-Graph
- `npm run demo:collision` — die Zwei-Agenten-Kollision oben in diesem README

Beide prüfen den Exit-Code jedes Schritts, sodass eine Regression bei der Lease
oder beim Drift-Gate die Aufnahme fehlschlagen lässt, statt still ein schöner
aussehendes GIF zu erzeugen.
Benötigt ffmpeg + ein lokales Chromium; siehe den Header-Kommentar in jedem
Skript.

Siehe [CONTRIBUTING.md](../../CONTRIBUTING.md) und
[`.syncytium/architecture.md`](../../.syncytium/architecture.md).

## Geschichte

Dieses Projekt entstand bei der Arbeit an einer YouTube-Music-App, ohne Budget.
Der Wechsel zwischen verschiedenen KI-Tools in einem Single-Author-Setup mit
wenigen Ressourcen machte es untragbar, dieselben Regeln in jedes Tool zu
kopieren. Die `memory.md`-Idee eines Freundes wurde zu einer einzigen
gemeinsamen Gedächtnisschicht: Regeln einmal in `.syncytium/` behalten und in
das jeweilige Format jedes Tools transpilieren.

SyncytiumMD ist aus diesem Bedarf gewachsen: eine Quelle, ein Handoff-Staffelstab
und ein Lock für Multi-Agenten-Koordination, und `diff --check`, um CI bei
Drift zu stoppen.

## ⭐ Wenn dir das eine Kollision erspart

Wenn SyncytiumMD dir einen stillen Konflikt zwischen zwei Agenten erspart — oder
eine Stunde Copy-Paste derselben Regeln zwischen Tools — hilft ein Stern dabei,
dass andere Entwickler es finden. Ideen, Bugs und Adapter-Wünsche sind willkommen
in [Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) und
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions).

## Lizenz

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
