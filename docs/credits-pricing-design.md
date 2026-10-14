# Kredi paketli fiyatlandırma — tasarım

**Durum:** 2026-10-14 sahip kararlarıyla DEĞİŞTİ ve "belge paketleri" olarak uygulandı (dal `feat/document-packs`). "Kredi" kelimesi yok (birim belge), süresiz hak, 14 gün içinde orantılı iade, tek havuz, adlar `document_packs` / `spend_pack_document`. Güncel model: `docs/billing.md` "Document packs". Aşağısı tarihçe olarak duruyor.
**Tarih:** 2026-10-13. Txt.md Faz 2.
**Karar sahibi:** işletme sahibi. Kesin fiyatlar ve §9'daki açık kararlar ondadır.

## 0. Özet ve kararlar

Belge başına sabit fiyatın (bugün `PRICE_PDF_TRY` = 299 ₺, KDV dahil) yerine, kullanıcı paket hâlinde kredi satın alır ve kredi her sözleşmenin ilk PDF'inde bakiyeden düşer.

Sahibin 2026-10-13 brainstorming oturumunda onayladığı kararlar:

| Konu | Karar |
| --- | --- |
| Kredi neyi satın alır | **1 kredi = bir sözleşmenin ilk PDF'i.** Taslak, düzenleme ve bütün yapay zekâ işlemleri ücretsiz kalır. Aynı sözleşmenin sonraki PDF'leri ücretsizdir. |
| Tek belgelik alım | Kalır: **"Tekli" paket = 1 kredi.** |
| Kredinin ömrü | **Satın almadan itibaren 12 ay.** Önce süresi en erken dolacak paketin kredisi harcanır (FIFO). |
| Kullanılmamış kredi iadesi | **14 gün içinde, paketten hiç kredi kullanılmadıysa tam iade.** Kredi harcandıktan sonra iade yoktur; teknik hata ve mükerrer ödeme bunun dışındadır. Kesin metin `/lawyer` okumasından geçer (§7). |
| Veri modeli | Yeni `credit_lots` (paket satırı). Harcama, bugünkü `contract_payments` satırının yazılmasıdır. |
| Fiyat sayfası | Üç kart, kartlarda düğme yok. Bölümde tek kırmızı CTA kalır. |

## 1. Neden ve geçmiş

Kredi sistemi bu projede bir kez vardı ve **2026-09-30'da bilerek kaldırıldı** (`20260930120000_remove_credits_paddle_payments.sql`; ayrıntı `docs/billing.md` "History — prepaid credits"). O sistemin sorunları şunlardı:

1. **Soyut birim.** 1 kredi ≈ 1 $'dı ve bir PDF 5 kredi tutuyordu. Kullanıcı "kaç belge alabilirim" sorusunun cevabını göremiyordu; uygulama bunu `contract-equivalents.ts` ile tercüme etmek zorundaydı.
2. **Yapay zekâ işlemleri ve defter.** Her işlem, sayaç tutmak için `amount = 0` satırı yazıyordu. Bakiye kapısı bir dönem yapay zekâ rotalarının da önündeydi ve ürünü fiilen önceden ödemeli yapıyordu.
3. **Yönetim yüzeyi.** Hediye kredi, yönetici kredisi ve bakiye ekranları vardı; hepsi ayrı bakım yükü taşıyordu.
4. **Ödeme sağlayıcısı başvurusu.** Paddle başvurusu için model sadeleştirildi.

Bu tasarım bu dört sorunu tekrarlamaz:
- **1 kredi = 1 belge.** Çeviri katmanı yok.
- **Yapay zekâ ücretsiz kalır.** İşlem sayacı zaten `contract_operation_runs`'ta; kredilerle ilgisi yok.
- **Bakiye kapısı yalnızca PDF'te.**
- **Hediye ve yönetici kredisi yok.** Kredinin tek kaynağı ödenmiş bir Lemon Squeezy siparişi.
- **"Ödendi" kaydının tek yeri yine `contract_payments`.** PDF kapısı, teslim kaydı (`mark_pdf_delivered`), saklama kuralları ve `/refunds` mantığı değişmez.

Neden paket? Lemon Squeezy her işlemden oransal ve sabit bir ücret keser. Tutarlar **doğrulanacak**; mağaza sözleşmesinden okunmalı. Paket, bu sabit ücreti belge başına değil alım başına bir kez ödetir. Sürekli kullanan müşteriye verilen indirimin bir kısmı buradan karşılanır.

## 2. Paketler

**Fiyatlar örnektir, kesin rakamları sahip belirler.** Tekli paketin fiyatı bugünkü `PRICE_PDF_TRY` değeridir.

