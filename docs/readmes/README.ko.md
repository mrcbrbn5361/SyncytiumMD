<div align="center">

# 🧬 SyncytiumMD

**하나의 컨텍스트. 모든 AI 코딩 도구. 협업하는 에이전트. 드리프트 제로.**

*AGENTS.md는 지침 표준입니다. SyncytiumMD는 그 주변의 워크플로 인프라입니다.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> 참고: 이 번역은 AI 초안입니다. 원어민 검토를 환영합니다.

</div>

---

![두 에이전트가 충돌하고 임대가 두 번째를 거부함](./docs/assets/collision.gif)

*이 도구가 존재하는 실제 실패 모드입니다: Cursor가 작업 공간을 점유한 상태에서 Claude Code가 요청하면, 같은 파일을 조용히 수정하는 대신 **`🚫`와 exit 1**을 받습니다. 그런 다음 누가 임대를 보유 중인지 확인하고, 바통을 기다린 뒤 실제 "완료 / 다음" 상태로 이어받습니다.*

<details>
<summary>전체 기능 둘러보기 (init → sync → handoff → 드리프트 게이트)</summary>

![SyncytiumMD 동작](./docs/assets/demo.gif)

*한 번의 `init`으로 `.syncytium/`을 만들고, `sync`가 각 도구의 브리지 파일을 생성하며, `handoff`가 바통을 넘기고, 생성 파일이 소스와 달라지는 순간 `diff --check`가 CI를 실패시킵니다.*

</details>

---

## 문제

직장에서는 **Cursor**, 터미널에서는 **Claude Code**, PR에서는 **Copilot**, CI에서는 여러 CLI 에이전트를 사용합니다. 각 도구는 자기만의 지침 파일을 원합니다. 결국 같은 규칙의 복사본 4개를 유지하게 되고, 서로 어긋나며, 어떤 에이전트도 어제 다른 에이전트가 무엇을 했는지 모릅니다.

## 아이디어

규칙을 `.syncytium/`에 **한 번만** 두고, 각 도구의 네이티브 형식으로 *트랜스파일*합니다.

```
.syncytium/          정식, 사람이 작성, git 추적
  rules/*.md         코드 스타일, 보안, 테스트, 아키텍처…
  memory/decisions.md  ADR — 프로젝트가 왜 이런지
  HANDOFF.md         라이브 에이전트 바통: 누가 가지고 있고 다음은 무엇인지
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

생성된 모든 파일에는 출처를 알리는 배너가 붙고, 하나라도 어긋나면 `syncytium diff --check`가 CI를 실패시킵니다. `syncytium clean`은 배너가 있는 파일만 삭제하므로 직접 작성한 규칙은 절대 건드리지 않습니다.

## 실제로 하는 일

하나의 CLI에 5가지 기능. 하나씩 도입해도 됩니다.

### 1. 하나의 정식 컨텍스트를 모든 도구로 트랜스파일
`.syncytium/`만 편집하면 됩니다(rules, decisions, HANDOFF, architecture, config). `syncytium sync`가 각 도구의 네이티브 파일을 생성합니다.

### 2. 멀티 에이전트 조정: 바통과 임대
- **핸드오프 바통**: 목표/완료/다음 작업/메모를 기록하고 모든 브리지 파일에 전파, 감사 이력 저장.
- **작업 공간 임대**: `lock acquire`로 시간 제한 임대(기본 30분, heartbeat 갱신). 만료된 임대는 작업 공간을 얼리지 않습니다.

### 3. 실제로 실패하는 드리프트 게이트
`syncytium diff --check`는 드리프트/고아 파일에서 exit 1. `syncytium doctor`는 11개 상태 점검과 `fix:` 힌트를 제공합니다.

### 4. 에이전트가 직접 운영하는 MCP 서버
24개 도구, zod 검증, 안전 주석, 속도 제한, 삭제는 기본 dry-run + 복원 가능.

### 5. 전체 컨텍스트의 3D 지도
`syncytium graph`로 로컬 WebGL 시각화(127.0.0.1 바인딩, 민감 파일 차단).

## 왜 AGENTS.md만으로는 부족한가?

AGENTS.md는 필요합니다. 하지만 "지금 누가 작업 중인가?", "무엇이 끝났고 무엇이 남았나?", "생성본 하나를 수동 수정하고 잊었나?"에는 답하지 못합니다. SyncytiumMD는 핸드오프 바통, 임대 잠금, CI 드리프트 게이트로 이를 해결합니다.

## 빠른 시작

```bash
npx -y -p syncytium-md syncytium init
npx -y -p syncytium-md syncytium sync
npx -y -p syncytium-md syncytium graph
```

Node.js 20+ 필요.

## 지원

| 항목 | 지원 |
|---|---|
| **내장 어댑터 (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md · GEMINI.md |
| **기타 도구** | `syncytium.config.json`의 커스텀 어댑터 |
| **MCP 클라이언트** | 모든 stdio MCP 클라이언트 |
| **플랫폼** | Windows, macOS, Linux |

## 주요 명령

핵심: `init`, `sync`, `watch`, `diff --check`, `doctor`, `lint`, `validate`, `handoff`, `lock`, `graph`, `mcp`, `ci`, `hook`, `import`, `export`.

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

서버는 24개 도구를 제공합니다(`syncytium_lock_acquire/release/renew/status` 포함).

## FAQ

**잠금이 다른 에이전트의 편집을 물리적으로 막나요?** 아니요. opt-in 조정입니다. `enforceLock: true`로 `sync`를 강제할 수 있습니다.

**코드를 외부로 보내나요?** 아니요. 텔레메트리/클라우드 없음. UI는 127.0.0.1 바인딩.

**오프라인 동작?** 설치 후 가능.

## 개발

```bash
npm install
npm run verify
```

**색상:** 터미널 출력은 `picocolors`를 사용하며 [`NO_COLOR`](https://no-color.org/) / `FORCE_COLOR`를 지원합니다.

## 라이선스

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
