<div align="center">

# 🧬 SyncytiumMD

**1つのコンテキスト。すべてのAIコーディングツールへ。協調するエージェント。ドリフトゼロ。**

*AGENTS.md は指示の標準です。SyncytiumMD はその周りのワークフロー基盤です。*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> 注意: この翻訳はAIによる下書きです。ネイティブスピーカーによるレビューを歓迎します。

</div>

---

![2つのエージェントが衝突し、リースが2つ目を拒否する](./docs/assets/collision.gif)

*これが存在する本当の失敗モードです：Cursor がワークスペースを保持し、Claude Code が要求すると、同じファイルを黙って編集する代わりに **`🚫` と exit 1** を受け取ります。その後、誰がリースを持っているかを読み、バトンを待ち、実際の「完了 / 次」を引き継ぎます。*

<details>
<summary>機能ツアー全体（init → sync → handoff → ドリフトゲート）</summary>

![SyncytiumMD の動作](./docs/assets/demo.gif)

*1回の `init` で `.syncytium/` を作成し、`sync` が各ツールのブリッジファイルを生成し、`handoff` がバトンを渡し、生成ファイルがソースからずれた瞬間に `diff --check` が CI を失敗させます。*

</details>

---

## 問題

仕事では **Cursor**、ターミナルでは **Claude Code**、Pull Request では **Copilot**、CI では3つの CLI エージェントを使っています。各ツールは自分専用の指示ファイルを求めます。その結果、同じルールのコピーを4つ維持することになり、内容はずれていき、昨日ほかのエージェントが何をしたか誰も知りません。

## アイデア

ルールは `.syncytium/` に**一度だけ**保持し、各ツールのネイティブ形式へ*トランスパイル*します。

