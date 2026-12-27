<div align="center">

# 🧬 SyncytiumMD

**一份上下文。每个 AI 编程工具。协同的智能体。零漂移。**

*AGENTS.md 是指令标准。SyncytiumMD 是围绕它的工作流基础设施。*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> 说明：此翻译为 AI 起草版本，欢迎母语使用者审阅与修正。

</div>

---

![两个智能体发生冲突；租约拒绝了第二个](./docs/assets/collision.gif)

*这正是它要解决的真实故障场景：Cursor 持有工作区，Claude Code 请求进入时不会默默编辑同一批文件，而是收到 **`🚫` 和 exit 1**。随后它读取当前租约持有者，等待交接，并以真实的“已完成 / 下一步”状态接管。*

<details>
<summary>完整功能演示（init → sync → handoff → 漂移门禁）</summary>

![SyncytiumMD 实际效果](./docs/assets/demo.gif)

*一次 `init` 搭建 `.syncytium/`，`sync` 生成每个工具的桥接文件，`handoff` 传递接力棒，只要生成文件偏离事实源，`diff --check` 就会让 CI 失败。*

</details>

---

## 问题

你在工作中用 **Cursor**，在终端用 **Claude Code**，在 Pull Request 里用 **Copilot**，在 CI 里还跑着几个 CLI 智能体。每个工具都想要自己的指令文件。于是你维护着同一套规则的四份副本，它们逐渐漂移，而且没有任何一个智能体知道其他人昨天做了什么。

## 思路

把规则**只保留一份**，放在 `.syncytium/` 中，然后*转译*成每个工具的原生格式。

```
.syncytium/          规范的、人工编写的、由 git 跟踪
  rules/*.md         代码风格、安全、测试、架构……
  memory/decisions.md  ADR —— 项目为何如此
  HANDOFF.md         实时智能体接力棒：谁持有、下一步是什么
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

每个生成文件都带有说明来源的横幅；如果任何文件发生漂移，`syncytium diff --check` 会让 CI 失败。`syncytium clean` 只删除带横幅的文件——你手写的规则永远不会被触碰。

## 它实际做什么

一个 CLI 里有五种能力。你可以逐个采用；每一种都能独立工作。

### 1. 一份规范上下文，转译到每个工具

你只需要编辑 `.syncytium/`：

| 文件 | 内容 |
|---|---|
| `rules/*.md` | 你的标准——代码风格、安全、测试、架构……（带 frontmatter：`id`、`title`、`globs`、`alwaysApply`、`tags`） |
| `memory/decisions.md` | ADR：项目为何如此 |
| `HANDOFF.md` | 实时接力棒：谁在工作、完成了什么、下一步是什么 |
| `architecture.md` | 每个工具都能看到的系统地图 |
| `syncytium.config.json` | 启用的适配器与选项 |

`syncytium sync` 会为每个启用的工具写出原生文件（本仓库中为 26 个：Cursor 的 `.mdc` 规则、Cline/Roo 的 YAML、Copilot 的 `.instructions.md`、`CLAUDE.md`、`AGENTS.md`、`GEMINI.md`、`.windsurfrules`……）。因为 `.syncytium/` 是 git 中的纯 Markdown，规则变更可以像普通 diff 一样评审，所有智能体读取同一份文本。

- **从你的技术栈开始：** `init` 可为 TypeScript、JavaScript、Python、Go、Rust、Java、Kotlin、PHP、Ruby、.NET、Swift、Elixir 或通用项目生成规则和架构地图。
- **已有配置？** `syncytium import` 可将现有 `CLAUDE.md`、`.cursorrules`、`GEMINI.md`……反向迁移到 `.syncytium/`。
- **需要排除某个工具？** `.syncytiumignore` 支持完整 gitignore 语法（`**`、`?`、目录模式、`!` 取反），同时作用于 `sync` 和 `diff`。
- **不支持的工具？** 在 `syncytium.config.json` 中声明自定义适配器——无需写代码（见[自定义适配器](#自定义适配器)）。

### 2. 多智能体协作：接力棒与租约

两个机制回答“现在谁在工作、他们把工作留在了哪里”：

- **Handoff 接力棒** —— `syncytium handoff` 记录目标、已完成工作、待办事项、触达文件和备注，将状态传播到每个桥接文件，并追加到 100 条审计历史（`syncytium log`）。下一个智能体从真实状态开始，而不是猜测。
- **工作区租约** —— `syncytium lock acquire --agent "Cursor"` 获取有时限的租约（默认 30 分钟，可用 `heartbeat` 续期，过期后可被接管）。`lock status` 显示持有人、主机/PID 以及到期时间。过期租约不会冻结工作区。

每个命令的强制程度在[锁到底强制到什么程度？](#锁到底强制到什么程度)中精确说明：`lock acquire` 与 `handoff` 会以 exit 1 拒绝，`sync` 默认警告并可在 `enforceLock: true` 时拒绝。租约用于协调选择加入的智能体；它不是沙箱。

### 3. 真正会失败的漂移门禁

只要有人手改了某个生成副本，它就会漂移。`syncytium diff` 按文件显示真实 unified patch，而 `diff --check` 在任何漂移或孤儿文件上以 1 退出，这正是它可用于 CI 的原因：

```bash
syncytium diff --check        # 有漂移就让构建失败
syncytium hook install        # 或在本地阻止提交
```

`syncytium doctor` 执行 11 项健康检查（目录、配置、适配器、规则、ADR、handoff、桥接文件、锁、git hook、CI 门禁、lint），并为每个问题给出可执行的 `fix:` 提示。`lint` 和 `validate` 检查规则 frontmatter、ADR schema 和配置；`--fix` 可修复能机械修复的问题。

### 4. 智能体可自行操作的 MCP 服务器

不必每次都由人执行命令，智能体也可以：MCP 服务器暴露 **24 个工具**（`syncytium_get_context`、`syncytium_handoff`、`syncytium_sync`、`syncytium_diff`、`syncytium_lock_acquire`……）。每个输入都经 zod 校验并封闭；每个工具都声明真实的 MCP 安全注解；服务器在进程内执行按工具限流。破坏性工具默认 dry-run，删除会先归档到可恢复的回收站。

### 5. 整个上下文的 3D 地图

`syncytium graph` 会打开本地 WebGL 宇宙视图：按类别着色的规则节点、适配器、生成文件、handoff 与 ADR 节点。点击节点可阅读底层 Markdown；目录目标会变成可浏览节点；适配器根据磁盘真实状态显示 `USED` 或 `EMPTY`。它绑定到 `127.0.0.1`，拒绝非回环 `Host` 头，并拒绝提供根目录内的敏感文件。
