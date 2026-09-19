import { useTranslations } from "next-intl";
import { Scale } from "lucide-react";

import { Container } from "@/components/landing/container";

const ITEMS = [{ key: "lawyer", Icon: Scale }] as const;

/**
 * design.md §6.8 — henüz var olmayan tek özelliğin dürüst kaydı: sözleşmeyi
 * incelemesi için avukata gönderme.
 *
 * NEDEN LANDING'DE, NAVİGASYONDA DEĞİL: design.md §7.1 ve CLAUDE.md'deki
 * "arkasında hiçbir şey olmayan nav item stub'lanmaz, silinir" kuralı
 * (Hatırlatmalar 2026-09-12'de bu yüzden kaldırıldı). Bir yol haritası notu
 * kullanıcıyı boş bir ekrana götürmez; menüdeki ölü bir bağlantı götürür.
 * Burada "yakında" demek de serbest — imza özelliklerinden farklı olarak bu
 * madde İPTAL değil, ERTELENMİŞ durumda (CLAUDE.md "Product principles").
 *
 * DİLEKÇELER 2026-09-18'DE BURADAN ÇIKTI ve bu bir erteleme değil İPTALDİR:
 * ürün dilekçe üretmeyecek, dolayısıyla hiçbir yüzeyde "yakında" denmeyecek —
 * imza özellikleri için yazılmış kuralın aynısı. Maddeyle birlikte 24
 * başlıklık kapsam listesi ve `roadmap.petitionList.*` anahtarları da silindi;
 * geri gelirse yeniden yazılır, yorum olarak bekletilmez.
 *
 * KART YOK, KIRMIZI YOK, CTA YOK. Üçü de aynı sebepten: bu bölüm ürünün
 * sahip OLMADIĞI şeyi anlatıyor, bu yüzden üstündeki Özellikler ızgarasıyla
 * ve altındaki Fiyat kartlarıyla aynı görsel ağırlığı taşımamalı (§5 "her
 * içerik kartın içine konmaz"). Kırmızı aksiyon ve önem işaretidir (§3);
 * tıklanacak bir şeyin olmadığı yerde kırmızı rozet yalan olurdu. Bölümün
 * kendi CTA'sı olsaydı sayfada birden fazla birincil aksiyon doğardı (§5).
 *
 * Rozet metni `common.comingSoon`: anahtar zaten vardı ve ilk tüketicisi bu
 * bölüm. Aynı etiketin ikinci bir kopyası, iki metnin ayrışması demek olurdu.
 *
 * Metin, sahip olunmayanı vadetmeyecek kadar dar yazıldı: "avukata iletme"
 * bir hukuki danışmanlık taahhüdü değildir (design.md §1: hukuki garanti
 * iddiası yasak).
 *
 * Liste tek maddeye indiği için ızgara da tek sütun: `sm:grid-cols-2` ile tek
 * bir madde, sayfanın yarısında duran bir karta benzerdi.
 */
export function RoadmapSection() {
  const t = useTranslations("roadmap");
  const tCommon = useTranslations("common");

  return (
    <section
      id="roadmap"
      className="border-y border-stone-200 bg-paper-50 py-14 sm:py-16"
    >
      <Container>
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-16">
          <div className="lg:w-72 lg:shrink-0">
            <h2 className="font-heading text-[1.375rem] font-bold leading-tight tracking-tight text-ink-950">
              {t("title")}
            </h2>
            <p className="mt-3 text-helper leading-relaxed text-stone-600">
              {t("description")}
            </p>
          </div>

          <div className="flex-1">
            <ul className="grid gap-8">
              {ITEMS.map(({ key, Icon }) => (
                <li key={key} className="flex gap-4">
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-ink-900"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-card-title font-semibold text-ink-950">
                        {t(`items.${key}.title`)}
                      </h3>
                      <span className="rounded-full border border-stone-200 bg-paper-100 px-2.5 py-0.5 text-helper font-medium text-stone-600">
                        {tCommon("comingSoon")}
                      </span>
                    </div>
                    <p className="mt-2 text-helper leading-relaxed text-stone-600">
                      {t(`items.${key}.body`)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
