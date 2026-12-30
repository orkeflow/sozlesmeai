# Veri saklama ve hesap silme şeffaflığı — UX/metin önerileri

2026-10-13 · `Txt.md` Faz 1. Gereksinim: kullanıcı verisinin ne kadar süre saklandığı ve hesap kapatılınca kalıcı olarak silinip silinmediği, arayüzde ve Gizlilik Politikası'nda açık dille söylenir.

Sahibinin iki kararı (2026-10-13):
- **Kapsam:** öneri + uygulama. Hesap silme özelliği bu fazın dışında.
- **Süreler:** sayısız ve olgusal yazılır. Uydurma gün veya yıl yazılmaz; yalnızca kodda ölçülebilen süreler girer.

**İkinci tur (2026-10-13, aynı gün):** sahip süreleri seçti. Seçenekler ikinci `/lawyer` okumasından geldi: `Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md` (b). Süreleri aylık bir imha işi uyguluyor (`20261013120000_retention_purge.sql`, pg_cron). Hesap kapatma artık betik ve runbook ile yapılıyor (`scripts/close-account.mjs`, `docs/account-closure.md`). Bu yüzden aşağıdaki süreler artık uydurma değil; sahibin kararı ve kodda uygulanıyor.

## 1. Bugünün gerçeği

Metinler bu tabloya dayanır. Tablo değişirse bütün yüzeyler birlikte değişir; bkz. §4. "Aylık imha" = `private.purge_expired_records(false)`, her ayın 1'i 03:00 UTC.

| Veri | Nerede | Ne kadar | Kullanıcı silebilir mi | Hesap kapatma talebinde |
| --- | --- | --- | --- | --- |
| Hesap ve profil (ad, e-posta, parola özeti, dil) | Supabase Auth + `profiles` | Hesap açık olduğu sürece | Hayır, Hizmet içinde hesap silme yok | Silinir. Satır kalır; değerler `closed-<uuid>@deleted.invalid` ve "Kapatılmış hesap" olur (betik + `record_account_closure`). |
| Koşullar kabulü ve Gizlilik "okudum ve anladım" zamanı | `user_metadata`; kapatmadan sonra `admin_audit_log` kapatma kaydı | Hesap açıkken; kapatmadan sonra **3 yıl** | Hayır | Kapatma kaydına taşınır, 3 yıl saklanır |
| Sözleşmeler, sürümler, sohbet, bulgular | `contracts`, `contract_versions`, `contract_messages`, `contract_findings` | Hesap açık olduğu sürece | Hayır; arayüz yalnızca arşivliyor (`archived_at`), arşiv silme değil | Silinir (cascade) |
| PDF dosyaları | Storage `contracts` bucket'ı (özel) | Hesap açık olduğu sürece | Hayır | Silinir (Storage API, sözleşmelerden önce) |
| PDF indirme bağlantısı | İmzalı URL | **300 sn** (`pdf/route.ts`, `s/[token]`) | — | — |
| Paylaşım bağlantıları | `contract_shares` | Süresiz (`expires_at` hiç yazılmıyor); iptal edilince, arşivdeyken veya `ready`/`shared` dışı durumdayken açılmaz (arşivden çıkınca iptal edilmemiş bağlantı yeniden açılır) | İptal edilebilir; iptal edilen satır kalır | Silinir (cascade) |
| Ödeme kayıtları | `contract_payments` | Sözleşme durdukça; sözleşme silinince son ödeme olayından (`paid_at`/`refunded_at`/`first_delivered_at`) **3 yıl**, sonra aylık imha | Hayır (durum yalnızca iade ile değişir) | Silinmez; süresi dolunca imha |
| Cayma onayı kayıtları | `pdf_payment_consents` | Ödemeye dönmediyse **30 gün**; döndüyse ödeme satırıyla birlikte | Hayır | Silinmez; süresi dolunca imha |
| YZ işlem kayıtları | `contract_operation_runs` (append-only) | Sözleşme durdukça; silinince ilk aylık imhada | Hayır | Silinmez; sözleşme silindiği için ilk aylık imhada gider |
| Etkinlik kayıtları | `workspace_activity` (append-only) | **12 ay** | Hayır | Silinmez; süresi dolunca imha |
| Yönetici, kapatma ve imha kayıtları | `admin_audit_log` (append-only) | **3 yıl** (Silme Yönetmeliği m. 7/3) | Hayır | Kapatma kaydı yazılır |
| YZ kullanım ölçümleri (token sayıları, içerik yok) | `llm_usage` | **90 gün** | Hayır | Silinmez; süresi dolunca imha |
| Günlük sözleşme sınırı sayacı | `private.contract_creations` | **2 gün** (yeni sözleşme insert'inde ve aylık imhada) | — | — |
| İletişim formu mesajı ve destek e-postaları | DB'ye yazılmaz; Gmail API → destek kutusu (2026-12-11'e kadar Resend) | Genel yazışma: talep sonuçlandıktan **12 ay**; KVKK başvurusu ve kapatma talebi: yanıtla birlikte **3 yıl** (elle, aylık) | — | — |
| Gönderilen e-postaların kopyaları | `destek@` Gönderilmiş klasörü (Google Workspace) | Ödeme ve abonelik bildirimleri: gönderimden itibaren **3 yıl**; hesap ve paylaşım e-postaları: **12 ay** (sahibin kararı 2026-12-30; elle, aylık) | Hayır | Hesap ve paylaşım e-postalarının kopyaları silinir; ödeme ve abonelik bildirimleri süresi dolana kadar kalır |
| İletişim formu IP özeti, paylaşım e-postası alıcı özeti | `private.email_sends` (tuzsuz sha256 — ters çevrilebilir, yani takma adlı veri) | 2 günden eski satırlar, `claim_email_send`'in **bir sonraki herhangi bir çağrısında** (iletişim veya paylaşım, kota reddi dahil) silinir | — | — |
| Sağlayıcılardaki kopyalar | Anthropic, Lemon Squeezy, Vercel, Supabase | Sağlayıcının şartlarına tabi | — | Sağlayıcının şartlarına tabi |

