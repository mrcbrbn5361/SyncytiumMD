# Awesome-list & directory submissions — verified targets (2026-11-15)

Every star count and submission rule below was pulled live from the GitHub API
today. One list per PR. Track everything in the table at the bottom.

## Verified targets

| # | Target | Stars | Submission path | Fit | Status |
|---|---|---|---|---|---|
| 1 | punkpeye/awesome-mcp-servers | 97,727 | PR (agent-authored PRs explicitly fast-tracked) | strong — 23-tool stdio MCP server | ⏳ **OPEN, owner decision requested** — PR [#14698](https://github.com/punkpeye/awesome-mcp-servers/pull/14698). Verified 2026-11-17: the Glama "rated B" badge is a **maintainer-claimed maintenance** grade, not an evaluated quality score; Glama reports `quality = not graded` and says **"This server cannot be deployed"**, so for a local stdio server the quality score will never arrive. Badge removed (`be31edd`) so the entry no longer implies a quality rating. Remaining bind: badge present → owner's Glama API check contradicts it; badge absent → glama-check bot re-adds `missing-glama`. Owner asked to pick a resolution. |
| 2 | hesreallyhim/awesome-claude-code | 58,054 | issue form ONLY (PRs closed unread); needs a qualifying issue first | strong | ❌ **CLOSED TO OUTSIDERS 2026-11-15** — issue creation returns `Interactions restricted to collaborators only`; form is unusable, the list no longer accepts external submissions. Do not retry. |
| 3 | yzfly/Awesome-MCP-ZH | 7,835 | PR, Chinese-language list | strong (CN discoverability) | ✅ **SUBMITTED 2026-11-15** — PR [#1069](https://github.com/yzfly/Awesome-MCP-ZH/pull/1069) (Chinese entry, 开发与代码执行 table, format-compliant). OPEN + MERGEABLE |
| 4 | wong2/awesome-mcp-servers | 4,409 | ~~PR~~ — README says NO PRs; submit at https://mcpservers.org/submit instead | strong | ☐ **manual web form** — cannot be automated |
| 5 | bradAGI/awesome-cli-coding-agents | 1,482 | PR | strong (active Nov 2026) | ✅ **SUBMITTED 2026-11-15** — PR [#660](https://github.com/bradAGI/awesome-cli-coding-agents/pull/660) (Agent infrastructure, star-ordered position). OPEN + MERGEABLE |
| 6 | e2b-dev/awesome-ai-agents | 30,941 | PR | medium — agent-infra, verify section fit before opening | ☐ research |
| 7 | PatrickJS/awesome-cursorrules | 41,159 | PR of Cursor RULE FILES only; list stale since May 2026 | weak — skip unless contributing a rules file | ☐ skip/optional |
| 8 | MCP client directories: Smithery, Glama, mcp.so, cursor.directory | — | each has a free add-listing flow; official registry already lists `io.github.mrcbrbn5361/syncytiummd` (active, verified) | strong | ☐ **manual web forms** — Glama is already listed but **cannot deploy a local stdio server**, so it will not produce a quality score; do NOT treat a Glama evaluation as a dependency for anything (it was, wrongly, the premise behind the #14698 badge) |

## Ready entry text (one line — adapt format per list)

```markdown
- [SyncytiumMD](https://github.com/mrcbrbn5361/SyncytiumMD) - One canonical
  `.syncytium/` context transpiled to 10+ AI-tool formats, with agent handoff
  baton, lease-based workspace lock, CI drift gate, and a 23-tool MCP server.
  (MIT, Node 22.18+, `npx syncytium sync`)
```

## Ready PR body (lists that take PRs)

> **Why it fits:** this list collects tools that MCP clients can install;
> SyncytiumMD is published on npm with provenance, listed in the official MCP
> Registry (`io.github.mrcbrbn5361/syncytiummd`, verified active), and its
> server advertises honest read/destructive annotations with in-process rate
> limits. Maintained, MIT, 129 tests, CI on every push.
>
> Server: `npx --ignore-scripts -y -p syncytium-md@0.3.1 syncytium-mcp`
> Docs: README + `llms.txt`. Author is responsive to issues.

For awesome-claude-code: open the submission issue via their form first; never
PR against their no-PR policy (instant close, reputation cost).

## Rules of engagement

- Follow each CONTRIBUTING (alphabetical order, section choice, line format).
- One list per PR, no batch PRs, no cross-linking my own PRs.
- Descriptions stay factual — no "world's best", no emoji spam.
- Never claim "featured in X" before it is merged.

## Submission tracker

| target | date opened | PR/issue # | state | stars gained after |
|---|---|---|---|---|
| (fill as submitted) | | | | |
