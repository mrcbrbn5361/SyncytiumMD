<div align="center">

# 🧬 SyncytiumMD

**Tek bağlam. Her AI kodlama aracı. Koordine ajanlar. Sıfır sapma.**
*AGENTS.md talimat standardıdır. SyncytiumMD onun etrafındaki iş akışı
altyapısıdır.*
[![npm](https://img.shields.io/npm/v/syncytium-md)](https://www.npmjs.com/package/syncytium-md)
[![CI](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml/badge.svg)](https://github.com/mrcbrbn5361/SyncytiumMD/actions/workflows/syncytium.yml)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-active-7c3aed)](https://registry.modelcontextprotocol.io/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-5FA04E)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](../../LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](../../CONTRIBUTING.md)
[English](../../README.md) · [简体中文](./README.zh.md) · [Türkçe](./README.tr.md) · [Español](./README.es.md) · [日本語](./README.ja.md) · [한국어](./README.ko.md) · [हिन्दी](./README.hi.md) · [Deutsch](./README.de.md) · [Français](./README.fr.md) · [Português](./README.pt.md) · [Русский](./README.ru.md)
> Not: Bu çeviri AI tarafından hazırlanmış bir taslaktır. Ana dili Türkçe olan katkıcıların gözden geçirmesi memnuniyetle karşılanır.

</div>

---

![İki ajanın eşzamanlı kilit isteği](../assets/collision.gif)

*İki ajan aynı anda kilit istiyor. Biri kilidi alıyor, diğeri **1** çıkış
koduyla reddediliyor. Kilit sahibi devri kaydedip kilidi bırakıyor.
İkinci ajan ardından kilidi alıp güncel bağlamı okuyabiliyor.*

<details>
<summary>Tam özellik turunu gör (init → sync → handoff → sapma kapısı)</summary>

![SyncytiumMD uygulamada](../assets/demo.gif)

*Tek `init` ile `.syncytium/` oluşur, `sync` her aracın köprü dosyalarını
üretir, `handoff` sopayı devreder ve `diff --check` üretilen bir dosya kaynaktan
ayrıştığı anda CI'ı düşürür.*

</details>

---

## Problem

İşte **Cursor**'u kullanıyorsunuz, terminalde **Claude Code**, PR'larda
**Copilot** ve CI'da üç CLI ajanı. Her biri kendi talimat dosyasını istiyor.
Aynı kuralların dört kopyasını tutuyorsunuz, hepsi ayrışıyor ve hiçbir ajan
dün diğerlerinin ne yaptığını bilmiyor.

## Çözüm

Kuralları **bir kez**, `.syncytium/` içinde tutun ve her aracın kendi
biçimine *transpile* edin.

```
.syncytium/            kanonik, insan tarafından yazılan, git'te takip edilen
  rules/*.md           kod stili, güvenlik, test, mimari, …
  memory/decisions.md  ADR'ler — proje neden böyle
  HANDOFF.md           canlı ajan sopası: kimde, sırada ne var
        │
        │  syncytium sync
        ▼
CLAUDE.md   AGENTS.md   GEMINI.md   AGENT.md   CONVENTIONS.md
.cursorrules   .clinerules   .roomodes   .windsurfrules   .traerules
.cursor/rules/*.mdc          .gemini/antigravity/rules/*.md
.github/copilot-instructions.md + .github/instructions/*.instructions.md
.kiro/steering/*.md
```

Üretilen her dosya kaynağını belirten bir banner taşır ve
`syncytium diff --check` herhangi bir sapmada CI'ınızı başarısız kılar.
`syncytium clean` yalnızca banner'lı dosyaları siler — kendi yazdığınız
kurallara asla dokunmaz.

## Gerçekte ne yapıyor

Tek CLI'da beş yetenek. Hepsini bir anda değil, tek tek benimseyebilirsiniz.

### 1. Tek kanonik bağlam, her araca transpile

Düzenlediğiniz tek yer `.syncytium/`:

| Dosya | İçinde ne var |
|---|---|
| `rules/*.md` | Standartlarınız: kod stili, güvenlik, test, mimari… frontmatter ile (`id`, `title`, `globs`, `alwaysApply`, `tags`) |
| `memory/decisions.md` | ADR'ler: proje neden böyle |
| `HANDOFF.md` | Canlı sopa: kim çalışıyor, ne bitti, sırada ne var |
| `architecture.md` | Her aracın görebildiği sistem haritası |
| `syncytium.config.json` | Etkin adaptörler ve seçenekler |

`syncytium sync` her etkin aracın kendi biçimini üretir (bu depoda 26 dosya:
Cursor için `.mdc`, Cline/Roo için YAML, Copilot için `.instructions.md`,
`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.windsurfrules`…). `.syncytium/` git'te
düz Markdown olduğu için bir kural değişikliğini normal bir diff gibi
inceleyebilirsiniz ve her ajan aynı metni okur.

- **Stack'inizden başlayın:** `init` TypeScript, JavaScript, Python, Go, Rust,
  Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir veya genel projeler için kural ve
  mimari haritası tohumlar.
- **Zaten yapılandırmanız var mı?** `syncytium import` mevcut `CLAUDE.md`,
  `.cursorrules`, `GEMINI.md` vb. dosyalarını `.syncytium/` içine geri taşır.
- **Bir aracı hariç tutmak mı istiyorsunuz?** `.syncytiumignore` hem `sync` hem
  `diff` için tam gitignore söz dizimini destekler (`**`, `?`, dizin kalıpları,
  `!` olumsuzlaması).
- **Desteklenmeyen araç mı?** `syncytium.config.json` içinde özel adaptör olarak
  tanımlayın — kod gerekmez (bkz. [Özel adaptörler](#özel-adaptörler)).

### 2. Çoklu ajan koordinasyonu: sopa ve kira

"Şu anda kim çalışıyor ve nerede bıraktı?" sorusunu iki mekanizma yanıtlar:

- **Handoff sopası** — `syncytium handoff` hedefi, biten işi, bekleyen görevleri,
  dokunulan dosyaları ve notları kaydeder; durumu her köprü dosyasına yayar ve
  100 kayıtlık denetim izine ekler (`syncytium log`). Bir sonraki ajan tahmin
  etmek yerine gerçek durumla başlar.
- **Çalışma alanı kirası** — `syncytium lock acquire --agent "Cursor"` süreli bir
  kira alır (varsayılan 30 dk, `heartbeat` ile uzatılır, süresi dolunca
  devralınabilir). `lock status` kirayı kimin, hangi makine/PID'de tuttuğunu ve
  ne zaman dolacağını gösterir. Süresi dolmuş kira çalışma alanını asla dondurmaz.

Her komutun bunu ne kadar zorladığı [Kilit gerçekte ne kadar
zorluyor?](#kilit-gerçekte-ne-kadar-zorluyor) bölümünde net olarak yazıyor:
Rakip kilit isteği reddedilir. `enforceLock: true` iken kirayı tutan ajan,
kilidi aldığı adı kullanarak devir veya senkronizasyon yapabilir.

### 3. Gerçekten düşebilen bir sapma kapısı

Üretilen kopyalar, biri elle düzenlendiği anda ayrışır. `syncytium diff` dosya
başına gerçek unified yamalar gösterir ve `diff --check` herhangi bir sapmada
veya sahipsiz dosyada exit 1 döner — CI'da kullanılabilir olmasını sağlayan da bu:

```bash
syncytium diff --check        # sapmada build'i düşür
syncytium hook install        # ya da commit'i yerelde engelle
```

`syncytium doctor` 11 sağlık kontrolü çalıştırır (dizin, yapılandırma,
adaptörler, kurallar, ADR'ler, handoff, köprü dosyaları, kilit, git hook, CI
kapısı, lint) ve her sorun için uygulanabilir bir `fix:` ipucu basar. `lint` ve
`validate` kural frontmatter'ını, ADR şemasını ve yapılandırmayı denetler;
`--fix` mekanik olarak onarılabileni onarır.

### 4. Ajanların kendi işletebildiği MCP sunucusu

Her komutu insan çalıştırmak zorunda değil: MCP sunucusu **24 araç** sunar
(`syncytium_get_context`, `syncytium_handoff`, `syncytium_sync`,
`syncytium_diff`, `syncytium_lock_acquire`, …). Her girdi zod ile doğrulanır ve
kapatılır, her araç dürüst MCP güvenlik etiketleri bildirir ve sunucu araç
başına hız sınırını kendi içinde uygular. Yıkıcı araçlar varsayılan olarak
dry-run çalışır; silinenler geri yüklenebilen bir çöp kutusuna arşivlenir.

### 5. Tüm bağlamın 3D haritası

`syncytium graph` çalışma alanınızın yerel WebGL kozmosunu açar: kategoriye göre
renkli kural düğümleri, adaptörler, üretilen dosyalar, handoff ve ADR düğümleri.
Bir düğüme tıklayıp alttaki Markdown'u okuyun; dizin hedefleri gezilebilir
düğümler olur; adaptörler diskteki gerçek duruma göre `USED` veya `EMPTY` görünür.
Sunucu `127.0.0.1`'e bağlanır, döngü dışı `Host` başlıklarını reddeder ve kök
içindeki sırları sunmayı reddeder.

## Neden sadece AGENTS.md kullanmıyoruz?

AGENTS.md kullanmalısınız — *paylaşılan talimatlar* için doğru standarttır ve
SyncytiumMD onu da üretir (diğer tüm biçimlerle birlikte). Ama bir standart
dosya şu soruları yanıtlayamaz:

- **Şu anda workspace'in hakkı kimde?** Cursor ve Claude Code aynı dosyayı
  aynı anda düzenlerse sessiz ve pahalı çakışmalar çıkar.
- **Son ajan gerçekte neyi bitirdi — bana ne bıraktı?**
- **Birisi üretilen kopyalardan birini elle düzenleyip diğerlerini unutmuş mu?**

SyncytiumMD bu soruları yanıtlayan iş akışı katmanıdır: **handoff sopası**,
**kiralama tabanlı kilit** ve **CI sapma kapısı** — hepsi yerel öncelikli, hepsi
git'te, hepsi ajanların kendisinin kullanabilmesi için MCP aracı olarak açık.

| Yetenek | Sadece AGENTS.md | SyncytiumMD |
|---|---|---|
| Araçlar arası paylaşılan talimatlar | ✅ (tek dosya) | ✅ (her aracın kendi biçimi, tek kaynaktan) |
| Denetim izli ajan devri | ❌ | ✅ |
| Kiralama tabanlı workspace kilidi | ❌ | ✅ |
| CI sapma kapısı (gerçek unified diff, exit 1) | ❌ | ✅ |
| Ajanların kendi kendine kullandığı MCP sunucusu | ❌ | ✅ (24 zod doğrulamalı araç) |
| Geri alınabilir kural/ADR silme | ❌ | ✅ (çöp kutusu + geri yükle) |
| Tüm bağlamın 3D bilgi grafiği | ❌ | ✅ |
| Mevcut yapılandırmaları geri içe aktarma | ❌ | ✅ |

## Rulesync, Ruler veya conforme'den farkı ne?

Bu araçlar mükemmel **kural derleyicileridir**: tek kaynak, çok araç
yapılandırması. SyncytiumMD de yapılandırma üretir — ama iddia farklı:
**zor çoklu-ajan problemi talimatları *biçimlendirmek* değil, onları okuyan
ajanları *koordine etmektir*.** Bu alanda tek CLI'da denetlenmiş bir devir
sopası, ajanın yenileyebildiği bir workspace kirası, kanonik bağlamı
kendisinin işlettiği bir MCP sunucusu ve tüm iş alanının 3D görünümünü
birlikte sunan başka kimse yok. İhtiyacınız sadece araç kapsamasıysa onları
kullanın — ve `syncytium import` onların ürettiklerini memnuniyetle devralır.

## Hızlı başlangıç

Depoda bir `AGENTS.md` varsa önce aşağıdaki içe aktarma adımlarını izle.

```bash
# `-p syncytium-md`, npx'in bu paketin `syncytium` ikili dosyasını çalıştırmasını sağlar
npx -y -p syncytium-md syncytium init          # .syncytium/ iskeletini oluştur (stack algılanır)
npx -y -p syncytium-md syncytium sync          # tüm köprü dosyalarını üret
npx -y -p syncytium-md syncytium graph         # 3D bilgi grafiğini aç

# veya bir kez kur, öneki bırak
npm install -g syncytium-md
syncytium init && syncytium sync
```

**Node.js 20+** gerekir.


### Windows'ta OpenCode ve Codex

Proje kökündeki `AGENTS.md` iki araca da aynı talimatları verir. Yeni çalışma
alanlarında etkin gelen `agents` adaptörü bu dosyayı üretir.
`.syncytium/syncytium.config.json` dosyasındaki `enabledAdapters` listesinde
`agents` kalsın. `opencode` adaptörü, bu dosyaları kullanan mevcut iş akışları
için `AGENT.md` ve `CONVENTIONS.md` üretir.
[OpenCode talimatları](https://opencode.ai/docs/instructions/) ·
[Codex talimatları](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

Depoda elle yazılmış bir `AGENTS.md` varsa ilk senkronizasyondan önce
`syncytium import --dry-run` çalıştır. Listeyi inceleyip `syncytium import`
komutuyla talimatları `.syncytium/rules/imported-agents.md` dosyasına aktar ve
yapılandırılmış köprü dosyalarını yeniden üret. Geçişi inceleyebilmek için
orijinal dosyayı Git'te sakla. `.syncytium/` zaten varsa `init` adımını atla
ve mevcut yapılandırmayı kullan.

Yeni bir depoda PowerShell'i proje kökünde açıp aşağıdaki komutları kullan.
OpenCode işi bitirdiğinde devri kaydet, ardından Codex'i aynı depoda başlat
ve devri `AGENTS.md` dosyasından okuduğunu kontrol et.

```powershell
syncytium init "MyProject" --template generic
syncytium sync
syncytium lock acquire --agent OpenCode
# İşi OpenCode'da tamamla.
syncytium handoff --from OpenCode --to Codex --status ready_for_review --goal "Değişiklikleri incele"
syncytium lock release --agent OpenCode
syncytium diff --check
```

## Nelerle çalışır

| Yüzey | Desteklenen |
|---|---|
| **Hazır adaptörler (11)** | Cursor · Claude Code · GitHub Copilot · Cline / Roo Code · Antigravity (Gemini) · Windsurf · Trae · OpenCode · Amazon Kiro · AGENTS.md (Codex ve her AGENTS.md aracı) · GEMINI.md |
| **Diğer her araç** | `syncytium.config.json` içinde [özel adaptör](#özel-adaptörler) (kod yok) — ör. Zed, Aider, Continue |
| **MCP istemcileri** | Her stdio MCP istemcisi: Claude Code, Cursor, VS Code Copilot, Cline, OpenCode, Windsurf… |
| **Platformlar** | Windows, macOS ve Linux. CI üçünde de Node 22 ve 24 ile çalışır. |
| **Kütüphane olarak** | TypeScript / JavaScript (ESM): `import { SyncytiumEngine } from 'syncytium-md'` |

## Neler var

| | |
|---|---|
| **11 hazır adaptör** | Cursor, Claude Code, GitHub Copilot, Cline/Roo, Antigravity, Windsurf, Trae, OpenCode, Amazon Kiro, **AGENTS.md**, **GEMINI.md** |
| **Stack farkındalıklı şablonlar** | TypeScript, JavaScript, Python, Go, **Rust**, Java, Kotlin, PHP, Ruby, .NET, Swift, Elixir, genel |
| **Çoklu ajan koordinasyonu** | Yenilenebilir çalışma alanı kirası, devir kaydı ve 100 kayıtlık işlem geçmişi. `enforceLock` açıkken devir ve senkronizasyon kirayı tutan ajanın adıyla yapılır. |
| **Sapma tespiti** | Gerçek unified diff'ler, sahipsiz dosya tespiti ve CI'da gerçekten hata kodu döndüren `--check` |
| **Canlı 3D grafik** | WebGL bilgi kozmosu, vault gezgini, Markdown belge okuyucu — `127.0.0.1`'e bağlı |
| **MCP sunucusu** | zod doğrulamalı girdi, dürüst güvenlik etiketleri, yerleşik hız sınırları ve geri alınabilir silmeler ile 24 araç |
| **CI + git hook** | `syncytium ci` ve `syncytium hook install` ikisi de sıfır sapmayı zorunlu kılar |
| **Her yerde `--json`** | Her komut makine tarafından okunabilir çıktı üretir |

## Komutlar

Tam liste için `syncytium --help`.

### Bağlam

| Komut | Ne yapar |
|---|---|
| `init [ad]` | `.syncytium/` iskeleti. `--template <stack>`, `--force` |
| `sync` | Köprüleri üretir. `--target` geçerli adaptör kimlikleri ister. `--agent` kirayı tutan ajanın adını belirtir. `--no-prune` sahipsiz köprüleri korur. |
| `watch` | Her değişiklikte otomatik senkron. `-a/--agent` ayrıca kilidi tutar ve uzatır |
| `diff` | Gerçek yamalarıyla sapmayı göster. **`--check`** CI'da 1 döner, `--full` tam hunk'ları verir |
| `doctor` | Uygulanabilir `fix:` ipuçlarıyla 11 sağlık kontrolü. `--strict` |
| `lint` | Kuralları, frontmatter'ı ve ADR şemasını doğrular. `--fix` kebab-case ve eksik başlıkları onarır |
| `validate` | `syncytium.config.json`'u ve her kuralı şemaya karşı doğrular. `--fix` |
| `clean` | Yalnızca banner'lı dosyaları siler. `--dry-run` |
| `export` | Her yere yapıştırılabilecek tek bir taşınabilir Markdown paketi. `--html`, `--max-rule-chars` |
| `import` | Mevcut `CLAUDE.md`, `.cursorrules` vb. dosyalarını `.syncytium/` içine geri taşır. `--dry-run` |
| `adapters` | Kayıtlı tüm adaptörleri ve hedeflerini listeler |
| `status` | Proje + handoff + kilit özeti tek ekranda |

### Kurallar ve kararlar

```bash
syncytium rules [sorgu]                      # katalogda ara
syncytium rule add --title "..." --body "..."  # yeni kural ekle
syncytium rule show <id>                     # bir kuralı incele
syncytium rule update <id> --body-file x.md  # yerinde düzenle
syncytium rule remove <id>                   # sil + üretilen dosyaları temizle

syncytium adr list                           # mimari kararlar
syncytium adr add --title "..." --context "..." \
                  --decision "..." --consequences "..."
syncytium adr show ADR-006
syncytium adr remove ADR-006
```

### Çoklu ajan koordinasyonu

```bash
syncytium lock acquire --agent "Cursor" --goal "Auth refactor"
syncytium lock heartbeat --agent "Cursor"    # kirayı uzat
syncytium lock status
syncytium handoff --from "Cursor" --to "Claude" \
  -s ready_for_review -g "v1'i çıkar" -d "…" -t "…"
syncytium lock release --agent "Cursor"
syncytium log -n 20                           # sopa denetim izi
```

### Kilit gerçekte ne kadar zorluyor?

| Komut | Aktif kira varken davranış |
|---|---|
| `lock acquire` | Farklı ajanların eşzamanlı isteklerinden biri başarılı olur. `--force` ile devir açıkça zorlanabilir. |
| `handoff` | Kirayı tutan ajan `--from <ajan>` ile işi devredebilir. `enforceLock` açıkken diğer ajanlar reddedilir. |
| `sync` | Kirayı tutan ajan `--agent <ajan>` ile senkronizasyon yapabilir. Diğer çağrılar varsayılan ayarda uyarı, `enforceLock` açıkken hata alır. |
| `watch --agent <ajan>` | İlk senkronizasyondan önce kirayı alır, çalışırken yeniler ve kirayı kaybederse durur. |

`enforceLock` varsayılan olarak kapalıdır. Kira varsayılan olarak 30 dakika
sonra dolar ve başka bir ajan tarafından alınabilir.

Başka bir komut kilit kaydını güncellerken çalışma alanı meşgul görünebilir.
Komut bitince yeniden dene. Çöken bir süreç `.syncytium/memory/lock.json.lock`
dizinini bıraktıysa dizini kaldırmadan önce o çalışma alanındaki tüm Syncytium
süreçlerini durdur.

`handoff` devir durumunu ve geçmişi kaydettiğini, köprü senkronizasyonunun
yarıda kaldığını bildirirse hatayı giderip `syncytium sync` çalıştır. Kilit
hâlâ sendeyse `--agent <ajan>` ekle. Komut köprüleri kayıtlı devir durumundan
üretir.

### Koruma katmanı

```bash
syncytium hook install              # sapmada commit'i engelle
syncytium hook install --auto-sync  # ya da her commit'te sadece yeniden senkronla
syncytium ci                        # .github/workflows/syncytium.yml sapma kapısı
syncytium ci --force                # mevcut workflow'u yeniden üret
```

GitHub Actions'ta `syncytium diff --check --format=github` her sapmış dosyada
tıklanabilir anotasyon üretir (`syncytium ci` ile kurulan workflow bu biçimi
kullanır). Makine okunur çıktı için `--format=json` kullanın.

### Bilgi grafiği

```bash
syncytium graph                        # 3D WebGL kozmosu + vault gezgini
syncytium graph --category ide         # yalnızca IDE adaptörleri
syncytium graph --compact              # dosya ve etiket düğümlerini gizle
syncytium graph --no-open --port 4000
```

![SyncytiumMD 3D bilgi grafiği](../assets/graph.png)

*Üretilmiş bir projeye ait gerçek `syncytium graph` kozmosu: kategoriye göre
renklendirilmiş kural düğümleri, adaptörler, üretilen dosyalar, handoff ve ADR
düğümleri — herhangi bir düğüme tıklayarak alttaki Markdown'u açın.*

Sunucu `127.0.0.1`'e bağlanır ve döngü dışı `Host` başlıklarını reddeder
(DNS-rebinding koruması). `.env*`, `*.pem`, `*.key`, `.git/**` gibi kök
içindeki sırları sunmayı reddeder.

3D galakside bir araca tıklamak, o aracın ürettiği **gerçek Markdown
dosyalarını** açar: `.cursor/rules/` gibi dizin hedefleri, içindeki `.mdc`
kurallarını listeleyen dizin düğümlerine dönüşür; her dosya belge panelinde
açılır ve 3D sahnede vurgulanır; adaptörler hedefleri diskte varsa `USED`,
yoksa `EMPTY` olarak işaretlenir.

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

Sertleştirme notları: `@latest` yerine tam paket sürümünü sabitleyin, `npx`
ile başlatırken `--ignore-scripts` geçin, bir çalışma alanında gerçekten
ihtiyaç duyulan 3-5 MCP bağlayıcısını açık tutun ve kısa ömürlü, salt-okunur
kimlik bilgisini komut argümanları yerine `env` bloğu üzerinden iletin.

CLI zaten kuruluysa `syncytium mcp` de olur. Sunucu 24 araç sunar:
`syncytium_get_context`, `syncytium_handoff`, `syncytium_create_rule`,
`syncytium_update_rule`, `syncytium_remove_rule`, `syncytium_record_decision`,
`syncytium_sync`, `syncytium_diff`, `syncytium_doctor`, `syncytium_validate`,
`syncytium_validate_fix`, `syncytium_lock_acquire/release/renew/status`,
`syncytium_get_graph`, `syncytium_list_trash`, `syncytium_restore` ve fazlası.
Her girdi zod ile doğrulanır ve `additionalProperties: false` ile kapatılır; her
alan belgelenir; kararlı her salt-okunur araç bir `outputSchema` bildirir ve
buna uyan `structuredContent` döndürür.

**Yerleşik MCP güvenliği.** Her araç MCP `readOnlyHint`, `destructiveHint`,
`idempotentHint` ve `openWorldHint` etiketlerini bildirir; sunucu ayrıca araç
başına kayan pencere hız sınırı uygular (örneğin dakikada 5 yıkıcı çağrı).
Yıkıcı araçlar varsayılan olarak `dryRun: true` çalışır; silme için
`dryRun: false` **ve** `confirm: true` gerekir. Kural ve ADR'ler silinmeden önce
`.syncytium/memory/trash/` altına arşivlenir; `syncytium_restore` işlemi geri
alır. `syncytium_doctor` kesinlikle salt-okunurdur. Bu sınırlar istemci
etiketleri yok saysa bile sunucu tarafında uygulanır.

**MCP Registry.** Depo kökünde resmî `registry.modelcontextprotocol.io`
formatında bir `server.json` bildirimi var; npm paketini, stdio taşımını ve
`mcp` başlatma argümanını tanımlar. `discoverability` iş akışı `llms.txt` ve
`llms-full.txt` dosyalarını yeniden üretir, bildirimi `mcpName` ile pakete karşı
doğrular ve GitHub OIDC ile yayınlar — saklı sır yok, elle adım yok. Birim testi
sürümünü `package.json`'a sabitlediği için registry asla bayat meta veri
yayınlamaz.

## `.syncytiumignore`

Üretilen hedefleri hem `sync` hem `diff` dışında bırakır. `**`, `?`,
dizin-özel kalıplar ve `!` olumsuzlaması dahil tam gitignore söz dizimi:

```
# Bu araçları yönetme
.cursorrules
.github/instructions/

# Ama bunu yönet
!.github/instructions/keep.md
```

## Özel adaptörler

Herhangi bir aracı `syncytium.config.json` içinde tanımlayın — kod gerekmez:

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

## Kütüphane kullanımı

```ts
import { SyncytiumEngine } from 'syncytium-md';

const engine = new SyncytiumEngine(process.cwd());
await engine.sync();
const { hasDrift, summary } = await engine.diff();
const graph = await engine.getKnowledgeGraph({ category: 'ide' });
```

## SSS

**Kilit, başka bir ajanın dosyalarımı düzenlemesini engeller mi?**
Kira, SyncytiumMD komutlarını koordine eder. Editörler ve doğrudan dosya
yazımları işletim sisteminin izinlerine tabidir. Komutların davranışı
[Kilit gerçekte ne kadar zorluyor?](#kilit-gerçekte-ne-kadar-zorluyor) bölümünde.

**SyncytiumMD kodumu bir yere gönderir mi?**
Hayır. Telemetri yok, bulut servisi yok; bağlam deponuzda yaşar ve arayüz
sunucusu `127.0.0.1`'e bağlanır. Ağ erişimi yalnızca tek seferlik npm kurulumu
(ve 3D grafik için tarayıcının CDN'den Three.js yüklemesi).

**Zaten `CLAUDE.md` / `.cursorrules` var. Sıfırdan mı başlayacağım?**
Hayır. `syncytium import` bunları `.syncytium/` içine geri taşır, sonra `sync`
hepsini yeniden her biçimde yazar.

**Desteklemediği bir araçla kullanabilir miyim?**
Evet. `syncytium.config.json`'a özel adaptör ekleyin (id, hedef dosya, isteğe
bağlı başlık); hazır adaptörler gibi üretilir.

**Bu sadece fazladan adımlı AGENTS.md mi?**
AGENTS.md çıktılardan yalnızca biri. Fazlası onun etrafındaki iş akışı: handoff
sopası, çalışma alanı kirası, sapma kapısı, MCP sunucusu ve grafik.

**Çevrimdışı çalışır mı?**
Evet, kurulduktan sonra.

## Geliştirme

```bash
npm install
npm run verify      # typecheck -> build -> test (Node 20+)
```

**Renkler.** Terminal çıktısı `picocolors` kullanır ve standart [`NO_COLOR`](https://no-color.org/) ile `FORCE_COLOR` ortam değişkenlerini dikkate alır: CI veya betiklerde ANSI renk dizilerini kapatmak için `NO_COLOR=1` ayarlayın; pipe üzerinden çalışırken renkli çıktıyı zorlamak için (`NO_COLOR` ayarlı değilken) `FORCE_COLOR=1` kullanın.

Demo görselleri yeniden üretilebilir ve **gerçek** CLI'ı kaydeder — hiçbir çıktı
sahte değildir:

- `npm run demo` — özellik turu (init → sync → handoff → sapma kapısı) ve canlı 3D grafik
- `npm run demo:collision` — bu README'nin başındaki iki ajan çarpışması

İkisi de her adımın exit kodunu doğrular; yani kirada ya da sapma kapısında bir
gerileme olursa kayıt, daha güzel görünen bir GIF üretmek yerine patlar.
ffmpeg + yerel Chromium gerekir; her betiğin başındaki yoruma bak.

Bkz: [CONTRIBUTING.md](../../CONTRIBUTING.md) ve
[`.syncytium/architecture.md`](../../.syncytium/architecture.md).

## Hikaye

Bu proje sıfır bütçeyle, bir YouTube Music uygulaması üzerinde çalışırken
doğdu. Tek yazarlı, düşük kaynaklı bir kurulumda farklı AI araçları arasında
geçiş yaparken aynı kuralları her araca ayrı ayrı kopyalamak sürdürülemez hale
geldi. Bir arkadaşın önerdiği `memory.md` fikri, bu sorunu tek bir ortak hafıza
katmanıyla çözme fikrine dönüştü: kuralları bir kez `.syncytium/` içinde tut,
her aracın kendi biçimine transpile et.

SyncytiumMD bu ihtiyaçtan çıktı: tek kaynak, çoklu ajan koordinasyonu için
handoff sopası ve kilit, sapmada CI'ı durduran `diff --check`.

## ⭐ Bir çarpışmayı önlediyse

SyncytiumMD iki ajan arasındaki sessiz bir çakışmayı — ya da aynı kuralları
araçlar arasında kopyalayıp yapıştırdığınız bir saati — önlediyse, bir yıldız
diğer geliştiricilerin onu bulmasına yardımcı olur. Fikir, hata ve adaptör
istekleri [Issues](https://github.com/mrcbrbn5361/SyncytiumMD/issues) ve
[Discussions](https://github.com/mrcbrbn5361/SyncytiumMD/discussions)
üzerinden memnuniyetle karşılanır.

## Lisans

MIT © [Miraç Birben](https://github.com/mrcbrbn5361)
