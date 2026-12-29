<div align="center">

# 🧬 SyncytiumMD
**Один контекст. Каждый AI-инструмент для кодинга. Скоординированные агенты. Ноль дрейфа.**
*AGENTS.md — это стандарт инструкций. SyncytiumMD — инфраструктура рабочего
процесса вокруг него.*
[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)
[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)
> Примечание: этот перевод — черновик, созданный ИИ. Приветствуется проверка носителем языка.
</div>
---
![Два агента сталкиваются; аренда отказывает второму](../assets/collision.gif)
*Именно тот сценарий сбоя, ради которого это существует: Cursor удерживает
рабочее пространство, Claude Code запрашивает его и получает **`🚫` с exit 1**
вместо того, чтобы молча редактировать те же файлы. Затем он видит, кто держит
аренду, ждёт эстафету и берёт управление с реальным состоянием «сделано /
дальше».*
<details>
<summary>А вот и полный обзор возможностей (init → sync → handoff → drift gate)</summary>
![SyncytiumMD в действии](../assets/demo.gif)
*Один `init` создаёт `.syncytium/`, `sync` генерирует bridge-файлы для каждого
инструмента, `handoff` передаёт эстафету, а `diff --check` роняет CI в тот
момент, когда сгенерированный файл расходится с источником истины.*
</details>
---

## Проблема
Вы используете **Cursor** на работе, **Claude Code** в терминале, **Copilot** в
pull request'ах и три CLI-агента в CI. Каждый из них хочет свой собственный файл
инструкций. В итоге вы поддерживаете четыре копии одних и тех же правил, они
расходятся, и ни один агент не знает, что остальные делали вчера.

## Идея
Храните правила **один раз** в `.syncytium/` и *транслируйте* их в нативный
формат каждого инструмента.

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
Каждый сгенерированный файл содержит баннер с указанием источника, а
`syncytium diff --check` роняет ваш CI, если любой из них расходится.
`syncytium clean` удаляет только файлы с баннером — ваши написанные вручную
правила никогда не затрагиваются.

## Что он реально делает

Пять возможностей в одном CLI. Внедряйте их по одной; каждая работает сама по
себе.

### 1. Один канонический контекст, транслируемый в каждый инструмент

