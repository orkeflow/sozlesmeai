/**
 * Yapısal veriyi (`schema.org`) sayfaya gömer.
 *
 * NEDEN `dangerouslySetInnerHTML`: React bir `<script>` etiketinin çocuğunu
 * metin olarak basmaz; JSON-LD'yi gömmenin desteklenen tek yolu bu (Next
 * docs, 02-guides/json-ld.md aynı deseni kullanıyor).
 *
 * `<` KAÇIRILIYOR ve bu güvenlik açısından zorunlu: JSON içinde geçecek bir
 * `</script>` dizisi etiketi erkenden kapatır ve kalanı çalıştırılabilir
 * içeriğe çevirir. Buradaki veri mesaj dosyalarından geliyor, ama kural
 * kaynağa değil ortama ait — `\u003c` JSON'da da JS'te de aynı karakteri
 * ifade eder, yani çıktı anlamca değişmez.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
