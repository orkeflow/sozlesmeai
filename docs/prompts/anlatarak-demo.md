# Görev: "Anlatarak" — landing'de oturumsuz canlı sözleşme demosu

> **Geçmiş kayıt.** Bu panel 2026-12-30'da kaldırıldı; yerine örnek sözleşme vitrini
> geldi (design.md §6.5). Aşağıda anılan `demo-ai-panel.tsx`, `scenarios.ts` ve
> `render.ts` artık repoda yok.

> Bu dosya bir **prompt**tur: başka bir ajana/araca olduğu gibi verildiğinde
> `src/components/landing/demo/demo-ai-panel.tsx` panelini yeniden üretebilecek,
> kendi kendine yeten bir tarif. Kaynağı mevcut koddur; kod değişirse burası da
> güncellenmeli (doğrulama listesi en altta).

Bir SaaS landing sayfasına, ziyaretçinin **kaydolmadan** gerçek bir A4 sözleşme
taslağı ürettiği iki sekmeli bir "tezgâh" bölümü var. Bu prompt o bölümün ikinci
sekmesini — **"Anlatarak"** panelini — tarif eder. (İlk sekme "Hazır şablonla";
kapsam dışı, sadece kardeş olduğunu bil.)

## 1. Bölümün varlık sebebi

Landing ürünü her yerde **anlatıyor** ama hiçbir yerde **göstermiyor**du: hero
paneli statik bir maket, şablon kartları bilerek link değil. Çıktıyı görmenin tek
yolu kaydolup kredi harcamaktı. Bu panel o boşluğu kapatır: anonim ziyaretçi,
oturum açmadan, birkaç soruyu cevaplayarak gerçek ölçüde bir belge üretir.

## 2. En kritik kural: neyin senaryolu, neyin gerçek olduğu

Panel **canlı bir model çağrısı yapmaz**. Bu bir kısayol değil, maliyet kararıdır:
demo anonim ve oturumsuz, istek hızı sınırı yok, her ziyaretçiye gerçek bir taslak
yazdırmak sınırsız sağlayıcı maliyeti demektir.

Ama **senaryolu olan yalnızca modele düşen iki iş**:

1. cevaptan olgu çıkarmak,
2. nihai taslak metnini yazmak.

**Senaryolu OLMAYAN, gerçek motordan gelen yarı** — ve panelin ikna ediciliği
tamamen buradan geliyor:

| İş | Fonksiyon | Nereden |
| --- | --- | --- |
| Hangi alan sorulacak | `decideNextStep(code, state)` | ürünün gerçek görüşme motoru |
| Hazırlık yüzdesi | `computeReadiness(code, state)` | aynı motor |
| "Aynı şeyi iki kez sorma" kilidi | `nextAskableFields` (motorun içinde) | aynı motor |
| Alan etiketleri | `getFields(code)` + ürünün kendi sözlüğü | ikinci bir liste YOK |

Motor **saf** olmalı: React yok, `server-only` yok, ağ yok — sunucudaki gerçek
görüşme rotasıyla **aynı** fonksiyonlar tarayıcıda değişmeden çalışır. Demo için
motorun kopyası çıkarılmaz; kopyalanan motor ilk registry değişikliğinde ıraksar.

## 3. Ekran yapısı

Tek bir kart: `rounded`, ince nötr kenarlık, açık kâğıt zemin, `overflow-hidden`.

**Üstte sekme şeridi** (`role="tablist"`): iki düğme, her biri 16px çizgi ikonu +
etiket. Aktif olan **altında 2px marka kırmızısı çizgi** ve koyu metin; pasif olan
gri metin, şeffaf çizgi, hover'da bir ton koyu zemin. Ayrı bir `Tabs` primitive'i
ekleme — iki düğmelik bir geçiş için kit'e yeni bileşen borcu çıkarmaz.

**Altta iki sütun.** `lg`'den itibaren yan yana ve **sabit 40rem (640px)**
yükseklik; altında üst üste, sağ sütun 32rem:

- **Sol 2/5 — görüşme.** Dikey kaydırılır, altında **sabit** bir aksiyon çubuğu
  (kaydırmaz; girdi ve düğme her zaman görünür).
- **Sağ 3/5 — belge önizlemesi.** Başlığında "Sözleşme önizlemesi", sağında `A4`
  rozeti ve `−  100%  +` yakınlaştırma. Yakınlaştırma yalnızca ekran içindir;
  sayfalamayı ve ölçüleri değiştirmez.

> Bu yerleşim **ürünün gerçek sözleşme ekranının aynısıdır** — solda etkileşim,
> sağda A4. Demo böylece kullanıcının sonradan karşılaşacağı ekranı da öğretir;
> "landing'e özel güzel bir düzen" kurmak bu kazancı yok eder.

Sekme değiştirmek diğer paneli **unmount eder**, yani o yolun bütün state'i
sıfırlanır. Bu kabul edilmiş davranıştır; iki yolu aynı anda canlı tutmak
saklanacak bir şey olduğunu ima ederdi.

## 4. Durum makinesi

Dört faz: `prompt → interview → generating → done`.

### 4.1 `prompt`

Sol sütun:

- bir cümlelik yönlendirme: *"İhtiyacını birkaç cümleyle anlat ya da aşağıdaki
  örneklerden birini seç."*
- **örnek çipleri** — her senaryo için bir yuvarlak çip (ör. "Hizmet anlaşması",
  "Kira sözleşmesi"). Çipe basmak metin kutusunu örnek cümleyle doldurur **ve
  senaryoyu doğrudan seçer.**
- 5 satırlık metin kutusu, örnekli placeholder.
- Aksiyon çubuğunda tam genişlikte **birincil** "Başla" düğmesi; kutu boşken pasif.

> **Çip senaryo kimliğini taşır, serbest metin anahtar kelimeye düşer.** Anahtar
> kelime eşleştirmesi bir kez yanlış çalıştı: İngilizce kira örneğinde "lease" de
> "rent" de geçmiyordu. Kullanıcı metni elle değiştirdiği anda çip seçimi düşer.

Sağ sütun: boş durum — ortalanmış tek satır, *"Sorular tamamlanınca taslak burada
belirecek."*

### 4.2 `interview`

"Başla"ya basıldığında senaryo seçilir ve görüşme state'i **tohumlanır**
(bkz. §5). Sonra sol sütun:

- **Konuşma balonları.** Motorun sorusu solda: ince kenarlıklı, açık zemin, koyu
  metin. Kullanıcının cevabı sağda: **koyu (mürekkep) zemin, kâğıt rengi metin**,
  max %85 genişlik. Cevap balonunda **belgedeki biçim** gösterilir — tarih girdisi
  `2026-11-01` verir, balon "1 Kasım 2026" yazar; ikisinin ayrışması kullanıcıya
  cevabının başka bir şeye dönüştüğünü düşündürür.
- Balonların altında **iki olgu listesi** (boşsa hiç çizilmez), `dt/dd` şeklinde,
  küçük punto, büyük harf başlık:
  - **"İLK MESAJINDAN ÇIKARILDI"** — kaynağı `ai_extraction` olan olgular.
  - **"VARSAYILAN OLARAK EKLENDİ"** — kaynağı `system_default` olan olgular.

  Bu iki liste ürünün *"bilmediğini uydurmam, varsaydığımı söylerim"* sözünü
  ekranda kanıtlar; kozmetik değil.
- Aksiyon çubuğu:
  - **Hazırlık çubuğu**: solda "Hazırlık", sağda yüzde, altında ince ilerleme
    çubuğu. Yüzde motordan gelir, elle ayarlanmaz. **Sıfırdan başlamaz** —
    tohumlanmış olgular zaten sayıldığı için görüşme hizmet senaryosunda %60,
    kira senaryosunda %66 ile açılır ve üç cevapta %100'e çıkar. Bu, ilk mesajdan
    gerçekten bilgi çıkarıldığının görsel kanıtıdır.
  - **Soru sayacı**: "2. soru / en fazla 12" — üst sınır motorun kendi sabiti.
  - **Cevap satırı**: alan tipi tarih ise `type="date"`, değilse metin girdisi +
    yanında **ikincil** "Gönder" düğmesi (uçak ikonu). `Enter` da gönderir. Girdi
    boşken düğme pasif. `aria-label` olarak sorunun kendisi verilir.
  - Motor "hazır" dediğinde cevap satırı yerine **tam genişlikte birincil
    "Taslağı oluştur"** düğmesi çıkar; üstünde tek satırlık "hazır" bildirimi.

