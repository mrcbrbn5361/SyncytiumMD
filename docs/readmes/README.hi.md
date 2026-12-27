<div align="center">

# 🧬 SyncytiumMD

**एक संदर्भ। हर AI कोडिंग टूल। समन्वित एजेंट। शून्य ड्रिफ्ट।**

*AGENTS.md निर्देशों का मानक है। SyncytiumMD उसके आसपास का वर्कफ़्लो इंफ्रास्ट्रक्चर है।*

[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)

> नोट: यह अनुवाद AI द्वारा तैयार मसौदा है। मूल वक्ता द्वारा समीक्षा का स्वागत है।

</div>

---

![दो एजेंट टकराते हैं; लीज़ दूसरे को अस्वीकार कर देती है](./docs/assets/collision.gif)

*असल समस्या: Cursor के पास वर्कस्पेस है, Claude Code माँगता है और चुपचाप वही फ़ाइलें बदलने के बजाय **`🚫` + exit 1** मिलता है। फिर वह लीज़ देखता है, बैटन का इंतज़ार करता है, और वास्तविक "हो गया / आगे" स्थिति से काम संभालता है।*

<details>
<summary>पूरी फ़ीचर यात्रा (init → sync → handoff → drift gate)</summary>

![SyncytiumMD क्रिया में](./docs/assets/demo.gif)

*`init` से `.syncytium/` बनता है, `sync` ब्रिज फ़ाइलें बनाता है, `handoff` बैटन देता है, और ड्रिफ्ट पर `diff --check` CI फेल करता है।*

</details>

---

## समस्या

आप **Cursor**, **Claude Code**, **Copilot** और CI में CLI एजेंट इस्तेमाल करते हैं। हर टूल अपनी निर्देश फ़ाइल चाहता है। नियम कॉपी होते हैं, अलग होने लगते हैं, और किसी को पता नहीं रहता कि कल क्या हुआ।

## विचार

नियमों को `.syncytium/` में **एक ही बार** रखें और हर टूल के मूल फ़ॉर्मेट में *ट्रांसपाइल* करें।

```
.syncytium/          canonical, मानव-लिखित, git-tracked
  rules/*.md         कोड स्टाइल, सुरक्षा, टेस्टिंग, आर्किटेक्चर…
  memory/decisions.md  ADRs — प्रोजेक्ट ऐसा क्यों है
  HANDOFF.md         लाइव एजेंट बैटन: किसके पास है, आगे क्या है
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

## यह वास्तव में क्या करता है

1. **एक canonical संदर्भ** `.syncytium/` में (rules, decisions, HANDOFF, architecture, config) → `syncytium sync` से native फ़ाइलें।
2. **मल्टी-एजेंट समन्वय**: handoff बैटन + workspace lease (`lock acquire/heartbeat/status/release`)।
3. **ड्रिफ्ट गेट**: `syncytium diff --check` (exit 1), `doctor` के 11 चेक।
4. **MCP सर्वर**: 24 टूल (zod validation, safety annotations, rate limit, dry-run + trash/restore)।
5. **3D कॉन्टेक्स्ट मैप**: `syncytium graph` (लोकल, 127.0.0.1, secrets सुरक्षित)।

## सिर्फ AGENTS.md क्यों नहीं?

AGENTS.md जरूरी है, लेकिन यह नहीं बताता: अभी workspace किसके पास है? क्या सच में पूरा हुआ? किसी जेनरेटेड कॉपी को हाथ से बदल दिया गया? SyncytiumMD बैटन, lease और CI drift gate देता है।

## तेज़ शुरुआत

```bash
npx -y -p syncytium-md syncytium init
npx -y -p syncytium-md syncytium sync
npx -y -p syncytium-md syncytium graph
```

Node.js 20+ आवश्यक।

## संगतता

| क्षेत्र | समर्थन |
|---|---|
| **इन-बिल्ट एडाप्टर (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md · GEMINI.md |
| **अन्य टूल** | `syncytium.config.json` में custom adapter |
| **MCP क्लाइंट** | कोई भी stdio MCP क्लाइंट |
| **प्लेटफ़ॉर्म** | Windows, macOS, Linux |

## मुख्य कमांड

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

**क्या lock फ़ाइल एडिट को भौतिक रूप से रोकता है?** नहीं। यह opt-in समन्वय है। `enforceLock: true` से `sync` रोका जा सकता है।

**क्या कोड कहीं भेजा जाता है?** नहीं। कोई telemetry/cloud नहीं। UI 127.0.0.1 पर बंधा है।

## विकास

```bash
npm install
npm run verify
```

**रंग:** टर्मिनल आउटपुट `picocolors` का उपयोग करता है और [`NO_COLOR`](https://no-color.org/) / `FORCE_COLOR` का सम्मान करता है।

## लाइसेंस

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
