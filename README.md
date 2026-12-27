<div align="center">

# 🧬 SyncytiumMD

**One context. Every AI coding tool. Coordinated agents. Zero drift.**

*AGENTS.md is the instruction standard. SyncytiumMD is the workflow
infrastructure around it.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](./README.md) · [简体中文](./docs/readmes/README.zh.md) · [Türkçe](./docs/readmes/README.tr.md) · [Español](./docs/readmes/README.es.md) · [日本語](./docs/readmes/README.ja.md) · [한국어](./docs/readmes/README.ko.md) · [हिन्दी](./docs/readmes/README.hi.md) · [Deutsch](./docs/readmes/README.de.md) · [Français](./docs/readmes/README.fr.md) · [Português](./docs/readmes/README.pt.md) · [Русский](./docs/readmes/README.ru.md)

</div>

---

![Two agents collide; the lease refuses the second one](./docs/assets/collision.gif)

*The actual failure mode this exists for: Cursor holds the workspace, Claude
Code asks for it and gets a **`🚫` with exit 1** instead of silently editing the
same files. It then reads who holds the lease, waits for the baton, and takes
over with the real "done / next" state.*

<details>
<summary>And the full feature tour (init → sync → handoff → drift gate)</summary>

![SyncytiumMD in action](./docs/assets/demo.gif)

*One `init` scaffolds `.syncytium/`, `sync` generates every tool's bridge files,
`handoff` passes the baton, and `diff --check` fails CI the moment a generated
file drifts from the source of truth.*

</details>

---

## The problem

You use **Cursor** at work, **Claude Code** in the terminal, **Copilot** in
pull requests, and three CLI agents on CI. Each one wants its own instruction
file. So you maintain four copies of the same rules, they drift, and no agent
knows what the others did yesterday.

## The idea

Keep the rules **once**, in `.syncytium/`, and *transpile* them into every
tool's native format.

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

Every generated file carries a banner saying where it came from, and
`syncytium diff --check` fails your CI if any of them drift. `syncytium clean`
removes only banner-tagged files — your hand-written rules are never touched.

## What it actually does

Five capabilities in one CLI. Adopt them one at a time; each one works alone.

### 1. One canonical context, transpiled into every tool

`.syncytium/` is the only place you edit:

| File | What lives there |
|---|---|
| `rules/*.md` | Your standards — code style, security, testing, architecture… with frontmatter (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADRs: why the project is the way it is |
| `HANDOFF.md` | The live baton: who is working, what is done, what is next |
| `architecture.md` | The system map every tool gets to see |
| `syncytium.config.json` | Enabled adapters and options |

`syncytium sync` writes each enabled tool's native files (26 of them in this
repository: `.mdc` rules for Cursor, YAML for Cline/Roo, `.instructions.md` for
Copilot, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.windsurfrules`, …). Because
`.syncytium/` is plain Markdown in git, a rule change is reviewable like any
other diff, and every agent reads the same text.

- **Start from your stack:** `init` seeds rules and an architecture map for
  TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP, Ruby, .NET, Swift,
  Elixir or a generic project.
- **Already have configs?** `syncytium import` reverse-migrates existing
  `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … into `.syncytium/`.
- **Need to exclude a tool?** `.syncytiumignore` supports full gitignore syntax
  (`**`, `?`, directory patterns, `!` negation) for both `sync` and `diff`.
- **Unsupported tool?** Declare it in `syncytium.config.json` as a custom adapter
  — no code required (see [Custom adapters](#custom-adapters)).

### 2. Multi-agent coordination: the baton and the lease

Two mechanisms answer "who is working right now, and where did they leave it":

- **Handoff baton** — `syncytium handoff` records the goal, completed work,
  pending tasks, touched files and notes, propagates the state into every bridge
  file, and appends to a 100-entry audit trail (`syncytium log`). The next agent
  starts from real state instead of guessing.
- **Workspace lease** — `syncytium lock acquire --agent "Cursor"` takes a
  time-limited lease (30 min default, renewable with `heartbeat`, stealable once
  expired). `lock status` shows who holds it, on which host/PID, and when it
  expires. Expired leases never freeze a workspace.

How strongly each command enforces it is documented precisely in
[How much does the lock actually enforce?](#how-much-does-the-lock-actually-enforce)
— `lock acquire` and `handoff` refuse with exit 1, `sync` warns by default and
refuses with `enforceLock: true`. The lease coordinates agents that opt in; it
is not a sandbox.

### 3. A drift gate that can actually fail

Generated copies drift the moment someone hand-edits one of them.
`syncytium diff` shows real unified patches per file, and `diff --check` exits 1
on any drift or orphan, which is what makes it usable in CI:

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

`syncytium doctor` runs 11 health checks (directory, config, adapters, rules,
ADRs, handoff, bridge files, lock, git hook, CI gate, lint) and prints an
actionable `fix:` hint for every problem. `lint` and `validate` check rule
frontmatter, ADR schema and the config, and `--fix` heals what is mechanically
fixable.

### 4. An MCP server the agents can operate themselves

Instead of the human running every command, the agent can: the MCP server
exposes **24 tools** (`syncytium_get_context`, `syncytium_handoff`,
`syncytium_sync`, `syncytium_diff`, `syncytium_lock_acquire`, …). Every input is
zod-validated and closed, every tool declares honest MCP safety annotations, and
the server enforces per-tool rate limits in-process. Destructive tools are
dry-run by default and deletions are archived to a trash you can restore from.

### 5. A 3D map of the whole context

`syncytium graph` opens a local WebGL cosmos of your workspace: rules colored
by category, adapters, generated files, handoff and ADR nodes. Click a node to
read the underlying Markdown; directory targets become browsable nodes; adapters
show `USED` or `EMPTY` from real disk state. It binds to `127.0.0.1`, rejects
non-loopback `Host` headers, and refuses to serve in-root secrets.

## Why not just use AGENTS.md?

You should use AGENTS.md — it is the right standard for *shared instructions*,
and SyncytiumMD generates it for you (alongside every other format). But a
standard file cannot answer these questions:

- **Which agent has the workspace right now?** Cursor and Claude Code editing
  the same file at the same time produce silent, expensive conflicts.
- **What did the last agent actually finish — and what did it leave for me?**
- **Did someone hand-edit one generated copy and forget the others?**

SyncytiumMD is the workflow layer that answers them: a **handoff baton**, a
**lease-based lock**, and a **CI drift gate** — all local-first, all git-tracked,
all exposed as MCP tools so the agents can operate them themselves.

| Capability | AGENTS.md alone | SyncytiumMD |
|---|---|---|
| Shared instructions across tools | ✅ (one file, per-tool agents re-read it) | ✅ (every tool's native format, from one source) |
| Agent handoff with audit trail | ❌ | ✅ |
| Lease-based workspace lock | ❌ | ✅ |
| CI drift gate (real unified diffs, exit 1) | ❌ | ✅ |
| MCP server so agents self-serve | ❌ | ✅ (24 zod-validated tools) |
| Recoverable deletion of rules/ADRs | ❌ | ✅ (trash + restore) |
| 3D knowledge graph of the whole context | ❌ | ✅ |
| Reverse-import existing configs | ❌ | ✅ |

## How is this different from Rulesync, Ruler or conforme?

Those tools (and peers like them) are excellent **rules compilers**: one source,
many tool configs. SyncytiumMD generates configs too — but the bet is different:
**the hard multi-agent problem is not *formatting* instructions, it is
*coordinating the agents that read them*.** Nobody else in this space ships an
audited handoff baton, an agent-renewable workspace lease, an MCP server that
operates the canonical context itself, and a 3D view of the whole workspace
context in one CLI. Rulesync has 66 tool targets and no coordination; SyncytiumMD
has 11 adapters and the coordination the incumbents skip. If tool coverage is all
you need, use them — and `syncytium import` will happily absorb what they
generated.

## Quick start

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

Requires **Node.js 20+**.

## Works with

| Surface | Supported |
|---|---|
| **Built-in adapters (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex and any AGENTS.md tool) · GEMINI.md |
| **Any other tool** | A [custom adapter](#custom-adapters) in `syncytium.config.json` (no code) — e.g. Zed, Aider, Continue |
| **MCP clients** | Any stdio MCP client: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Platforms** | Windows, macOS and Linux; CI verifies Ubuntu on Node 22 and 24 |
| **As a library** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## What you get

| | |
|---|---|
| **11 built-in adapters** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Stack-aware starters** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, generic |
| **Multi-agent safety** | A lease-based workspace lock with heartbeat, a handoff baton, and a 100-entry audit trail. The lock blocks `handoff` outright and blocks `sync` when you set `enforceLock: true` (advisory warning by default — see [Enforcement](#how-much-does-the-lock-actually-enforce)) |
| **Drift detection** | Real unified diffs, orphan detection, and a `--check` flag that actually exits non-zero |
| **Live 3D graph** | WebGL knowledge cosmos, vault explorer, Markdown document reader — bound to `127.0.0.1` |
| **MCP server** | 24 tools with zod-validated inputs, honest safety annotations, built-in rate limits, and recoverable deletions |
| **CI + git hooks** | `syncytium ci` and `syncytium hook install` both gate on zero drift |
| **`--json` everywhere** | Every command emits machine-readable output for agents and CI |

## Commands

Run `syncytium --help` for the full list.

### Context

| Command | What it does |
|---|---|
| `init [name]` | Scaffold `.syncytium/`. `--template <stack>`, `--force` |
| `sync` | Regenerate all bridge files. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | Auto-sync on every change. `-a/--agent` also holds and renews the lock |
| `diff` | Show drift with real patches. **`--check`** exits 1 in CI, `--full` for complete hunks |
| `doctor` | 11 health checks, each with an actionable `fix:` hint. `--strict` |
| `lint` | Validate rules, frontmatter and ADR schema. `--fix` heals kebab-case and missing titles |
| `validate` | Validate `syncytium.config.json` and every rule against the schema. `--fix` |
| `clean` | Delete only banner-tagged files. `--dry-run` |
| `export` | One portable Markdown bundle you can paste anywhere. `--html`, `--max-rule-chars` |
| `import` | Reverse-migrate existing `CLAUDE.md`, `.cursorrules`, … into `.syncytium/`. `--dry-run` |
| `adapters` | List every registered adapter and its targets |
| `status` | One-screen project + handoff + lock summary |

### Rules & decisions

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

### Multi-agent coordination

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

### How much does the lock actually enforce?

Precisely, because "it coordinates agents" is not the same claim as "it stops
them":

| Command | Lease held by someone else |
|---|---|
| `lock acquire` | **Refused, exit 1** (`--force` overrides) |
| `handoff` | **Refused, exit 1** — you release, then pass the baton |
| `sync` | Warns by default; **refused, exit 1** with `"enforceLock": true` |
| `watch` / the rest | Warns; the lease is advisory for them |

`enforceLock` is **off by default on purpose**. A crashed agent must never
freeze a workspace, so leases expire (default 30 min) and expired leases are
stealable; hard-blocking every write by default trades one collision for a
deadlock that needs a human. The lock coordinates agents that opt in — it is
**not a sandbox** and does not prevent an agent that ignores it (or runs `--force`)
from editing files. Git and your review process remain the real backstop.

### Guards

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

In GitHub Actions, `syncytium diff --check --format=github` emits clickable
annotations on each drifted file (the workflow installed by `syncytium ci` uses
this format). Use `--format=json` for machine-readable output.

### Knowledge graph

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3D knowledge graph](./docs/assets/graph.png)

*The real `syncytium graph` cosmos for a generated project: rule nodes colored
by category, adapters, generated files, handoff and ADR nodes — click any node
to open the underlying Markdown.*

The server binds to `127.0.0.1` and rejects non-loopback `Host` headers
(DNS-rebinding guard). It refuses to serve `.env*`, `*.pem`, `*.key`, `.git/**`
and other in-root secrets.

Clicking a tool in the 3D galaxy opens the **actual Markdown files** it
generates: directory targets such as `.cursor/rules/` become directory nodes
that list their `.mdc` rules, each file opens in the document panel and is
highlighted in 3D, and adapters are marked `USED` or `EMPTY` depending on
whether their targets exist on disk.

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

Hardening notes: pin the exact package version instead of `@latest`, pass
`--ignore-scripts` when launching through `npx`, keep only the 3-5 MCP
connectors a workspace actually needs, and pass any short-lived, read-only
credential through the `env` block rather than command arguments.

Or `syncytium mcp` if you already have the CLI installed. The server exposes
24 tools, including `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` and more.
Every input is zod-validated and closed with `additionalProperties: false`;
every property is documented; every stable read tool declares an `outputSchema`
and returns matching `structuredContent`.

**Built-in MCP safety.** Every tool advertises MCP `readOnlyHint`,
`destructiveHint`, `idempotentHint` and `openWorldHint` annotations, and the
server enforces a per-tool sliding-window rate limit (for example 5 destructive
calls per minute). Destructive tools default to `dryRun: true`; deleting needs
`dryRun: false` **and** `confirm: true`. Rules and ADRs are archived under
`.syncytium/memory/trash/` before removal, so `syncytium_restore` can undo the
operation. `syncytium_doctor` is strictly read-only. These limits are enforced
server-side, so they hold even when a client ignores the annotations.

**MCP Registry.** The repository root carries a `server.json` manifest (official
`registry.modelcontextprotocol.io` format) describing the npm package, the
stdio transport and the `mcp` launch argument. The
`discoverability` workflow regenerates `llms.txt` and `llms-full.txt`, verifies
the manifest against the package (including `mcpName`), and publishes it with
GitHub OIDC - no stored secret and no manual step. A unit test pins the manifest
version to `package.json` so the registry never advertises stale metadata.

## `.syncytiumignore`

Excludes generated targets from both `sync` and `diff`. Full gitignore syntax,
including `**`, `?`, directory-only patterns and `!` negation:

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## Custom adapters

Declare any tool in `syncytium.config.json` — no code required:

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

## Library usage

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**Does the lock stop another agent from editing my files?**
No, and that is deliberate. It coordinates agents that opt in: `lock acquire`
and `handoff` refuse while someone else holds the lease, `sync` can be made to
refuse with `enforceLock: true`, and an agent that ignores the lease (or runs
`--force`) is not physically blocked. The honest scope is in
[How much does the lock actually enforce?](#how-much-does-the-lock-actually-enforce).

**Does SyncytiumMD send my code anywhere?**
No. There is no telemetry and no cloud service; the context lives in your
repository and the UI server binds to `127.0.0.1`. Network access is only the
one-time npm install (and the browser loading Three.js from a CDN for the 3D
graph).

**I already have `CLAUDE.md` / `.cursorrules`. Do I have to start over?**
No. `syncytium import` reverse-migrates them into `.syncytium/`, then `sync`
writes them back in every format.

**Can I use it with a tool it does not support?**
Yes. Add a custom adapter to `syncytium.config.json` (id, target file, optional
header) and it is generated like the built-ins.

**Is this just AGENTS.md with extra steps?**
AGENTS.md is one of the outputs. The extra is the workflow around it: handoff
baton, workspace lease, drift gate, MCP server and graph.

**Does it work offline?**
Yes, once installed.

## Development

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Colors.** Terminal output uses `picocolors` and honors the standard [`NO_COLOR`](https://no-color.org/) and `FORCE_COLOR` environment variables: set `NO_COLOR=1` in CI or scripts to strip all ANSI color sequences, or `FORCE_COLOR=1` (with `NO_COLOR` unset) to force colored output when piping.

Demo assets are reproducible and record the **real** CLI — nothing is mocked:

- `npm run demo` — the feature tour (init → sync → handoff → drift gate) and the
  live 3D graph
- `npm run demo:collision` — the two-agent collision on the top of this README

Both assert every step's exit code, so a regression in the lease or the drift
gate fails the recording instead of quietly producing a nicer-looking GIF.
Needs ffmpeg + a local Chromium; see the header comment in each script.

See [CONTRIBUTING.md](./CONTRIBUTING.md) and
[`.syncytium/architecture.md`](./.syncytium/architecture.md).

## Story

This project was born while working on a YouTube Music app, with zero budget.
Switching between different AI tools on a single-author, low-resource setup made
copying the same rules into each tool unsustainable. A friend's `memory.md` idea
turned into a single shared memory layer: keep the rules once in `.syncytium/`
and transpile them into each tool's own format.

SyncytiumMD grew from that need: one source, a handoff baton and lock for
multi-agent coordination, and `diff --check` to stop CI on drift.

## ⭐ If this saves you one collision

If SyncytiumMD saves you a silent conflict between two agents — or an hour of
copy-pasting the same rules between tools — a star helps other developers find
it. Ideas, bugs and adapter requests are welcome in
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) and
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions).

## License

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
