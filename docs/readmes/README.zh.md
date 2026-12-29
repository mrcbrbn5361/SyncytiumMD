<div align="center">

# 🧬 SyncytiumMD

**一套上下文。适配每一种 AI 编程工具。协调多个 Agent。零漂移。**

*AGENTS.md 是指令标准。SyncytiumMD 是围绕它的工作流基础设施。*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> 说明：此翻译为 AI 起草版本，欢迎母语使用者审阅与修正。

</div>

---

![两个 Agent 发生冲突；租约拒绝了第二个 Agent](../assets/collision.gif)

*这正是它要解决的真实故障模式：Cursor 持有工作区时，Claude
Code 请求获取工作区，却得到 **`🚫` 和 exit 1**，而不是默默地编辑
同一批文件。随后它会查看租约由谁持有，等待接力棒，带着真实的“已完成 / 下一步”状态接管工作。*

<details>
<summary>以及完整功能演示（init → sync → handoff → drift gate）</summary>

![SyncytiumMD 实际运行](../assets/demo.gif)

*一次 `init` 搭建 `.syncytium/`，`sync` 生成每个工具的桥接文件，
`handoff` 传递接力棒，而一旦生成文件与事实来源发生漂移，`diff --check` 就会让 CI 失败。*

</details>

---

## 问题所在

你在工作中使用 **Cursor**，在终端里使用 **Claude Code**，在 Pull Request 中使用 **Copilot**，
还在 CI 上跑着三个 CLI Agent。每个工具都想要自己的指令文件。于是你维护着四份相同规则的副本，
它们逐渐漂移，而且没有任何一个 Agent 知道其他 Agent 昨天做了什么。

## 核心思路

把规则只保留**一份**，放在 `.syncytium/` 中，然后把它们*转译*成每个工具的原生格式。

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

每个生成的文件都会带有说明来源的横幅（banner），如果其中任何文件发生漂移，
`syncytium diff --check` 会让你的 CI 失败。`syncytium clean`
只会删除带横幅标记的文件——你手写的规则永远不会被触碰。

## 它到底做什么

一个 CLI 提供五项能力。你可以逐个采用；每一项都能独立工作。

### 1. 一套规范上下文，转译到每个工具

`.syncytium/` 是你唯一需要编辑的地方：

| 文件 | 其中的内容 |
|---|---|
| `rules/*.md` | 你的标准——代码风格、安全、测试、架构……带有 frontmatter（`id`、`title`、`globs`、`alwaysApply`、`tags`） |
| `memory/decisions.md` | ADR：项目为何如此设计 |
| `HANDOFF.md` | 实时接力棒：谁在工作、已完成什么、下一步是什么 |
| `architecture.md` | 每个工具都能看到的系统地图 |
| `syncytium.config.json` | 启用的适配器和选项 |

`syncytium sync` 会写出每个已启用工具的原生文件（在本仓库中共 26 个：
Cursor 的 `.mdc` 规则、Cline/Roo 的 YAML、Copilot 的 `.instructions.md`、
`CLAUDE.md`、`AGENTS.md`、`GEMINI.md`、`.windsurfrules`……）。因为
`.syncytium/` 是 git 中的纯 Markdown，规则变更可以像任何其他 diff 一样被审查，而且每个 Agent 读取的都是同一份文本。

