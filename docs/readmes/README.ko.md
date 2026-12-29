<div align="center">

# 🧬 SyncytiumMD

**하나의 컨텍스트. 모든 AI 코딩 도구. 조율된 에이전트. 드리프트 제로.**

*AGENTS.md는 지침 표준입니다. SyncytiumMD는 그 주변의 워크플로 인프라입니다.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> 참고: 이 번역은 AI 초안입니다. 원어민 검토를 환영합니다.

</div>

---

![두 에이전트가 충돌하고, 리스가 두 번째 에이전트를 거부합니다](../assets/collision.gif)

*이 프로젝트가 존재하는 실제 실패 모드: Cursor가 워크스페이스를 잡고 있는 동안
Claude Code가 요청하면, 같은 파일을 조용히 수정하는 대신 **`🚫`와 종료 코드 1**을
받습니다. 그런 다음 누가 리스를 보유 중인지 확인하고, 바통을 기다린 뒤, 실제
"완료 / 다음" 상태를 이어받아 작업을 넘겨받습니다.*

<details>
<summary>전체 기능 투어 보기 (init → sync → handoff → drift gate)</summary>

![SyncytiumMD in action](../assets/demo.gif)

*하나의 `init`이 `.syncytium/`을 스캐폴딩하고, `sync`가 각 도구의 브리지 파일을 생성하며,
`handoff`가 바통을 넘기고, 생성된 파일이 원본 소스에서 벗어나는 순간 `diff --check`가 CI를
실패시킵니다.*

</details>

---

## 문제

당신은 직장에서 **Cursor**를 쓰고, 터미널에서는 **Claude Code**를 쓰고, 풀 리퀘스트에서는
**Copilot**을 쓰며, CI에서는 세 개의 CLI 에이전트를 돌립니다. 각 도구는 저마다의 지침 파일을
원합니다. 그래서 같은 규칙의 복사본 네 개를 유지하게 되고, 그것들은 서로 어긋나며(drift),
어떤 에이전트도 다른 에이전트가 어제 무엇을 했는지 알지 못합니다.

## 아이디어

규칙은 `.syncytium/`에 **한 번만** 두고, 각 도구의 네이티브 포맷으로 *트랜스파일*합니다.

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

생성된 모든 파일에는 어디서 왔는지 알려주는 배너가 포함되며, 그중 하나라도 어긋나면
`syncytium diff --check`가 CI를 실패시킵니다. `syncytium clean`은 배너가 붙은 파일만
제거하므로, 직접 작성한 규칙은 절대 건드리지 않습니다.

## 실제로 하는 일

하나의 CLI에 다섯 가지 기능이 들어 있습니다. 하나씩 도입해도 되고, 각각 독립적으로 동작합니다.

### 1. 하나의 정식(canonical) 컨텍스트를 모든 도구로 트랜스파일

`.syncytium/`이 유일한 편집 지점입니다:

| 파일 | 들어 있는 내용 |
|---|---|
| `rules/*.md` | 코드 스타일, 보안, 테스트, 아키텍처 등 당신의 기준 — 프론트매터(`id`, `title`, `globs`, `alwaysApply`, `tags`) 포함 |
| `memory/decisions.md` | ADR: 프로젝트가 왜 이런 형태인지에 대한 기록 |
| `HANDOFF.md` | 라이브 바통: 누가 작업 중인지, 무엇이 끝났는지, 다음은 무엇인지 |
| `architecture.md` | 모든 도구가 볼 수 있는 시스템 지도 |
| `syncytium.config.json` | 활성화된 어댑터와 옵션 |

`syncytium sync`는 활성화된 각 도구의 네이티브 파일(이 저장소 기준 26개: Cursor용 `.mdc`
규칙, Cline/Roo용 YAML, Copilot용 `.instructions.md`, `CLAUDE.md`, `AGENTS.md`,
`GEMINI.md`, `.windsurfrules` 등)을 작성합니다. `.syncytium/`은 git에 있는 평범한 Markdown이기
때문에, 규칙 변경은 다른 diff처럼 리뷰할 수 있고 모든 에이전트가 같은 텍스트를 읽습니다.

- **스택에서 시작:** `init`은 TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP,
  Ruby, .NET, Swift, Elixir 또는 일반 프로젝트에 맞는 규칙과 아키텍처 맵을 시드합니다.