Append-only tablolardan yalnızca imha fonksiyonu silebilir (tek istisna, `docs/supabase-ops.md` "Retention purge and account closure").

**Mutlak "silinmez" yazılmaz** (`contract-lawyer` okuması 2026-10-13, F1). KVKK m. 4/2-d ve 7/1 saklama sebebi bitince silme, yok etme ya da anonimleştirmeyi zorunlu kılar; Yönetmelik m. 12/1-c yalnızca sebep sürerken talebin gerekçeyle reddine izin verir. Bu yüzden metinler "saklama sebebi devam ettiği sürece saklanır" der.

Şema kullanıcı satırının silinmesine izin vermiyor: `workspaces.owner_id` restrict, `workspace_activity.actor_id → profiles` restrict ve append-only trigger. Bu yüzden kapatma satırı silmez; değerleri siler ve satırı takma adlı bırakır. Ayrıntı: `docs/account-closure.md`.

## 2. Yerleşim ilkeleri

1. **Katmanlı bilgilendirme.** Kayıt ekranında tek satır, Ayarlar'da kısa bir kart, Gizlilik Politikası'nda tam tablo. Her katman bir alttakine bağlanır (`/privacy#retention`). Kullanıcı ayrıntıyı karar anında okumak zorunda kalmaz ama tek tıkla ulaşır.
2. **Önce olumsuz gerçek.** "Hesabını uygulama içinden silemezsin", "ödeme kayıtları hesabını kapatsan da saklanmaya devam eder" gibi beklentiyi kıran cümleler gizlenmez (ama mutlak "hiç silinmez" de denmez; §1). Kart ve satırın asıl işi budur.
3. **Kırmızı yok** (design.md §3, §12). Bilgi notu eylem değildir. Kayıt ekranında zaten üç kırmızı öğe var (iki onay bağlantısı ve buton). Yeni bağlantılar `ink-950` alt çizgili olur.
4. **Sahte buton yok.** Arkasında işlev olmayan "Hesabı sil" butonu konmaz ("A nav item with nothing behind it is deleted"). Yerine gerçek kanal konur: destek adresine hazır konulu e-posta.
5. **`Alert` kullanılmaz.** `Alert` sabit `role="alert"` taşır; durağan bilgi ekran okuyucuda canlı uyarı gibi okunurdu. Ayarlar'da `Card`, kayıtta düz `<p>` yeterli.
6. **Dil kuralları.** Hukuki sayfalarda "biz", gelecek kipi, garanti ve fiyat yok; uygulama içinde "sen" dili. Politika metnine maddeye numarayla değil, başlık adıyla atıf yapılır (madde sırası değişebilir).
7. **Tek kaynak.** İletişim adresi `legal.entity.email`'den okunur, elle yazılmaz.

