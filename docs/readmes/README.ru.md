<div align="center">

# 🧬 SyncytiumMD

**Один контекст. Каждый AI-инструмент для кода. Скоординированные агенты. Ноль дрейфа.**

*AGENTS.md — это стандарт инструкций. SyncytiumMD — инфраструктура рабочего процесса вокруг него.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> Примечание: этот перевод — черновик, созданный ИИ. Приветствуется проверка носителем языка.

</div>

---

![Два агента сталкиваются; аренда отклоняет второго](./docs/assets/collision.gif)

*Реальный сбой: Cursor держит рабочее пространство, Claude Code запрашивает его и получает **`🚫` + exit 1** вместо молчаливого редактирования тех же файлов. Затем он читает аренду, ждёт передачу и продолжает с реальным состоянием «сделано / дальше».*

<details>
<summary>Полный обзор возможностей (init → sync → handoff → проверка дрейфа)</summary>

![SyncytiumMD в действии](./docs/assets/demo.gif)

*`init` создаёт `.syncytium/`, `sync` генерирует bridge-файлы, `handoff` передаёт эстафету, а `diff --check` роняет CI при дрейфе.*

</details>

---

## Проблема

Вы используете **Cursor**, **Claude Code**, **Copilot** и CLI-агентов в CI. Каждый инструмент хочет свой файл инструкций. Правила копируются, расходятся, и никто не знает, что сделали другие.

## Идея

Хранить правила **один раз** в `.syncytium/` и *транспилировать* в нативный формат каждого инструмента.

```
.syncytium/          каноничный, написанный людьми, под git
  rules/*.md         стиль кода, безопасность, тесты, архитектура…
  memory/decisions.md  ADR — почему проект такой
  HANDOFF.md         живая эстафета: кто работает, что дальше
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

## Что делает на самом деле

1. **Единый канонический контекст** в `.syncytium/` (rules, decisions, HANDOFF, architecture, config) → `syncytium sync` генерирует нативные файлы.
2. **Координация агентов**: эстафета handoff + аренда рабочего пространства (`lock acquire/heartbeat/status/release`).
3. **Проверка дрейфа**: `syncytium diff --check` (exit 1), `doctor` с 11 проверками.
4. **MCP-сервер**: 24 инструмента (zod, аннотации безопасности, rate limit, dry-run + корзина/восстановление).
5. **3D-карта контекста**: `syncytium graph` (локально, 127.0.0.1, секреты защищены).

## Почему не просто AGENTS.md?

AGENTS.md полезен, но не отвечает: кто держит workspace? что реально закончено? не отредактировали ли копию вручную? SyncytiumMD добавляет эстафету, аренду и CI-проверку дрейфа.

## Быстрый старт

```bash
npx -y -p syncytium-md syncytium init
npx -y -p syncytium-md syncytium sync
npx -y -p syncytium-md syncytium graph
```

Требуется Node.js 20+.

## Совместимость

| Область | Поддержка |
|---|---|
| **Встроенные адаптеры (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md · GEMINI.md |
| **Другие инструменты** | Пользовательский адаптер в `syncytium.config.json` |
| **MCP-клиенты** | Любой stdio MCP-клиент |
| **Платформы** | Windows, macOS, Linux |

## Основные команды

`init`, `sync`, `watch`, `diff --check`, `doctor`, `lint`, `validate`, `handoff`, `lock`, `graph`, `mcp`, `ci`, `hook`, `import`, `export`.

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

## FAQ

**Блокирует ли lock редактирование физически?** Нет. Это opt-in координация. `enforceLock: true` может блокировать `sync`.

**Отправляется ли код куда-то?** Нет. Без телеметрии и облака. UI привязан к 127.0.0.1.

## Разработка

```bash
npm install
npm run verify
```

**Цвета.** Вывод терминала использует `picocolors` и учитывает [`NO_COLOR`](https://no-color.org/) / `FORCE_COLOR`.

## Лицензия

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
