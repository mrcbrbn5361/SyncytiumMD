<div align="center">

# 🧬 SyncytiumMD

**ひとつのコンテキスト。すべてのAIコーディングツール。協調するエージェント。ドリフトゼロ。**

*AGENTS.md は指示のための標準です。SyncytiumMD はその周囲にあるワークフロー
基盤です。*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> 注意: この翻訳はAIによる下書きです。ネイティブスピーカーによるレビューを歓迎します。

</div>

---

![2つのエージェントが衝突し、リースが2つ目を拒否する](../assets/collision.gif)

*これが存在する実際の失敗モードです。Cursor がワークスペースを保持しているとき、
Claude Code がそれを要求すると、同じファイルを黙って編集する代わりに
**`🚫` と exit 1** を受け取ります。その後、誰がリースを保持しているかを確認し、
バトンを待って、本当の「完了 / 次」を引き継いで作業を続けます。*

<details>
<summary>そして完全な機能ツアー（init → sync → handoff → drift gate）</summary>

![SyncytiumMD の動作デモ](../assets/demo.gif)

*1回の `init` で `.syncytium/` をスキャフォールドし、`sync` が各ツールのブリッジファイルを生成し、
`handoff` がバトンを渡し、生成ファイルが信頼できる唯一の情報源からドリフトした瞬間に
`diff --check` が CI を失敗させます。*

</details>

---

## 問題

仕事では **Cursor** を使い、ターミナルでは **Claude Code**、プルリクエストでは
**Copilot**、CI では3つの CLI エージェントを使っているとします。それぞれが独自の
指示ファイルを求めます。その結果、同じルールのコピーを4つ維持することになり、
それらはドリフトし、どのエージェントも他のエージェントが昨日何をしたかを知りません。

## アイデア

ルールは `.syncytium/` に **一度だけ** 保持し、それを各ツールのネイティブ形式へ
*トランスパイル*します。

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

生成されたすべてのファイルには、どこから来たかを示すバナーが付き、
`syncytium diff --check` はいずれかがドリフトした場合に CI を失敗させます。
`syncytium clean` はバナー付きファイルだけを削除します — 手書きのルールには
決して触れません。

## 実際に何をするのか

1つの CLI に5つの機能があります。1つずつ導入できます。どれも単独で動作します。

### 1. ひとつの正規コンテキストを、すべてのツールへトランスパイル

`.syncytium/` があなたが編集する唯一の場所です。

| ファイル | ここにあるもの |
|---|---|
| `rules/*.md` | あなたの標準 — コードスタイル、セキュリティ、テスト、アーキテクチャ… frontmatter（`id`、`title`、`globs`、`alwaysApply`、`tags`）付き |
| `memory/decisions.md` | ADR: プロジェクトが今の形になっている理由 |
| `HANDOFF.md` | ライブバトン: 誰が作業中か、何が完了し、次は何か |
| `architecture.md` | すべてのツールが参照できるシステムマップ |
| `syncytium.config.json` | 有効なアダプターとオプション |

`syncytium sync` は、有効化された各ツールのネイティブファイル（このリポジトリでは
26ファイル: Cursor 用の `.mdc` ルール、Cline/Roo 用の YAML、Copilot 用の
`.instructions.md`、`CLAUDE.md`、`AGENTS.md`、`GEMINI.md`、`.windsurfrules` など）を
書き出します。`.syncytium/` は git 内のプレーンな Markdown なので、ルールの変更は
他の diff と同じようにレビューでき、すべてのエージェントが同じテキストを読みます。

