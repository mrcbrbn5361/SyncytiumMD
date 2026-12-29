<div align="center">

# 🧬 SyncytiumMD

**एक संदर्भ। हर AI कोडिंग टूल। समन्वित एजेंट। शून्य ड्रिफ्ट।**

*AGENTS.md निर्देश मानक है। SyncytiumMD उसके आसपास का वर्कफ़्लो
इंफ्रास्ट्रक्चर है।*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

</div>

> नोट: यह अनुवाद AI द्वारा तैयार मसौदा है। मूल वक्ता द्वारा समीक्षा का स्वागत है।

---

![दो एजेंट टकराते हैं; लीज़ दूसरे को मना कर देती है](../assets/collision.gif)

*वही वास्तविक विफलता मोड जिसके लिए यह मौजूद है: Cursor के पास वर्कस्पेस है, Claude
Code उसे माँगता है और चुपचाप वही फ़ाइलें संपादित करने के बजाय **`🚫` के साथ exit 1**
पाता है। फिर वह देखता है कि लीज़ किसके पास है, बैटन का इंतज़ार करता है, और वास्तविक
"हो गया / आगे क्या" स्थिति के साथ काम संभाल लेता है।*

<details>
<summary>और पूरा फ़ीचर टूर (init → sync → handoff → drift gate)</summary>

![SyncytiumMD एक्शन में](../assets/demo.gif)

*एक `init` `.syncytium/` स्कैफ़ोल्ड करता है, `sync` हर टूल की ब्रिज फ़ाइलें जनरेट करता है,
`handoff` बैटन पास करता है, और `diff --check` उसी क्षण CI को विफल कर देता है जब कोई
जनरेट की गई फ़ाइल स्रोत-सत्य से भटकती है।*

</details>

---

## समस्या

आप काम पर **Cursor** इस्तेमाल करते हैं, टर्मिनल में **Claude Code**, पुल रिक्वेस्ट में
**Copilot**, और CI पर तीन CLI एजेंट। हर एक अपनी अलग निर्देश फ़ाइल चाहता है। इसलिए आप
उन्हीं नियमों की चार प्रतियाँ बनाए रखते हैं, वे ड्रिफ्ट हो जाती हैं, और कोई भी एजेंट नहीं
जानता कि बाकी लोगों ने कल क्या किया।

## विचार

नियमों को **एक बार**, `.syncytium/` में रखें, और उन्हें हर टूल के नेटिव फ़ॉर्मेट में *ट्रांसपाइल* करें।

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

हर जनरेट की गई फ़ाइल में एक बैनर होता है जो बताता है कि वह कहाँ से आई है, और
`syncytium diff --check` आपके CI को विफल कर देता है अगर उनमें से कोई भी ड्रिफ्ट हो जाए।
`syncytium clean` केवल बैनर-टैग की गई फ़ाइलें हटाता है — आपके हाथ से लिखे नियम कभी नहीं छुए जाते।

## यह वास्तव में क्या करता है

एक CLI में पाँच क्षमताएँ। उन्हें एक-एक करके अपनाएँ; हर एक अकेले भी काम करती है।

### 1. एक कैनोनिकल संदर्भ, हर टूल में ट्रांसपाइल

`.syncytium/` ही वह एकमात्र जगह है जहाँ आप संपादित करते हैं:

| फ़ाइल | वहाँ क्या रहता है |
|---|---|
| `rules/*.md` | आपके मानक — कोड स्टाइल, सुरक्षा, टेस्टिंग, आर्किटेक्चर… फ्रंटमैटर (`id`, `title`, `globs`, `alwaysApply`, `tags`) के साथ |
| `memory/decisions.md` | ADRs: प्रोजेक्ट ऐसा क्यों है |
| `HANDOFF.md` | लाइव बैटन: कौन काम कर रहा है, क्या हो चुका है, आगे क्या है |
| `architecture.md` | सिस्टम मैप जिसे हर टूल देखता है |
| `syncytium.config.json` | सक्षम एडाप्टर और विकल्प |