- **从你的技术栈开始：** `init` 会为 TypeScript、JavaScript、Python、Go、Rust、Java、Kotlin、PHP、Ruby、.NET、Swift、Elixir 或通用项目生成规则和架构图。
- **已经有配置了？** `syncytium import` 可以将现有的 `CLAUDE.md`、`.cursorrules`、`GEMINI.md`……反向迁移到 `.syncytium/`。
- **需要排除某个工具？** `.syncytiumignore` 支持完整的 gitignore 语法（`**`、`?`、目录模式、`!` 取反），同时适用于 `sync` 和 `diff`。
- **不支持的工具？** 在 `syncytium.config.json` 中将其声明为自定义适配器——无需写代码（参见[自定义适配器](#自定义适配器)）。

### 2. 多 Agent 协调：接力棒与租约

两种机制回答了“现在是谁在工作，他们把工作留在了哪里”：

- **交接接力棒** — `syncytium handoff` 记录目标、已完成的工作、
  待办任务、触及的文件和备注，将状态传播到每个桥接文件，
  并追加到包含 100 条记录的审计日志（`syncytium log`）。下一个 Agent
  从真实状态开始，而不是靠猜测。
- **工作区租约** — `syncytium lock acquire --agent "Cursor"` 获取一个
  有时限的租约（默认 30 分钟，可通过 `heartbeat` 续期，过期后可被接管）。`lock status` 显示谁持有租约、所在主机/PID，以及何时
  过期。过期的租约永远不会冻结工作区。

每个命令对租约的强制程度在
[锁到底强制执行到什么程度？](#锁到底强制执行到什么程度)
中有精确说明——`lock acquire` 和 `handoff` 会以 exit 1 拒绝，`sync` 默认只警告，并在
`enforceLock: true` 时拒绝。租约协调的是选择加入的 Agent；它
不是沙箱。

### 3. 一个真正能失败的漂移门禁

一旦有人手动编辑了某个生成副本，生成的副本就会发生漂移。
`syncytium diff` 会按文件显示真实的统一补丁（unified patches），而 `diff --check` 会在出现任何漂移或孤儿文件时以退出码 1 结束，这正是它能用于 CI 的原因：

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

`syncytium doctor` 运行 11 项健康检查（目录、配置、适配器、规则、
ADR、交接、桥接文件、锁、git hook、CI 门禁、lint），并为每个
问题打印可执行的 `fix:` 提示。`lint` 和 `validate` 检查规则
frontmatter、ADR schema 和配置，而 `--fix` 会修复可机械修复的问题。

### 4. Agent 可以自行操作的 MCP 服务器

不必由人类运行每个命令，Agent 也可以：MCP 服务器
暴露 **24 个工具**（`syncytium_get_context`、`syncytium_handoff`、
`syncytium_sync`、`syncytium_diff`、`syncytium_lock_acquire`……）。每个输入都
经过 zod 验证并封闭，每个工具都声明了真实的 MCP 安全注解，服务器还在
进程内强制执行按工具维度的速率限制。破坏性工具默认
dry-run，删除操作会归档到可恢复的回收站。

### 5. 整个上下文的 3D 地图

`syncytium graph` 会打开一个本地 WebGL 宇宙视图，展示你的工作区：按类别着色的规则
节点、适配器、生成文件、交接和 ADR 节点。点击节点即可
阅读底层 Markdown；目录目标会变成可浏览的节点；适配器会
根据真实磁盘状态显示 `USED` 或 `EMPTY`。它绑定到 `127.0.0.1`，拒绝
非回环 `Host` 头，并拒绝提供根目录内的密钥文件。

## 为什么不直接用 AGENTS.md？

你应该使用 AGENTS.md——它是*共享指令*的正确标准，
SyncytiumMD 也会为你生成它（以及其他所有格式）。但一个
标准文件无法回答这些问题：

- **现在是哪个 Agent 持有工作区？** Cursor 和 Claude Code 同时编辑
  同一个文件会产生隐蔽且代价高昂的冲突。
- **上一个 Agent 实际完成了什么——又给我留下了什么？**
- **有人手改了某个生成副本却忘了其他副本吗？**

SyncytiumMD 是回答这些问题的工作流层：**交接接力棒**、**基于租约的锁**和 **CI 漂移门禁**——全部本地优先、全部由 git 跟踪、
全部作为 MCP 工具暴露，让 Agent 可以自行操作。

| 能力 | 仅 AGENTS.md | SyncytiumMD |
|---|---|---|
| 跨工具共享指令 | ✅（一个文件，各工具的 Agent 重新读取它） | ✅（从同一来源生成每个工具的原生格式） |
| 带审计日志的 Agent 交接 | ❌ | ✅ |
| 基于租约的工作区锁 | ❌ | ✅ |
| CI 漂移门禁（真实统一补丁，exit 1） | ❌ | ✅ |
| 让 Agent 自助使用的 MCP 服务器 | ❌ | ✅（24 个经过 zod 验证的工具） |
| 可恢复的规则/ADR 删除 | ❌ | ✅（回收站 + 恢复） |
| 整个上下文的 3D 知识图谱 | ❌ | ✅ |
| 反向导入现有配置 | ❌ | ✅ |

## 这和 Rulesync、Ruler 或 conforme 有什么不同？

这些工具（以及同类工具）都是优秀的**规则编译器**：一个来源，
生成多种工具配置。SyncytiumMD 也能生成配置——但押注点不同：
**多 Agent 的难题不是*格式化*指令，而是
*协调读取它们的 Agent*。** 在这个领域，没有其他工具在一个 CLI 中同时提供带审计的交接接力棒、可由 Agent 续期的工作区租约、可直接操作规范上下文本身的 MCP 服务器，以及整个工作区
上下文的 3D 视图。Rulesync 有 66 个工具目标但没有协调能力；SyncytiumMD
有 11 个适配器，以及现有工具所缺少的协调能力。如果你只需要工具覆盖面，
就用它们——`syncytium import` 也很乐意吸收它们
生成的内容。

换句话说，这些工具解决的是“把同一套规则写成不同格式”的问题；
SyncytiumMD 解决的是“让读取这些规则的多个 Agent 真正协同工作”的问题。
两者并不互斥：如果你已经在用规则编译器，SyncytiumMD 可以把它们产出的配置导入进来，
并在此基础上补上协调、漂移门禁和 MCP 自操作能力。

## 快速开始

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

需要 **Node.js 20+**。

## 适用范围

| 范围 | 支持情况 |
|---|---|
| **内置适配器（11 个）** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md（Codex 及任何 AGENTS.md 工具）· GEMINI.md |
| **任何其他工具** | 在 `syncytium.config.json` 中配置[自定义适配器](#自定义适配器)（无需代码）——例如 Zed、Aider、Continue |
| **MCP 客户端** | 任何 stdio MCP 客户端：Claude Code、Cursor、VS Code Copilot、Cline、OpenCode、Windsurf…… |
| **平台** | Windows、macOS 和 Linux；CI 在 Node 22 和 24 上验证 Ubuntu |
| **作为库使用** | TypeScript / JavaScript（ESM）：`import { SyncytiumEngine } from 'syncytium-md'` |

## 你将获得

| | |
|---|---|
| **11 个内置适配器** | Cursor、Claude Code、GitHub Copilot、Cline/Roo、Antigravity、Windsurf、Trae、OpenCode、Amazon Kiro、**AGENTS.md**、**GEMINI.md** |
| **面向技术栈的起始模板** | TypeScript、JavaScript、Python、Go、**Rust**、Java、Kotlin、PHP、Ruby、.NET、Swift、Elixir、通用 |
| **多 Agent 安全机制** | 基于租约的工作区锁（支持心跳）、交接接力棒，以及 100 条记录的审计日志。锁会直接阻止 `handoff`，并在设置 `enforceLock: true` 时阻止 `sync`（默认仅为建议性警告——参见[强制执行](#锁到底强制执行到什么程度)） |
| **漂移检测** | 真实的统一补丁、孤儿文件检测，以及真正会返回非零退出码的 `--check` 标志 |
| **实时 3D 图谱** | WebGL 知识宇宙、文档库浏览器、Markdown 文档阅读器——绑定到 `127.0.0.1` |
| **MCP 服务器** | 24 个工具，具备 zod 验证输入、真实的安全注解、内置速率限制和可恢复删除 |
| **CI + git hooks** | `syncytium ci` 和 `syncytium hook install` 都以零漂移作为门禁 |
| **全局 `--json`** | 每个命令都能输出供 Agent 和 CI 使用的机器可读结果 |

## 命令

运行 `syncytium --help` 查看完整列表。

### 上下文

| 命令 | 作用 |
|---|---|
| `init [name]` | 搭建 `.syncytium/`。`--template <stack>`、`--force` |
| `sync` | 重新生成所有桥接文件。`-t/--target`、`--no-prune`、`-f/--force` |
| `watch` | 在每次变更时自动同步。`-a/--agent` 还会持有并续期锁 |
| `diff` | 显示带真实补丁的漂移。**`--check`** 在 CI 中以退出码 1 结束，`--full` 显示完整 hunk |
| `doctor` | 11 项健康检查，每项都带有可执行的 `fix:` 提示。`--strict` |
| `lint` | 验证规则、frontmatter 和 ADR schema。`--fix` 修复 kebab-case 和缺失标题 |
| `validate` | 根据 schema 验证 `syncytium.config.json` 和每条规则。`--fix` |
| `clean` | 仅删除带横幅标记的文件。`--dry-run` |
| `export` | 生成一份可粘贴到任何地方的便携 Markdown 包。`--html`、`--max-rule-chars` |
| `import` | 将现有的 `CLAUDE.md`、`.cursorrules`……反向迁移到 `.syncytium/`。`--dry-run` |
| `adapters` | 列出所有已注册的适配器及其目标 |
| `status` | 单屏显示项目 + 交接 + 锁状态摘要 |

### 规则与决策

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

### 多 Agent 协调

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

### 锁到底强制执行到什么程度？

精确说明如下，因为“它协调 Agent”并不等同于“它阻止 Agent”：

| 命令 | 租约被他人持有时 |
|---|---|
| `lock acquire` | **拒绝，exit 1**（`--force` 可覆盖） |
| `handoff` | **拒绝，exit 1**——你需要先释放，再传递接力棒 |
| `sync` | 默认警告；当 `"enforceLock": true` 时**拒绝，exit 1** |
| `watch` / 其余命令 | 警告；对它们而言租约是建议性的 |

`enforceLock` **默认关闭是有意为之**。崩溃的 Agent 绝不能冻结工作区，因此租约会过期（默认 30 分钟），过期租约可以被接管；默认硬性阻止每次写入，只会把一次冲突换成需要人工介入的死锁。锁协调的是选择加入的 Agent——它**不是沙箱**，也不能阻止忽略租约（或运行 `--force`）的 Agent 编辑文件。Git 和你的审查流程仍然是真正的最后防线。

### 防护措施

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

在 GitHub Actions 中，`syncytium diff --check --format=github` 会在每个发生漂移的文件上输出可点击的注解（`syncytium ci` 安装的工作流使用此格式）。使用 `--format=json` 可获得机器可读输出。

### 知识图谱

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3D 知识图谱](../assets/graph.png)

*某个生成项目的真实 `syncytium graph` 宇宙视图：按类别着色的规则节点、适配器、生成文件、交接和 ADR 节点——点击任意节点即可打开底层 Markdown。*

服务器绑定到 `127.0.0.1` 并拒绝非回环 `Host` 头（DNS 重绑定防护）。它拒绝提供 `.env*`、`*.pem`、`*.key`、`.git/**` 以及其他根目录内的密钥文件。

在 3D 星系中点击某个工具，会打开它生成的**实际 Markdown 文件**：像 `.cursor/rules/` 这样的目录目标会变成列出其 `.mdc` 规则的目录节点，每个文件都可以在文档面板中打开并在 3D 中高亮显示；适配器会根据其目标是否存在于磁盘上标记为 `USED` 或 `EMPTY`。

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

加固建议：固定精确的软件包版本而不是使用 `@latest`，通过 `npx` 启动时传入
`--ignore-scripts`，每个工作区只保留实际需要的 3-5 个 MCP
连接器，并通过 `env` 块而不是命令参数传递任何短期、只读凭据。

如果你已经安装了 CLI，也可以使用 `syncytium mcp`。服务器暴露
24 个工具，包括 `syncytium_get_context`、`syncytium_handoff`、
`syncytium_create_rule`、`syncytium_update_rule`、`syncytium_remove_rule`、
`syncytium_record_decision`、`syncytium_sync`、`syncytium_diff`、
`syncytium_doctor`、`syncytium_validate`、`syncytium_validate_fix`、
`syncytium_lock_acquire/release/renew/status`、`syncytium_get_graph`、
`syncytium_list_trash`、`syncytium_restore` 等。
每个输入都经过 zod 验证，并通过 `additionalProperties: false` 封闭；
每个属性都有文档说明；每个稳定的读取工具都声明了 `outputSchema`
并返回匹配的 `structuredContent`。

**内置 MCP 安全机制。** 每个工具都会声明 MCP 的 `readOnlyHint`、
`destructiveHint`、`idempotentHint` 和 `openWorldHint` 注解，服务器还会
强制执行按工具维度的滑动窗口速率限制（例如每分钟 5 次破坏性
调用）。破坏性工具默认 `dryRun: true`；删除需要
`dryRun: false` **且** `confirm: true`。规则和 ADR 在删除前会归档到
`.syncytium/memory/trash/` 下，因此 `syncytium_restore` 可以撤销该
操作。`syncytium_doctor` 是严格只读的。这些限制在服务器端强制执行，因此即使
客户端忽略注解也同样生效。

**MCP Registry。** 仓库根目录包含一个 `server.json` 清单（官方
`registry.modelcontextprotocol.io` 格式），描述 npm 包、stdio
传输和 `mcp` 启动参数。`discoverability` 工作流会重新生成 `llms.txt` 和 `llms-full.txt`，根据包验证清单（包括 `mcpName`），并使用
GitHub OIDC 发布——无需存储密钥，也无需手动步骤。单元测试会将清单版本与
`package.json` 绑定，确保注册表永远不会发布过期元数据。

## `.syncytiumignore`

将生成目标从 `sync` 和 `diff` 中排除。支持完整的 gitignore 语法，
包括 `**`、`?`、仅目录模式和 `!` 取反：

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## 自定义适配器

在 `syncytium.config.json` 中声明任何工具——无需写代码：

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

## 作为库使用

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## 常见问题

**锁会阻止另一个 Agent 编辑我的文件吗？**
不会，这是有意设计的。它协调的是选择加入的 Agent：在其他人持有租约时，`lock acquire`
和 `handoff` 会拒绝；通过 `enforceLock: true` 可以让 `sync` 也
拒绝；而忽略租约（或运行 `--force`）的 Agent 不会被物理阻止。真实范围见
[锁到底强制执行到什么程度？](#锁到底强制执行到什么程度)。

**SyncytiumMD 会把我的代码发送到任何地方吗？**
不会。没有遥测，也没有云服务；上下文保存在你的
仓库中，UI 服务器绑定到 `127.0.0.1`。网络访问仅限于
一次性的 npm 安装（以及浏览器为 3D 图谱从 CDN 加载 Three.js）。

**我已经有 `CLAUDE.md` / `.cursorrules` 了。我必须从头开始吗？**
不需要。`syncytium import` 会将它们反向迁移到 `.syncytium/`，然后 `sync`
会把它们以每种格式写回。

**我能把它和它不支持的工具一起用吗？**
可以。在 `syncytium.config.json` 中添加一个自定义适配器（id、目标文件、可选
header），它就会像内置适配器一样被生成。

**这不就是多了几个步骤的 AGENTS.md 吗？**
AGENTS.md 只是输出之一。额外的是围绕它的工作流：交接
接力棒、工作区租约、漂移门禁、MCP 服务器和图谱。

**它能离线工作吗？**
可以，安装后即可离线使用。

## 开发

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**颜色。** 终端输出使用 `picocolors`，并遵循标准的 [`NO_COLOR`](https://no-color.org/) 和 `FORCE_COLOR` 环境变量：在 CI 或脚本中设置 `NO_COLOR=1` 可去除所有 ANSI 颜色序列；在未设置 `NO_COLOR` 的情况下设置 `FORCE_COLOR=1` 可在管道输出时强制启用彩色输出。

演示素材可复现，并且记录的是**真实**的 CLI——没有任何 mock：

- `npm run demo` — 功能演示（init → sync → handoff → drift gate）和实时 3D 图谱
- `npm run demo:collision` — 本 README 顶部的双 Agent 冲突演示

两者都会断言每一步的退出码，因此租约或漂移门禁的回归会让录制失败，而不是悄悄生成一个看起来更好的 GIF。
需要 ffmpeg + 本地 Chromium；参见每个脚本顶部的注释。

参见 [CONTRIBUTING.md](../../CONTRIBUTING.md) 和
[`.syncytium/architecture.md`](../../.syncytium/architecture.md)。

## 背景故事

这个项目诞生于我在零预算开发一个 YouTube Music 应用时。在单人、低资源的环境下，
在不同 AI 工具之间切换，让“把同样的规则复制到每个工具里”这件事变得不可持续。一个朋友提出的 `memory.md` 想法，
最终变成了一个共享记忆层：把规则只保留一份放在 `.syncytium/`
中，然后把它们转译成每个工具自己的格式。

SyncytiumMD 就是从这个需求中成长起来的：一个来源、用于
多 Agent 协调的交接接力棒和锁，以及用于在漂移时阻止 CI 的
`diff --check`。

它的目标很简单：让上下文只维护一次，让 Agent 之间的交接有据可查，
并在规则副本悄悄漂移之前就把问题拦下来。

## ⭐ 如果它帮你避免了一次冲突

如果 SyncytiumMD 帮你避免了两个 Agent 之间的隐蔽冲突——或者帮你省下了
在工具之间复制粘贴同一套规则的一小时——点个 star 可以帮助其他开发者发现
它。欢迎在
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) 和
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions)
中提出想法、报告 bug 和请求适配器。

## 许可证

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)





























