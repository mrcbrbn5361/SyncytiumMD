# SyncytiumMD geliştirme planı

İnceleme tabanı yerel `main` dalı, `1226072` ve `0.4.1`. Windows ve Node 24.22.2 üzerinde derleme ve tip kontrolü geçti, 139 test başarılı. Lint ve config doğrulaması geçti. 26 köprü dosyasında içerik farkı yok. Doctor hata vermedi. Dosya zaman damgası uyarısı içerik kontrolüyle birlikte değerlendirilmeli.

İlk hedef, OpenCode ve Codex'in aynı depoda birbirine güvenle iş devredebilmesi. v0.4.0'da MCP lease yenileme, Kiro adaptörü, `handoff --dry-run`, GitHub diff çıktısı ve üç işletim sistemli CI zaten eklendi. [v0.4.0 sürüm notları](release-notes/v0.4.0.md)

## Uygulama durumu

- **Kilit ve devir.** Eşzamanlı kilit alma, sahip adıyla devir ve senkronizasyon, watch yenileme ve sahiplik kaybında kapanma tamamlandı. Son incelemede, yarım kalan yazma işleminin geçici kilidini iki sürecin aynı anda devralması da engellendi. [ADR-017](../.syncytium/memory/decisions.md)
- **Senkronizasyon hataları.** CLI ve MCP geçersiz hedefi yazmadan reddediyor. Yarım kalan köprü üretimi, kayıtlı devir durumundan `sync` ile tamamlanıyor.
- **Kurulum ve paket.** İngilizce ve Türkçe README’lerde `AGENTS.md` kurulumu ve mevcut talimatları içe aktarma akışı var. npm tarball testi CI matrisinde üç işletim sistemine eklendi. [Çakışma demosu](assets/collision.gif)
- **Doğrulama.** Windows ve Node 24 üzerinde derleme, tip kontrolü ve 151 test geçti. macOS ve Linux doğrulaması CI çalıştığında yapılacak.

## 1. P0 · Kilit ve watch davranışını düzelt

İlk düzeltme tamamlandı. Kilit alma, yenileme ve bırakma süreçler arasında sıralanıyor. Kilit dosyası atomik yazılıyor ve dört CLI süreciyle çalışan regresyon testi tek bir kazananı doğruluyor. Kilit sahibinin devri ve watch davranışı da tamamlandı.

| Bulgu | Yapılacak iş | Kabul ölçütü |
| --- | --- | --- |
| İki ayrı CLI süreci aynı depoda eşzamanlı `lock acquire` çağrısında başarı bildirdi. Kilit durumu ayrı okuma ve yazma işlemleriyle güncelleniyor. | Alma, yenileme ve bırakmayı süreçler arası sıralayan bir mekanizma kur. Kilit dosyasının yazımını atomik yap. Süresi dolmuş lease ve geçersiz dosya davranışını belirle. | Eşzamanlı başlayan iki istemciden yalnızca biri başarılı olur. Süresi dolmuş lease devralınabilir. Eski sahibin yenilemesi veya bırakması yeni sahibi etkilemez. |
| `enforceLock: true` iken kilit sahibi kendi `handoff` işlemini yapamıyor. | Sahipliği CLI, kütüphane ve MCP girişlerinde aynı kuralla değerlendir. Otomatik senkronizasyona aynı sahiplik bilgisini taşı. Lease kimliğinde değişiklik gerekiyorsa mevcut dosya biçimini ve çağıranları gözet. | Sahip `--force` kullanmadan devir yapabilir. Diğer ajan reddedildiğinde devir, geçmiş ve köprü dosyalarının içeriği değişmez. |
| `watch --agent Codex`, OpenCode'un kilidini açık bir geçersiz kılma isteği olmadan devraldı. CLI ayrıca ajan ve lease süresini yenileme zamanlayıcısına aktarmıyor. | Watch başlangıcında ilk senkronizasyondan önce kilidi al. Yenileme ve kapanışı sahipliğe bağla. Kilit dosyası değişikliklerini watch tetikleyicilerinden çıkar. | Başka bir ajanın aktif kilidi varken watch başlamaz. Kendi lease'ini yeniler, lease kaybedilirse senkronizasyonu durdurur ve kapanırken yalnızca kendi lease'ini bırakır. |

