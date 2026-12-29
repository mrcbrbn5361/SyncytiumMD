<div align="center">
# 🧬 SyncytiumMD
**Un solo contexto. Cada herramienta de IA para programar. Agentes coordinados. Cero deriva.**
*AGENTS.md es el estándar de instrucciones. SyncytiumMD es la infraestructura
de flujo de trabajo que lo rodea.*
[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)
[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)
> Nota: esta traducción es un borrador generado por IA. Se agradece la revisión por hablantes nativos.
</div>
---
![Dos agentes colisionan; el lease rechaza al segundo](../assets/collision.gif)
*El fallo real para el que existe esto: Cursor tiene el espacio de trabajo,
Claude Code lo pide y recibe un **`🚫` con exit 1** en lugar de editar los
mismos archivos en silencio. Luego lee quién tiene el lease, espera el relevo y
continúa con el estado real de "hecho / siguiente".*
<details>
<summary>Y el recorrido completo de funciones (init → sync → handoff → puerta de deriva)</summary>
![SyncytiumMD en acción](../assets/demo.gif)
*Un `init` crea `.syncytium/`, `sync` genera los archivos puente de cada
herramienta, `handoff` pasa el relevo y `diff --check` hace fallar CI en cuanto
un archivo generado se desvía de la fuente de verdad.*
</details>
---
## El problema
Usas **Cursor** en el trabajo, **Claude Code** en la terminal, **Copilot** en
los pull requests y tres agentes CLI en CI. Cada uno quiere su propio archivo de
instrucciones. Así que mantienes cuatro copias de las mismas reglas, se
desalinean y ningún agente sabe qué hicieron los demás ayer.
## La idea

Mantén las reglas **una sola vez**, en `.syncytium/`, y *transpílalas* al
formato nativo de cada herramienta.