| Kod | Ad | Kredi | Örnek fiyat (KDV dahil) | Belge başına | İndirim |
| --- | --- | --- | --- | --- | --- |
| `single` | Tekli | 1 | 299 ₺ | 299 ₺ | — |
| `starter` | Başlangıç | 5 | 1.270 ₺ | 254 ₺ | ~%15 |
| `pro` | Profesyonel | 20 | 4.190 ₺ | ~210 ₺ | ~%30 |

Kurallar:
- Her paket Lemon Squeezy'de ayrı bir varyanttır ve TRY, KDV dahil fiyatlanır. Varyant fiyatı koddaki fiyatla birebir aynı olmalı; `check:payments` bunu kontrol eder (§5).
- Paket satırına kredi adedi **alım anında** yazılır. Sonradan değişen bir fiyat veya adet, satın alınmış paketi etkilemez.

## 3. Kredi düşüm mantığı

### 3.1 "PDF indir"e basıldığında

Sırayla:
1. **Sözleşme zaten ödenmiş** (`contract_payments` satırı, `status = 'paid'`) → PDF verilir. Kredi düşmez.
2. **Muaf hesap** (`src/lib/billing/billing-exempt.ts`, platform yöneticisi) → PDF verilir. Satır yazılmaz, bugünkü gibi.
3. **Çalışma alanının geçerli bakiyesi ≥ 1** → onay adımı açılır:
   - ekranda "1 kredi kullanılacak · kalan bakiye N" ve cayma hakkı onay kutusu görünür (bugünkü `PaymentConsent` metninin kredi sürümü);
   - onaylanınca kredi düşer ve PDF verilir.
4. **Bakiye 0** → ödeme adımı açılır:
   - varsayılan seçenek **Tekli**'dir, paketlere bağlantı verilir;
   - bu ekrandan alınan Tekli paket, webhook içinde aynı transaction'da o sözleşmeye harcanır. Kullanıcının akışı bugünküyle aynıdır: öde → geri dön → PDF.

### 3.2 Kurallar

- **Sözleşme başına en fazla bir kredi.** Veritabanında "sözleşme başına tek `paid` satır" kısmi unique index'iyle sağlanır (§4.2).
- **İdempotentlik.** Aynı sözleşme için ikinci bir harcama çağrısı yeni kredi düşmez; mevcut satırı döner. Çift tıklama ve tekrar deneme güvenlidir.
- **FIFO.** Önce süresi en erken dolacak, hâlâ geçerli ve kredisi kalmış paketten harcanır.
- **12 ay.** `expires_at = purchased_at + 12 ay`. Silme işi gerekmez: bakiye hesaplanırken süresi dolmuş krediler sayılmaz.
- **Krediler çalışma alanına aittir.** Bugün her kullanıcının tek, kişisel bir çalışma alanı var. Davet özelliği gelirse, ekibin üyeleri aynı bakiyeyi kullanır.

### 3.3 İade

- **Hiç kullanılmamış paket, 14 gün içinde:** tam iade. Paketin bütün kredileri geçersiz olur.
- **Kredisi kullanılmış paket:** iade yok. Teknik hata ve mükerrer ödeme bugünkü `/refunds` kuralıyla iade edilir.
- **Operatör yine de iade ederse** (Lemon Squeezy `order_refunded`): paket `refunded` olur. **O paketten açılmış PDF hakları da kapanır**, yani harcama satırları `refunded` olur. Bugün tek bir ödemenin iadesinde de aynısı oluyor.
- **Kısmi iade:** bugünkü gibi yalnızca loglanır, kredi değişmez.
- **İade, siparişten önce gelirse:** iz (tombstone) bırakılır. Sonra gelen sipariş hiçbir kredi açmaz (bugünkü `record_contract_refund` kalıbı).

## 4. Veri modeli (tek migration)

### 4.1 `public.credit_lots` (yeni)

| Kolon | Tür | Not |
| --- | --- | --- |
| `id` | uuid pk | |
| `workspace_id` | uuid not null → `workspaces` **RESTRICT** | |
| `order_ref` | text not null **unique** | `ls:<order id>`. Ödeme satırlarıyla aynı biçim. |
| `pack_code` | text not null, CHECK (`single`, `starter`, `pro`) | |
| `credits` | int not null, CHECK `> 0` | Alım anındaki adet. |
| `purchased_at` | timestamptz not null | |
| `expires_at` | timestamptz not null | `purchased_at + interval '12 months'` |
| `status` | text not null, CHECK (`paid`, `refunded`), varsayılan `paid` | |
| `refunded_at` | timestamptz | |
| `user_id` | uuid | Satın alan kullanıcı. |