> **Üçüncü dal yazılmak zorunda.** Motorun kararı üç olabilir: *sor / hazır /
> soru sınırına takıldı*. Üçüncüsü demoda pratikte görünmez (boş cevap
> gönderilemiyor) ama yazılmazsa panel çıkmaza girer: o durumda ne soru ne de
> "hazır" olur. Sınır dalında da "Taslağı oluştur" gösterilir, yanında "eksik
> kalan bilgiler belgede açıkça işaretlenir" notu.

### 4.3 `generating`

Maddeler **tek tek, ~220ms arayla** sağdaki belgeye düşer; sol aksiyon çubuğunda
ortalanmış "Oluşturuluyor…" satırı. Sahte bir yükleme çubuğu veya iskelet yok —
metnin gerçekten yazılıyor gibi belirmesi yeterli.

> Zamanlayıcı kimlikleri **sabit bir ref dizisinde** tutulur ve unmount'ta
> temizlenir. Dizi kimliği reset'te de yeniden atanmaz; atanırsa temizlik eski
> diziyi boşaltır ve reset sonrası kurulan zamanlayıcılar kaçar.

### 4.4 `done`

Sol aksiyon çubuğunda tek bir **ghost** "Baştan dene" düğmesi (geri dönüş ikonu),
tam genişlik. Konuşma ve olgu listeleri ekranda kalır. Sağda belge tamamdır.

## 5. Senaryo verisi ve tohumlama

Senaryolar **saf veri**dir, bileşen değil. Şekli:

```ts
type DemoArticle = { key: string; title: string; body: string }; // body'de {{token}}

type DemoScenario = {
  id: string;
  contractTypeCode: string;                  // motorun alan kümesini bu belirler
  labelKey: MessageKey;                      // çip etiketi
  promptKey: MessageKey;                     // çipe basınca yazılan örnek cümle
  title: Record<Locale, string>;
  extracted: Record<Locale, DemoFact[]>;     // "ilk mesajından çıkarıldı"
  defaults:  Record<Locale, DemoFact[]>;     // "varsayılan olarak eklendi"
  questionKeys: Record<string, MessageKey>;  // alan kimliği → soru cümlesi
  articles: Record<Locale, DemoArticle[]>;
};
```

**Tohumlama kuralı — atlanırsa vitrin bozuk görünür.** Motor önce "zorunlular
tamam mı" diye bakar; tamamlandığı anda "hazır" döner ve **önerilen bir alan asla
sorulmaz**. Böyle bir alanın `{{token}}`'ı belgede *"[Başlangıç tarihi girilmedi]"*
yer tutucusuna düşer — ürün kuralı gereği doğru davranış, vitrin olarak kırık
görüntü. Bu yüzden her senaryo **sorulmayacak bütün `required` + `recommended`
alanları baştan doldurur** ve yalnızca 3 zorunlu alanı sorar; son cevapta hazırlık
gerçekten %100 olur, uydurmadan.

Motorun alan listesine yeni alan eklenirse bu tohumlar güncellenmeli.
Güncellenmezse panel **kırılmaz**: senaryoda yazılı sorusu olmayan bir alan için
etiketten kurulan jenerik kalıba düşülür ("{label} nedir?").

Madde metinleri **çeviri dosyalarında durmaz** — bunlar arayüz kopyası değil
**belge içeriği**dir. Yalnızca arayüz metni (başlıklar, düğmeler, sorular, çip
etiketleri) çeviri dosyasında yaşar. Tarihler "önümüzdeki ay"dan türetilir, sabit
yazılmaz; yoksa demo eskir.

### İki senaryo, somut olarak