Eşzamanlı kilit alma, devir ve watch regresyonları aynı PR’da. Kabul vakaları mevcut Windows, Linux ve macOS CI matrisinde çalışır. [Engine](../src/core/engine.ts#L1816) · [Storage](../src/core/storage.ts#L726) · [Watch CLI](../src/cli/index.ts#L247)

## 2. P1 · OpenCode ve Codex için tek kurulum akışı

OpenCode'un belgelenen proje dosyası `AGENTS.md`. Depodaki `agents` adaptörü bu dosyayı üretiyor ve mevcut proje yapılandırmasında etkin. `opencode` adaptörü tek başına seçildiğinde `AGENT.md` ve `CONVENTIONS.md` üretiyor. Kullanıcının tıkandığı oturumun kaydı incelenmediği için bu farkın o oturumu etkileyip etkilemediği belirsiz. [OpenCode talimatları](https://opencode.ai/docs/instructions/) · [OpenCode adaptörü](../src/adapters/builtin/opencode.ts) · [Depo yapılandırması](../.syncytium/syncytium.config.json)

- README ve yardım metninde OpenCode ile Codex için `AGENTS.md` üreten `agents` hedefini göster. Mevcut `opencode` çıktılarının rolünü ve geçiş yolunu belgele. Üretilen `AGENTS.md` dosyasının tek bir sahibi olsun.
- Windows PowerShell üzerinden mevcut talimatlarla başlama, OpenCode'dan Codex'e devir ve `diff --check` adımlarını içeren kısa bir örnek ekle.
- Kabul ölçütü olarak temiz bir projede bir kuralın ve güncel devir hedefinin her iki istemcinin kullandığı dosyaya ulaştığını doğrula. Mevcut kullanıcı bölümleri ve eklenti blokları korunmalı.

## 3. P1 · Başarısız işlemleri görünür ve tekrar çalıştırılabilir yap

- `sync --target does-not-exist --json` sıfır çıktı ve başarı kodu döndürdü. İstenen tüm hedefleri yazma ve temizleme başlamadan doğrula. CLI ve MCP hatası geçersiz hedefi göstermeli. Geçerli bir hedefle geçersiz hedef birlikte verildiğinde kısmi yazma olmamalı.
- `handoff` önce kaynak dosyayı ve geçmişi yazıyor, ardından köprüleri üretiyor. Köprü yazımı yarıda kalırsa kaynak durumuyla çıktı farklılaşabilir. Enjekte edilmiş bir yazma hatasıyla senaryoyu test et. Kalıcı olarak yazılanları ve yeniden çalıştırılacak adımı bildiren bir sonuç tasarla. Yeniden deneme aynı devir kaydını çoğaltmamalı. [Handoff](../src/core/engine.ts#L850) · [Adaptör çözümleme](../src/adapters/registry.ts#L111)

## 4. P2 · Yayın ve proje dokümantasyonunu güncelle

- Paket prova çıktısında 16 dosya var. Ana README'deki göreli çeviri ve demo bağlantılarının hedefleri npm paketinde bulunmuyor. npm sayfasında çalışan bağlantıları doğrula ve gerekirse sürüme bağlı GitHub bağlantıları kullan. CI'da paket provasından kurulan CLI için `init → sync → diff --check` ve MCP sunucusunun başlatılmasıyla kısa bir dağıtım testi ekle. [Paket ayarları](../package.json) · [README](../README.md#L17)
- `.syncytium/architecture.md`, yayın kuralları ve iyi ilk işler belgesini v0.4.1 ile hizala. Türkçe README yolu artık `docs/readmes/README.tr.md`. Test ve adaptör sayıları için sürüme göre tekrarlanan sabit değerleri azalt. [Kanonik mimari](../.syncytium/architecture.md) · [İlk iş arşivi](good-first-issues.md)
- Ürün geliştirme hedefini canlı devirde öne çıkar. Mevcut yayın ve topluluk işini takip maddesi olarak koru. İlk ürün demosunda eşzamanlı isteklerden birinin reddedildiğini ve kazanan ajanın devri başarıyla tamamladığını göster.

## Sürüm önerisi

`0.4.2` için kilit, watch ve geçersiz hedef düzeltmelerini önceliklendir. OpenCode kurulum örneğini aynı sürüme al. Paket ve dokümantasyon temizliğini mevcut yayın akışına ekle. Workspace/worktree eşgüdümü, yeni adaptörler ve graph arayüzü geliştirmelerini bu akışın gerçek kullanım sonuçlarına göre sırala.