`.syncytium/` — единственное место, которое вы редактируете:
| Файл | Что в нём хранится |
|---|---|
| `rules/*.md` | Ваши стандарты — стиль кода, безопасность, тестирование, архитектура… с frontmatter (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADR: почему проект устроен именно так |
| `HANDOFF.md` | Живая эстафета: кто работает, что сделано, что дальше |
| `architecture.md` | Карта системы, которую видит каждый инструмент |
| `syncytium.config.json` | Включённые адаптеры и настройки |
`syncytium sync` записывает нативные файлы каждого включённого инструмента (26
штук в этом репозитории: правила `.mdc` для Cursor, YAML для Cline/Roo,
`.instructions.md` для Copilot, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`,
`.windsurfrules`, …). Поскольку `.syncytium/` — это обычный Markdown в git,
изменение правила можно ревьюить как любой другой diff, и каждый агент читает
один и тот же текст.
- **Начните со своего стека:** `init` создаёт правила и карту архитектуры для
  TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP, Ruby, .NET, Swift,
  Elixir или обычного проекта.
- **Уже есть конфиги?** `syncytium import` выполняет обратную миграцию
  существующих `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … в `.syncytium/`.
- **Нужно исключить инструмент?** `.syncytiumignore` поддерживает полный
  синтаксис gitignore (`**`, `?`, паттерны директорий, отрицание `!`) и для
  `sync`, и для `diff`.
- **Нет поддержки инструмента?** Объявите его в `syncytium.config.json` как
  пользовательский адаптер — без кода (см. [Пользовательские адаптеры](#пользовательские-адаптеры)).

### 2. Координация нескольких агентов: эстафета и аренда

Два механизма отвечают на вопрос «кто работает прямо сейчас и где он
остановился»:
- **Эстафета handoff** — `syncytium handoff` записывает цель, выполненную
  работу, ожидающие задачи, затронутые файлы и заметки, распространяет состояние
  во все bridge-файлы и добавляет запись в журнал аудита из 100 записей
  (`syncytium log`). Следующий агент начинает с реального состояния, а не
  гадает.
- **Аренда рабочего пространства** — `syncytium lock acquire --agent "Cursor"`
  берёт ограниченную по времени аренду (по умолчанию 30 мин, продлевается через
  `heartbeat`, перехватывается после истечения). `lock status` показывает, кто
  её держит, на каком хосте/PID и когда она истекает. Истёкшие аренды никогда
  не блокируют рабочее пространство навсегда.
Насколько строго каждая команда это применяет, точно описано в разделе
[Насколько сильно lock реально ограничивает?](#насколько-сильно-lock-реально-ограничивает)
— `lock acquire` и `handoff` отказывают с exit 1, `sync` по умолчанию
предупреждает и отказывает при `enforceLock: true`. Аренда координирует агентов,
которые на неё подписаны; это не песочница.

### 3. Гейт дрейфа, который действительно может упасть

Сгенерированные копии расходятся в тот момент, когда кто-то вручную правит одну
из них. `syncytium diff` показывает настоящие unified-патчи по каждому файлу, а
`diff --check` завершается с кодом 1 при любом дрейфе или сироте — именно это
делает его пригодным для CI:

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```
`syncytium doctor` выполняет 11 проверок здоровья (директория, конфиг, адаптеры,
правила, ADR, handoff, bridge-файлы, lock, git hook, CI gate, lint) и печатает
практичную подсказку `fix:` для каждой проблемы. `lint` и `validate` проверяют
frontmatter правил, схему ADR и конфиг, а `--fix` чинит то, что можно
исправить механически.

### 4. MCP-сервер, которым агенты могут управлять сами

Вместо того чтобы человек запускал каждую команду, это может делать агент:
MCP-сервер предоставляет **24 инструмента** (`syncytium_get_context`,
`syncytium_handoff`, `syncytium_sync`, `syncytium_diff`,
`syncytium_lock_acquire`, …). Каждый вход валидируется через zod и закрыт,
каждый инструмент объявляет честные аннотации безопасности MCP, а сервер
применяет лимиты частоты по инструментам прямо в процессе. Деструктивные
инструменты по умолчанию работают в режиме dry-run, а удаления архивируются в
корзину, из которой их можно восстановить.

### 5. 3D-карта всего контекста

`syncytium graph` открывает локальный WebGL-космос вашего рабочего пространства:
узлы правил, раскрашенные по категориям, адаптеры, сгенерированные файлы, узлы
handoff и ADR. Кликните по узлу, чтобы прочитать исходный Markdown; цели-директории
становятся узлами, по которым можно переходить; адаптеры показывают `USED` или
`EMPTY` по реальному состоянию диска. Сервер привязывается к `127.0.0.1`,
отклоняет нелокальные заголовки `Host` и отказывается отдавать секреты из корня
проекта.

## Почему бы просто не использовать AGENTS.md?

AGENTS.md стоит использовать — это правильный стандарт для *общих инструкций*,
и SyncytiumMD генерирует его для вас (вместе со всеми остальными форматами). Но
файл стандарта не может ответить на такие вопросы:
- **Какой агент прямо сейчас владеет рабочим пространством?** Cursor и Claude
  Code, редактирующие один и тот же файл одновременно, порождают тихие и
  дорогие конфликты.
- **Что предыдущий агент действительно закончил — и что он оставил мне?**
- **Не отредактировал ли кто-то вручную одну сгенерированную копию и не забыл
  про остальные?**
SyncytiumMD — это слой рабочего процесса, который отвечает на них:
**эстафета handoff**, **блокировка на основе аренды** и **гейт дрейфа в CI** —
всё локально, всё отслеживается в git, всё доступно как MCP-инструменты, чтобы
агенты могли управлять этим сами.

| Возможность | Только AGENTS.md | SyncytiumMD |
|---|---|---|
| Общие инструкции для разных инструментов | ✅ (один файл, каждый инструмент перечитывает его) | ✅ (нативный формат каждого инструмента из одного источника) |
| Передача работы агенту с журналом аудита | ❌ | ✅ |
| Блокировка рабочего пространства на основе аренды | ❌ | ✅ |
| Гейт дрейфа в CI (настоящие unified diff, exit 1) | ❌ | ✅ |
| MCP-сервер, чтобы агенты сами получали доступ | ❌ | ✅ (24 инструмента с валидацией zod) |
| Восстанавливаемое удаление правил/ADR | ❌ | ✅ (корзина + восстановление) |
| 3D-граф знаний всего контекста | ❌ | ✅ |
| Обратный импорт существующих конфигов | ❌ | ✅ |

## Чем это отличается от Rulesync, Ruler или conforme?

Эти инструменты (и похожие на них) — отличные **компиляторы правил**: один
источник, много конфигов инструментов. SyncytiumMD тоже генерирует конфиги — но
ставка другая: **сложная проблема мультиагентной работы — это не *форматирование*
инструкций, а *координация агентов, которые их читают*.** Никто другой в этой
нише не поставляет в одном CLI проверяемую эстафету handoff, продлеваемую агентом
аренду рабочего пространства, MCP-сервер, который сам управляет каноническим
контекстом, и 3D-представление всего контекста рабочего пространства. У Rulesync
66 целевых инструментов и нет координации; у SyncytiumMD 11 адаптеров и
координация, которую конкуренты пропускают. Если вам нужно только покрытие
инструментов — используйте их, а `syncytium import` с удовольствием поглотит то,
что они сгенерировали.

## Быстрый старт

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

Требуется **Node.js 20+**.

## С чем работает

| Поверхность | Поддержка |
|---|---|
| **Встроенные адаптеры (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex и любой инструмент с AGENTS.md) · GEMINI.md |
| **Любой другой инструмент** | [Пользовательский адаптер](#пользовательские-адаптеры) в `syncytium.config.json` (без кода) — например Zed, Aider, Continue |
| **MCP-клиенты** | Любой stdio MCP-клиент: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Платформы** | Windows, macOS и Linux; CI проверяет Ubuntu на Node 22 и 24 |
| **Как библиотека** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## Что вы получаете

| | |
|---|---|
| **11 встроенных адаптеров** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Стартовые шаблоны под стек** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, generic |
| **Безопасность для нескольких агентов** | Блокировка рабочего пространства на основе аренды с heartbeat, эстафета handoff и журнал аудита на 100 записей. Lock жёстко блокирует `handoff` и блокирует `sync`, если вы установите `enforceLock: true` (по умолчанию — предупреждение; см. [Применение](#насколько-сильно-lock-реально-ограничивает)) |
| **Обнаружение дрейфа** | Настоящие unified diff, обнаружение сирот и флаг `--check`, который действительно возвращает ненулевой код |
| **Живой 3D-граф** | WebGL-космос знаний, обозреватель хранилища, просмотр Markdown-документов — привязка к `127.0.0.1` |
| **MCP-сервер** | 24 инструмента с валидацией входов через zod, честными аннотациями безопасности, встроенными лимитами частоты и восстанавливаемыми удалениями |
| **CI + git hooks** | `syncytium ci` и `syncytium hook install` оба блокируют при любом дрейфе |
| **`--json` везде** | Каждая команда выдаёт машиночитаемый вывод для агентов и CI |

## Команды

Запустите `syncytium --help`, чтобы увидеть полный список.

### Контекст

| Команда | Что делает |
|---|---|
| `init [name]` | Создаёт `.syncytium/`. `--template <stack>`, `--force` |
| `sync` | Перегенерирует все bridge-файлы. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | Автосинхронизация при каждом изменении. `-a/--agent` также удерживает и продлевает lock |
| `diff` | Показывает дрейф с настоящими патчами. **`--check`** завершается с кодом 1 в CI, `--full` для полных hunk'ов |
| `doctor` | 11 проверок здоровья, каждая с практичной подсказкой `fix:`. `--strict` |
| `lint` | Проверяет правила, frontmatter и схему ADR. `--fix` чинит kebab-case и отсутствующие заголовки |
| `validate` | Проверяет `syncytium.config.json` и каждое правило по схеме. `--fix` |
| `clean` | Удаляет только файлы с баннером. `--dry-run` |
| `export` | Один переносимый Markdown-бандл, который можно вставить куда угодно. `--html`, `--max-rule-chars` |
| `import` | Обратная миграция существующих `CLAUDE.md`, `.cursorrules`, … в `.syncytium/`. `--dry-run` |
| `adapters` | Список всех зарегистрированных адаптеров и их целей |
| `status` | Сводка проекта + handoff + lock на одном экране |

### Правила и решения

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

### Координация нескольких агентов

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

### Насколько сильно lock реально ограничивает?

Точно, потому что «координирует агентов» — это не то же самое, что «останавливает
их»:

| Команда | Аренда удерживается кем-то другим |
|---|---|
| `lock acquire` | **Отказ, exit 1** (`--force` переопределяет) |
| `handoff` | **Отказ, exit 1** — вы освобождаете аренду, затем передаёте эстафету |
| `sync` | По умолчанию предупреждает; **отказ, exit 1** при `"enforceLock": true` |
| `watch` / остальные | Предупреждают; для них аренда носит рекомендательный характер |

`enforceLock` **намеренно выключен по умолчанию**. Упавший агент никогда не
должен замораживать рабочее пространство, поэтому аренды истекают (по умолчанию
30 мин), а истёкшие аренды можно перехватить; жёсткая блокировка каждой записи
по умолчанию меняет одну коллизию на дедлок, для которого нужен человек. Lock
координирует агентов, которые на него подписаны — это **не песочница** и он не
мешает агенту, который его игнорирует (или запускает `--force`), редактировать
файлы. Git и ваш процесс ревью остаются настоящей страховкой.

### Защиты

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

В GitHub Actions `syncytium diff --check --format=github` выводит кликабельные
аннотации для каждого файла с дрейфом (workflow, установленный `syncytium ci`,
использует этот формат). Используйте `--format=json` для машиночитаемого вывода.

### Граф знаний

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![3D-граф знаний SyncytiumMD](../assets/graph.png)

*Настоящий космос `syncytium graph` для сгенерированного проекта: узлы правил,
раскрашенные по категориям, адаптеры, сгенерированные файлы, узлы handoff и
ADR — кликните по любому узлу, чтобы открыть исходный Markdown.*

Сервер привязывается к `127.0.0.1` и отклоняет нелокальные заголовки `Host`
(защита от DNS-rebinding). Он отказывается отдавать `.env*`, `*.pem`, `*.key`,
`.git/**` и другие секреты из корня проекта.

Клик по инструменту в 3D-галактике открывает **реальные Markdown-файлы**,
которые он генерирует: цели-директории, такие как `.cursor/rules/`, становятся
узлами-директориями со списком их правил `.mdc`, каждый файл открывается в
панели документа и подсвечивается в 3D, а адаптеры помечаются как `USED` или
`EMPTY` в зависимости от того, существуют ли их цели на диске.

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

Примечания по усилению безопасности: закрепите точную версию пакета вместо
`@latest`, передавайте `--ignore-scripts` при запуске через `npx`, оставляйте
только 3-5 MCP-коннекторов, которые реально нужны рабочему пространству, и
передавайте любые краткоживущие учётные данные только для чтения через блок
`env`, а не через аргументы команды.

Или `syncytium mcp`, если CLI уже установлен. Сервер предоставляет 24
инструмента, включая `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` и другие.
Каждый вход валидируется через zod и закрыт с `additionalProperties: false`;
каждое свойство документировано; каждый стабильный инструмент чтения объявляет
`outputSchema` и возвращает соответствующий `structuredContent`.

**Встроенная безопасность MCP.** Каждый инструмент объявляет MCP-аннотации
`readOnlyHint`, `destructiveHint`, `idempotentHint` и `openWorldHint`, а сервер
применяет лимит частоты со скользящим окном на инструмент (например, 5
деструктивных вызовов в минуту). Деструктивные инструменты по умолчанию работают
в режиме `dryRun: true`; для удаления нужны `dryRun: false` **и**
`confirm: true`. Правила и ADR архивируются в `.syncytium/memory/trash/` перед
удалением, поэтому `syncytium_restore` может отменить операцию.
`syncytium_doctor` строго read-only. Эти ограничения применяются на стороне
сервера, поэтому они работают даже тогда, когда клиент игнорирует аннотации.

**MCP Registry.** В корне репозитория находится манифест `server.json`
(официальный формат `registry.modelcontextprotocol.io`), описывающий npm-пакет,
stdio-транспорт и аргумент запуска `mcp`. Workflow `discoverability`
перегенерирует `llms.txt` и `llms-full.txt`, проверяет манифест относительно
пакета (включая `mcpName`) и публикует его с помощью GitHub OIDC — без
сохранённого секрета и без ручных шагов. Юнит-тест привязывает версию манифеста
к `package.json`, чтобы реестр никогда не рекламировал устаревшие метаданные.

## `.syncytiumignore`

Исключает сгенерированные цели и из `sync`, и из `diff`. Полный синтаксис
gitignore, включая `**`, `?`, паттерны только для директорий и отрицание `!`:

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## Пользовательские адаптеры

Объявите любой инструмент в `syncytium.config.json` — код не нужен:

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

## Использование как библиотеки

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**Блокирует ли lock другого агента от редактирования моих файлов?**
Нет, и это сделано намеренно. Он координирует агентов, которые на него
подписаны: `lock acquire` и `handoff` отказывают, пока кто-то другой держит
аренду, `sync` можно заставить отказать с `enforceLock: true`, а агент, который
игнорирует аренду (или запускает `--force`), физически не блокируется. Честные
границы описаны в
[Насколько сильно lock реально ограничивает?](#насколько-сильно-lock-реально-ограничивает).

**Отправляет ли SyncytiumMD мой код куда-либо?**
Нет. Здесь нет телеметрии и облачного сервиса; контекст живёт в вашем
репозитории, а UI-сервер привязывается к `127.0.0.1`. Сетевой доступ — это
только одноразовая установка npm (и загрузка браузером Three.js из CDN для
3D-графа).

**У меня уже есть `CLAUDE.md` / `.cursorrules`. Нужно ли начинать с нуля?**
Нет. `syncytium import` выполнит обратную миграцию в `.syncytium/`, затем `sync`
запишет их обратно во всех форматах.

**Можно ли использовать его с инструментом, который не поддерживается?**
Да. Добавьте пользовательский адаптер в `syncytium.config.json` (id, целевой
файл, необязательный заголовок), и он будет генерироваться как встроенные.

**Это просто AGENTS.md с лишними шагами?**
AGENTS.md — один из результатов. Лишнее — это рабочий процесс вокруг него:
эстафета handoff, аренда рабочего пространства, гейт дрейфа, MCP-сервер и граф.

**Работает ли это офлайн?**
Да, после установки.

## Разработка

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Цвета.** Вывод в терминале использует `picocolors` и учитывает стандартные
переменные окружения [`NO_COLOR`](https://no-color.org/) и `FORCE_COLOR`:
установите `NO_COLOR=1` в CI или скриптах, чтобы убрать все ANSI-последовательности
цвета, или `FORCE_COLOR=1` (при неустановленном `NO_COLOR`), чтобы принудительно
включить цветной вывод при пайпинге.

Демо-ассеты воспроизводимы и записывают **реальный** CLI — ничего не
имитируется:

- `npm run demo` — обзор возможностей (init → sync → handoff → drift gate) и
  живой 3D-граф
- `npm run demo:collision` — коллизия двух агентов в верхней части этого README

Оба проверяют код выхода каждого шага, поэтому регрессия в аренде или гейте
дрейфа ломает запись вместо того, чтобы тихо создать более красивый GIF.
Нужны ffmpeg + локальный Chromium; см. комментарий в заголовке каждого скрипта.
См. [CONTRIBUTING.md](../../CONTRIBUTING.md) и
[`.syncytium/architecture.md`](../../.syncytium/architecture.md).

## История
Этот проект родился во время работы над приложением YouTube Music при нулевом
бюджете. Переключение между разными AI-инструментами в одиночной, ограниченной
по ресурсам среде сделало копирование одних и тех же правил в каждый инструмент
невыносимым. Идея `memory.md` от друга превратилась в единый общий слой памяти:
хранить правила один раз в `.syncytium/` и транслировать их в собственный формат
каждого инструмента.
SyncytiumMD вырос из этой потребности: один источник, эстафета handoff и lock
для координации нескольких агентов, а также `diff --check`, чтобы останавливать
CI при дрейфе.

## ⭐ Если это спасёт вас от одной коллизии
Если SyncytiumMD спасёт вас от тихого конфликта между двумя агентами — или от
часа копирования одних и тех же правил между инструментами — звезда поможет
другим разработчикам его найти. Идеи, баги и запросы на адаптеры приветствуются в
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) и
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions).

## Лицензия
MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