| | Hizmet | Kira |
| --- | --- | --- |
| Çıkarılmış (güven 0.9) | hizmet veren, müşteri, hizmet konusu | kiraya veren, kiracı, adres, taşınmaz tipi |
| Varsayılan (güven 0.6) | başlangıç tarihi, fesih ihbarı, sorumluluk üst sınırı, gizlilik, uygulanacak hukuk | ödeme günü, depozito, aidat/faturalar, bakım, fesih ihbarı |
| Sorulan (3 soru, sırayı motor verir) | bedel → ödeme koşulları → süre | aylık kira → başlangıç tarihi *(date girdisi)* → süre |
| Açılış / bitiş hazırlığı | %60 → %100 | %66 → %100 |
| Madde sayısı | 8 | 9 |

Her iki senaryonun son maddesi aynı kapanış hükmüdür: sözleşmenin iki nüsha
düzenlendiği, okunarak imzalandığı, taraflara birer nüsha verildiği ve Türk
hukukunun uygulanacağı. Yetkili mahkeme maddesi **bilerek yoktur** — yer seçimi
anlaşması her sözleşme tipinde geçerli değildir, kalıp bir madde iki tipte
hükümsüz ya da yanıltıcı olurdu.

**Cevap gerçek birleştiriciden geçer.** Girilen cevap doğrudan state'e yazılmaz;
motorun kendi `merge` fonksiyonuna sentetik bir "adım" olarak verilir, böylece
soru sayacı, sorulmuş alanlar kümesi ve döküm gerçekten motorun tuttuğu şekilde
ilerler. Görünen konuşma balonları ayrı tutulur (adımın soru metni boş geçilir),
yoksa döküm tersine döner.

## 6. Belge ve filigran

Sağdaki önizleme, ürünün **gerçek** A4 belge bileşenidir — PDF ile aynı modeli
okur, ayrı bir "demo görünümü" yazılmaz. Maddeler numaralanır, ilk madde taraflar
bloğu olarak öne çıkar, sonda imza sütunları (Ad Soyad / İmza / Tarih) taraf
rollerinden türetilir.

**Filigran yalnızca önizlemeye aittir.** Belge bileşenine varsayılanı `false` olan
bir `watermark` bayrağı eklenir ve sadece demo panelleri gönderir; ücretli PDF asla
marka taşımaz. Sayfa başına tek katman: ortalanmış, **%62 genişlik, −24° eğim,
0.07 opaklık**, `pointer-events-none`, `aria-hidden`. Üç ayrıntı taşıyıcıdır:

- kaynak logo **beyaz** bir wordmark olduğu için açık kâğıt üstünde görünür olması
  `brightness(0)` ile sağlanır — `invert(1)` kırmızıyı camgöbeğine çevirir;
- oranı kilitlemek için sabit en-boy oranı + `background-contain`, boyutu sayfaya
  bağlamak için yüzdelik genişlik (böylece yakınlaştırma filigranı da büyütür);
- katman `absolute`'tur, yani sayfalamayı hesaplayan ölçüm geçişine hiç girmez.

## 7. Kalıcılık ve yükleme

- **Hiçbir şey kaydedilmez, hiçbir şey çekilmez.** Tablo yok, API yok, sunucu
  eylemi yok. State panelde yaşar, yenilemede gider. Saklanmaya değen şey bir satır
  hak eder; demo etmez.
- Her iki panel de **dinamik import + SSR kapalı** olmalı. Statik import
  edilirlerse şablon metinleri, senaryolar, görüşme motoru ve A4 belge bileşeni
  landing'in ilk yüklemesine girer — sayfanın geri kalanı neredeyse tamamen sunucu
  bileşeni. Yüklenirken sekme yüksekliğinde nötr bir `pulse` bloğu gösterilir.

## 8. Tasarım kısıtları (pazarlık dışı)

- **Görünürdeki tek kırmızı, "Taslağı oluştur" düğmesidir.** Bölümün altındaki
  kayıt çağrısı **ikincil**, "Gönder" **ikincil**, "Baştan dene" **ghost**. Aynı
  ekranda ikinci bir kırmızı CTA olamaz. Sekmenin altındaki 2px kırmızı çizgi bir
  CTA değil, durum göstergesidir.