- RLS açık. SELECT: çalışma alanının üyeleri ve platform yöneticisi (bugünkü `contract_payments_select` kalıbı).
- **Yazma politikası yok.** Yazan tek yol, service_role'e açık RPC'ler (§4.3).
- Assertion 5'in listesine eklenir: bu tabloda SELECT dışında politika olmamalı.

### 4.2 `public.contract_payments` (değişiklik)

- Yeni kolon `lot_id uuid null → credit_lots(id)`. Kredi harcamasıyla açılmış satırlarda dolu, eski ve tekli doğrudan ödemelerde null.
- Harcama satırının referansı (`paddle_transaction_id` kolonu; adının değişmesi ayrı bir açık iş) `credit:<lot id>:<contract id>` olur. Kolon zaten unique.
- **Yeni kısmi unique index:** `(contract_id) where status = 'paid'`. 2026-10-13'te canlıda birden fazla `paid` satırı olan sözleşme yok, yani index bugünkü veriyle kurulabilir.
- Eski satırlar (`legacy:`, `txn_…`, `ls:`) olduğu gibi kalır, `lot_id` null olur. **Hiç kimseye kredi tanımlanmaz.**

### 4.3 Fonksiyonlar

Hepsi `SECURITY DEFINER` ve `set search_path = ''` (Assertion 3).

