import { useTranslations } from "next-intl";
import { FilePen, Scale } from "lucide-react";

import { Container } from "@/components/landing/container";

const ITEMS = [
  { key: "lawyer", Icon: Scale },
  { key: "petitions", Icon: FilePen },
] as const;

/**
 * Dilekçe başlıkları — `roadmap.petitionList` altındaki TAM yollar.
 *
 * Yaprak anahtar DEĞİL tam yol saklanıyor; gerekçe `pricing-section.tsx`'teki
 * `PLANS` yorumunun aynısı: `.map` içindeki destructuring anahtarı sahibinden
 * kopartır, `` t(`groups.${g}.items.${i}`) `` çapraz-çarpım olarak denetlenir
 * ve var olmayan yollar uydurur.
 *
 * `t.raw()` ile grup başına tek dizi okumak da mümkündü; REDDEDİLDİ, çünkü
 * `t.raw()` içeriği `any` yapar ve `tsc` 24 metnin varlığını bir daha göremez.
 *
 * Liste ayrı bir `src/lib/petitions/` registry'sine çıkarılmadı: şablon
 * registry'si ÜRÜN VERİSİ olduğu için var (DB'ye yazılıyor, form üretiyor),
 * buradakiler ise yalnızca pazarlama metni ve tek tüketicisi bu bileşen.
 */
const PETITION_GROUPS = [
  {
    titleKey: "petitionList.groups.work.title",
    itemKeys: [
      "petitionList.groups.work.items.resignation",
      "petitionList.groups.work.items.leave",
      "petitionList.groups.work.items.excuse",
      "petitionList.groups.work.items.severance",
      "petitionList.groups.work.items.reinstatement",
      "petitionList.groups.work.items.workAccident",
    ],
  },
  {
    titleKey: "petitionList.groups.legal.title",
    itemKeys: [
      "petitionList.groups.legal.items.complaint",
      "petitionList.groups.legal.items.criminalComplaint",
      "petitionList.groups.legal.items.objection",
      "petitionList.groups.legal.items.formalNotice",
      "petitionList.groups.legal.items.poaRevocation",
      "petitionList.groups.legal.items.enforcementObjection",
      "petitionList.groups.legal.items.alimony",
    ],
  },
  {
    titleKey: "petitionList.groups.consumer.title",
    itemKeys: [
      "petitionList.groups.consumer.items.consumerComplaint",
      "petitionList.groups.consumer.items.defectiveGoods",
    ],
  },
  {
    titleKey: "petitionList.groups.property.title",
    itemKeys: [
      "petitionList.groups.property.items.leaseTermination",
      "petitionList.groups.property.items.eviction",
      "petitionList.groups.property.items.titleTransfer",
    ],
  },
  {
    titleKey: "petitionList.groups.official.title",
    itemKeys: [
      "petitionList.groups.official.items.enrolmentFreeze",
      "petitionList.groups.official.items.scholarship",
      "petitionList.groups.official.items.municipality",
      "petitionList.groups.official.items.nameChange",
      "petitionList.groups.official.items.medicalReport",
      "petitionList.groups.official.items.freedomOfInformation",
    ],
  },
] as const;

/**
 * design.md §6.7 — henüz var olmayan iki özelliğin dürüst kaydı: sözleşmeyi
 * avukata gönderme ve dilekçeler.
 *
 * NEDEN LANDING'DE, NAVİGASYONDA DEĞİL: design.md §7.1 ve CLAUDE.md'deki
 * "arkasında hiçbir şey olmayan nav item stub'lanmaz, silinir" kuralı
 * (Hatırlatmalar 2026-09-12'de bu yüzden kaldırıldı). Bir yol haritası notu
 * kullanıcıyı boş bir ekrana götürmez; menüdeki ölü bir bağlantı götürür.
 * Burada "yakında" demek de serbest — imza özelliklerinden farklı olarak bu
 * ikisi İPTAL değil, ERTELENMİŞ durumda (CLAUDE.md "Product principles").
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
 * bir hukuki danışmanlık taahhüdü değil, dilekçe tarafının fiyatı ve takvimi
 * ise açıkça belirsiz bırakıldı (design.md §1: hukuki garanti iddiası yasak).
 *
 * DİLEKÇE AD LİSTESİ (2026-09-18): iki maddenin altında, `stone-200` bir üst
 * çizgiyle ayrılmış gruplu bir ad listesi durur. Adlar LİNK DEĞİL, ÇİP DEĞİL,
 * KART DEĞİL — §6.7'nin yukarıdaki üç kuralı liste için de geçerli; ayrıca
 * "Yakında" rozeti zaten `items.petitions` maddesinde asılı, ikincisi aynı
 * etiketi iki kez söylerdi. Grup başlıkları ürünün kendi fieldset başlığını
 * yeniden kullanır (`template-form.tsx`'teki `<legend>`).
 *
 * `petitionList.note` ZORUNLU: 24 somut başlık saymak, bölümün geri kalanından
 * daha güçlü bir iddiadır. Not satırı hiçbirinin hazır olmadığını ve listenin
 * değişebileceğini söyleyerek o iddiayı bağlayıcı olmaktan çıkarır. Liste
 * hiçbir registry'den TÜREMEZ (şablon bölümünün tersi) — başlık eklemek ya da
 * çıkarmak iki mesaj dosyasında yapılan bir metin düzenlemesidir.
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
            <ul className="grid gap-8 sm:grid-cols-2">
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

            <div className="mt-10 border-t border-stone-200 pt-8">
              <h3 className="text-card-title font-semibold text-ink-950">
                {t("petitionList.title")}
              </h3>

              <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                {PETITION_GROUPS.map((group) => (
                  <div key={group.titleKey}>
                    <h4 className="text-helper font-semibold uppercase tracking-wider text-stone-600">
                      {t(group.titleKey)}
                    </h4>
                    <ul className="mt-2 space-y-1">
                      {group.itemKeys.map((itemKey) => (
                        <li
                          key={itemKey}
                          className="text-helper leading-relaxed text-stone-800"
                        >
                          {t(itemKey)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <p className="mt-6 max-w-2xl text-helper leading-relaxed text-stone-600">
                {t("petitionList.note")}
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