- Kenarlık gölgeye baskın; tek bir yumuşak kart gölgesi, köşe yarıçapı 8–12px.
- İkonlar tek çizgi kalınlığında, 16px.
- Yasak görsel dil: mor-mavi "AI" neonu, degrade, neon parıltı, cam efekti, aşırı
  yuvarlak oyuncak kartlar, robot/beyin/sihirli değnek görselleri, içeriği
  desteklemeyen 3B çizimler.
- Koyu yüzeyler (kullanıcı balonu) **marka yüzeyidir, karanlık tema değildir** —
  açık tema içinde düz koyu sınıflarla yazılır, `dark:` varyantıyla değil.

## 9. Metin kuralları

- Tek bir görünür metin bileşene gömülmez; hepsi çeviri dosyalarında, iki dilde.
- Bölümün altındaki not **iki kanaldan aynı şeyi söyler** (filigran + yazı):
  *"Bu bölüm temsilî bir örnektir: taslak metni önceden yazılmıştır, canlı bir
  yapay zekâ çağrısı yapılmaz. Gerçek üründe her sözleşme, verdiğin bilgilerden
  baştan yazılır."*
- Kapanış feragati: *"Örnek çıktılar hukuki danışmanlık değildir ve hiçbir
  sözleşmenin geçerliliği garanti edilmez."*
- Hiçbir yerde "kusursuz sözleşme", "hatasız", "hukuken geçerli" iddiası geçmez.
- Sorular günlük dille yazılır ve **beklenen biçimi söyler**: *"Hizmet bedeli ne
  kadar olacak? Para birimiyle birlikte yaz."*

## 10. Erişilebilirlik

- Sekmeler gerçek `tablist` / `tab` / `tabpanel`, `aria-selected` ve
  `aria-controls` ile.
- Cevap girdisinin `aria-label`'ı sorunun kendisidir.
- Filigran ve ikonlar `aria-hidden`.
- Yükleme yer tutucusu `aria-hidden`.

## 11. Kabul kriterleri

1. Örnek çipine bas → "Başla" → **üç soru** → hazırlık **gerçekten %100** → taslak
   madde madde belirir. Hiçbir ağ isteği yok (Network sekmesi boş).
2. Aynı alan iki kez sorulmaz; sıra motordan gelir, senaryoda sabit değildir.
3. Yenile → her şey sıfırlanır, hiçbir yerde iz kalmaz.
4. Ekranda tek kırmızı düğme vardır.
5. Belgede uydurulmuş isim/tutar/tarih yoktur; eksik bir bilgi varsa yer tutucu
   olarak işaretlenir.
6. Önizlemedeki belge ile ürünün ürettiği PDF aynı modelden beslenir; filigran
   yalnızca önizlemededir.
7. İki dilde de çalışır; arayüz metni çeviri dosyasından, belge metni veri
   dosyasından gelir.

---

## Bu dosyanın kaynağı

Prompt aşağıdaki dosyalardan çıkarıldı; biri değişirse burası da gözden geçirilmeli.

| Dosya | Promptun hangi kısmı |
| --- | --- |
| `src/components/landing/demo-section.tsx` | §1, §8 (tek kırmızı), §9 |
| `src/components/landing/demo/demo-workbench.tsx` | §3 (sekmeler), §7 (dinamik import) |
| `src/components/landing/demo/demo-ai-panel.tsx` | §3, §4 (dört faz, üç karar dalı), §10 |
| `src/lib/demo/scenarios.ts` | §5 (şekil, tohumlar, senaryo tablosu) |
| `src/lib/demo/render.ts` | §4.2 (biçimleme), §5 (birleştirici) |
| `src/lib/contracts/interview/` | §2 (motorun gerçek yarısı) |
| `src/components/contracts/contract-document.tsx` | §6 (filigran) |
| `messages/{tr,en}.json` → `demo` | §9 (metinler) |
| `design.md` §6.5 | §3, §8 |