| Fonksiyon | Kim çağırır | Ne yapar |
| --- | --- | --- |
| `spend_credit_for_contract(p_contract_id uuid, p_consent_id uuid) returns table(payment_id uuid, remaining int)` | `authenticated` | Rol kontrolü: `coalesce(private.current_workspace_role(ws) in ('admin','editor'), false) is not true` → 42501 (Assertion 12–13'e eklenir). Çalışma alanı başına `pg_advisory_xact_lock`. Sözleşmede `paid` satır varsa onu döner. Onay satırı bu sözleşmeye ve kullanıcıya ait olmalı ve tüketilmemiş olmalı (`record_contract_payment`'taki kural). FIFO ile bir paket seçer, `contract_payments` satırını yazar, onayı tüketir. Geçerli kredi yoksa `insufficient_credits` → 402. |
| `record_credit_purchase(p_order_ref text, p_workspace_id uuid, p_pack_code text, p_credits int, p_user_id uuid, p_spend_contract_id uuid, p_consent_id uuid) returns boolean` | yalnızca `service_role` (Assertion 9'a eklenir) | Paket satırını yazar; aynı `order_ref` ikinci kez gelirse bir şey yapmaz. `p_spend_contract_id` doluysa (PDF ekranından alınan Tekli) aynı transaction içinde `spend` mantığını çalıştırır. Bir tombstone varsa hiçbir kredi açmaz. Yeni satır yazıldıysa true döner (webhook e-postayı buna göre gönderir). |
| `record_credit_refund(p_order_ref text, p_workspace_id uuid) returns boolean` | yalnızca `service_role` | Paketi `refunded` yapar, o paketten yazılmış harcama satırlarını `refunded` yapar. Paket yoksa tombstone bırakır. |
| `workspace_credit_balance(p_workspace_id uuid) returns table(available int, next_expiry timestamptz)` | `authenticated` (yalnızca üye) | Durumu `paid` ve süresi dolmamış paketlerin `credits − o paketten harcanan` toplamını ve en yakın bitiş tarihini döner. |

Ek kurallar:
- Hata etiketleri (`insufficient_credits`) `src/lib/db/errors.ts` `MESSAGE_ALLOWLIST`'e eklenir.
- `src/lib/supabase/types.ts`'e diff ile işlenir.

### 4.4 Saklama

- `credit_lots`, ödeme kayıtlarıyla aynı dayanakla (MSY m. 20/1, üç yıl) saklanır:
  - paket süresi dolmuş, iade edilmiş veya kredisi tükenmişse, bu tarihlerden sonuncusundan itibaren 3 yıl;
  - ardından aylık imhada silinir.
- `private.purge_expired_records` bir kural kazanır. Bir harcama satırı paketinden önce silinmez: önce harcama satırları, sonra paket. Bugünkü "ödeme → onay" sırasıyla aynı mantık.
- **Gizlilik Politikası güncellenir:** "Saklama süreleri" tablosunun r4 satırı ile `dataCategories` (paket kayıtları). Bu değişiklik, `docs/privacy-retention-ux.md` §4'teki "birlikte değişir" kuralına tabidir.

## 5. Rotalar ve entegrasyon

- **Tek kaynak (kod):** `src/lib/billing/price.ts`'te `CREDIT_PACKS`:
  - içerik: `readonly { code: "single" | "starter" | "pro"; credits: number; priceTry: number }[]`;
  - `PRICE_PDF_TRY`'nin yerini alır: Tekli paketin fiyatı;
  - fiyat kartı, JSON-LD ve `about-view` buradan okur.
- **Ortam değişkenleri:**
  - `LEMONSQUEEZY_VARIANT_ID`'nin yerine `LEMONSQUEEZY_VARIANT_SINGLE`, `LEMONSQUEEZY_VARIANT_STARTER`, `LEMONSQUEEZY_VARIANT_PRO` gelir;
  - `assertLemonSqueezyEnv()` kuralı "hepsi ya da hiçbiri" olarak kalır (artık altı değişken);
  - `src/lib/payments/lemonsqueezy/config.ts`'teki `lemonSqueezyVariantId()`, varyant kimliğinden pakete giden bir eşlemeye dönüşür.
- **`npm run check:payments`:** her varyantın TRY fiyatını `CREDIT_PACKS` ile karşılaştırır.
- **PDF rotası** (`src/app/api/contracts/[id]/pdf/route.ts`): kapı aynı ("`paid` satır var mı"). 402 yanıtı `{ error: "payment_required", balance: <available> }` olur, böylece ekran onay adımını mı yoksa ödeme adımını mı açacağını bilir.
- **Yeni `POST /api/contracts/[id]/spend-credit`:**
  - gövde: `{ consent: true, policyVersion }`, checkout'taki şema kalıbı;
  - `record_pdf_consent` çağrılır, sonra `spend_credit_for_contract`;
  - sonuç: 200 → ekran PDF'i yeniden ister; 402 → bakiye bu arada bitmiştir, ekran ödeme adımına geçer;
  - `maxDuration = 60`.
- **Checkout rotası** (`src/app/api/contracts/[id]/checkout/route.ts`) ve sözleşmeden bağımsız yeni bir paket checkout'u:
  - `pack` parametresi alır;
  - PDF ekranından gelen Tekli alım `custom_data`'da sözleşme ve onay kimliğini taşır (bugünkü gibi);
  - Ayarlar'dan veya fiyat sayfasından gelen paket alımı yalnızca çalışma alanı ve kullanıcı kimliğini taşır;
  - checkout yine sunucuda oluşturulur, istemciye üçüncü taraf betiği yüklenmez.
- **Webhook** (`/api/lemonsqueezy/webhook`):
  - varyant kimliğini pakete eşler; tanınmayan varyant 200 ile yok sayılır, bugünkü gibi;
  - `order_created` → `record_credit_purchase`; `order_refunded` → `record_credit_refund`;
  - imza, idempotentlik ve onaya bağlama kuralları değişmez;
  - `pdf-ready` e-postası yalnızca bir sözleşmeye harcanan alımlarda gider. Paket alımında e-postanın gerekip gerekmediği §9'da açık karar.

## 6. Arayüz

- **PDF adımı** (`draft-panel.tsx` `PaymentConsent`, `contract-workspace.tsx` `handleProceedToPayment`):
  - bakiye ≥ 1 ise "1 kredi kullan" onayı açılır; içinde kalan bakiye ve en yakın bitiş tarihi gösterilir;
  - bakiye 0 ise ödeme adımı açılır; varsayılan Tekli, altında "paketleri gör" bağlantısı;
  - ekranda tek birincil eylem kalır.
- **Ayarlar** (`/settings`): yeni "Kredilerin" kartı.
  - Gösterir: kalan kredi, en yakın bitiş tarihi, paket satın alma.
  - Bilerek eklenmeyenler: panelde bakiye kartı, harcama grafiği, defter tablosu. Eski sistemin bakım yükünü getirmemek için.
- **Fiyat bölümü** (landing `#pricing`, design.md §6.8):
  - Tekli, Başlangıç ve Profesyonel için üç kart. Her kartta ad, toplam fiyat, belge başına fiyat ve kredi adedi;
  - ortadaki Başlangıç kartı bugünkü kartın `border-ink-950` çerçevesini taşır, diğerleri `stone-200`. Doğrulanamayacağı için "en çok tercih edilen" rozeti yok;
  - **kartlarda düğme yok.** Bölümün tek kırmızı CTA'sı yine kartların altındaki "Ücretsiz başla" (design.md §3/§5);
  - kartların altında ortak bir satır ("Taslak, düzenleme ve yapay zekâ ücretsiz; kredi yalnızca bir sözleşmenin ilk PDF'inde düşer; krediler 12 ay geçerli.") ve bugünkü ödeme/iade notu;
  - mobilde tek sütun, sıra Tekli → Başlangıç → Profesyonel. Masaüstünde `max-w-3xl` içinde üç sütun;
  - rakamlar yalnızca `CREDIT_PACKS`'ten gelir; mesajlara `{price}`, `{credits}`, `{perDocument}` gibi argümanlar gider;
  - JSON-LD (`structured-data.tsx`): tek `Offer` yerine pakete göre üç `Offer`, fiyatlar ekrandaki etiketten.
- **Testler:**
  - `tests/e2e/pricing.spec.ts` bugün "kredi" kelimesini ve paketleri yasaklıyor. Bu kontroller tersine çevrilir: üç kart görünür, fiyatlar `CREDIT_PACKS` ile aynı, bölümde tek kırmızı CTA var;
  - `smoke.spec.ts`'teki "tek birincil kırmızı CTA" testi değişmeden geçmeli.

## 7. Metin ve kural etkisi

Hepsi uygulama aşamasında, sahibin kararı ve `/lawyer` okumasıyla yapılır.

- **Geri alınacak kurallar:**
  - CLAUDE.md "Billing model" ("No subscription, no credits, no balance…");
  - CLAUDE.md "Public pages" ("No page speaks of credits or a balance: a payment is 'one contract's first PDF' (owner's decision 2026-09-30)");
  - `docs/billing.md`'deki karşılıkları;
  - design.md §6.8 ("tek kart").
- **Değişecek metinler:**
  - `pricing.*`, landing FAQ, `/llms.txt` ("Ne YAPMAZ" listesi dahil);
  - Terms `plans.*`;
  - `/refunds` (kullanılmamış paket, 14 gün; madde numarasıyla yapılan atıf, CLAUDE.md'deki `REFUNDS_ARTICLES` uyarısı);
  - Privacy `dataCategories`, `retention.r4*`, `processors.r5Value`;
  - `about-view`;
  - PDF adımının onay metni. Değişirse `PDF_CONSENT_POLICY_VERSION` (`src/lib/payments/consent.ts`, bugün `2026-10-09`) artırılır.
- **`/lawyer`'a sorulacaklar:**
  1. Kullanılmamış kredide cayma hakkı nasıl işler? MSY m. 15/1-ğ istisnası (anında ifa edilen dijital içerik) paketin alındığı ana mı, kredinin bir PDF'e harcandığı ana mı uygulanır? "14 gün, hiç kullanılmadıysa tam iade" kuralı buna yeter mi?
  2. 12 aylık geçerlilik süresi haksız şart riski taşır mı (TKHK)? Süre dolunca kalan kredi için bir hak doğar mı?
  3. Paket alımında hangi ön bilgilendirme gerekir ve hangi ekranda gösterilmelidir?

## 8. Uygulama sırası

Her adım ayrı bir onay ister.

1. `/lawyer` okuması (§7'deki sorular ve metin taslakları).
2. Sahibin kesin fiyatları ve paket adları.
3. Lemon Squeezy'de üç **test-mode** varyantı; `check:payments` genişletilir.
4. Migration (§4) + `security_assertions.sql` (5, 9, 12–13'e ekler). Canlıya `docs/supabase-ops.md` kuralıyla uygulanır.
5. RPC'lerin rotalara bağlanması: PDF 402 gövdesi, `spend-credit`, checkout, webhook.
6. Arayüz: PDF adımı, Ayarlar kartı, fiyat bölümü. Ardından metinler.
7. Testler: `pricing.spec.ts`, kapılar.
8. Test-mode uçtan uca koşu: paket al → iki sözleşmeye harca → kullanılmamış paketi iade et → kullanılmış paketin iadesiyle PDF hakkının kapandığını gör.
9. Canlı varyantlar ve ortam değişkenleri, deploy, canlı kontrol.

## 9. Açık kararlar

- Kesin fiyatlar ve paket adları (§2'dekiler örnektir).
- Lemon Squeezy'nin işlem başı oransal ve sabit ücreti (mağaza sözleşmesinden doğrulanacak), indirim oranlarını buna göre ayarlamak.
- Paket alımında e-posta gönderilsin mi (bugün yalnızca sözleşmeye harcanan ödemede `pdf-ready` gidiyor).
- Bitmek üzere olan kredi için hatırlatma e-postası gönderilsin mi. Önerilen: hayır, 12 ay ekranda görünüyor.
- Davet özelliği gelirse ekip bakiyesinin kuralları (bugün kapsam dışı).
