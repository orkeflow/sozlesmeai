import { siteOrigin } from "@/lib/site-url";
import { BLOG_POSTS } from "@/lib/blog/posts";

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

/**
 * Son blog yazıları — rehber listesinin aksine ELLE YAZILMIYOR: yazılar hafta
 * içi her gün bir rutinle ekleniyor ve her gün bu dosyaya da dokunmak, unutulan
 * bir satır demek olurdu. `BLOG_POSTS` zaten yeniden eskiye sıralı.
 */
const LLMS_BLOG_LIMIT = 20;

function blogSection(origin: string): string {
  if (BLOG_POSTS.length === 0) return "";
  const lines = BLOG_POSTS.slice(0, LLMS_BLOG_LIMIT).map(
    (post) =>
      `- [${post.content.tr.title}](${origin}/tr/blog/${post.slug}) (${post.publishedAt})`,
  );
  return `\n## Blog (son yazılar)\n\n${lines.join("\n")}\n`;
}

function body(origin: string): string {
  return `# SözleşmeAI

> Sözleşme taslağı hazırlayan, Türkçe ve İngilizce çalışan bir web uygulaması.
> Kullanıcı ihtiyacını kendi cümleleriyle anlatır ya da hazır bir şablonu
> doldurur; eksik bilgiler sorulur, düzenlenebilir bir taslak üretilir ve PDF
> olarak indirilir. Türk hukuku bağlamına göre yazılmıştır.

Bağımsız bir üründür; yapay zekâ özellikleri Anthropic'in Claude dil modelleri
üzerinde çalışır. Anthropic ile bağlantılı değildir.

## Ne yapar

- Hazır şablonlar: kira, iş, gizlilik (NDA) ve hizmet sözleşmesi.
- Yapılandırılmış görüşme: eksik bilgiyi sırayla sorar, aynı şeyi iki kez sormaz.
- Bilmediği bilgiyi uydurmaz; eksik ve belirsiz alanları belgenin içinde açıkça
  işaretler.
- Taslak üzerinde yapay zekâ ile düzenleme, madde önerisi ve tutarlılık
  kontrolü (taraf adı, tarih, ödeme takvimi uyumsuzlukları; hukuki görüş değildir).
- Ekrandaki A4 önizleme ile indirilen PDF aynı belge modelinden beslenir.
- Arşiv ve bağlantıyla paylaşım.

## Ne YAPMAZ

Bu bölüm, ürüne olmayan bir yetenek atfedilmemesi için vardır.

- Hukuki tavsiye vermez. Hiçbir çıktının geçerliliği, eksiksizliği veya hukuki
  sonucu garanti edilmez; üretilen her belge gözden geçirilmek üzere bir
  taslaktır.
- Elektronik imza YOKTUR ve planlanmamıştır. Ürünün işi PDF'te biter; belgenin
  altındaki imza bloğu ıslak imza içindir.
- Dilekçe hazırlamaz.
- Türk hukukunda resmî şekle tabi sözleşmeleri ÜRETMEZ, yalnızca bilgilendirir:
  taşınmaz satışı tapu müdürlüğünde resmî senetle, araç satışı noterde, limited
  şirket pay devri noterde, kefalette el yazısı şartı aranır.

## Sayfalar

- [Ana sayfa (TR)](${origin}/tr): ürün tanıtımı, hesap açmadan denenebilen
  canlı demo, sık sorulan sorular.
- [Home (EN)](${origin}/en): aynı sayfanın İngilizcesi.
- [Hakkında](${origin}/tr/about): ürünün hangi yaklaşımı seçtiği ve neyi
  bilerek yapmadığı.
- [Rehber](${origin}/tr/guides): sözleşme türleri hakkında sık sorulan
  sorulara kısa, doğrudan cevaplar.
- [Blog](${origin}/tr/blog): sözleşmeler üzerine hafta içi yayımlanan, tek bir
  soruya odaklanan yazılar. RSS: ${origin}/tr/blog/feed.xml
- [Yapay zeka ile sözleşme hazırlama](${origin}/tr/yapay-zeka-ile-sozlesme-hazirlama):
  ürünün nasıl çalıştığının tek sayfalık özeti — hazır şablonlar, şekil şartı
  uyarısı, hesapsız demo.
- [Fiyatlandırma](${origin}/tr#pricing): güncel fiyat yalnızca burada yazar.
- [Kullanım koşulları](${origin}/tr/terms)
- [İade politikası](${origin}/tr/refunds)
- [Kabul edilebilir kullanım](${origin}/tr/acceptable-use): yasak içerik ve
  kullanımlar.
- [Gizlilik](${origin}/tr/privacy)
- [İletişim](${origin}/tr/contact)

## Rehber

- [Kira sözleşmesinde neler olmalı, kaç nüsha?](${origin}/tr/guides/kira-sozlesmesinde-neler-olmali)
- [Belirli süreli iş sözleşmesi ne zaman yazılı olmalı?](${origin}/tr/guides/belirli-sureli-is-sozlesmesi-ne-zaman-yazili-olmali)
- [Gizlilik sözleşmesi (NDA) nedir, neler içerir?](${origin}/tr/guides/gizlilik-sozlesmesi-nda-nedir)
- [Serbest çalışan hizmet sözleşmesi nasıl yapılır?](${origin}/tr/guides/serbest-calisan-hizmet-sozlesmesi-nasil-yapilir)
- [Araç satış sözleşmesi noterde mi yapılmalı?](${origin}/tr/guides/arac-satis-sozlesmesi-noterde-mi-yapilmali):
  hazır şablonu yoktur; noter şartını ve hiçbir metnin notere
  gitmenin yerini tutmadığını anlatır.
- [Taşınmaz satış vaadi ile satış sözleşmesi arasındaki fark](${origin}/tr/guides/tasinmaz-satis-vaadi-ile-satis-arasindaki-fark)
- [İş sözleşmesinde deneme süresi ne kadar olabilir?](${origin}/tr/guides/is-sozlesmesinde-deneme-suresi-ne-kadar-olabilir)
- [Gizlilik sözleşmesi (NDA) ihlal edilirse ne olur, cezai şart nedir?](${origin}/tr/guides/gizlilik-sozlesmesi-ihlali-cezai-sart-ne-olur)
- [Serbest çalışan sözleşmesinde fikri mülkiyet nasıl devredilir?](${origin}/tr/guides/serbest-calisan-sozlesmesinde-fikri-mulkiyet-nasil-devredilir)
- [Sözleşmede eksik bilgi ya da boş bırakılan alan olursa ne olur?](${origin}/tr/guides/sozlesmede-eksik-bilgi-bos-alan-ne-olur)
${blogSection(origin)}

## Nasıl çalışır

1. Kullanıcı ya hazır bir şablon seçer ya da ihtiyacını serbest metinle anlatır.
2. Serbest metin yolunda yapılandırılmış bir görüşme eksik bilgileri toplar.
3. Gerekli bilgiler tamamlandığında düzenlenebilir bir taslak üretilir.
4. Kullanıcı taslağı düzenler, isterse tutarlılık kontrolü ve madde önerisi alır.
5. Onaylanan belge PDF olarak indirilir ve arşivlenir.
`;
}

export function GET() {
  return new Response(body(siteOrigin()), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
