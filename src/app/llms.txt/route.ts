import { siteOrigin } from "@/lib/site-url";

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
 * ⚠️ FİYAT YOK, BİLEREK. Fiyatın repodaki tek yeri `messages/*.json`
 * (`pricing.tier.price`) ve burada bir rakam yazmak CLAUDE.md'nin
 * yasakladığı İKİNCİ kopya olurdu. `/#pricing`e bağlanılıyor — `/about`
 * sayfasının uyguladığı kuralın aynısı.
 *
 * ⚠️ BU DOSYA OLGUSAL İDDİALAR TAŞIR. Bir yetenek eklendiğinde ya da
 * kaldırıldığında burası da düzenlenir — `(site)` sayfaları için CLAUDE.md'de
 * yazılı bakım kuralının aynısı. "Yapmaz" listesi özellikle önemli: modelin
 * ürüne olmayan bir yetenek atfetmesini engelleyen tek yer burası.
 */

export const dynamic = "force-static";

function body(origin: string): string {
  return `# SözleşmeAI

> Şablon tabanlı, yapay zekâ destekli bir belge editörü; Türkçe ve İngilizce
> çalışan bir web uygulaması. Kullanıcı hazır bir şablonu doldurur ya da
> ihtiyacını kendi cümleleriyle anlatır; eksik bilgiler sorulur, düzenlenebilir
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

- [Ana sayfa (TR)](${origin}/tr): ürün tanıtımı, hesap açmadan denenebilen
  canlı demo, sık sorulan sorular.
- [Home (EN)](${origin}/en): aynı sayfanın İngilizcesi.
- [Hakkında](${origin}/tr/about): ürünün hangi yaklaşımı seçtiği ve neyi
  bilerek yapmadığı.
- [Fiyatlandırma](${origin}/tr#pricing): güncel fiyat yalnızca burada yazar.
- [Kullanım koşulları](${origin}/tr/terms)
- [İade politikası](${origin}/tr/refunds)
- [Kabul edilebilir kullanım](${origin}/tr/acceptable-use): yasak içerik ve
  kullanımlar.
- [Gizlilik](${origin}/tr/privacy)
- [İletişim](${origin}/tr/contact)

## Nasıl çalışır

1. Kullanıcı ya hazır bir şablon seçer ya da ihtiyacını serbest metinle anlatır.
2. Serbest metin yolunda yapılandırılmış bir görüşme eksik bilgileri toplar.
3. Gerekli bilgiler tamamlandığında düzenlenebilir bir belge oluşturulur.
4. Kullanıcı belgeyi düzenler, isterse tutarlılık kontrolü ve madde önerisi alır.
5. Onaylanan belge PDF olarak indirilir ve arşivlenir.
`;
}

export function GET() {
  return new Response(body(siteOrigin()), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
