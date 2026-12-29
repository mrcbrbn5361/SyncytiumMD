<div align="center">

# 🧬 SyncytiumMD

**Um contexto. Todas as ferramentas de IA para código. Agentes coordenados. Zero deriva.**
*AGENTS.md é o padrão de instruções. SyncytiumMD é a infraestrutura de fluxo de trabalho ao redor dele.*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

</div>

> Nota: esta tradução é um rascunho gerado por IA. Revisão por falante nativo é bem-vinda.

---

![Dois agentes colidem; o lease recusa o segundo](../assets/collision.gif)

*O modo de falha real para o qual isto existe: o Cursor detém o workspace, o Claude
Code pede acesso e recebe um **`🚫` com exit 1** em vez de editar silenciosamente os
mesmos arquivos. Em seguida, ele lê quem detém o lease, espera pelo bastão e assume
com o estado real de "feito / próximo".*

<details>
<summary>E o tour completo de recursos (init → sync → handoff → drift gate)</summary>

![SyncytiumMD em ação](../assets/demo.gif)

*Um único `init` cria a estrutura de `.syncytium/`, o `sync` gera os arquivos de ponte de cada ferramenta,
o `handoff` passa o bastão e o `diff --check` faz o CI falhar no momento em que um arquivo gerado
diverge da fonte da verdade.*

</details>

---

## O problema

Você usa o **Cursor** no trabalho, o **Claude Code** no terminal, o **Copilot** em
pull requests e três agentes de CLI no CI. Cada um quer seu próprio arquivo de
instruções. Então você mantém quatro cópias das mesmas regras, elas divergem e nenhum
agente sabe o que os outros fizeram ontem.

## A ideia

Mantenha as regras **uma única vez**, em `.syncytium/`, e *transpile* para o
formato nativo de cada ferramenta.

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

Cada arquivo gerado carrega um banner indicando de onde veio, e o
`syncytium diff --check` faz o seu CI falhar se algum deles divergir. O `syncytium clean`
remove apenas arquivos marcados com o banner — suas regras escritas à mão nunca são tocadas.

## O que ele realmente faz

Cinco capacidades em uma única CLI. Adote uma de cada vez; cada uma funciona sozinha.

### 1. Um contexto canônico, transpilado para cada ferramenta

`.syncytium/` é o único lugar que você edita:

| Arquivo | O que fica ali |
|---|---|
| `rules/*.md` | Seus padrões — estilo de código, segurança, testes, arquitetura… com frontmatter (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADRs: por que o projeto é do jeito que é |
| `HANDOFF.md` | O bastão ao vivo: quem está trabalhando, o que está feito, o que vem a seguir |
| `architecture.md` | O mapa do sistema que toda ferramenta vê |
| `syncytium.config.json` | Adaptadores habilitados e opções |

O `syncytium sync` escreve os arquivos nativos de cada ferramenta habilitada (26 deles neste
repositório: regras `.mdc` para o Cursor, YAML para Cline/Roo, `.instructions.md` para o
Copilot, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.windsurfrules`, …). Como
`.syncytium/` é Markdown simples no git, uma mudança de regra é revisável como qualquer
outro diff, e todos os agentes leem o mesmo texto.

- **Comece pela sua stack:** o `init` cria regras e um mapa de arquitetura para
  TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP, Ruby, .NET, Swift,
  Elixir ou um projeto genérico.
- **Já tem configurações?** O `syncytium import` faz migração reversa das configurações existentes
  `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … para dentro de `.syncytium/`.
- **Precisa excluir uma ferramenta?** O `.syncytiumignore` suporta a sintaxe completa do gitignore
  (`**`, `?`, padrões de diretório, negação `!`) tanto para `sync` quanto para `diff`.
- **Ferramenta não suportada?** Declare-a em `syncytium.config.json` como um adaptador customizado
  — sem precisar de código (veja [Adaptadores customizados](#adaptadores-customizados)).

### 2. Coordenação multiagente: o bastão e o lease

Dois mecanismos respondem "quem está trabalhando agora e onde deixou as coisas":

- **Bastão de handoff** — o `syncytium handoff` registra o objetivo, o trabalho concluído,
  as tarefas pendentes, os arquivos tocados e as notas, propaga o estado para cada arquivo de ponte
  e acrescenta a uma trilha de auditoria de 100 entradas (`syncytium log`). O próximo agente
  começa a partir do estado real em vez de adivinhar.
- **Lease do workspace** — o `syncytium lock acquire --agent "Cursor"` obtém um
  lease por tempo limitado (30 min por padrão, renovável com `heartbeat`, roubável quando
  expirado). O `lock status` mostra quem o detém, em qual host/PID e quando
  expira. Leases expirados nunca congelam um workspace.

Quão fortemente cada comando aplica isso está documentado com precisão em
[Quanto o lock realmente impõe?](#quanto-o-lock-realmente-impõe)
— `lock acquire` e `handoff` recusam com exit 1, `sync` avisa por padrão e
recusa com `enforceLock: true`. O lease coordena agentes que optam por participar; não
é um sandbox.

### 3. Um portão de deriva que realmente pode falhar

Cópias geradas divergem no momento em que alguém edita uma delas manualmente.
O `syncytium diff` mostra patches unificados reais por arquivo, e o `diff --check` sai com 1
em qualquer deriva ou órfão, que é o que o torna utilizável em CI:

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

O `syncytium doctor` executa 11 verificações de saúde (diretório, config, adaptadores, regras,
ADRs, handoff, arquivos de ponte, lock, git hook, portão de CI, lint) e imprime uma
dica acionável `fix:` para cada problema. `lint` e `validate` verificam o frontmatter das regras,
o schema dos ADRs e a config, e `--fix` corrige o que for mecanicamente
corrigível.

### 4. Um servidor MCP que os próprios agentes podem operar

Em vez de o humano executar cada comando, o agente pode: o servidor MCP
expõe **24 ferramentas** (`syncytium_get_context`, `syncytium_handoff`,
`syncytium_sync`, `syncytium_diff`, `syncytium_lock_acquire`, …). Cada entrada é
validada por zod e fechada, cada ferramenta declara anotações honestas de segurança MCP, e
o servidor aplica limites de taxa por ferramenta em processo. Ferramentas destrutivas são
dry-run por padrão e as exclusões são arquivadas em uma lixeira da qual você pode restaurar.

### 5. Um mapa 3D de todo o contexto

O `syncytium graph` abre um cosmos WebGL local do seu workspace: regras coloridas
por categoria, adaptadores, arquivos gerados, nós de handoff e ADR. Clique em um nó para
ler o Markdown subjacente; alvos de diretório viram nós navegáveis; adaptadores
mostram `USED` ou `EMPTY` a partir do estado real do disco. Ele faz bind em `127.0.0.1`, rejeita
cabeçalhos `Host` que não sejam loopback e se recusa a servir segredos na raiz.

## Por que não usar apenas o AGENTS.md?

Você deve usar o AGENTS.md — é o padrão certo para *instruções compartilhadas*,
e o SyncytiumMD o gera para você (junto com todos os outros formatos). Mas um
arquivo padrão não consegue responder a estas perguntas:

- **Qual agente está com o workspace agora?** Cursor e Claude Code editando
  o mesmo arquivo ao mesmo tempo produzem conflitos silenciosos e caros.
- **O que o último agente realmente terminou — e o que deixou para mim?**
- **Alguém editou manualmente uma cópia gerada e esqueceu as outras?**

O SyncytiumMD é a camada de fluxo de trabalho que responde a isso: um **bastão de handoff**, um
**lock baseado em lease** e um **portão de deriva no CI** — tudo local-first, tudo rastreado no git,
tudo exposto como ferramentas MCP para que os próprios agentes possam operá-los.

| Capacidade | Só AGENTS.md | SyncytiumMD |
|---|---|---|
| Instruções compartilhadas entre ferramentas | ✅ (um arquivo, agentes por ferramenta o releem) | ✅ (formato nativo de cada ferramenta, a partir de uma fonte) |
| Handoff de agente com trilha de auditoria | ❌ | ✅ |
| Lock de workspace baseado em lease | ❌ | ✅ |
| Portão de deriva no CI (diffs unificados reais, exit 1) | ❌ | ✅ |
| Servidor MCP para agentes se servirem sozinhos | ❌ | ✅ (24 ferramentas validadas por zod) |
| Exclusão recuperável de regras/ADRs | ❌ | ✅ (lixeira + restauração) |
| Grafo de conhecimento 3D de todo o contexto | ❌ | ✅ |
| Importação reversa de configs existentes | ❌ | ✅ |

## Como isso é diferente de Rulesync, Ruler ou conforme?

Essas ferramentas (e pares como elas) são excelentes **compiladores de regras**: uma fonte,
muitas configs de ferramentas. O SyncytiumMD também gera configs — mas a aposta é diferente:
**o problema difícil multiagente não é *formatar* instruções, é
*coordenar os agentes que as leem*.** Ninguém mais neste espaço entrega um
bastão de handoff auditado, um lease de workspace renovável por agente, um servidor MCP que
opera o próprio contexto canônico e uma visão 3D de todo o contexto do workspace
em uma única CLI. O Rulesync tem 66 alvos de ferramentas e nenhuma coordenação; o SyncytiumMD
tem 11 adaptadores e a coordenação que os incumbentes ignoram. Se cobertura de ferramentas é tudo
o que você precisa, use-os — e o `syncytium import` vai absorver com prazer o que eles
geraram.

## Início rápido

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

Requer **Node.js 20+**.

## Funciona com

| Superfície | Suportado |
|---|---|
| **Adaptadores integrados (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex e qualquer ferramenta AGENTS.md) · GEMINI.md |
| **Qualquer outra ferramenta** | Um [adaptador customizado](#adaptadores-customizados) em `syncytium.config.json` (sem código) — por exemplo, Zed, Aider, Continue |
| **Clientes MCP** | Qualquer cliente MCP stdio: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Plataformas** | Windows, macOS e Linux; o CI verifica Ubuntu no Node 22 e 24 |
| **Como biblioteca** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## O que você recebe

| | |
|---|---|
| **11 adaptadores integrados** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Starters por stack** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, genérico |
| **Segurança multiagente** | Um lock de workspace baseado em lease com heartbeat, um bastão de handoff e uma trilha de auditoria de 100 entradas. O lock bloqueia o `handoff` imediatamente e bloqueia o `sync` quando você define `enforceLock: true` (aviso consultivo por padrão — veja [Aplicação](#quanto-o-lock-realmente-impõe)) |
| **Detecção de deriva** | Diffs unificados reais, detecção de órfãos e uma flag `--check` que realmente sai com código diferente de zero |
| **Grafo 3D ao vivo** | Cosmos de conhecimento WebGL, explorador de vault, leitor de documentos Markdown — vinculado a `127.0.0.1` |
| **Servidor MCP** | 24 ferramentas com entradas validadas por zod, anotações honestas de segurança, limites de taxa integrados e exclusões recuperáveis |
| **CI + git hooks** | `syncytium ci` e `syncytium hook install` ambos fazem o gate com deriva zero |
| **`--json` em todo lugar** | Todo comando emite saída legível por máquina para agentes e CI |

## Comandos

Execute `syncytium --help` para a lista completa.

### Contexto

| Comando | O que faz |
|---|---|
| `init [name]` | Cria a estrutura de `.syncytium/`. `--template <stack>`, `--force` |
| `sync` | Regenera todos os arquivos de ponte. `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | Sincroniza automaticamente a cada mudança. `-a/--agent` também mantém e renova o lock |
| `diff` | Mostra deriva com patches reais. **`--check`** sai com 1 no CI, `--full` para hunks completos |
| `doctor` | 11 verificações de saúde, cada uma com uma dica acionável `fix:`. `--strict` |
| `lint` | Valida regras, frontmatter e schema de ADR. `--fix` corrige kebab-case e títulos ausentes |
| `validate` | Valida `syncytium.config.json` e cada regra contra o schema. `--fix` |
| `clean` | Exclui apenas arquivos marcados com o banner. `--dry-run` |
| `export` | Um único bundle Markdown portátil que você pode colar em qualquer lugar. `--html`, `--max-rule-chars` |
| `import` | Faz migração reversa de `CLAUDE.md`, `.cursorrules`, … existentes para `.syncytium/`. `--dry-run` |
| `adapters` | Lista cada adaptador registrado e seus alvos |
| `status` | Resumo em uma tela do projeto + handoff + lock |

### Regras e decisões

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

### Coordenação multiagente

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

### Quanto o lock realmente impõe?

Precisamente, porque "ele coordena agentes" não é a mesma afirmação que "ele os
impede":

| Comando | Lease mantido por outra pessoa |
|---|---|
| `lock acquire` | **Recusado, exit 1** (`--force` sobrescreve) |
| `handoff` | **Recusado, exit 1** — você libera, depois passa o bastão |
| `sync` | Avisa por padrão; **recusado, exit 1** com `"enforceLock": true` |
| `watch` / o restante | Avisa; o lease é consultivo para eles |

`enforceLock` está **desligado por padrão de propósito**. Um agente travado nunca deve
congelar um workspace, então os leases expiram (padrão 30 min) e leases expirados são
roubáveis; bloquear rigidamente toda escrita por padrão troca uma colisão por um
deadlock que precisa de um humano. O lock coordena agentes que optam por participar — **não é
um sandbox** e não impede que um agente que o ignore (ou execute `--force`)
edite arquivos. O Git e seu processo de revisão continuam sendo a proteção real.

### Proteções

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

No GitHub Actions, `syncytium diff --check --format=github` emite anotações clicáveis
em cada arquivo com deriva (o workflow instalado por `syncytium ci` usa
este formato). Use `--format=json` para saída legível por máquina.

### Grafo de conhecimento

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![Grafo de conhecimento 3D do SyncytiumMD](../assets/graph.png)

*O cosmos real do `syncytium graph` para um projeto gerado: nós de regras coloridos
por categoria, adaptadores, arquivos gerados, nós de handoff e ADR — clique em qualquer nó
para abrir o Markdown subjacente.*

O servidor faz bind em `127.0.0.1` e rejeita cabeçalhos `Host` que não sejam loopback
(proteção contra DNS rebinding). Ele se recusa a servir `.env*`, `*.pem`, `*.key`, `.git/**`
e outros segredos na raiz.

Clicar em uma ferramenta na galáxia 3D abre os **arquivos Markdown reais** que ela
gera: alvos de diretório como `.cursor/rules/` viram nós de diretório
que listam suas regras `.mdc`, cada arquivo abre no painel de documento e é
destacado em 3D, e os adaptadores são marcados como `USED` ou `EMPTY` dependendo de
seus alvos existirem no disco.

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

Notas de endurecimento: fixe a versão exata do pacote em vez de `@latest`, passe
`--ignore-scripts` ao iniciar via `npx`, mantenha apenas os 3-5 conectores MCP
que um workspace realmente precisa e passe qualquer credencial curta e somente leitura
pelo bloco `env` em vez de argumentos de linha de comando.

Ou `syncytium mcp` se você já tiver a CLI instalada. O servidor expõe
24 ferramentas, incluindo `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` e mais.
Cada entrada é validada por zod e fechada com `additionalProperties: false`;
cada propriedade é documentada; cada ferramenta de leitura estável declara um `outputSchema`
e retorna `structuredContent` correspondente.

**Segurança MCP integrada.** Cada ferramenta anuncia anotações MCP `readOnlyHint`,
`destructiveHint`, `idempotentHint` e `openWorldHint`, e o
servidor aplica um limite de taxa por janela deslizante por ferramenta (por exemplo, 5 chamadas destrutivas
por minuto). Ferramentas destrutivas usam `dryRun: true` por padrão; excluir exige
`dryRun: false` **e** `confirm: true`. Regras e ADRs são arquivados em
`.syncytium/memory/trash/` antes da remoção, então o `syncytium_restore` pode desfazer a
operação. O `syncytium_doctor` é estritamente somente leitura. Esses limites são aplicados
no lado do servidor, então valem mesmo quando um cliente ignora as anotações.

**MCP Registry.** A raiz do repositório carrega um manifesto `server.json` (formato oficial
do `registry.modelcontextprotocol.io`) descrevendo o pacote npm, o
transporte stdio e o argumento de inicialização `mcp`. O
workflow `discoverability` regenera `llms.txt` e `llms-full.txt`, verifica
o manifesto contra o pacote (incluindo `mcpName`) e o publica com
GitHub OIDC — sem segredo armazenado e sem etapa manual. Um teste de unidade fixa a versão do manifesto
ao `package.json` para que o registro nunca anuncie metadados desatualizados.

## `.syncytiumignore`

Exclui alvos gerados tanto de `sync` quanto de `diff`. Sintaxe completa do gitignore,
incluindo `**`, `?`, padrões somente de diretório e negação `!`:

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## Adaptadores customizados

Declare qualquer ferramenta em `syncytium.config.json` — sem precisar de código:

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

## Uso como biblioteca

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**O lock impede que outro agente edite meus arquivos?**
Não, e isso é deliberado. Ele coordena agentes que optam por participar: `lock acquire`
e `handoff` recusam enquanto outra pessoa detém o lease, `sync` pode ser feito para
recusar com `enforceLock: true`, e um agente que ignora o lease (ou executa
`--force`) não é bloqueado fisicamente. O escopo honesto está em
[Quanto o lock realmente impõe?](#quanto-o-lock-realmente-impõe).

**O SyncytiumMD envia meu código para algum lugar?**
Não. Não há telemetria nem serviço em nuvem; o contexto vive no seu
repositório e o servidor da UI faz bind em `127.0.0.1`. O acesso à rede é apenas a
instalação única do npm (e o navegador carregando Three.js de um CDN para o grafo
3D).

**Eu já tenho `CLAUDE.md` / `.cursorrules`. Preciso começar do zero?**
Não. O `syncytium import` faz migração reversa deles para `.syncytium/`, depois o `sync`
os escreve de volta em todos os formatos.

**Posso usá-lo com uma ferramenta que ele não suporta?**
Sim. Adicione um adaptador customizado em `syncytium.config.json` (id, arquivo de destino, header opcional)
e ele será gerado como os integrados.

**Isso é só o AGENTS.md com passos extras?**
O AGENTS.md é uma das saídas. O extra é o fluxo de trabalho ao redor dele: bastão de
handoff, lease de workspace, portão de deriva, servidor MCP e grafo.

**Funciona offline?**
Sim, uma vez instalado.

## Desenvolvimento

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Cores.** A saída do terminal usa `picocolors` e respeita as variáveis de ambiente padrão [`NO_COLOR`](https://no-color.org/) e `FORCE_COLOR`: defina `NO_COLOR=1` no CI ou em scripts para remover todas as sequências de cor ANSI, ou `FORCE_COLOR=1` (com `NO_COLOR` não definido) para forçar saída colorida ao fazer pipe.

Os assets de demo são reproduzíveis e gravam a CLI **real** — nada é simulado:

- `npm run demo` — o tour de recursos (init → sync → handoff → drift gate) e o
  grafo 3D ao vivo
- `npm run demo:collision` — a colisão de dois agentes no topo deste README

Ambos verificam o código de saída de cada etapa, então uma regressão no lease ou no
portão de deriva faz a gravação falhar em vez de produzir silenciosamente um GIF com aparência melhor.
Precisa de ffmpeg + um Chromium local; veja o comentário de cabeçalho em cada script.

Veja [CONTRIBUTING.md](../../CONTRIBUTING.md) e
[`.syncytium/architecture.md`](../../.syncytium/architecture.md).

## História

Este projeto nasceu enquanto trabalhava em um app de YouTube Music, com orçamento zero.
Alternar entre diferentes ferramentas de IA em uma configuração de autor único e poucos recursos tornou
insustentável copiar as mesmas regras para cada ferramenta. A ideia de `memory.md` de um amigo
se transformou em uma única camada de memória compartilhada: manter as regras uma vez em `.syncytium/`
e transpilar para o formato próprio de cada ferramenta.

O SyncytiumMD cresceu a partir dessa necessidade: uma fonte, um bastão de handoff e lock para
coordenação multiagente, e `diff --check` para parar o CI em caso de deriva.

## ⭐ Se isso evitar uma colisão para você

Se o SyncytiumMD evitar um conflito silencioso entre dois agentes — ou uma hora de
copiar e colar as mesmas regras entre ferramentas — uma estrela ajuda outros desenvolvedores a
encontrá-lo. Ideias, bugs e pedidos de adaptadores são bem-vindos em
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) e
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions).

## Licença

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