```
.syncytium/          canónico, escrito por humanos, seguido por git
  rules/*.md         estilo de código, seguridad, pruebas, arquitectura, …
  memory/decisions.md  ADRs — por qué el proyecto es como es
  HANDOFF.md         relevo en vivo del agente: quién lo tiene, qué sigue
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

Cada archivo generado lleva un banner que indica de dónde viene, y
`syncytium diff --check` hace fallar tu CI si alguno se desvía. `syncytium clean`
solo elimina archivos con banner — tus reglas escritas a mano nunca se tocan.

## Qué hace realmente

Cinco capacidades en una sola CLI. Adóptalas una a una; cada una funciona por sí sola.

### 1. Un contexto canónico, transpilado a cada herramienta

`.syncytium/` es el único lugar que editas:

| Archivo | Qué contiene |
|---|---|
| `rules/*.md` | Tus estándares: estilo de código, seguridad, pruebas, arquitectura… con frontmatter (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADRs: por qué el proyecto es como es |
| `HANDOFF.md` | El relevo en vivo: quién está trabajando, qué está hecho, qué sigue |
| `architecture.md` | El mapa del sistema que ve cada herramienta |
| `syncytium.config.json` | Adaptadores habilitados y opciones |

`syncytium sync` escribe los archivos nativos de cada herramienta habilitada (26
en este repositorio: reglas `.mdc` para Cursor, YAML para Cline/Roo,
`.instructions.md` para Copilot, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`,
`.windsurfrules`, …). Como `.syncytium/` es Markdown plano en git, un cambio de
regla se revisa como cualquier otro diff y todos los agentes leen el mismo texto.

- **Empieza desde tu stack:** `init` genera reglas y un mapa de arquitectura para
  TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP, Ruby, .NET, Swift,
  Elixir o un proyecto genérico.
- **¿Ya tienes configuración?** `syncytium import` migra de vuelta a
  `.syncytium/` los `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … existentes.
- **¿Necesitas excluir una herramienta?** `.syncytiumignore` admite la sintaxis
  completa de gitignore (`**`, `?`, patrones de directorio, negación `!`) tanto en
  `sync` como en `diff`.
- **¿Herramienta no soportada?** Declárala en `syncytium.config.json` como un
  adaptador personalizado — sin código (ver [Adaptadores personalizados](#adaptadores-personalizados)).

### 2. Coordinación multiagente: el relevo y el lease

Dos mecanismos responden "quién está trabajando ahora mismo y dónde lo dejó":

- **Relevo (handoff)** — `syncytium handoff` registra el objetivo, trabajo
  completado, tareas pendientes, archivos tocados y notas, propaga el estado a
  cada archivo puente y añade una entrada al historial de auditoría de 100
  registros (`syncytium log`). El siguiente agente empieza desde el estado real,
  no adivinando.
- **Lease del espacio de trabajo** — `syncytium lock acquire --agent "Cursor"`
  toma un lease por tiempo limitado (30 min por defecto, renovable con
  `heartbeat`, recuperable cuando expira). `lock status` muestra quién lo tiene,
  en qué host/PID y cuándo expira. Los leases expirados nunca congelan un
  espacio de trabajo.

Qué tanto lo aplica cada comando está documentado con precisión en
[¿Cuánto impone realmente el lock?](#cuánto-impone-realmente-el-lock) —
`lock acquire` y `handoff` rechazan con exit 1, `sync` avisa por defecto y
rechaza con `enforceLock: true`. El lease coordina a los agentes que optan por
usarlo; no es una sandbox.

### 3. Una puerta de deriva que sí puede fallar

Las copias generadas se desvían en cuanto alguien edita una a mano.
`syncytium diff` muestra parches unified reales por archivo, y `diff --check`
sale con 1 ante cualquier deriva u huérfano, que es lo que lo hace útil en CI:

```bash
syncytium diff --check        # falla el build si hay deriva
syncytium hook install        # o bloquea el commit localmente
```

`syncytium doctor` ejecuta 11 comprobaciones de salud (directorio, config,
adaptadores, reglas, ADRs, handoff, archivos puente, lock, git hook, puerta CI,
lint) e imprime una sugerencia `fix:` accionable para cada problema. `lint` y
`validate` comprueban el frontmatter de las reglas, el esquema de ADR y la
configuración, y `--fix` repara lo que se puede arreglar mecánicamente.

### 4. Un servidor MCP que los propios agentes pueden operar

En lugar de que el humano ejecute cada comando, el agente puede hacerlo: el
servidor MCP expone **24 herramientas** (`syncytium_get_context`,
`syncytium_handoff`, `syncytium_sync`, `syncytium_diff`,
`syncytium_lock_acquire`, …). Cada entrada se valida con zod y se cierra, cada
herramienta declara anotaciones de seguridad MCP honestas y el servidor aplica
límites de tasa por herramienta dentro del proceso. Las herramientas destructivas
son dry-run por defecto y los borrados se archivan en una papelera de la que se
puede restaurar.

### 5. Un mapa 3D de todo el contexto

`syncytium graph` abre un cosmos WebGL local de tu espacio de trabajo: reglas
coloreadas por categoría, adaptadores, archivos generados, nodos de handoff y
ADR. Haz clic en un nodo para leer el Markdown subyacente; los objetivos de
directorio se vuelven nodos navegables; los adaptadores muestran `USED` o
`EMPTY` según el estado real del disco. Se vincula a `127.0.0.1`, rechaza
cabeceras `Host` no loopback y se niega a servir secretos dentro de la raíz.

## ¿Por qué no usar solo AGENTS.md?

Deberías usar AGENTS.md — es el estándar correcto para *instrucciones
compartidas*, y SyncytiumMD lo genera por ti (junto con todos los demás
formatos). Pero un archivo estándar no puede responder estas preguntas:

- **¿Qué agente tiene el espacio de trabajo ahora mismo?** Cursor y Claude Code
  editando el mismo archivo a la vez producen conflictos silenciosos y costosos.
- **¿Qué terminó realmente el último agente — y qué me dejó a mí?**
- **¿Alguien editó a mano una copia generada y se olvidó de las demás?**

SyncytiumMD es la capa de flujo de trabajo que las responde: un **relevo de
handoff**, un **lock basado en lease** y una **puerta de deriva en CI** — todo
local-first, todo en git, todo expuesto como herramientas MCP para que los
propios agentes puedan operarlo.

| Capacidad | Solo AGENTS.md | SyncytiumMD |
|---|---|---|
| Instrucciones compartidas entre herramientas | ✅ (un archivo, cada herramienta lo relee) | ✅ (formato nativo de cada herramienta, desde una sola fuente) |
| Handoff de agentes con historial de auditoría | ❌ | ✅ |
| Lock de espacio de trabajo basado en lease | ❌ | ✅ |
| Puerta de deriva en CI (diffs unified reales, exit 1) | ❌ | ✅ |
| Servidor MCP para que los agentes se sirvan solos | ❌ | ✅ (24 herramientas validadas con zod) |
| Borrado recuperable de reglas/ADRs | ❌ | ✅ (papelera + restaurar) |
| Grafo de conocimiento 3D de todo el contexto | ❌ | ✅ |
| Reimportar configuraciones existentes | ❌ | ✅ |

## ¿En qué se diferencia de Rulesync, Ruler o conforme?

Esas herramientas (y sus pares) son excelentes **compiladores de reglas**: una
fuente, muchas configuraciones de herramientas. SyncytiumMD también genera
configuraciones — pero la apuesta es distinta: **el problema difícil multiagente
no es *formatear* instrucciones, es *coordinar a los agentes que las leen*.**
Nadie más en este espacio entrega en una sola CLI un relevo auditado, un lease
de espacio de trabajo renovable por el agente, un servidor MCP que opera el
contexto canónico y una vista 3D de todo el contexto del espacio de trabajo.
Rulesync tiene 66 objetivos de herramientas y ninguna coordinación; SyncytiumMD
tiene 11 adaptadores y la coordinación que los incumbentes omiten. Si solo
necesitas cobertura de herramientas, úsalos — y `syncytium import` absorberá con
gusto lo que generaron.

## Inicio rápido

```bash
# `-p syncytium-md` hace que npx ejecute el binario `syncytium` de este paquete
npx -y -p syncytium-md syncytium init          # crea el esqueleto .syncytium/ (stack autodetectado)
npx -y -p syncytium-md syncytium sync          # genera todos los archivos puente
npx -y -p syncytium-md syncytium graph         # abre el grafo de conocimiento 3D

# o instala una vez y quita el prefijo
npm install -g syncytium-md
syncytium init && syncytium sync
```

Requiere **Node.js 20+**.

## Compatible con

| Superficie | Soportado |
|---|---|
| **Adaptadores integrados (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex y cualquier herramienta AGENTS.md) · GEMINI.md |
| **Cualquier otra herramienta** | Un [adaptador personalizado](#adaptadores-personalizados) en `syncytium.config.json` (sin código) — p. ej. Zed, Aider, Continue |
| **Clientes MCP** | Cualquier cliente MCP stdio: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Plataformas** | Windows, macOS y Linux; CI verifica Ubuntu en Node 22 y 24 |
| **Como librería** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## Lo que obtienes

| | |
|---|---|
| **11 adaptadores integrados** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Plantillas por stack** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, genérico |
| **Seguridad multiagente** | Un lock de espacio de trabajo basado en lease con heartbeat, un relevo de handoff y un historial de auditoría de 100 entradas. El lock bloquea `handoff` directamente y bloquea `sync` cuando pones `enforceLock: true` (aviso consultivo por defecto — ver [Aplicación](#cuánto-impone-realmente-el-lock)) |
| **Detección de deriva** | Diffs unified reales, detección de huérfanos y un flag `--check` que realmente sale con código distinto de cero |
| **Grafo 3D en vivo** | Cosmos de conocimiento WebGL, explorador de vault, lector de documentos Markdown — vinculado a `127.0.0.1` |
| **Servidor MCP** | 24 herramientas con entradas validadas con zod, anotaciones de seguridad honestas, límites de tasa integrados y borrados recuperables |
| **CI + git hooks** | `syncytium ci` y `syncytium hook install` ambos exigen cero deriva |
| **`--json` en todas partes** | Cada comando emite salida legible por máquina para agentes y CI |

## Comandos

Ejecuta `syncytium --help` para la lista completa.

### Contexto

| Comando | Qué hace |
|---|---|
| `init [name]` | Crea el esqueleto `.syncytium/`. `--template <stack>`, `--force` |
| `sync` | Regenera todos los archivos puente. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | Auto-sync en cada cambio. `-a/--agent` también mantiene y renueva el lock |
| `diff` | Muestra la deriva con parches reales. **`--check`** sale con 1 en CI, `--full` para hunks completos |
| `doctor` | 11 comprobaciones de salud, cada una con una pista `fix:` accionable. `--strict` |
| `lint` | Valida reglas, frontmatter y esquema ADR. `--fix` corrige kebab-case y títulos faltantes |
| `validate` | Valida `syncytium.config.json` y cada regla contra el esquema. `--fix` |
| `clean` | Elimina solo archivos con banner. `--dry-run` |
| `export` | Un paquete Markdown portátil que puedes pegar en cualquier sitio. `--html`, `--max-rule-chars` |
| `import` | Migra de vuelta `CLAUDE.md`, `.cursorrules`, … existentes a `.syncytium/`. `--dry-run` |
| `adapters` | Lista cada adaptador registrado y sus objetivos |
| `status` | Resumen en una pantalla de proyecto + handoff + lock |

### Reglas y decisiones

```bash
syncytium rules [query]                       # buscar en el catálogo
syncytium rule add --title "..." --body "..." # añadir una regla canónica
syncytium rule show <id>                      # inspeccionar una
syncytium rule update <id> --body-file x.md   # editar en el sitio
syncytium rule remove <id>                    # borrar + limpiar archivos generados

syncytium adr list                            # decisiones arquitectónicas
syncytium adr add --title "..." --context "..." \
                  --decision "..." --consequences "..."
syncytium adr show ADR-006
syncytium adr remove ADR-006
```

### Coordinación multiagente

```bash
syncytium lock acquire --agent "Cursor" --goal "Refactor auth"
syncytium lock heartbeat --agent "Cursor"    # extender el lease
syncytium lock status
syncytium lock release --agent "Cursor"

syncytium handoff -i                          # asistente interactivo
syncytium handoff --from "Cursor" --to "Claude" \
  -s ready_for_review -g "Ship v1" -d "…" -t "…"
syncytium log -n 20                           # historial de auditoría del relevo
```

### ¿Cuánto impone realmente el lock?

Con precisión, porque "coordina agentes" no es lo mismo que "los detiene":

| Comando | Lease en manos de otro agente |
|---|---|
| `lock acquire` | **Rechazado, exit 1** (`--force` lo sobreescribe) |
| `handoff` | **Rechazado, exit 1** — sueltas y luego pasas el relevo |
| `sync` | Avisa por defecto; **rechazado, exit 1** con `"enforceLock": true` |
| `watch` / el resto | Avisa; el lease es consultivo para ellos |

`enforceLock` está **apagado por defecto a propósito**. Un agente caído nunca
debe congelar un espacio de trabajo, por eso los leases expiran (30 min por
defecto) y los leases expirados se pueden tomar; bloquear cada escritura por
defecto cambia una colisión por un bloqueo que necesita a un humano. El lock
coordina a los agentes que optan por usarlo — **no es una sandbox** y no impide
que un agente que lo ignore (o ejecute `--force`) edite archivos. Git y tu
proceso de revisión siguen siendo la defensa real.

### Protecciones

```bash
syncytium hook install      # bloquea commits si hay deriva
syncytium hook install --auto-sync   # o simplemente re-sincroniza en cada commit
syncytium ci                # puerta de deriva .github/workflows/syncytium.yml
syncytium ci --force        # regenera un workflow existente
```

En GitHub Actions, `syncytium diff --check --format=github` emite anotaciones
clicables en cada archivo desviado (el workflow instalado por `syncytium ci`
usa este formato). Usa `--format=json` para salida legible por máquina.

### Grafo de conocimiento

```bash
syncytium graph                        # cosmos WebGL 3D + explorador de vault
syncytium graph --category ide         # aislar adaptadores IDE
syncytium graph --compact              # ocultar nodos de archivos y etiquetas
syncytium graph --no-open --port 4000
```

![Grafo de conocimiento 3D de SyncytiumMD](../assets/graph.png)

*El cosmos real de `syncytium graph` para un proyecto generado: nodos de reglas
coloreados por categoría, adaptadores, archivos generados, nodos de handoff y
ADR — haz clic en cualquier nodo para abrir el Markdown subyacente.*

El servidor se vincula a `127.0.0.1` y rechaza cabeceras `Host` no loopback
(protección contra DNS rebinding). Se niega a servir `.env*`, `*.pem`, `*.key`,
`.git/**` y otros secretos dentro de la raíz.

Al hacer clic en una herramienta en la galaxia 3D se abren los **archivos
Markdown reales** que genera: los objetivos de directorio como `.cursor/rules/`
se convierten en nodos de directorio que listan sus reglas `.mdc`, cada archivo
se abre en el panel de documentos y se resalta en 3D, y los adaptadores se
marcan como `USED` o `EMPTY` según existan sus objetivos en disco.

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

Notas de endurecimiento: fija la versión exacta del paquete en lugar de
`@latest`, pasa `--ignore-scripts` al lanzar con `npx`, mantén solo los 3-5
conectores MCP que un espacio de trabajo realmente necesita y pasa cualquier
credencial de corta vida y solo lectura por el bloque `env` en lugar de por
argumentos de comando.

O `syncytium mcp` si ya tienes la CLI instalada. El servidor expone 24
herramientas, incluyendo `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` y más.
Cada entrada se valida con zod y se cierra con `additionalProperties: false`;
cada propiedad está documentada; cada herramienta de lectura estable declara un
`outputSchema` y devuelve un `structuredContent` coincidente.

**Seguridad MCP integrada.** Cada herramienta anuncia anotaciones MCP
`readOnlyHint`, `destructiveHint`, `idempotentHint` y `openWorldHint`, y el
servidor aplica un límite de tasa por herramienta con ventana deslizante (por
ejemplo 5 llamadas destructivas por minuto). Las herramientas destructivas son
`dryRun: true` por defecto; borrar requiere `dryRun: false` **y**
`confirm: true`. Las reglas y ADRs se archivan en `.syncytium/memory/trash/`
antes de eliminarse, así que `syncytium_restore` puede deshacer la operación.
`syncytium_doctor` es estrictamente de solo lectura. Estos límites se aplican en
el servidor, así que se mantienen incluso cuando un cliente ignora las
anotaciones.

**MCP Registry.** La raíz del repositorio incluye un manifiesto `server.json`
(formato oficial de `registry.modelcontextprotocol.io`) que describe el paquete
npm, el transporte stdio y el argumento de lanzamiento `mcp`. El workflow de
`discoverability` regenera `llms.txt` y `llms-full.txt`, verifica el manifiesto
contra el paquete (incluyendo `mcpName`) y lo publica con GitHub OIDC — sin
secretos almacenados y sin pasos manuales. Una prueba unitaria fija la versión
del manifiesto a `package.json` para que el registro nunca anuncie metadatos
obsoletos.

## `.syncytiumignore`

Excluye objetivos generados tanto de `sync` como de `diff`. Sintaxis completa de
gitignore, incluyendo `**`, `?`, patrones solo de directorio y negación `!`:

```
# No gestionar estas herramientas
.cursorrules
.github/instructions/

# Excepto esta
!.github/instructions/keep.md
```

## Adaptadores personalizados

Declara cualquier herramienta en `syncytium.config.json` — sin código:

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

## Uso como librería

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**¿El lock impide que otro agente edite mis archivos?**
No, y es deliberado. Coordina a los agentes que optan por usarlo: `lock acquire`
y `handoff` rechazan mientras otro tiene el lease, `sync` puede configurarse para
rechazar con `enforceLock: true`, y un agente que ignora el lease (o ejecuta
`--force`) no queda bloqueado físicamente. El alcance honesto está en
[¿Cuánto impone realmente el lock?](#cuánto-impone-realmente-el-lock).

**¿SyncytiumMD envía mi código a algún sitio?**
No. No hay telemetría ni servicio en la nube; el contexto vive en tu repositorio
y el servidor de UI se vincula a `127.0.0.1`. El acceso a red es solo la
instalación npm única (y la carga de Three.js desde un CDN por parte del
navegador para el grafo 3D).

**Ya tengo `CLAUDE.md` / `.cursorrules`. ¿Tengo que empezar de cero?**
No. `syncytium import` los migra de vuelta a `.syncytium/` y luego `sync` los
vuelve a escribir en cada formato.

**¿Puedo usarlo con una herramienta que no soporta?**
Sí. Añade un adaptador personalizado en `syncytium.config.json` (id, archivo
destino, cabecera opcional) y se generará como los integrados.

**¿Es solo AGENTS.md con pasos extra?**
AGENTS.md es una de las salidas. Lo extra es el flujo de trabajo alrededor:
relevo de handoff, lease del espacio de trabajo, puerta de deriva, servidor MCP
y grafo.

**¿Funciona sin conexión?**
Sí, una vez instalado.

## Desarrollo

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Colores.** La salida de terminal usa `picocolors` y respeta las variables de
entorno estándar [`NO_COLOR`](https://no-color.org/) y `FORCE_COLOR`: define
`NO_COLOR=1` en CI o scripts para quitar todas las secuencias de color ANSI, o
`FORCE_COLOR=1` (con `NO_COLOR` sin definir) para forzar salida con color al
hacer pipe.

Los recursos de demo son reproducibles y graban la CLI **real** — nada está
simulado:

- `npm run demo` — el recorrido de funciones (init → sync → handoff → puerta de deriva) y el grafo 3D en vivo
- `npm run demo:collision` — la colisión de dos agentes al inicio de este README

Ambos verifican el código de salida de cada paso, así que una regresión en el
lease o la puerta de deriva hace fallar la grabación en lugar de producir un GIF
más bonito en silencio. Necesita ffmpeg + un Chromium local; ver el comentario
de cabecera en cada script.

Ver [CONTRIBUTING.md](../../CONTRIBUTING.md) y
[`.syncytium/architecture.md`](../../.syncytium/architecture.md).

## Historia

Este proyecto nació mientras trabajaba en una app de YouTube Music, con cero
presupuesto. Cambiar entre distintas herramientas de IA en una configuración de
un solo autor y pocos recursos hizo insostenible copiar las mismas reglas en
cada herramienta. La idea de `memory.md` de un amigo se convirtió en una capa
única de memoria compartida: mantener las reglas una sola vez en `.syncytium/`
y transpilarlas al formato de cada herramienta.
SyncytiumMD creció a partir de esa necesidad: una fuente, un relevo de handoff
y un lock para coordinación multiagente, y `diff --check` para detener CI ante
la deriva.
## ⭐ Si te ahorra una colisión
Si SyncytiumMD te ahorra un conflicto silencioso entre dos agentes — o una hora
de copiar y pegar las mismas reglas entre herramientas — una estrella ayuda a
que otros desarrolladores lo encuentren. Ideas, bugs y peticiones de adaptadores
son bienvenidos en
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) y
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions).
## Licencia
MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