- **이미 설정 파일이 있나요?** `syncytium import`가 기존 `CLAUDE.md`, `.cursorrules`,
  `GEMINI.md` 등을 `.syncytium/`으로 역이관(reverse-migrate)합니다.
- **특정 도구를 제외해야 하나요?** `.syncytiumignore`는 `sync`와 `diff` 모두에서 완전한
  gitignore 문법(`**`, `?`, 디렉터리 패턴, `!` 부정)을 지원합니다.
- **지원되지 않는 도구인가요?** `syncytium.config.json`에 커스텀 어댑터로 선언하면 됩니다
  — 코드가 필요 없습니다([커스텀 어댑터](#커스텀-어댑터) 참고).

### 2. 멀티 에이전트 조율: 바통과 리스

"지금 누가 작업 중이며, 어디에서 멈췄는가"에 답하는 두 가지 메커니즘이 있습니다:

- **핸드오프 바통** — `syncytium handoff`는 목표, 완료된 작업, 보류 중인 작업, 건드린 파일,
  메모를 기록하고, 그 상태를 모든 브리지 파일에 전파하며, 100개 항목의 감사 추적
  (`syncytium log`)에 추가합니다. 다음 에이전트는 추측 대신 실제 상태에서 시작합니다.
- **워크스페이스 리스** — `syncytium lock acquire --agent "Cursor"`는 시간 제한 리스(기본 30분,
  `heartbeat`로 연장 가능, 만료 후 탈취 가능)를 획득합니다. `lock status`는 누가 어느
  호스트/PID에서 리스를 보유 중이며 언제 만료되는지 보여줍니다. 만료된 리스는 워크스페이스를
  절대 멈추게 하지 않습니다.

각 명령이 이를 얼마나 강하게 강제하는지는
[리스가 실제로 얼마나 강제하나요?](#리스가-실제로-얼마나-강제하나요)에 정확히 문서화되어 있습니다.
`lock acquire`와 `handoff`는 종료 코드 1로 거부하고, `sync`는 기본적으로 경고만 하며
`enforceLock: true`일 때 거부합니다. 리스는 옵트인한 에이전트를 조율할 뿐, 샌드박스가 아닙니다.

### 3. 실제로 실패할 수 있는 드리프트 게이트

누군가 생성된 복사본을 손으로 편집하는 순간 복사본은 어긋납니다.
`syncytium diff`는 파일별 실제 unified patch를 보여주고, `diff --check`는 어떤 드리프트나
고아(orphan)에서도 종료 코드 1을 반환하므로 CI에서 사용할 수 있습니다:

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

`syncytium doctor`는 11가지 상태 점검(디렉터리, 설정, 어댑터, 규칙, ADR, 핸드오프, 브리지 파일,
락, git hook, CI 게이트, lint)을 실행하고 모든 문제에 대해 실행 가능한 `fix:` 힌트를 출력합니다.
`lint`와 `validate`는 규칙 프론트매터, ADR 스키마, 설정을 검사하며, `--fix`는 기계적으로 고칠 수
있는 것을 복구합니다.

### 4. 에이전트가 스스로 조작할 수 있는 MCP 서버

사람이 모든 명령을 실행하는 대신, 에이전트가 직접 할 수 있습니다: MCP 서버는 **24개의 도구**
(`syncytium_get_context`, `syncytium_handoff`, `syncytium_sync`, `syncytium_diff`,
`syncytium_lock_acquire`, …)를 노출합니다. 모든 입력은 zod로 검증되고 닫혀 있으며, 모든 도구는
정직한 MCP 안전성 주석을 선언하고, 서버는 도구별 속도 제한을 프로세스 내에서 강제합니다.
파괴적 도구는 기본적으로 dry-run이며, 삭제된 항목은 복원 가능한 휴지통에 보관됩니다.

### 5. 전체 컨텍스트의 3D 지도

`syncytium graph`는 워크스페이스의 로컬 WebGL 우주를 엽니다: 카테고리별로 색칠된 규칙,
어댑터, 생성된 파일, 핸드오프 및 ADR 노드가 보입니다. 노드를 클릭하면 기반 Markdown을 읽을 수
있고, 디렉터리 타깃은 탐색 가능한 노드가 되며, 어댑터는 실제 디스크 상태에 따라 `USED` 또는
`EMPTY`를 표시합니다. 서버는 `127.0.0.1`에 바인딩되고, 루프백이 아닌 `Host` 헤더를 거부하며,
루트 내 시크릿 제공을 거부합니다.

## 왜 그냥 AGENTS.md를 쓰지 않나요?

AGENTS.md는 사용해야 합니다 — *공유 지침*을 위한 올바른 표준이며, SyncytiumMD는 (다른 모든
포맷과 함께) 이를 생성해 줍니다. 하지만 표준 파일 하나로는 다음 질문에 답할 수 없습니다:

- **지금 어떤 에이전트가 워크스페이스를 가지고 있나요?** Cursor와 Claude Code가 같은 파일을
  동시에 편집하면 조용하고 비용이 큰 충돌이 발생합니다.
- **마지막 에이전트가 실제로 무엇을 끝냈고, 무엇을 남겼나요?**
- **누군가 생성된 복사본 하나를 손으로 고치고 나머지는 잊어버렸나요?**

SyncytiumMD는 이에 답하는 워크플로 레이어입니다: **핸드오프 바통**, **리스 기반 락**,
**CI 드리프트 게이트** — 모두 로컬 우선, 모두 git 추적, 모두 에이전트가 스스로 조작할 수
있도록 MCP 도구로 노출됩니다.

| 기능 | AGENTS.md만 사용 | SyncytiumMD |
|---|---|---|
| 도구 간 공유 지침 | ✅ (도구별 에이전트가 하나의 파일을 다시 읽음) | ✅ (하나의 소스에서 모든 도구의 네이티브 포맷으로) |
| 감사 추적이 있는 에이전트 핸드오프 | ❌ | ✅ |
| 리스 기반 워크스페이스 락 | ❌ | ✅ |
| CI 드리프트 게이트 (실제 unified diff, 종료 코드 1) | ❌ | ✅ |
| 에이전트가 스스로 사용하는 MCP 서버 | ❌ | ✅ (24개의 zod 검증 도구) |
| 규칙/ADR의 복구 가능한 삭제 | ❌ | ✅ (휴지통 + 복원) |
| 전체 컨텍스트의 3D 지식 그래프 | ❌ | ✅ |
| 기존 설정 역가져오기(import) | ❌ | ✅ |

## Rulesync, Ruler, conforme와는 무엇이 다른가요?

이 도구들(그리고 유사한 도구들)은 훌륭한 **규칙 컴파일러**입니다: 하나의 소스, 많은 도구 설정.
SyncytiumMD도 설정을 생성합니다 — 하지만 관점이 다릅니다: **어려운 멀티 에이전트 문제는
지침을 *포맷팅*하는 것이 아니라, 지침을 읽는 에이전트를 *조율*하는 것입니다.** 이 분야에서
감사 추적이 있는 핸드오프 바통, 에이전트가 갱신할 수 있는 워크스페이스 리스, 정식 컨텍스트
자체를 조작하는 MCP 서버, 전체 워크스페이스 컨텍스트의 3D 뷰를 하나의 CLI에 담아 제공하는
도구는 없습니다. Rulesync는 66개의 도구 타깃이 있지만 조율 기능은 없고, SyncytiumMD는 11개의
어댑터와 기존 도구들이 건너뛴 조율 기능을 제공합니다. 도구 커버리지만 필요하다면 그것들을
사용하세요 — `syncytium import`가 그것들이 생성한 것을 기꺼이 흡수할 것입니다.

## 빠른 시작

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

**Node.js 20+**가 필요합니다.

## 호환 대상

| 영역 | 지원 |
|---|---|
| **내장 어댑터 (11개)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex 및 모든 AGENTS.md 도구) · GEMINI.md |
| **그 외 모든 도구** | `syncytium.config.json`의 [커스텀 어댑터](#커스텀-어댑터) (코드 불필요) — 예: Zed, Aider, Continue |
| **MCP 클라이언트** | 모든 stdio MCP 클라이언트: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **플랫폼** | Windows, macOS, Linux; CI는 Node 22 및 24에서 Ubuntu를 검증 |
| **라이브러리로 사용** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## 제공되는 것

| | |
|---|---|
| **11개의 내장 어댑터** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **스택 인식 스타터** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, generic |
| **멀티 에이전트 안전장치** | 하트비트가 있는 리스 기반 워크스페이스 락, 핸드오프 바통, 100개 항목의 감사 추적. 락은 `handoff`를 즉시 차단하고 `enforceLock: true` 설정 시 `sync`도 차단합니다(기본값은 권고 경고 — [강제 적용](#리스가-실제로-얼마나-강제하나요) 참고) |
| **드리프트 감지** | 실제 unified diff, 고아 감지, 그리고 실제로 0이 아닌 종료 코드를 반환하는 `--check` 플래그 |
| **라이브 3D 그래프** | WebGL 지식 코스모스, 볼트 탐색기, Markdown 문서 리더 — `127.0.0.1`에 바인딩 |
| **MCP 서버** | zod 검증 입력, 정직한 안전성 주석, 내장 속도 제한, 복구 가능한 삭제를 갖춘 24개 도구 |
| **CI + git hooks** | `syncytium ci`와 `syncytium hook install` 모두 드리프트 제로를 게이트로 사용 |
| **모든 곳에 `--json`** | 모든 명령이 에이전트와 CI를 위한 기계 판독 가능 출력을 제공 |

## 명령어

전체 목록은 `syncytium --help`를 실행하세요.

### 컨텍스트

| 명령어 | 동작 |
|---|---|
| `init [name]` | `.syncytium/` 스캐폴딩. `--template <stack>`, `--force` |
| `sync` | 모든 브리지 파일 재생성. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | 변경될 때마다 자동 동기화. `-a/--agent`는 락을 유지하고 갱신함 |
| `diff` | 실제 패치와 함께 드리프트 표시. **`--check`**는 CI에서 종료 코드 1 반환, `--full`은 전체 hunk 표시 |
| `doctor` | 각각 실행 가능한 `fix:` 힌트가 있는 11가지 상태 점검. `--strict` |
| `lint` | 규칙, 프론트매터, ADR 스키마 검증. `--fix`는 kebab-case와 누락된 제목을 복구 |
| `validate` | `syncytium.config.json`과 모든 규칙을 스키마 기준으로 검증. `--fix` |
| `clean` | 배너가 붙은 파일만 삭제. `--dry-run` |
| `export` | 어디에나 붙여넣을 수 있는 하나의 이식 가능한 Markdown 번들. `--html`, `--max-rule-chars` |
| `import` | 기존 `CLAUDE.md`, `.cursorrules` 등을 `.syncytium/`으로 역이관. `--dry-run` |
| `adapters` | 등록된 모든 어댑터와 타깃 목록 |
| `status` | 프로젝트 + 핸드오프 + 락 요약을 한 화면에 표시 |

### 규칙 & 결정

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

### 멀티 에이전트 조율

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

### 리스가 실제로 얼마나 강제하나요?

"에이전트를 조율한다"는 말이 "에이전트를 멈춘다"와 같은 주장은 아니므로, 정확히 적습니다:

| 명령어 | 다른 누군가가 리스를 보유 중일 때 |
|---|---|
| `lock acquire` | **거부, 종료 코드 1** (`--force`로 재정의 가능) |
| `handoff` | **거부, 종료 코드 1** — 릴리스한 다음 바통을 넘겨야 함 |
| `sync` | 기본적으로 경고; `"enforceLock": true`이면 **거부, 종료 코드 1** |
| `watch` / 나머지 | 경고; 이들에 대해서 리스는 권고(advisory) 수준 |

`enforceLock`은 **의도적으로 기본값이 꺼져 있습니다**. 크래시된 에이전트가 워크스페이스를
영원히 멈추게 해서는 안 되기 때문에, 리스는 만료되고(기본 30분) 만료된 리스는 탈취 가능합니다.
기본적으로 모든 쓰기를 하드 블록하면 한 번의 충돌을 사람의 개입이 필요한 교착 상태로 바꾸게
됩니다. 락은 옵트인한 에이전트를 조율할 뿐이며, 리스를 무시하거나 `--force`를 실행하는
에이전트가 파일을 편집하는 것을 물리적으로 막는 **샌드박스가 아닙니다**. Git과 리뷰 프로세스가
진짜 안전망입니다.

### 가드

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

GitHub Actions에서 `syncytium diff --check --format=github`는 드리프트된 각 파일에 클릭 가능한
주석을 출력합니다(`syncytium ci`가 설치하는 워크플로는 이 포맷을 사용합니다). 기계 판독 가능한
출력에는 `--format=json`을 사용하세요.

### 지식 그래프

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3D knowledge graph](../assets/graph.png)

*생성된 프로젝트에 대한 실제 `syncytium graph` 코스모스: 카테고리별로 색칠된 규칙 노드, 어댑터,
생성된 파일, 핸드오프 및 ADR 노드 — 어떤 노드든 클릭하면 기반 Markdown이 열립니다.*

서버는 `127.0.0.1`에 바인딩되며 루프백이 아닌 `Host` 헤더를 거부합니다(DNS 리바인딩 가드).
`.env*`, `*.pem`, `*.key`, `.git/**` 및 기타 루트 내 시크릿 제공을 거부합니다.

3D 갤럭시에서 도구를 클릭하면 해당 도구가 생성하는 **실제 Markdown 파일**이 열립니다:
`.cursor/rules/` 같은 디렉터리 타깃은 `.mdc` 규칙 목록을 보여주는 디렉터리 노드가 되고, 각
파일은 문서 패널에서 열리며 3D에서 강조 표시되고, 어댑터는 타깃이 디스크에 존재하는지에 따라
`USED` 또는 `EMPTY`로 표시됩니다.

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

강화(hardening) 참고 사항: `@latest` 대신 정확한 패키지 버전을 고정하고, `npx`로 실행할 때
`--ignore-scripts`를 전달하고, 워크스페이스에 실제로 필요한 3-5개의 MCP 커넥터만 유지하고,
수명이 짧은 읽기 전용 자격 증명은 명령 인자가 아니라 `env` 블록을 통해 전달하세요.

또는 CLI가 이미 설치되어 있다면 `syncytium mcp`를 사용하세요. 서버는
`syncytium_get_context`, `syncytium_handoff`, `syncytium_create_rule`,
`syncytium_update_rule`, `syncytium_remove_rule`, `syncytium_record_decision`,
`syncytium_sync`, `syncytium_diff`, `syncytium_doctor`, `syncytium_validate`,
`syncytium_validate_fix`, `syncytium_lock_acquire/release/renew/status`,
`syncytium_get_graph`, `syncytium_list_trash`, `syncytium_restore` 등을 포함한 24개 도구를
노출합니다.
모든 입력은 zod로 검증되고 `additionalProperties: false`로 닫혀 있으며, 모든 속성은 문서화되어
있고, 모든 안정적인 읽기 도구는 `outputSchema`를 선언하고 일치하는 `structuredContent`를
반환합니다.

**내장 MCP 안전장치.** 모든 도구는 MCP `readOnlyHint`, `destructiveHint`, `idempotentHint`,
`openWorldHint` 주석을 광고하며, 서버는 도구별 슬라이딩 윈도우 속도 제한(예: 분당 파괴적 호출
5회)을 강제합니다. 파괴적 도구는 기본적으로 `dryRun: true`이며, 삭제에는 `dryRun: false`와
`confirm: true`가 **모두** 필요합니다. 규칙과 ADR은 제거 전에 `.syncytium/memory/trash/` 아래에
보관되므로 `syncytium_restore`가 작업을 되돌릴 수 있습니다. `syncytium_doctor`는 엄격하게
읽기 전용입니다. 이러한 제한은 서버 측에서 강제되므로 클라이언트가 주석을 무시해도 유효합니다.

**MCP Registry.** 저장소 루트에는 npm 패키지, stdio 전송, `mcp` 실행 인자를 설명하는
`server.json` 매니페스트(공식 `registry.modelcontextprotocol.io` 포맷)가 있습니다.
`discoverability` 워크플로는 `llms.txt`와 `llms-full.txt`를 재생성하고, 패키지에 대해
매니페스트(`mcpName` 포함)를 검증한 뒤, GitHub OIDC로 게시합니다. 저장된 시크릿도 수동 단계도
없습니다. 단위 테스트가 매니페스트 버전을 `package.json`에 고정해 레지스트리가 오래된 메타데이터를
광고하지 않도록 합니다.

## `.syncytiumignore`

`sync`와 `diff` 모두에서 생성된 타깃을 제외합니다. `**`, `?`, 디렉터리 전용 패턴, `!` 부정을
포함한 완전한 gitignore 문법을 지원합니다:

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## 커스텀 어댑터

`syncytium.config.json`에 어떤 도구든 선언하세요 — 코드가 필요 없습니다:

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

## 라이브러리 사용

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**락이 다른 에이전트가 내 파일을 편집하는 것을 막나요?**
아니요, 그리고 그것은 의도적입니다. 락은 옵트인한 에이전트를 조율합니다: 다른 누군가가 리스를
보유 중이면 `lock acquire`와 `handoff`가 거부되고, `sync`는 `enforceLock: true`로 거부하도록
설정할 수 있으며, 리스를 무시하거나 `--force`를 실행하는 에이전트는 물리적으로 차단되지 않습니다.
정직한 범위는 [리스가 실제로 얼마나 강제하나요?](#리스가-실제로-얼마나-강제하나요)에 있습니다.

**SyncytiumMD가 내 코드를 어딘가로 보내나요?**
아니요. 텔레메트리도 없고 클라우드 서비스도 없습니다. 컨텍스트는 당신의 저장소에 있으며, UI
서버는 `127.0.0.1`에 바인딩됩니다. 네트워크 접근은 일회성 npm 설치(그리고 3D 그래프를 위해
브라우저가 CDN에서 Three.js를 로드하는 것)뿐입니다.

**이미 `CLAUDE.md` / `.cursorrules`가 있습니다. 처음부터 다시 시작해야 하나요?**
아니요. 처음부터 다시 시작할 필요가 없습니다. `syncytium import`가 기존 설정을 `.syncytium/`으로
역이관(reverse-migrate)한 다음, `sync`가 그것들을 모든 포맷으로 다시 생성합니다.

**지원하지 않는 도구와 함께 사용할 수 있나요?**
네. `syncytium.config.json`에 커스텀 어댑터(id, target file, 선택적 header)를 추가하면,
내장 어댑터와 같은 방식으로 생성됩니다.

**그냥 AGENTS.md에 절차가 추가된 것 아닌가요?**
AGENTS.md는 출력물 중 하나일 뿐입니다. 추가되는 것은 그 주변의 워크플로입니다: 핸드오프 바통,
워크스페이스 리스, 드리프트 게이트, MCP 서버, 그리고 그래프.

**오프라인에서도 작동하나요?**
네. 한 번 설치한 뒤에는 오프라인에서도 작동합니다.

## 개발

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**색상.** 터미널 출력은 `picocolors`를 사용하며 표준 [`NO_COLOR`](https://no-color.org/) 및
`FORCE_COLOR` 환경 변수를 따릅니다: CI나 스크립트에서 모든 ANSI 색상 시퀀스를 제거하려면
`NO_COLOR=1`을 설정하고, 파이핑 시 컬러 출력을 강제하려면 (`NO_COLOR`가 설정되지 않은 상태에서)
`FORCE_COLOR=1`을 설정하세요.

데모 에셋은 재현 가능하며 **실제** CLI를 기록합니다 — 어떤 것도 모킹되지 않습니다:

- `npm run demo` — 기능 투어 (init → sync → handoff → drift gate) 및 라이브 3D 그래프
- `npm run demo:collision` — 이 README 상단의 두 에이전트 충돌

둘 다 모든 단계의 종료 코드를 단정(assert)하므로, 리스나 드리프트 게이트의 회귀는 더 보기 좋은
GIF를 조용히 만드는 대신 녹화를 실패시킵니다.
ffmpeg + 로컬 Chromium이 필요합니다. 각 스크립트의 헤더 주석을 참고하세요.

[CONTRIBUTING.md](../../CONTRIBUTING.md) 및
[`.syncytium/architecture.md`](../../.syncytium/architecture.md)를 참고하세요.

## 이야기

이 프로젝트는 예산이 전혀 없는 상태에서 YouTube Music 앱을 작업하던 중 탄생했습니다.
1인 저자원 환경에서 서로 다른 AI 도구들을 오가다 보니, 같은 규칙을 각 도구에 복사하는 것이
지속 가능하지 않았습니다. 친구의 `memory.md` 아이디어가 하나의 공유 메모리 레이어로 발전했습니다:
규칙을 `.syncytium/`에 한 번만 두고 각 도구의 포맷으로 트랜스파일하는 방식입니다.

SyncytiumMD는 그 필요에서 자랐습니다: 하나의 소스, 멀티 에이전트 조율을 위한 핸드오프 바통과 락,
그리고 드리프트 시 CI를 멈추는 `diff --check`.

## ⭐ 한 번의 충돌이라도 막아준다면

SyncytiumMD가 두 에이전트 사이의 조용한 충돌을 막아주었거나 — 도구 간에 같은 규칙을 복사하느라
쓰던 한 시간을 아껴주었다면 — 스타가 다른 개발자들이 이 프로젝트를 찾는 데 도움이 됩니다. 아이디어,
버그, 어댑터 요청은
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues)와
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions)에 환영합니다.

## 라이선스

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)


