## 3. Yüzeyler

### 3.1 Gizlilik Politikası — "Saklama süreleri" maddesi (`/privacy#retention`)
- **Konum:** mevcut 8. madde. İçindekiler bağlantısı ve `#retention` çapası korunur.
- **Biçim:** dört düz paragraf yerine **veri türü → saklama → silinebilirlik** tablosu. `dl` blok tipi, Çerezler maddesindeki kalıp.
- **Satırlar:** hesap ve profil · sözleşme içeriği ve PDF · paylaşım bağlantıları · ödeme ve onay kayıtları · işlem ve kullanım kayıtları · iletişim formu · hizmet sağlayıcılardaki kopyalar.
- **Kapanış:** tablonun altında iki paragraf. Biri mevzuat süresi dolunca silme, yok etme veya anonimleştirme; diğeri hesap kapatma talebinde neyin silinip neyin silinmediği.
- "İlgili kişi olarak haklarınız" maddesindeki hesap silme paragrafı aynı ayrıma atıf yapacak şekilde netleşir.
- **Neden:** gereksinimin "ne kadar süre" ve "kalıcı olarak silinip silinmediği" sorularını tek bakışta cevaplayan yer burası. Eski metin doğruydu ama soyuttu ve YZ işlem sayılarını (`contract_operation_runs`) atlıyordu.
- **Nihai metin:** `messages/tr.json` `legal.privacy.articles.retention.*`. `contract-lawyer` okumasından geçer; bkz. `Hazır Şablonlar/_oneriler/2026-10-13-gizlilik-saklama-okumasi.md`.

### 3.2 Kullanım Koşulları — "Askıya alma ve fesih"
`termination.p3` ödeme kayıtlarına "değiştirilemez" diyordu. Privacy ise bunu 2026-09-30'da yalnızca etkinlik ve yönetici kayıtlarına daraltmıştı, çünkü ödeme satırı iadede durum değiştirir. İki metin aynı ayrıma çekilir. Ortak yürürlük tarihi (`legal.effectiveDate`) güncellenir; bu, Gizlilik `changes.p1`'in vaadidir.

### 3.3 Kayıt ekranı (`/signup`)
- **Konum:** iki onay kutusunun hemen altı, "Hesap oluştur" butonunun üstü. Kullanıcı tam onay verirken görür.
- **Bileşen:** tek satır `text-helper text-stone-600`. Bağlantı `/privacy#retention`'a gider, yeni sekmede açılır (form alanları kaybolmasın diye) ve kırmızı değildir.
- **Metin:** `auth.signup.retentionNote`.
- **Neden kutu değil:** onay zaten iki kutuyla alınıyor. Üçüncü bir kutu, açık rıza gerektirmeyen bir bilgilendirmeyi rıza gibi gösterirdi.

### 3.4 Ayarlar (`/settings`)
- **Konum:** profil kartının altında ikinci kart, "Verilerin ve hesabın". Kullanıcının hesabıyla ilgili soruyu sorduğu yer burası; bugün ad, e-posta ve çıkıştan başka bir şey yok.
- **İçerik:** üç maddelik kısa liste ve iki bağlantı.
  - Liste: sözleşmeler hesap açıkken saklanır ve arşiv silme değildir · ödeme ve işlem kayıtları uygulama içinden silinemez, hesap kapansa da saklanır · hesap silme uygulama içinden yapılamaz, kapatma kayıtlı e-posta adresinden talep edilir.
  - Bağlantılar: "Hesap kapatma talebi gönder" (`mailto:` + mesaj dosyasından konu) ve "Saklama süreleri" (`/privacy#retention`).
- **Bileşen:** `Card`. Buton yok; bu sayfada birincil eylem yok, öyle kalır.
- **Metin:** `dashboard.pages.settings.data.*`.

### 3.5 Arşiv (`/archive`)
- **Konum:** sayfa açıklaması ve boş durum metni.
- **Neden:** "arşivle" ile "sil" arasındaki karışıklık bu ekranda doğar. Arşiv düğmesi yalnızca bir ikon; açıklama onun ne yapmadığını söyler.
- **Metin:** `dashboard.pages.archive.description`, `dashboard.empty.archive.body`.