```
.syncytium/          正規・手書き・git 管理
  rules/*.md         コードスタイル、セキュリティ、テスト、アーキテクチャ…
  memory/decisions.md  ADR — プロジェクトがこうなっている理由
  HANDOFF.md         ライブなエージェントバトン：誰が持ち、次は何か
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

生成された各ファイルには出所を示すバナーが付き、どれかがずれると `syncytium diff --check` が CI を失敗させます。`syncytium clean` はバナー付きファイルだけを削除し、手書きのルールには触れません。

## 実際に何をするか

1つのCLIに5つの機能。1つずつ導入でき、どれも単独で動作します。

### 1. 1つの正規コンテキストを各ツールへトランスパイル

編集するのは `.syncytium/` だけです：

| ファイル | 内容 |
|---|---|
| `rules/*.md` | コードスタイル、セキュリティ、テスト、アーキテクチャなどの基準（frontmatter: `id`, `title`, `globs`, `alwaysApply`, `tags`） |
| `memory/decisions.md` | ADR：プロジェクトがなぜこうなっているか |
| `HANDOFF.md` | ライブバトン：誰が作業中か、完了したこと、次にやること |
| `architecture.md` | すべてのツールが参照するシステムマップ |
| `syncytium.config.json` | 有効なアダプタとオプション |

`syncytium sync` は有効な各ツールのネイティブファイルを書き出します（このリポジトリでは26ファイル：Cursor用 `.mdc`、Cline/Roo用 YAML、Copilot用 `.instructions.md`、`CLAUDE.md`、`AGENTS.md`、`GEMINI.md`、`.windsurfrules` など）。`.syncytium/` はgit上のただのMarkdownなので、ルール変更は通常のdiffとしてレビューでき、全エージェントが同じテキストを読みます。

- **スタックから開始：** `init` は TypeScript / JavaScript / Python / Go / Rust / Java / Kotlin / PHP / Ruby / .NET / Swift / Elixir / generic 向けのルールとアーキテクチャを生成します。
- **既存の設定がある？** `syncytium import` で既存の `CLAUDE.md`、`.cursorrules`、`GEMINI.md` などを `.syncytium/` に取り込みます。
- **ツールを除外したい？** `.syncytiumignore` は gitignore 構文（`**`、`?`、ディレクトリ、`!` 否定）を `sync` と `diff` の両方でサポートします。
- **未対応ツール？** `syncytium.config.json` にカスタムアダプタを宣言するだけでコード不要です（[カスタムアダプタ](#カスタムアダプタ)）。

### 2. マルチエージェント協調：バトンとリース

「今誰が作業していて、どこまで進んだか」に答える2つの仕組み：

- **ハンドオフバトン** — `syncytium handoff` は目標、完了作業、未完了タスク、触れたファイル、メモを記録し、状態を全ブリッジファイルへ反映し、100件の監査履歴（`syncytium log`）に追加します。次のエージェントは推測ではなく実際の状態から開始できます。
- **ワークスペースリース** — `syncytium lock acquire --agent "Cursor"` で期限付きリースを取得（デフォルト30分、`heartbeat`で更新、期限切れ後は奪取可能）。`lock status` で保持者・ホスト/PID・期限を確認できます。期限切れリースがワークスペースを凍結することはありません。

各コマンドがどこまで強制するかは[ロックは実際にどこまで強制するか？](#ロックは実際にどこまで強制するか)に正確に記載しています。`lock acquire` と `handoff` は exit 1 で拒否、`sync` は既定で警告し `enforceLock: true` で拒否します。リースは opt-in のエージェントを調整するもので、サンドボックスではありません。

### 3. 実際に失敗できるドリフトゲート

生成ファイルは手編集された瞬間にずれます。`syncytium diff` はファイルごとの実際の unified patch を表示し、`diff --check` はドリフトや孤児があれば exit 1 を返します。これが CI で使える理由です。

```bash
syncytium diff --check        # ドリフトがあればビルド失敗
syncytium hook install        # またはローカルでコミットをブロック
```

`syncytium doctor` は11のヘルスチェック（ディレクトリ、設定、アダプタ、ルール、ADR、handoff、ブリッジファイル、ロック、git hook、CIゲート、lint）を実行し、各問題に実行可能な `fix:` を表示します。`lint` と `validate` は frontmatter/ADR schema/設定を検証し、`--fix` で機械的に直せるものを修復します。

### 4. エージェント自身が操作できるMCPサーバー

人間が毎回コマンドを打つ必要はありません。MCPサーバーは **24ツール**（`syncytium_get_context`、`syncytium_handoff`、`syncytium_sync`、`syncytium_diff`、`syncytium_lock_acquire` など）を公開します。すべての入力はzodで検証・クローズされ、各ツールは正直なMCP安全注釈を宣言し、サーバーはツール単位のレート制限をプロセス内で適用します。破壊的ツールは既定でdry-run、削除は復元可能なゴミ箱へ退避されます。

### 5. コンテキスト全体の3Dマップ

`syncytium graph` はワークスペースのローカルWebGLコスモスを開きます。カテゴリ別に色分けされたルール、アダプタ、生成ファイル、handoff/ADRノードが表示され、ノードをクリックすると元のMarkdownを読めます。ディレクトリ対象は閲覧可能ノードになり、アダプタはディスク上の実状態に応じて `USED` / `EMPTY` を表示します。`127.0.0.1` にバインドし、非loopback Hostヘッダを拒否し、ルート内の秘密情報は提供しません。

## なぜ AGENTS.md だけでは不十分か？

AGENTS.md は使うべきです。*共有指示*の正しい標準であり、SyncytiumMD もそれを（他の全形式と一緒に）生成します。しかし標準ファイルだけでは次の問いに答えられません：

- **今ワークスペースを持っているエージェントは誰？** Cursor と Claude Code が同じファイルを同時に編集すると、静かで高コストな衝突が起きます。
- **前のエージェントは実際に何を終え、何を残した？**
- **誰かが生成コピーを手編集して他を更新し忘れていない？**

SyncytiumMD はそれに答えるワークフロー層です：**handoffバトン**、**リース型ロック**、**CIドリフトゲート**。すべてローカルファースト、git管理、そしてエージェント自身が操作できるMCPツールとして公開されます。

| 機能 | AGENTS.md のみ | SyncytiumMD |
|---|---|---|
| ツール間の共有指示 | ✅（1ファイル） | ✅（各ツールのネイティブ形式を1ソースから） |
| 監査履歴付きエージェント引き継ぎ | ❌ | ✅ |
| リース型ワークスペースロック | ❌ | ✅ |
| CIドリフトゲート（実diff、exit 1） | ❌ | ✅ |
| エージェントが自分で使えるMCPサーバー | ❌ | ✅（zod検証済み24ツール） |
| ルール/ADRの復元可能な削除 | ❌ | ✅（ゴミ箱 + 復元） |
| コンテキスト全体の3Dナレッジグラフ | ❌ | ✅ |
| 既存設定の逆インポート | ❌ | ✅ |

## Rulesync / Ruler / conforme との違い

これらは優れた**ルールコンパイラ**です（1ソース→多ツール設定）。SyncytiumMD も設定を生成しますが、賭ける点が違います。**難しいマルチエージェント問題は指示の*整形*ではなく、指示を読むエージェントの*調整*です。** 監査付きhandoff、更新可能なリース、正規コンテキストを操作するMCPサーバー、ワークスペース全体の3Dビューを1つのCLIで提供するものは他にありません。必要なのがツール対応数だけならそれらを使ってください。`syncytium import` で取り込めます。

## クイックスタート

```bash
# `-p syncytium-md` でこのパッケージの `syncytium` バイナリを実行
npx -y -p syncytium-md syncytium init          # .syncytium/ を作成（スタック自動検出）
npx -y -p syncytium-md syncytium sync          # すべてのブリッジファイルを生成
npx -y -p syncytium-md syncytium graph         # 3Dナレッジグラフを開く

# または一度インストール
npm install -g syncytium-md
syncytium init && syncytium sync
```

**Node.js 20+** が必要です。

## 対応環境

| 対象 | 対応 |
|---|---|
| **組み込みアダプタ (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md（Codex と任意のAGENTS.mdツール） · GEMINI.md |
| **その他のツール** | `syncytium.config.json` の[カスタムアダプタ](#カスタムアダプタ)（コード不要）— 例: Zed, Aider, Continue |
| **MCPクライアント** | 任意のstdio MCPクライアント：Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **プラットフォーム** | Windows, macOS, Linux。CIはUbuntu上のNode 22/24で検証 |
| **ライブラリとして** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## 得られるもの

| | |
|---|---|
| **11個の組み込みアダプタ** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **スタック別テンプレート** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, generic |
| **マルチエージェント安全性** | heartbeat付きリースロック、handoffバトン、100件監査履歴。ロックは `handoff` を直接拒否し、`enforceLock: true` で `sync` も拒否（既定は警告） |
| **ドリフト検出** | 実diff、孤児検出、CIで本当に非ゼロ終了する `--check` |
| **ライブ3Dグラフ** | WebGLナレッジコスモス、Vaultエクスプローラ、Markdownリーダー（`127.0.0.1` バインド） |
| **MCPサーバー** | zod検証済み24ツール、正直な安全注釈、レート制限、復元可能な削除 |
| **CI + git hooks** | `syncytium ci` と `syncytium hook install` はゼロドリフトを強制 |
| **どこでも `--json`** | すべてのコマンドが機械可読JSONを出力 |

## コマンド

`syncytium --help` で一覧を表示。

### コンテキスト

| コマンド | 説明 |
|---|---|
| `init [name]` | `.syncytium/` を作成。`--template <stack>`, `--force` |
| `sync` | ブリッジファイルを再生成。`-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | 変更時に自動sync。`-a/--agent` でロック保持/更新 |
| `diff` | 実パッチでドリフト表示。**`--check`** はCIでexit 1、`--full` で完全hunk |
| `doctor` | 実行可能な `fix:` 付き11ヘルスチェック。`--strict` |
| `lint` | ルール/frontmatter/ADR schemaを検証。`--fix` |
| `validate` | 設定とルールをschema検証。`--fix` |
| `clean` | バナー付きファイルのみ削除。`--dry-run` |
| `export` | 貼り付け可能なMarkdownバンドル。`--html`, `--max-rule-chars` |
| `import` | 既存 `CLAUDE.md` / `.cursorrules` などを `.syncytium/` へ。`--dry-run` |
| `adapters` | 登録済みアダプタ一覧 |
| `status` | プロジェクト + handoff + lock の要約 |

### ルールと決定

```bash
syncytium rules [query]                       # カタログ検索
syncytium rule add --title "..." --body "..." # 正規ルール追加
syncytium rule show <id>                      # 1件表示
syncytium rule update <id> --body-file x.md   # 編集
syncytium rule remove <id>                    # 削除 + 生成ファイル整理

syncytium adr list                            # アーキテクチャ決定
syncytium adr add --title "..." --context "..." \
                  --decision "..." --consequences "..."
syncytium adr show ADR-006
syncytium adr remove ADR-006
```

### マルチエージェント協調

```bash
syncytium lock acquire --agent "Cursor" --goal "Refactor auth"
syncytium lock heartbeat --agent "Cursor"    # リース延長
syncytium lock status
syncytium lock release --agent "Cursor"

syncytium handoff -i                          # 対話ウィザード
syncytium handoff --from "Cursor" --to "Claude" \
  -s ready_for_review -g "Ship v1" -d "…" -t "…"
syncytium log -n 20                           # バトン監査履歴
```

### ロックは実際にどこまで強制するか？

正確に言うと：

| コマンド | 他エージェントがリース保持中 |
|---|---|
| `lock acquire` | **拒否, exit 1**（`--force` で上書き） |
| `handoff` | **拒否, exit 1** — 解放してからバトンを渡す |
| `sync` | 既定は警告；`"enforceLock": true` で **拒否, exit 1** |
| `watch` / その他 | 警告；リースは助言的 |

`enforceLock` は**意図的に既定オフ**です。クラッシュしたエージェントがワークスペースを凍結してはいけないため、リースは期限切れになり（既定30分）、期限切れリースは奪取可能です。ロックはopt-inのエージェントを調整しますが、**サンドボックスではありません**。

### ガード

```bash
syncytium hook install      # ドリフト時にコミットをブロック
syncytium hook install --auto-sync   # または毎コミットで再同期
syncytium ci                # .github/workflows/syncytium.yml ドリフトゲート
syncytium ci --force        # 既存workflowを再生成
```

GitHub Actions では `syncytium diff --check --format=github` がドリフトした各ファイルにクリック可能な注釈を出します（`syncytium ci` が入れるworkflowはこの形式を使用）。機械可読出力には `--format=json` を使います。

### ナレッジグラフ

```bash
syncytium graph                        # 3D WebGLコスモス + Vaultエクスプローラ
syncytium graph --category ide         # IDEアダプタだけ表示
syncytium graph --compact              # ファイル/タグノードを隠す
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3Dナレッジグラフ](./docs/assets/graph.png)

サーバーは `127.0.0.1` にバインドし、非loopback Hostヘッダを拒否します（DNS rebinding防御）。`.env*`、`*.pem`、`*.key`、`.git/**` などの秘密情報は提供しません。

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

またはCLI導入済みなら `syncytium mcp`。サーバーは24ツールを公開します（`syncytium_get_context`、`syncytium_handoff`、`syncytium_create_rule`、`syncytium_update_rule`、`syncytium_remove_rule`、`syncytium_record_decision`、`syncytium_sync`、`syncytium_diff`、`syncytium_doctor`、`syncytium_validate`、`syncytium_validate_fix`、`syncytium_lock_acquire/release/renew/status`、`syncytium_get_graph`、`syncytium_list_trash`、`syncytium_restore` など）。

## `.syncytiumignore`

生成ターゲットを `sync` と `diff` の両方から除外します。`**`、`?`、ディレクトリ専用パターン、`!` 否定を含む完全なgitignore構文をサポートします。

```
# これらのツールは管理しない
.cursorrules
.github/instructions/

# ただしこれは管理する
!.github/instructions/keep.md
```

## カスタムアダプタ

`syncytium.config.json` で任意のツールを宣言できます（コード不要）：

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

## ライブラリ利用

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**ロックは他エージェントのファイル編集を物理的に止めますか？**
いいえ。意図的です。opt-inしたエージェントを調整します。`lock acquire` と `handoff` は他者が保持中なら拒否、`sync` は `enforceLock: true` で拒否できますが、無視するエージェントは止められません。

**コードはどこかへ送信されますか？**
いいえ。テレメトリもクラウドサービスもありません。コンテキストはリポジトリ内にあり、UIサーバーは `127.0.0.1` にバインドされます。

**すでに `CLAUDE.md` / `.cursorrules` がある場合は？**
`syncytium import` で `.syncytium/` に取り込み、`sync` で全形式に再生成できます。

**未対応ツールでも使えますか？**
はい。`syncytium.config.json` にカスタムアダプタを追加してください。

**オフラインで動きますか？**
はい（インストール後）。

## 開発

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**色。** ターミナル出力は `picocolors` を使用し、標準の [`NO_COLOR`](https://no-color.org/) と `FORCE_COLOR` 環境変数を尊重します。

## ストーリー

このプロジェクトは、予算ゼロで YouTube Music アプリに取り組んでいたときに生まれました。単一作者・低リソースの環境で異なるAIツールを行き来する中、同じルールを各ツールへコピーし続けるのは持続不可能でした。友人の `memory.md` のアイデアから、ルールを `.syncytium/` に一度だけ置き、各ツール形式へトランスパイルするという単一共有メモリ層の発想が生まれました。

## ⭐ 1つの衝突を防げたら

SyncytiumMD がエージェント間の静かな衝突や、ツール間で同じルールをコピペする時間を減らせたなら、スターが他の開発者の発見につながります。Issue / Discussion も歓迎です。

## ライセンス

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