`syncytium sync` हर सक्षम टूल की नेटिव फ़ाइलें लिखता है (इस रिपॉज़िटरी में 26:
Cursor के लिए `.mdc` नियम, Cline/Roo के लिए YAML, Copilot के लिए `.instructions.md`,
`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.windsurfrules`, …)। चूँकि `.syncytium/`
git में साधारण Markdown है, नियम में बदलाव किसी भी अन्य diff की तरह रिव्यू किया जा
सकता है, और हर एजेंट वही टेक्स्ट पढ़ता है।

- **अपने स्टैक से शुरू करें:** `init` TypeScript, JavaScript, Python, Go, Rust, Java, Kotlin, PHP, Ruby, .NET, Swift,
  Elixir या किसी सामान्य प्रोजेक्ट के लिए नियम और एक आर्किटेक्चर मैप सीड करता है।
- **पहले से कॉन्फ़िग हैं?** `syncytium import` मौजूदा `CLAUDE.md`, `.cursorrules`, `GEMINI.md`, … को `.syncytium/` में रिवर्स-माइग्रेट करता है।
- **किसी टूल को बाहर रखना है?** `.syncytiumignore` `sync` और `diff` दोनों के लिए पूरी gitignore सिंटैक्स
  (`**`, `?`, डायरेक्टरी पैटर्न, `!` निगेशन) सपोर्ट करता है।
