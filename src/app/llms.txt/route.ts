import { getTranslations } from "next-intl/server";

import { getActiveProductGuides } from "@/lib/seo/product-guides";
import { siteOrigin } from "@/lib/site-url";
import { subscriptionPriced } from "@/lib/billing/price";

/**
 * `/llms.txt` — üretken arama motorlarına (ChatGPT, Perplexity, Claude)
 * ürünün ne olduğunu ve NE OLMADIĞINI tek sayfada anlatan özet. GEO'nun
 * içerik yarısı; `robots.ts`teki AI tarayıcı kuralları teknik yarısı.
 *
 * STATİK BİR DOSYA DEĞİL, ROUTE HANDLER — tek sebep `siteOrigin()`: bağlantılar
 * mutlak olmak zorunda ve alan adını `public/` altındaki bir dosyaya elle
 * yazmak, kökün ikinci bir kopyası olurdu. `.txt` uzantısı sayesinde
 * `src/proxy.ts` matcher'ı bu yolu zaten atlıyor.
 *
 * ⚠️ FİYAT YOK, BİLEREK. Fiyatların repodaki tek yeri
 * `src/lib/billing/price.ts` (kartlar `pricing.rights.*` /
 * `pricing.subscription.*` ile basar) ve burada bir rakam yazmak CLAUDE.md'nin
 * yasakladığı İKİNCİ kopya olurdu. `/#pricing`e bağlanılıyor — `/about`
 * sayfasının uyguladığı kuralın aynısı.
 *
 * ⚠️ BU DOSYA OLGUSAL İDDİALAR TAŞIR. Bir yetenek eklendiğinde ya da
 * kaldırıldığında burası da düzenlenir — `(site)` sayfaları için CLAUDE.md'de
 * yazılı bakım kuralının aynısı. "Yapmaz" listesi özellikle önemli: modelin
 * ürüne olmayan bir yetenek atfetmesini engelleyen tek yer burası.
 */

export const dynamic = "force-static";

async function body(origin: string): Promise<string> {
  // Rehber listesi elle yazılmaz: adresler sitemap'in de okuduğu kayıttan,
  // başlıklar rehber sayfasının kendi başlığından gelir.
  const t = await getTranslations({ locale: "tr", namespace: "productGuides" });
  const guides = getActiveProductGuides()
    .map((guide) => `- [${t(`items.${guide.id}.title`)}](${origin}/tr${guide.path})`)
    .join("\n");

  return `# SözleşmeAI

> Şablon tabanlı, yapay zekâ destekli bir belge editörü; Türkçe çalışan bir
> web uygulaması. Kullanıcı hazır bir şablonu doldurur ya da
> amacını seçip kısa soruları cevaplar; bilgiler kontrol edilerek düzenlenebilir
> bir belge oluşturulur ve PDF olarak indirilir.

Bağımsız bir üründür; yapay zekâ özellikleri Anthropic'in Claude dil modelleri
üzerinde çalışır. Anthropic ile bağlantılı değildir.

## Ne yapar

- Hazır şablonlar: kira, iş, gizlilik (NDA) ve hizmet sözleşmesi.
- Yapılandırılmış görüşme: eksik bilgiyi sırayla sorar, aynı şeyi iki kez sormaz.
- Bilmediği bilgiyi uydurmaz; eksik ve belirsiz alanları belgenin içinde açıkça
  işaretler.
- Belge üzerinde yapay zekâ ile düzenleme, madde önerisi ve tutarlılık
  kontrolü (taraf adı, tarih, ödeme takvimi uyumsuzlukları; hukuki görüş değildir).
- Ekrandaki A4 önizleme ile indirilen PDF aynı belge modelinden beslenir.
- Arşiv ve bağlantıyla paylaşım.

## Ne YAPMAZ

Bu bölüm, ürüne olmayan bir yetenek atfedilmemesi için vardır.

- Hukuki tavsiye, temsil veya inceleme sunmaz. İçerikler kullanıcı tarafından
  oluşturulur ve kontrol edilir.
- Elektronik imza YOKTUR ve planlanmamıştır. Ürünün işi PDF'te biter; belgenin
  altındaki imza bloğu ıslak imza içindir.
- Dilekçe hazırlamaz.
- Resmî bir makamda yapılması gereken işlemlerin (ör. tapu, noter) yerini
  tutmaz.

## Sayfalar

- [Ana sayfa](${origin}/tr): ürün tanıtımı, hesap açmadan görülebilen örnek
  sözleşmeler (hazır şablonların temsilî bilgilerle doldurulmuş hâlleri), sık
  sorulan sorular.
- [Hakkında](${origin}/tr/about): ürünün hangi yaklaşımı seçtiği ve neyi
  bilerek yapmadığı.
- [Fiyatlandırma](${origin}/tr#pricing): ${subscriptionPriced() ? "adetli sözleşme hakkı ve aylık abonelik" : "adetli sözleşme hakkı"}; ücret yalnızca bir sözleşmenin ilk PDF'i açılırken söz konusu olur. Güncel fiyatlar yalnızca burada yazar.
- [Kullanım koşulları](${origin}/tr/terms)
- [İade politikası](${origin}/tr/refunds)
- [Kabul edilebilir kullanım](${origin}/tr/acceptable-use): yasak içerik ve
  kullanımlar.
- [Gizlilik](${origin}/tr/privacy)
- [İletişim](${origin}/tr/contact)

## Hazırlık rehberleri

Her hazır şablon için hangi bilgilerin hazırlanacağını anlatır; hukuki
danışmanlık değildir.

${guides}

## Nasıl çalışır

1. Kullanıcı hazır bir şablon seçer veya yapay zekâ ile amacını belirler.
2. Önerilen sözleşme türünü onaylar; tarafları ve koşulları tek tek cevaplar.
3. Son kontrolde bilgileri ve başlığı düzenleyip taslak oluşturmayı onaylar.
4. Kullanıcı belgeyi düzenler, isterse tutarlılık kontrolü ve madde önerisi alır.
5. Onaylanan belge PDF olarak indirilir ve arşivlenir.
`;
}

export async function GET() {
  return new Response(await body(siteOrigin()), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
