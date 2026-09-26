/**
 * Dolar etiketinin yanına YAKLAŞIK TL karşılığı.
 *
 * NEDEN DOLAR ETİKETİ DURUYOR: Creem yalnızca USD ve EUR ile tahsilat yapıyor —
 * kendi API dokümanındaki `currency` alanı bu iki değerle sınırlı (2026-09-19'da
 * doğrulandı). Gerçekten TL tahsil etmek sağlayıcı değiştirmek demek; iyzico/PayTR
 * gibi yerel sağlayıcıların hepsi tescilli şirket istiyor ve şirket yok — Creem'in
 * merchant-of-record olması zaten tam olarak bu yüzden seçilmişti. Dolayısıyla
 * karta yansıyan tutar dolar ve BAŞLIK FİYAT DA DOLAR KALIR. Buradaki rakam
 * ikincil, yaklaşık ve öyle etiketlenmiş bir yardımcı satırdır.
 *
 * SAF: React yok, `server-only` yok, next-intl yok — `contract-equivalents.ts` ve
 * `document-model.ts` ile aynı disiplin, aynı sebeple: aynı hesabı bir sunucu
 * bileşeni (landing/pricing-section.tsx) ve bir istemci bileşeni
 * (billing/pdf-checkout-dialog.tsx) yapıyor; ikisinin farklı rakam göstermesi bu
 * modülün var olma sebebini ortadan kaldırırdı.
 */

/**
 * KUR — 48.8 TRY/USD, 2026-09-19'da okundu (TradingEconomics/Wise; USD/TRY o gün
 * 48.78 idi).
 *
 * BU BİR TAHSİLAT KURU DEĞİL. Hiçbir ödeme bu sayıyla hesaplanmıyor; tek işi
 * dolar bir ücretin yanına okunabilir bir büyüklük koymak. Kartına yansıyan
 * tutarı kullanıcının bankası kendi kuruyla ve kendi makasıyla belirliyor —
 * `currency.note` mesajı bunu açıkça söylüyor ve SÖYLEMEYE DEVAM ETMELİ.
 *
 * BAKIM: TL son 12 ayda dolar karşısında ~%18 değer kaybetti ve kontrollü
 * devalüasyon sürüyor, yani bu sabit kendiliğinden eskiyor. Kur belirgin biçimde
 * kaydığında burayı güncelle — tek yer burası.
 *
 * ENV DEĞİL, bilerek: `NEXT_PUBLIC_*` build anında gömülüyor, yani bir env
 * değişkeni de deploy'suz güncellenmezdi; karşılığında doğrulaması olmayan bir
 * yapılandırma yüzeyi açardı. Canlı kur servisi de reddedildi — ödeme akışının
 * önüne üçüncü taraf bir istek koymak, bir ağ aksaklığında parası ödenmiş bir
 * akışı düşürür (PDF fontları için reddedilen argümanın aynısı).
 */
export const USD_TRY_RATE = 48.8;

/** Kurun okunduğu tarih. Yorumda değil burada, çünkü eskimeyi ölçen şey bu. */
export const USD_TRY_RATE_READ_AT = "2026-09-19";

/** `$4.99`, `$12`, `$1,299.00` — başında dolar işareti, binlik ayracı isteğe bağlı. */
const USD_LABEL = /^\s*\$\s*(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?\s*$/;

/**
 * Ekranda gösterilen dolar dizesinden yaklaşık TL tutarı.
 *
 * GİRDİ MESAJ DOSYASINDAKİ DİZENİN KENDİSİ, kodda tutulan bir sayı değil. Sebep
 * tek: fiyat repoda zaten elle senkronlanan iki yerde duruyor (Creem ürünü ve
 * `messages/*.json`) ve TL rakamlarını da yazmak ÜÇÜNCÜ bir senkron noktası
 * açardı. Böyle, `$4.99` bir gün `$5.99` olursa TL satırı kendiliğinden takip
 * eder ve güncellenecek ikinci bir yer yoktur.
 *
 * EN YAKIN 10'A YUVARLANIR: günlük oynayan bir yaklaşıklıkta `₺488` sahte
 * hassasiyet olurdu; `₺490` hem okunur hem küçük kur hareketlerinde sabit kalır.
 *
 * Dize beklenen şekle uymazsa `null` — çağıran TL satırını HİÇ basmaz.
 * `contractEquivalents()`'taki kuralın aynısı: eksik bir satır, yanlış bir
 * rakamdan iyidir.
 */
export function approxTryFromUsdLabel(label: string): string | null {
  const match = USD_LABEL.exec(label);
  if (!match) return null;

  const whole = match[1].replace(/,/g, "");
  const cents = match[2] ?? "";
  const usd = Number(`${whole}.${cents.padEnd(2, "0") || "00"}`);
  if (!Number.isFinite(usd) || usd <= 0) return null;

  const rounded = Math.round((usd * USD_TRY_RATE) / 10) * 10;
  return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(rounded);
}

/**
 * Aynı dolar etiketinden HAM SAYI — `schema.org/Offer.price` için.
 *
 * `approxTryFromUsdLabel` ile aynı regex'i ve aynı gerekçeyi paylaşır: fiyat
 * repoda zaten elle senkronlanan iki yerde (Creem ürünü ve `messages/*.json`)
 * duruyor, üçüncü bir kopya CLAUDE.md'nin açıkça yasakladığı şey. Yapısal
 * veriye yanlış bir fiyat basmak, ekrandakiyle çelişen bir zengin sonuç
 * üretir; bu yüzden ayrıştırılamayan etikette `null` döner ve çağıran
 * `offers` bloğunu HİÇ basmaz.
 */
export function usdAmountFromLabel(label: string): string | null {
  const match = USD_LABEL.exec(label);
  if (!match) return null;

  const whole = match[1].replace(/,/g, "");
  const cents = (match[2] ?? "").padEnd(2, "0") || "00";
  const usd = Number(`${whole}.${cents}`);
  if (!Number.isFinite(usd) || usd <= 0) return null;

  return usd.toFixed(2);
}