- **असमर्थित टूल?** इसे `syncytium.config.json` में कस्टम एडाप्टर के रूप में घोषित करें
  — कोई कोड ज़रूरी नहीं (देखें [Custom adapters](#कस्टम-एडाप्टर))।

### 2. मल्टी-एजेंट समन्वय: बैटन और लीज़

दो तंत्र "अभी कौन काम कर रहा है, और वे काम कहाँ छोड़ गए" का जवाब देते हैं:

- **हैंडऑफ़ बैटन** — `syncytium handoff` लक्ष्य, पूरा किया गया काम,
  लंबित कार्य, छुई गई फ़ाइलें और नोट्स रिकॉर्ड करता है, स्थिति को हर ब्रिज
  फ़ाइल में प्रचारित करता है, और 100-एंट्री ऑडिट ट्रेल (`syncytium log`) में जोड़ता है। अगला एजेंट
  अनुमान लगाने के बजाय वास्तविक स्थिति से शुरू करता है।
- **वर्कस्पेस लीज़** — `syncytium lock acquire --agent "Cursor"` एक
  समय-सीमित लीज़ लेता है (डिफ़ॉल्ट 30 मिनट, `heartbeat` से नवीकरणीय, समाप्त होने पर छीनी जा सकने योग्य)।
  `lock status` दिखाता है कि यह किसके पास है, किस host/PID पर, और कब
  समाप्त होती है। समाप्त लीज़ कभी भी वर्कस्पेस को फ़्रीज़ नहीं करतीं।

हर कमांड इसे कितनी सख्ती से लागू करता है, यह
[लीज़ वास्तव में कितना लागू करती है?](#लीज़-वास्तव-में-कितना-लागू-करती-है) में सटीक रूप से
दर्ज है — `lock acquire` और `handoff` exit 1 के साथ मना करते हैं, `sync` डिफ़ॉल्ट रूप से चेतावनी देता है और
`enforceLock: true` के साथ मना करता है। लीज़ उन एजेंटों का समन्वय करती है जो opt-in करते हैं; यह
सैंडबॉक्स नहीं है।

### 3. एक ड्रिफ्ट गेट जो वास्तव में विफल हो सकता है

जनरेट की गई प्रतियाँ उसी क्षण ड्रिफ्ट हो जाती हैं जब कोई उन्हें हाथ से संपादित करता है।
`syncytium diff` हर फ़ाइल के लिए वास्तविक unified patch दिखाता है, और `diff --check` किसी भी
ड्रिफ्ट या orphan पर exit 1 देता है, जो इसे CI में उपयोगी बनाता है:

```bash
syncytium diff --check        # fail the build on drift
syncytium hook install        # or block the commit locally
```

`syncytium doctor` 11 स्वास्थ्य जाँच चलाता है (directory, config, adapters, rules,
ADRs, handoff, bridge files, lock, git hook, CI gate, lint) और हर समस्या के लिए
एक कार्रवाई योग्य `fix:` संकेत प्रिंट करता है। `lint` और `validate` rule
frontmatter, ADR schema और config जाँचते हैं, और `--fix` जो यांत्रिक रूप से
ठीक किया जा सकता है उसे ठीक करता है।

### 4. एक MCP सर्वर जिसे एजेंट खुद संचालित कर सकते हैं

हर कमांड मनुष्य के चलाने के बजाय, एजेंट खुद चला सकता है: MCP सर्वर
**24 टूल** उजागर करता है (`syncytium_get_context`, `syncytium_handoff`,
`syncytium_sync`, `syncytium_diff`, `syncytium_lock_acquire`, …)। हर इनपुट
zod-validated और closed है, हर टूल ईमानदार MCP safety annotations घोषित करता है, और
सर्वर in-process प्रति-टूल rate limit लागू करता है। विनाशकारी टूल डिफ़ॉल्ट रूप से
dry-run होते हैं और डिलीशन एक ऐसे trash में आर्काइव होते हैं जिसे आप पुनर्स्थापित कर सकते हैं।

### 5. पूरे संदर्भ का 3D मानचित्र

`syncytium graph` आपके वर्कस्पेस का एक स्थानीय WebGL कॉसमॉस खोलता है: श्रेणी के अनुसार रंगे
नियम, एडाप्टर, जनरेट की गई फ़ाइलें, handoff और ADR नोड्स। किसी नोड पर क्लिक करके
अंतर्निहित Markdown पढ़ें; डायरेक्टरी लक्ष्य ब्राउज़ करने योग्य नोड बन जाते हैं; एडाप्टर
वास्तविक डिस्क स्थिति से `USED` या `EMPTY` दिखाते हैं। यह `127.0.0.1` से बाइंड होता है, गैर-loopback `Host` हेडर अस्वीकार करता है, और in-root secrets सर्व करने से मना करता है।

## सिर्फ़ AGENTS.md क्यों नहीं इस्तेमाल करें?

आपको AGENTS.md इस्तेमाल करना चाहिए — यह *साझा निर्देशों* के लिए सही मानक है,
और SyncytiumMD इसे आपके लिए जनरेट करता है (हर दूसरे फ़ॉर्मेट के साथ)। लेकिन एक
मानक फ़ाइल इन सवालों का जवाब नहीं दे सकती:

- **अभी वर्कस्पेस किस एजेंट के पास है?** Cursor और Claude Code का एक ही समय
  में एक ही फ़ाइल संपादित करना चुपचाप, महँगे टकराव पैदा करता है।
- **पिछले एजेंट ने वास्तव में क्या पूरा किया — और मेरे लिए क्या छोड़ा?**
- **क्या किसी ने जनरेट की गई एक कॉपी को हाथ से संपादित कर दिया और बाकी भूल गया?**

SyncytiumMD वह वर्कफ़्लो लेयर है जो इनका जवाब देती है: एक **हैंडऑफ़ बैटन**, एक
**लीज़-आधारित लॉक**, और एक **CI ड्रिफ्ट गेट** — सब local-first, सब git-tracked,
सब MCP टूल के रूप में उजागर ताकि एजेंट उन्हें खुद संचालित कर सकें।

| क्षमता | केवल AGENTS.md | SyncytiumMD |
|---|---|---|
| टूल्स में साझा निर्देश | ✅ (एक फ़ाइल, प्रति-टूल एजेंट इसे फिर पढ़ते हैं) | ✅ (हर टूल का नेटिव फ़ॉर्मेट, एक स्रोत से) |
| ऑडिट ट्रेल के साथ एजेंट हैंडऑफ़ | ❌ | ✅ |
| लीज़-आधारित वर्कस्पेस लॉक | ❌ | ✅ |
| CI ड्रिफ्ट गेट (वास्तविक unified diffs, exit 1) | ❌ | ✅ |
| एजेंटों के self-serve के लिए MCP सर्वर | ❌ | ✅ (24 zod-validated टूल) |
| नियमों/ADRs का पुनर्प्राप्त करने योग्य डिलीशन | ❌ | ✅ (trash + restore) |
| पूरे संदर्भ का 3D नॉलेज ग्राफ़ | ❌ | ✅ |
| मौजूदा कॉन्फ़िग का रिवर्स-इम्पोर्ट | ❌ | ✅ |

## यह Rulesync, Ruler या conforme से कैसे अलग है?

वे टूल (और उनके जैसे अन्य) बेहतरीन **rules compiler** हैं: एक स्रोत,
कई टूल कॉन्फ़िग। SyncytiumMD भी कॉन्फ़िग जनरेट करता है — लेकिन दाँव अलग है:
**कठिन मल्टी-एजेंट समस्या निर्देशों को *फ़ॉर्मेट* करना नहीं है, बल्कि
*उन्हें पढ़ने वाले एजेंटों का समन्वय* करना है।** इस क्षेत्र में कोई और एक ही
CLI में ऑडिटेड हैंडऑफ़ बैटन, एजेंट द्वारा नवीकरणीय वर्कस्पेस लीज़, कैनोनिकल
संदर्भ को स्वयं संचालित करने वाला MCP सर्वर, और पूरे वर्कस्पेस संदर्भ का 3D
व्यू नहीं देता। Rulesync के पास 66 टूल टार्गेट हैं और कोई समन्वय नहीं; SyncytiumMD
के पास 11 एडाप्टर हैं और वह समन्वय है जिसे मौजूदा टूल छोड़ देते हैं। अगर आपको सिर्फ़
टूल कवरेज चाहिए, तो उन्हें इस्तेमाल करें — और `syncytium import` खुशी-खुशी वह सब
सोख लेगा जो उन्होंने जनरेट किया है।

## त्वरित शुरुआत

```bash
# `-p syncytium-md` makes npx run this package's `syncytium` binary
npx -y -p syncytium-md syncytium init          # scaffold .syncytium/ (stack auto-detected)
npx -y -p syncytium-md syncytium sync          # generate every bridge file
npx -y -p syncytium-md syncytium graph         # open the 3D knowledge graph

# or install once and drop the prefix
npm install -g syncytium-md
syncytium init && syncytium sync
```

**Node.js 20+** आवश्यक है।

## किनके साथ काम करता है

| सतह | समर्थित |
|---|---|
| **बिल्ट-इन एडाप्टर (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex और कोई भी AGENTS.md टूल) · GEMINI.md |
| **कोई अन्य टूल** | `syncytium.config.json` में एक [custom adapter](#कस्टम-एडाप्टर) (कोई कोड नहीं) — जैसे Zed, Aider, Continue |
| **MCP क्लाइंट** | कोई भी stdio MCP क्लाइंट: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **प्लेटफ़ॉर्म** | Windows, macOS और Linux; CI Node 22 और 24 पर Ubuntu सत्यापित करता है |
| **लाइब्रेरी के रूप में** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## आपको क्या मिलता है

| | |
|---|---|
| **11 बिल्ट-इन एडाप्टर** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **स्टैक-अवेयर स्टार्टर** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, generic |
| **मल्टी-एजेंट सुरक्षा** | heartbeat के साथ लीज़-आधारित वर्कस्पेस लॉक, एक हैंडऑफ़ बैटन, और 100-एंट्री ऑडिट ट्रेल। लॉक `handoff` को सीधे ब्लॉक करता है और `"enforceLock": true` सेट करने पर `sync` को ब्लॉक करता है (डिफ़ॉल्ट रूप से सलाहकारी चेतावनी — देखें [प्रवर्तन](#लीज़-वास्तव-में-कितना-लागू-करती-है)) |
| **ड्रिफ्ट डिटेक्शन** | वास्तविक unified diffs, orphan डिटेक्शन, और `--check` फ़्लैग जो वास्तव में non-zero exit करता है |
| **लाइव 3D ग्राफ़** | WebGL knowledge cosmos, vault explorer, Markdown document reader — `127.0.0.1` से बाउंड |
| **MCP सर्वर** | 24 टूल zod-validated इनपुट, ईमानदार safety annotations, बिल्ट-इन rate limits, और पुनर्प्राप्त करने योग्य डिलीशन के साथ |
| **CI + git hooks** | `syncytium ci` और `syncytium hook install` दोनों शून्य ड्रिफ्ट पर gate करते हैं |
| **हर जगह `--json`** | हर कमांड एजेंटों और CI के लिए machine-readable आउटपुट देता है |

## कमांड

पूरी सूची के लिए `syncytium --help` चलाएँ।

### संदर्भ

| कमांड | यह क्या करता है |
|---|---|
| `init [name]` | `.syncytium/` स्कैफ़ोल्ड करें। `--template <stack>`, `--force` |
| `sync` | सभी ब्रिज फ़ाइलें फिर से जनरेट करें। `-t/--target`, `--no-prune`, `-f/--force` |
| `watch` | हर बदलाव पर auto-sync। `-a/--agent` लॉक को होल्ड और रिन्यू भी करता है |
| `diff` | वास्तविक patches के साथ ड्रिफ्ट दिखाएँ। **`--check`** CI में 1 से exit करता है, `--full` पूरे hunks के लिए |
| `doctor` | 11 स्वास्थ्य जाँच, हर एक के साथ कार्रवाई योग्य `fix:` संकेत। `--strict` |
| `lint` | rules, frontmatter और ADR schema वैलिडेट करें। `--fix` kebab-case और गायब titles ठीक करता है |
| `validate` | `syncytium.config.json` और हर rule को schema के विरुद्ध वैलिडेट करें। `--fix` |
| `clean` | केवल banner-tagged फ़ाइलें हटाएँ। `--dry-run` |
| `export` | एक portable Markdown bundle जिसे आप कहीं भी पेस्ट कर सकते हैं। `--html`, `--max-rule-chars` |
| `import` | मौजूदा `CLAUDE.md`, `.cursorrules`, … को `.syncytium/` में रिवर्स-माइग्रेट करें। `--dry-run` |
| `adapters` | हर पंजीकृत adapter और उसके targets सूचीबद्ध करें |
| `status` | एक-स्क्रीन प्रोजेक्ट + handoff + lock सारांश |

### नियम और निर्णय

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

### मल्टी-एजेंट समन्वय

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

### लीज़ वास्तव में कितना लागू करती है?

सटीक रूप से, क्योंकि "यह एजेंटों का समन्वय करती है" वही दावा नहीं है जो "यह उन्हें
रोक देती है" है:

| कमांड | लीज़ किसी और के पास हो |
|---|---|
| `lock acquire` | **मना, exit 1** (`--force` ओवरराइड करता है) |
| `handoff` | **मना, exit 1** — आप रिलीज़ करें, फिर बैटन पास करें |
| `sync` | डिफ़ॉल्ट रूप से चेतावनी; `"enforceLock": true` के साथ **मना, exit 1** |
| `watch` / बाकी | चेतावनी; उनके लिए लीज़ सलाहकारी है |

`enforceLock` **जानबूझकर डिफ़ॉल्ट रूप से बंद** है। क्रैश हुआ एजेंट कभी भी
वर्कस्पेस को फ़्रीज़ नहीं करे, इसलिए लीज़ समाप्त होती हैं (डिफ़ॉल्ट 30 मिनट) और समाप्त
लीज़ छीनी जा सकती हैं; डिफ़ॉल्ट रूप से हर लिखाई को हार्ड-ब्लॉक करना एक टकराव के बदले
एक डेडलॉक दे देता है जिसे मनुष्य की ज़रूरत होती है। लॉक उन एजेंटों का समन्वय करती है
जो opt-in करते हैं — यह **सैंडबॉक्स नहीं है** और किसी ऐसे एजेंट को फ़ाइलें संपादित करने से
नहीं रोकती जो इसे अनदेखा करे (या `--force` चलाए)। Git और आपकी रिव्यू प्रक्रिया ही
वास्तविक बैकस्टॉप बनी रहती हैं।

### गार्ड

```bash
syncytium hook install      # block commits on drift
syncytium hook install --auto-sync   # or just re-sync on every commit
syncytium ci                # .github/workflows/syncytium.yml drift gate
syncytium ci --force        # regenerate an existing workflow
```

GitHub Actions में, `syncytium diff --check --format=github` हर ड्रिफ्ट हुई फ़ाइल पर
क्लिक करने योग्य annotations देता है (`syncytium ci` द्वारा इंस्टॉल किया गया workflow
इसी फ़ॉर्मेट का उपयोग करता है)। machine-readable आउटपुट के लिए `--format=json` का उपयोग करें।

### नॉलेज ग्राफ़

```bash
syncytium graph                        # 3D WebGL cosmos + vault explorer
syncytium graph --category ide         # isolate IDE adapters
syncytium graph --compact              # hide file and tag nodes
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3D knowledge graph](../assets/graph.png)

*जनरेट किए गए प्रोजेक्ट के लिए वास्तविक `syncytium graph` कॉसमॉस: श्रेणी के अनुसार रंगे नियम
नोड, एडाप्टर, जनरेट की गई फ़ाइलें, handoff और ADR नोड — किसी भी नोड पर क्लिक करके
अंतर्निहित Markdown खोलें।*

सर्वर `127.0.0.1` से बाइंड होता है और गैर-loopback `Host` हेडर अस्वीकार करता है
(DNS-rebinding guard)। यह `.env*`, `*.pem`, `*.key`, `.git/**` और अन्य in-root
secrets सर्व करने से मना करता है।

3D galaxy में किसी टूल पर क्लिक करने से वे **वास्तविक Markdown फ़ाइलें** खुलती हैं जो वह
जनरेट करता है: `.cursor/rules/` जैसे डायरेक्टरी लक्ष्य डायरेक्टरी नोड बन जाते हैं
जो अपने `.mdc` नियमों को सूचीबद्ध करते हैं, हर फ़ाइल document panel में खुलती है और 3D
में हाइलाइट होती है, और एडाप्टर `USED` या `EMPTY` चिह्नित होते हैं, इस आधार पर कि
उनके targets डिस्क पर मौजूद हैं या नहीं।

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

हार्डनिंग नोट्स: `@latest` के बजाय सटीक पैकेज संस्करण पिन करें, `npx` से लॉन्च करते समय
`--ignore-scripts` पास करें, किसी वर्कस्पेस को वास्तव में जिन 3-5 MCP
कनेक्टर्स की ज़रूरत है केवल वही रखें, और किसी भी अल्पकालिक, केवल-पढ़ने योग्य
क्रेडेंशियल को कमांड आर्गुमेंट्स के बजाय `env` ब्लॉक से पास करें।

या `syncytium mcp` यदि आपके पास CLI पहले से इंस्टॉल है। सर्वर
24 टूल उजागर करता है, जिनमें `syncytium_get_context`, `syncytium_handoff`,
`syncytium_create_rule`, `syncytium_update_rule`, `syncytium_remove_rule`,
`syncytium_record_decision`, `syncytium_sync`, `syncytium_diff`,
`syncytium_doctor`, `syncytium_validate`, `syncytium_validate_fix`,
`syncytium_lock_acquire/release/renew/status`, `syncytium_get_graph`,
`syncytium_list_trash`, `syncytium_restore` और अधिक शामिल हैं।
हर इनपुट zod-validated है और `additionalProperties: false` के साथ closed है;
हर property प्रलेखित है; हर स्थिर read टूल `outputSchema` घोषित करता है
और मेल खाता `structuredContent` लौटाता है।

**बिल्ट-इन MCP सुरक्षा।** हर टूल MCP `readOnlyHint`,
`destructiveHint`, `idempotentHint` और `openWorldHint` annotations विज्ञापित करता है, और
सर्वर प्रति-टूल sliding-window rate limit लागू करता है (उदाहरण के लिए प्रति मिनट 5 विनाशकारी
कॉल)। विनाशकारी टूल डिफ़ॉल्ट रूप से `dryRun: true` होते हैं; डिलीट करने के लिए
`dryRun: false` **और** `confirm: true` चाहिए। नियम और ADRs हटाने से पहले
`.syncytium/memory/trash/` के तहत आर्काइव किए जाते हैं, ताकि `syncytium_restore` ऑपरेशन
को पूर्ववत कर सके। `syncytium_doctor` पूरी तरह read-only है। ये सीमाएँ
server-side लागू होती हैं, इसलिए क्लाइंट annotations को अनदेखा करे तब भी लागू रहती हैं।

**MCP Registry।** रिपॉज़िटरी रूट में एक `server.json` manifest (आधिकारिक
`registry.modelcontextprotocol.io` फ़ॉर्मेट) है जो npm पैकेज, stdio
ट्रांसपोर्ट और `mcp` launch argument का वर्णन करता है।
`discoverability` workflow `llms.txt` और `llms-full.txt` को फिर से जनरेट करता है, पैकेज
के विरुद्ध manifest को सत्यापित करता है (`mcpName` सहित), और इसे GitHub OIDC के साथ
प्रकाशित करता है — कोई संग्रहीत secret नहीं और कोई मैनुअल चरण नहीं। एक यूनिट टेस्ट manifest
संस्करण को `package.json` से पिन करता है ताकि registry कभी पुराना metadata विज्ञापित न करे।

## `.syncytiumignore`

जनरेट किए गए targets को `sync` और `diff` दोनों से बाहर रखता है। पूरी gitignore सिंटैक्स,
जिसमें `**`, `?`, केवल-डायरेक्टरी पैटर्न और `!` निगेशन शामिल हैं:

```
# Don't manage these tools
.cursorrules
.github/instructions/

# Except this one
!.github/instructions/keep.md
```

## कस्टम एडाप्टर

`syncytium.config.json` में किसी भी टूल को घोषित करें — कोई कोड ज़रूरी नहीं:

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




## लाइब्रेरी उपयोग

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## FAQ

**क्या लॉक किसी दूसरे एजेंट को मेरी फ़ाइलें संपादित करने से रोकता है?**
नहीं, और यह जानबूझकर है। यह उन एजेंटों का समन्वय करता है जो opt-in करते हैं: `lock acquire`
और `handoff` तब मना करते हैं जब लीज़ किसी और के पास हो, `sync` को
`enforceLock: true` के साथ मना करने योग्य बनाया जा सकता है, और जो एजेंट लीज़ को अनदेखा करता है (या
`--force` चलाता है) वह भौतिक रूप से ब्लॉक नहीं होता। ईमानदार दायरा
[लीज़ वास्तव में कितना लागू करती है?](#लीज़-वास्तव-में-कितना-लागू-करती-है) में है।

**क्या SyncytiumMD मेरा कोड कहीं भेजता है?**
नहीं। कोई टेलीमेट्री नहीं और कोई क्लाउड सेवा नहीं; संदर्भ आपके
रिपॉज़िटरी में रहता है और UI सर्वर `127.0.0.1` से बाइंड होता है। नेटवर्क एक्सेस केवल
एक बार का npm इंस्टॉल है (और 3D ग्राफ़ के लिए ब्राउज़र का CDN से Three.js लोड करना)।

**मेरे पास पहले से `CLAUDE.md` / `.cursorrules` है। क्या मुझे फिर से शुरू करना होगा?**
नहीं। `syncytium import` उन्हें `.syncytium/` में रिवर्स-माइग्रेट करता है, फिर `sync`
उन्हें हर फ़ॉर्मेट में वापस लिखता है।

**क्या मैं इसे ऐसे टूल के साथ इस्तेमाल कर सकता हूँ जिसे यह सपोर्ट नहीं करता?**
हाँ। `syncytium.config.json` में एक custom adapter जोड़ें (id, target file, वैकल्पिक
header) और यह built-ins की तरह जनरेट होगा।

**क्या यह सिर्फ़ अतिरिक्त चरणों वाला AGENTS.md है?**
AGENTS.md आउटपुट में से एक है। अतिरिक्त उसके आसपास का वर्कफ़्लो है: handoff
baton, workspace lease, drift gate, MCP server और graph।

**क्या यह ऑफ़लाइन काम करता है?**
हाँ, इंस्टॉल होने के बाद।

## विकास

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**रंग।** टर्मिनल आउटपुट `picocolors` का उपयोग करता है और मानक [`NO_COLOR`](https://no-color.org/) तथा `FORCE_COLOR` पर्यावरण चर का सम्मान करता है: CI या स्क्रिप्ट में सभी ANSI रंग अनुक्रम हटाने के लिए `NO_COLOR=1` सेट करें, या पाइप करते समय रंगीन आउटपुट बाध्य करने के लिए (`NO_COLOR` अनसेट रखते हुए) `FORCE_COLOR=1` सेट करें।

डेमो एसेट पुनरुत्पादनीय हैं और **वास्तविक** CLI रिकॉर्ड करते हैं — कुछ भी मॉक नहीं है:

- `npm run demo` — फ़ीचर टूर (init → sync → handoff → drift gate) और लाइव 3D ग्राफ़
- `npm run demo:collision` — इस README के शीर्ष पर दो-एजेंट टकराव

दोनों हर चरण का exit code जाँचते हैं, इसलिए लीज़ या ड्रिफ्ट
गेट में रिग्रेशन रिकॉर्डिंग को विफल कर देता है, बजाय चुपचाप बेहतर दिखने वाली GIF बनाने के।
ffmpeg + एक स्थानीय Chromium चाहिए; हर स्क्रिप्ट की हेडर टिप्पणी देखें।

[CONTRIBUTING.md](../../CONTRIBUTING.md) और
[`.syncytium/architecture.md`](../../.syncytium/architecture.md) देखें।

## कहानी

यह प्रोजेक्ट YouTube Music ऐप पर काम करते हुए, शून्य बजट में जन्मा।
एकल-लेखक, कम-संसाधन सेटअप में अलग-अलग AI टूल्स के बीच स्विच करने पर
उन्हीं नियमों को हर टूल में कॉपी करना अस्थिर हो गया। एक दोस्त के `memory.md` विचार
ने एक साझा मेमोरी लेयर का रूप लिया: नियमों को एक बार `.syncytium/` में रखें
और उन्हें हर टूल के अपने फ़ॉर्मेट में ट्रांसपाइल करें।

SyncytiumMD उसी ज़रूरत से बढ़ा: एक स्रोत, मल्टी-एजेंट समन्वय के लिए एक हैंडऑफ़
बैटन और लॉक, और ड्रिफ्ट पर CI रोकने के लिए `diff --check`।

## ⭐ अगर यह आपका एक टकराव बचा ले

अगर SyncytiumMD दो एजेंटों के बीच एक चुपचाप टकराव बचा ले — या टूल्स के बीच
उन्हीं नियमों को कॉपी-पेस्ट करने का एक घंटा — तो एक स्टार दूसरे डेवलपर्स को इसे
खोजने में मदद करता है। विचार, बग और एडाप्टर अनुरोध
[Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) और
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions) में स्वागत हैं।

## लाइसेंस

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