### 3.6 İletişim (`/contact`)
"Kişisel veri başvuruları" kartı hesap kapatma talebini de bu kanala yönlendirir (`contact.channels.privacy.body`). Ayarlar'daki bağlantının vardığı yerle aynı adres.

## 4. Bakım kuralı

Saklanan veya silinen bir şey değişirse aynı değişiklikte şunlar güncellenir:
- §1 tablosu;
- Gizlilik `retention` satırları;
- Ayarlar kartı;
- `auth.signup.retentionNote`;
- gerekiyorsa Terms `termination.p3`.

Kural `CLAUDE.md` "Public pages" bölümünde de yazılı.

## 5. Hukuki okuma

`contract-lawyer`, 2026-10-13: `Hazır Şablonlar/_oneriler/2026-10-13-gizlilik-saklama-okumasi.md`, kayıt `docs/legal/log.md`.

**Uygulananlar:**
- **F1–F4:** mutlak "silinmez" yerine saklama sebebine bağlama.
  - `retention.p3` için **B seçeneği** seçildi ("değerlendirilir ve mevzuatta öngörülen süre içinde sonuçlandırılır"), çünkü elle kapatma prosedürü yazılı değil. Prosedür yazılınca A seçeneğine ("silinir veya anonim hâle getirilir") geçilir.
  - `rights.p3`'e KVKK m. 13'teki otuz gün ve gerekçeli ret eklendi.
- **F5–F9:** paylaşım bağlantısı ayrıntısı, e-posta özetinin kapsamı, kayıtlı e-posta adresinden başvuru (Tebliğ m. 5/1), sunucu kayıtları ve dil tercihi.
- **O1:** IP özeti için "geri döndürülemez" ifadesi kaldırıldı.

**Uygulanmayanlar** (ayrı iş, `docs/open-items.md`):
- **O2:** `llm_usage` açıklanmamış.
- **O3:** gizlilik onay kutusundaki "kabul ediyorum" bilgilendirmeyi rıza gibi gösteriyor.
- **Operasyonel boşluk:** append-only satırlar KVKK m. 7/1'e uygun biçimde silinemiyor veya anonimleştirilemiyor, ve saklama sebebinin bitişi tanımlı değil.

**O4:** `legal.effectiveDate` metnin yayına girdiği gün olmalı. Deploy kayarsa tarih de kayar.

**İkinci okuma (2026-10-13):** `Hazır Şablonlar/_oneriler/2026-10-13-saklama-sureleri-ve-guven.md`. Hepsi uygulandı:
- (a) `retention.p3` A seçeneğine geçti. Betikteki R1 (soft delete onay zamanlarını siliyordu), R2 (kapatma kaydı yoktu) ve R4 (auth e-postası hash olarak kalıyordu) düzeltildi.
- (b) Süreler seçildi ve imha işi kuruldu.
- (c) `llm_usage` açıklandı: `dataCategories.i5`, `purposes.i4`, yeni `r8`.
- (d) **Canlı hata kapandı:** onay kutusu "okudum ve anladım" oldu (Kurul ilke kararı 2026/347), `controller.p2` düzeltildi.
- (e) Güven rozetleri eklendi ve "Kısaca" kutusu `docs/trust-claims.md`'ye bağlandı.
- O-1…O-4 düzeltmeleri yapıldı.

Bir sapma: AI rozetindeki "“Sıfırdan oluştur”" etiketi uygulamada yok. Yerine gerçek sekme adı ("“Yapay zekâ ile” sekmesinde ilk cevabını gönderdiğinde") yazıldı. 2026-12-29'da sekme kalktı; metin "“Nereden başlayalım?” kutusundan ilk cevabını gönderdiğinde" oldu.

## 6. Kapsam dışı / sonraki adımlar

- **Uygulama içi hesap silme akışı.** Bugün kapatma operatörün koştuğu bir betik (`docs/account-closure.md`). Uygulama içine taşınırsa §3.1, §3.3 ve §3.4 metinleri değişir; Ayarlar kartındaki `mailto:` bağlantısının yerini onay diyaloglu bir akış (`ConfirmDialog`, design.md §10) alır.
- ~~Storage temizliği~~ ve ~~somut saklama süreleri~~: 2026-10-13 ikinci turda yapıldı.
- **`/llms.txt` "Ne YAPMAZ" listesi.** Ürün davranışı değişmediği için dokunulmadı.