- **スタックから始める:** `init` は TypeScript、JavaScript、Python、Go、Rust、Java、Kotlin、PHP、Ruby、.NET、Swift、Elixir、または汎用プロジェクト向けのルールとアーキテクチャマップを用意します。
- **すでに設定ファイルがある？** `syncytium import` は既存の `CLAUDE.md`、`.cursorrules`、`GEMINI.md` などを `.syncytium/` へ逆移行します。
- **ツールを除外したい？** `.syncytiumignore` は `sync` と `diff` の両方で、完全な gitignore 構文（`**`、`?`、ディレクトリパターン、`!` による否定）をサポートします。
- **未対応のツール？** `syncytium.config.json` でカスタムアダプターとして宣言できます — コードは不要です（[カスタムアダプター](#カスタムアダプター) を参照）。

### 2. マルチエージェント協調: バトンとリース

「今誰が作業していて、どこで止めたのか」という問いに答える2つの仕組みがあります。

- **ハンドオフバトン** — `syncytium handoff` は目標、完了した作業、保留中のタスク、触れたファイル、メモを記録し、状態をすべてのブリッジファイルへ伝播し、100件の監査証跡（`syncytium log`）に追記します。次のエージェントは推測ではなく、実際の状態から開始できます。
- **ワークスペースリース** — `syncytium lock acquire --agent "Cursor"` は期限付きリース（デフォルト30分、`heartbeat` で更新可能、期限切れ後は奪取可能）を取得します。`lock status` は誰が保持しているか、どのホスト/PIDか、いつ期限切れかを表示します。期限切れのリースがワークスペースを凍結させることはありません。

各コマンドがどの程度これを強制するかは、
[ロックは実際にどこまで強制されるのか？](#ロックは実際にどこまで強制されるのか)
に正確に記載されています — `lock acquire` と `handoff` は exit 1 で拒否し、`sync` はデフォルトで警告し、`enforceLock: true` で拒否します。リースはオプトインしたエージェントを調整するものであり、サンドボックスではありません。

### 3. 実際に失敗できるドリフトゲート

生成されたコピーは、誰かが手で編集した瞬間にドリフトします。
`syncytium diff` はファイルごとの実際の unified patch を表示し、`diff --check` は
あらゆるドリフトや孤立ファイルで exit 1 を返します。これが CI で使える理由です。

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

`syncytium doctor` は11個のヘルスチェック（ディレクトリ、設定、アダプター、ルール、
ADR、handoff、ブリッジファイル、ロック、git hook、CI ゲート、lint）を実行し、
すべての問題に対して実行可能な `fix:` ヒントを表示します。`lint` と `validate` は
ルールの frontmatter、ADR スキーマ、設定をチェックし、`--fix` は機械的に修正可能な
ものを直します。

### 4. エージェント自身が操作できる MCP サーバー

人間が毎回コマンドを実行する代わりに、エージェントが操作できます。MCP サーバーは
**24個のツール**（`syncytium_get_context`、`syncytium_handoff`、
`syncytium_sync`、`syncytium_diff`、`syncytium_lock_acquire` など）を公開します。
すべての入力は zod で検証・クローズされ、すべてのツールは正直な MCP 安全性アノテーションを宣言し、
サーバーはツールごとのレート制限をプロセス内で強制します。破壊的ツールは
デフォルトで dry-run であり、削除は復元可能なゴミ箱にアーカイブされます。

### 5. コンテキスト全体の3Dマップ

`syncytium graph` はワークスペースのローカル WebGL コスモスを開きます。カテゴリ別に
色分けされたルール、アダプター、生成ファイル、handoff、ADR ノードが表示されます。
ノードをクリックすると元の Markdown を読めます。ディレクトリターゲットは閲覧可能な
ノードになり、アダプターは実際のディスク状態から `USED` または `EMPTY` を表示します。
`127.0.0.1` にバインドし、非ループバックの `Host` ヘッダーを拒否し、ルート内の
シークレットの提供を拒否します。

## なぜ AGENTS.md だけでは不十分なのか？

AGENTS.md は使うべきです — それは*共有された指示*のための正しい標準であり、
SyncytiumMD はそれ（および他のすべての形式）を生成します。しかし、標準ファイルだけでは
次の問いに答えられません。

- **今この瞬間、どのエージェントがワークスペースを持っているのか？** Cursor と Claude Code が同じファイルを同時に編集すると、静かでコストの高い衝突が起きます。
- **最後のエージェントは実際に何を終え、何を自分に残したのか？**
- **誰かが生成されたコピーの1つを手で編集し、他を更新し忘れていないか？**

SyncytiumMD はこれらに答えるワークフロー層です。**ハンドオフバトン**、
**リースベースのロック**、**CI ドリフトゲート** — すべてローカルファースト、すべて
git で追跡され、エージェント自身が操作できるよう MCP ツールとしても公開されています。

| 機能 | AGENTS.md 単体 | SyncytiumMD |
|---|---|---|
| ツール間での共有指示 | ✅（1ファイル、ツールごとのエージェントが再読込） | ✅（1つのソースから各ツールのネイティブ形式へ） |
| 監査証跡付きエージェントハンドオフ | ❌ | ✅ |
| リースベースのワークスペースロック | ❌ | ✅ |
| CI ドリフトゲート（実際の unified diff、exit 1） | ❌ | ✅ |
| エージェントが自分で使える MCP サーバー | ❌ | ✅（24個の zod 検証済みツール） |
| ルール/ADR の復元可能な削除 | ❌ | ✅（ゴミ箱 + 復元） |
| コンテキスト全体の3Dナレッジグラフ | ❌ | ✅ |
| 既存設定の逆インポート | ❌ | ✅ |

## Rulesync、Ruler、conforme と何が違うのか？

これらのツール（および同種のツール）は優れた**ルールコンパイラ**です。1つのソースから
多数のツール設定を生成します。SyncytiumMD も設定を生成します — しかし賭けている点が
異なります。**マルチエージェントの難しい問題は、指示を*整形*することではなく、
それを読むエージェントを*調整*することです。** この領域で、監査付きハンドオフバトン、
エージェントが更新できるワークスペースリース、正規コンテキスト自体を操作する MCP サーバー、
そしてワークスペースコンテキスト全体の3Dビューを1つの CLI で提供しているのは他にありません。
Rulesync は66のツールターゲットを持ち協調機能はありません。SyncytiumMD は11のアダプターと、
既存ツールが省いている協調機能を持ちます。ツールカバレッジだけが必要ならそれらを使ってください
— そして `syncytium import` はそれらが生成したものも喜んで取り込みます。

## クイックスタート

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

**Node.js 20+** が必要です。

## 対応環境

| 対象 | サポート内容 |
|---|---|
| **組み込みアダプター（11）** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md（Codex および任意の AGENTS.md ツール） · GEMINI.md |
| **その他の任意のツール** | `syncytium.config.json` 内の[カスタムアダプター](#カスタムアダプター)（コード不要） — 例: Zed、Aider、Continue |
| **MCP クライアント** | 任意の stdio MCP クライアント: Claude Code、Cursor、VS Code Copilot、Cline、OpenCode、Windsurf… |
| **プラットフォーム** | Windows、macOS、Linux。CI は Node 22 と 24 の Ubuntu で検証 |
| **ライブラリとして** | TypeScript / JavaScript（ESM）: `import { SyncytiumEngine } from 'syncytium-md'` |

## 得られるもの

| | |
|---|---|
| **11個の組み込みアダプター** | Cursor、Claude Code、GitHub Copilot、Cline/Roo、Antigravity、Windsurf、Trae、OpenCode、Amazon Kiro、**AGENTS.md**、**GEMINI.md** |
| **スタック対応スターター** | TypeScript、JavaScript、Python、Go、**Rust**、Java、Kotlin、PHP、Ruby、.NET、Swift、Elixir、generic |
| **マルチエージェント安全性** | heartbeat 付きのリースベースワークスペースロック、ハンドオフバトン、100件の監査証跡。ロックは `handoff` を完全にブロックし、`enforceLock: true` を設定すると `sync` もブロックします（デフォルトは助言的な警告 — [強制の範囲](#ロックは実際にどこまで強制されるのか) を参照） |
| **ドリフト検出** | 実際の unified diff、孤立ファイル検出、実際に非ゼロ終了する `--check` フラグ |
| **ライブ3Dグラフ** | WebGL ナレッジコスモス、vault エクスプローラー、Markdown ドキュメントリーダー — `127.0.0.1` にバインド |
| **MCP サーバー** | zod 検証済み入力、正直な安全性アノテーション、組み込みレート制限、復元可能な削除を備えた24ツール |
| **CI + git hooks** | `syncytium ci` と `syncytium hook install` はどちらもドリフトゼロをゲートにします |
| **どこでも `--json`** | すべてのコマンドがエージェントと CI 向けの機械可読出力を返します |

## コマンド

完全な一覧は `syncytium --help` を実行してください。

### コンテキスト

| コマンド | 何をするか |
|---|---|
| `init [name]` | `.syncytium/` をスキャフォールドします。`--template <stack>`、`--force` |
| `sync` | すべてのブリッジファイルを再生成します。`-t/--target`、`--no-prune`、`-f/--force` |
| `watch` | 変更のたびに自動同期します。`-a/--agent` はロックも保持・更新します |
| `diff` | 実際のパッチ付きでドリフトを表示します。**`--check`** は CI で exit 1、`--full` は完全な hunk を表示 |
| `doctor` | 11個のヘルスチェック。各問題に実行可能な `fix:` ヒント付き。`--strict` |
| `lint` | ルール、frontmatter、ADR スキーマを検証します。`--fix` は kebab-case と不足タイトルを修復 |
| `validate` | `syncytium.config.json` とすべてのルールをスキーマに対して検証します。`--fix` |
| `clean` | バナー付きファイルだけを削除します。`--dry-run` |
| `export` | どこにでも貼り付けられる1つのポータブル Markdown バンドル。`--html`、`--max-rule-chars` |
| `import` | 既存の `CLAUDE.md`、`.cursorrules` などを `.syncytium/` へ逆移行します。`--dry-run` |
| `adapters` | 登録済みのすべてのアダプターとターゲットを一覧表示します |
| `status` | プロジェクト + handoff + lock の1画面サマリー |

### ルールと決定事項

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

### マルチエージェント協調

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

### ロックは実際にどこまで強制されるのか？

「エージェントを調整する」と「エージェントを止める」は同じ主張ではないため、正確に示します。

| コマンド | 他の誰かがリースを保持している場合 |
|---|---|
| `lock acquire` | **拒否、exit 1**（`--force` で上書き） |
| `handoff` | **拒否、exit 1** — 解放してからバトンを渡す |
| `sync` | デフォルトで警告。`"enforceLock": true` で **拒否、exit 1** |
| `watch` / その他 | 警告。それらに対してリースは助言的 |

`enforceLock` は **意図的にデフォルトでオフ** です。クラッシュしたエージェントが
ワークスペースを凍結させてはならないため、リースは期限切れになり（デフォルト30分）、
期限切れのリースは奪取可能です。すべての書き込みをデフォルトで強制ブロックすると、
1つの衝突が、人間の介入が必要なデッドロックに置き換わるだけです。ロックは
オプトインしたエージェントを調整します — それは **サンドボックスではなく**、
リースを無視する（または `--force` を実行する）エージェントによるファイル編集を
物理的に防ぐものではありません。Git とレビュープロセスが本当の最後の砦です。

### ガード

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

GitHub Actions では、`syncytium diff --check --format=github` がドリフトした各ファイルに
クリック可能なアノテーションを出力します（`syncytium ci` がインストールするワークフローは
この形式を使用します）。機械可読な出力には `--format=json` を使ってください。

### ナレッジグラフ

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3D ナレッジグラフ](../assets/graph.png)

*生成されたプロジェクトに対する実際の `syncytium graph` コスモス。カテゴリ別に色分けされた
ルールノード、アダプター、生成ファイル、handoff、ADR ノード — 任意のノードをクリックすると
元の Markdown が開きます。*

サーバーは `127.0.0.1` にバインドし、非ループバックの `Host` ヘッダーを拒否します
（DNS リバインディング対策）。`.env*`、`*.pem`、`*.key`、`.git/**` などの
ルート内シークレットの提供も拒否します。

3D ギャラクシー内のツールをクリックすると、それが生成する**実際の Markdown ファイル**が
開きます。`.cursor/rules/` のようなディレクトリターゲットは、その `.mdc` ルールを一覧する
ディレクトリノードになり、各ファイルはドキュメントパネルで開かれ、3D 上でハイライトされます。
アダプターは、ターゲットがディスク上に存在するかどうかに応じて `USED` または `EMPTY` と
マークされます。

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

ハードニングに関する注意: `@latest` ではなく正確なパッケージバージョンを固定し、
`npx` 経由で起動する際は `--ignore-scripts` を渡し、ワークスペースで実際に必要な
MCP コネクタは3〜5個だけに保ち、短命で読み取り専用の認証情報はコマンド引数ではなく
`env` ブロック経由で渡してください。

CLI をすでにインストール済みなら `syncytium mcp` でも構いません。サーバーは
`syncytium_get_context`、`syncytium_handoff`、
`syncytium_create_rule`、`syncytium_update_rule`、`syncytium_remove_rule`、
`syncytium_record_decision`、`syncytium_sync`、`syncytium_diff`、
`syncytium_doctor`、`syncytium_validate`、`syncytium_validate_fix`、
`syncytium_lock_acquire/release/renew/status`、`syncytium_get_graph`、
`syncytium_list_trash`、`syncytium_restore` などを含む24ツールを公開します。
すべての入力は zod で検証され、`additionalProperties: false` でクローズされます。
すべてのプロパティはドキュメント化されており、すべての安定した読み取りツールは
`outputSchema` を宣言し、一致する `structuredContent` を返します。

**組み込み MCP 安全性。** すべてのツールは MCP の `readOnlyHint`、
`destructiveHint`、`idempotentHint`、`openWorldHint` アノテーションを宣言し、
サーバーはツールごとのスライディングウィンドウ方式レート制限（例: 破壊的呼び出しは
1分あたり5回）を強制します。破壊的ツールはデフォルトで `dryRun: true` です。
削除には `dryRun: false` **かつ** `confirm: true` が必要です。ルールと ADR は
削除前に `.syncytium/memory/trash/` 配下へアーカイブされるため、
`syncytium_restore` で操作を取り消せます。`syncytium_doctor` は厳密に読み取り専用です。
これらの制限はサーバー側で強制されるため、クライアントがアノテーションを無視しても有効です。

**MCP Registry。** リポジトリルートには、npm パッケージ、stdio トランスポート、
`mcp` 起動引数を記述する `server.json` マニフェスト（公式
`registry.modelcontextprotocol.io` 形式）があります。
`discoverability` ワークフローは `llms.txt` と `llms-full.txt` を再生成し、
マニフェストをパッケージ（`mcpName` を含む）に対して検証し、GitHub OIDC で公開します
— 保存されたシークレットも手動手順も不要です。ユニットテストがマニフェストの
バージョンを `package.json` に固定しているため、レジストリが古いメタデータを
広告することはありません。

## `.syncytiumignore`

生成ターゲットを `sync` と `diff` の両方から除外します。`**`、`?`、ディレクトリ専用
パターン、`!` による否定を含む、完全な gitignore 構文をサポートします。

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## カスタムアダプター

任意のツールを `syncytium.config.json` で宣言できます — コードは不要です。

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

**ロックは他のエージェントが自分のファイルを編集するのを止めますか？**
いいえ、それは意図的です。ロックはオプトインしたエージェントを調整します。`lock acquire` と
`handoff` は他の誰かがリースを保持している間は拒否され、`sync` は
`enforceLock: true` で拒否するようにでき、リースを無視する（または `--force` を実行する）
エージェントは物理的にブロックされません。正直なスコープは
[ロックは実際にどこまで強制されるのか？](#ロックは実際にどこまで強制されるのか) にあります。

**SyncytiumMD は私のコードをどこかに送信しますか？**
いいえ。テレメトリもクラウドサービスもありません。コンテキストはあなたのリポジトリにあり、
UI サーバーは `127.0.0.1` にバインドします。ネットワークアクセスは、1回限りの npm
インストール（および3Dグラフ用にブラウザが CDN から Three.js を読み込むこと）だけです。

**すでに `CLAUDE.md` / `.cursorrules` があります。最初からやり直す必要がありますか？**
いいえ。`syncytium import` がそれらを `.syncytium/` へ逆移行し、その後 `sync` が
すべての形式で書き戻します。

**サポートされていないツールでも使えますか？**
はい。`syncytium.config.json` にカスタムアダプター（id、ターゲットファイル、任意の
ヘッダー）を追加すれば、組み込みと同じように生成されます。

**これは AGENTS.md に余計な手順を足しただけですか？**
AGENTS.md は出力の1つです。追加されているのはその周囲のワークフローです。ハンドオフ
バトン、ワークスペースリース、ドリフトゲート、MCP サーバー、グラフです。

**オフラインで動作しますか？**
はい。インストール後は動作します。

## 開発

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**色。** ターミナル出力は `picocolors` を使用し、標準の [`NO_COLOR`](https://no-color.org/) と `FORCE_COLOR` 環境変数を尊重します。CI やスクリプトですべての ANSI カラーシーケンスを除去するには `NO_COLOR=1` を設定し、パイプ時にカラー出力を強制するには（`NO_COLOR` が未設定の状態で）`FORCE_COLOR=1` を設定してください。

デモアセットは再現可能で、**実際の** CLI を記録します — 何もモックされていません。

- `npm run demo` — 機能ツアー（init → sync → handoff → drift gate）とライブ3Dグラフ
- `npm run demo:collision` — この README 冒頭の2エージェント衝突デモ

どちらも各ステップの終了コードを検証するため、リースやドリフトゲートの回帰が起きると、
見た目の良い GIF を静かに作る代わりに記録が失敗します。
ffmpeg + ローカル Chromium が必要です。各スクリプトのヘッダーコメントを参照してください。

[CONTRIBUTING.md](../../CONTRIBUTING.md) と
[`.syncytium/architecture.md`](../../.syncytium/architecture.md) を参照してください。

## ストーリー

このプロジェクトは、予算ゼロで YouTube Music アプリに取り組んでいたときに生まれました。
単一著者・低リソースの環境で異なる AI ツールを切り替えて使う中で、同じルールを各ツールに
コピーし続けるのは持続不可能でした。友人の `memory.md` のアイデアが、単一の共有メモリ層へと
発展しました。ルールを `.syncytium/` に一度だけ保持し、各ツール固有の形式へトランスパイルする、
という形です。

SyncytiumMD はその必要から成長しました。1つのソース、マルチエージェント協調のための
ハンドオフバトンとロック、そしてドリフト時に CI を止める `diff --check` です。

## ⭐ もしこれが1回の衝突を防いだなら

SyncytiumMD が2つのエージェント間の静かな衝突を防いだなら — あるいはツール間で同じ
ルールをコピー&ペーストする1時間を節約したなら — スターが他の開発者の発見を助けます。
アイデア、バグ、アダプターの要望は
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) と
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions) で歓迎します。

## ライセンス

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)












