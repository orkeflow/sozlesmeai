import { useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";
import { SectionHeading } from "@/components/landing/section-heading";
import { approxTryFromUsdLabel } from "@/lib/payments/try-display";

/**
 * design.md §6.9 — İKİ KART (2026-09-15).
 *
 * Tarihçe iki dönüş yaptı ve ikisi de burada yazılı olmalı: eskiden üç paket
 * kartı vardı; paket/abonelik modeli terk edilince (20260910120000) tek bir
 * "kullandıkça öde" kartına indi ve design.md "karşılaştırılacak bir şey yok"
 * diye yazdı. Artık VAR: AI ile üretilen sözleşme ile şablondan üretilen
 * sözleşme farklı ürünler ve farklı fiyatlar. Bu, üç kademeli paket modeline
 * dönüş DEĞİL — kademe satın alınmıyor, her sözleşme kendi yolunun ücretini
 * ödüyor ve krediler iki katman arasında serbestçe harcanıyor.
 *
 * KIRMIZI DİSİPLİNİ (design.md §3/§5): kartların HİÇBİRİNDE düğme yok.
 * Bölümün tek kırmızı CTA'sı iki kartın ALTINDA, ikisi için ortak. İki kart
 * iki düğme taşısaydı bölümde iki birincil eylem olurdu; hiyerarşi bunun
 * yerine yüzey ve çerçeveyle kuruluyor (AI kartı `ink-950` çerçeve, şablon
 * kartı `stone-200`).
 *
 * Paketler kart DEĞİL, düz liste: kart içinde kart, §6.9'un açıkça
 * yasakladığı şey.
 *
 * PAKET SATIRI ÖNCE SÖZLEŞME YAZAR, sonra krediyi (2026-09-18). Satın alınan
 * şey sözleşme; kredi onu ölçen soyut birim ve "10 kredi" tek başına alıcının
 * sorusunu ("bu para bana kaç sözleşme veriyor?") cevaplamıyordu. Başlık tek
 * bir sayı İDDİA ETMİYOR, iki karşılığı birden yazıyor ("1 AI sözleşmesi ya da
 * 3 şablon") — kredi katmanlar arası serbest harcandığı için tek sayı yalan
 * olurdu; kredi satırının durmaya devam etmesinin sebebi de bu.
 *
 * İNDİRİM KREDİ SATIRINDA, sözleşme başlığında değil: iskonto kredi başına
 * geliyor, sözleşme başına değil.
 *
 * `*_FEATURE_KEYS` kısa ("f1") değil TAM yol tutar ve iki katman için İKİ AYRI
 * dizi: `.map` içinde şablon literaliyle kurulan yollar tip düzeyinde çapraz
 * çarpıma dönüşüp var olmayan anahtarlar üretiyordu. Aynı tuzak paket
 * satırlarında da geçerli, o yüzden `PACK_KEYS` de tam yol taşıyor.
 */
const AI_FEATURE_KEYS = [
  "tiers.ai.features.f1",
  "tiers.ai.features.f2",
  "tiers.ai.features.f3",
  "tiers.ai.features.f4",
  "tiers.ai.features.f5",
] as const;

const TEMPLATE_FEATURE_KEYS = [
  "tiers.template.features.f1",
  "tiers.template.features.f2",
  "tiers.template.features.f3",
  "tiers.template.features.f4",
] as const;

const PACK_KEYS = [
  { contracts: "packs.p3.contracts", credits: "packs.p3.credits", price: "packs.p3.price" },
  { contracts: "packs.p10.contracts", credits: "packs.p10.credits", price: "packs.p10.price" },
  { contracts: "packs.p50.contracts", credits: "packs.p50.credits", price: "packs.p50.price" },
  { contracts: "packs.p150.contracts", credits: "packs.p150.credits", price: "packs.p150.price" },
] as const;

export function PricingSection() {
  const t = useTranslations("pricing");
  /* Kök ad alanı, `pricing` içi değil: aynı cümle /settings'teki kredi
     yükleme kutusunda da geçiyor ve iki kopyadan biri güncellenmeyi
     unutulurdu. */
  const tc = useTranslations("currency");

  /* TL rakamı hiçbir yere YAZILMIYOR, ekranda gösterilen dolar dizesinden
     türetiliyor — fiyat zaten Creem ürünü ve mesaj dosyası olmak üzere iki
     yerde elle senkron, üçüncüsü açılmıyor (bkz. lib/payments/try-display.ts).
     Dize beklenen şekle uymazsa null döner ve satır HİÇ basılmaz. */
  const approxTry = (priceLabel: string) => {
    const amount = approxTryFromUsdLabel(priceLabel);
    return amount === null ? null : tc("approxTry", { amount });
  };

  return (
    <section id="pricing" className="bg-paper-50 py-20 sm:py-28">
      <Container>
        {/*
          Başlık ortalı: kartlar `mx-auto max-w-3xl` ile ortada duruyor
          (design.md §6.9 "ortalı, ~48rem"), sola dayalı bir başlık onlarla
          hizasızdı — 1440px'te başlık x=112, kartlar x=337'den başlıyordu.
        */}
        <SectionHeading
          title={t("title")}
          description={t("description")}
          align="center"
        />

        <div className="mx-auto mt-14 grid max-w-3xl gap-6 sm:grid-cols-2">
          {/* AI katmanı — vurgulu kart: koyu çerçeve, ürünün ana yolu. */}
          <div className="flex flex-col rounded-2xl border border-ink-950 bg-paper-50 p-7">
            <h3 className="text-card-title text-ink-950">{t("tiers.ai.name")}</h3>

            <p
              className="mt-5 font-heading text-[2rem] font-bold leading-none tracking-tight text-ink-950"
              data-numeric
            >
              {t("tiers.ai.price")}
              <span className="ml-1.5 text-helper font-normal text-stone-600">
                {t("perContract")}
              </span>
            </p>
            <p className="mt-1.5 text-helper text-stone-600" data-numeric>
              {t("tiers.ai.credits")}
            </p>
            {approxTry(t("tiers.ai.price")) && (
              <p className="mt-0.5 text-helper text-stone-600" data-numeric>
                {approxTry(t("tiers.ai.price"))}
              </p>
            )}

            <p className="mt-3 text-helper leading-relaxed text-stone-600">
              {t("tiers.ai.tagline")}
            </p>

            <ul className="mt-7 grow space-y-3">
              {AI_FEATURE_KEYS.map((featureKey) => (
                <li key={featureKey} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
                  <span className="text-helper leading-relaxed text-stone-800">{t(featureKey)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Şablon katmanı — sakin kart. Kapsam dışı olanı SÖYLÜYOR: bu bir
              sınır bilgisi, aşağı satış değil (design.md §6.9). */}
          <div className="flex flex-col rounded-2xl border border-stone-200 bg-paper-100 p-7">
            <h3 className="text-card-title text-ink-950">
              {t("tiers.template.name")}
            </h3>

            <p
              className="mt-5 font-heading text-[2rem] font-bold leading-none tracking-tight text-ink-950"
              data-numeric
            >
              {t("tiers.template.price")}
              <span className="ml-1.5 text-helper font-normal text-stone-600">
                {t("perContract")}
              </span>
            </p>
            <p className="mt-1.5 text-helper text-stone-600" data-numeric>
              {t("tiers.template.credits")}
            </p>
            {approxTry(t("tiers.template.price")) && (
              <p className="mt-0.5 text-helper text-stone-600" data-numeric>
                {approxTry(t("tiers.template.price"))}
              </p>
            )}

            <p className="mt-3 text-helper leading-relaxed text-stone-600">
              {t("tiers.template.tagline")}
            </p>

            <ul className="mt-7 grow space-y-3">
              {TEMPLATE_FEATURE_KEYS.map((featureKey) => (
                <li key={featureKey} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
                  <span className="text-helper leading-relaxed text-stone-800">{t(featureKey)}</span>
                </li>
              ))}
            </ul>

            <p className="mt-6 border-t border-stone-200 pt-4 text-helper leading-relaxed text-stone-600">
              {t("tiers.template.excludes")}
            </p>
          </div>
        </div>

        {/* Bölümün TEK kırmızı eylemi, iki kart için ortak. */}
        <div className="mt-8 flex flex-col items-center">
          <Button asChild>
            <Link href="/signup">{t("cta")}</Link>
          </Button>
          <p className="mt-3 text-center text-helper leading-relaxed text-stone-600">
            {t("ctaNote")}
          </p>
        </div>

        {/* Kart ızgarasıyla aynı ölçü: iki ortalı blok farklı genişlikteyken
            sol kenarları 47 px kayıyor ve bu bir hizasızlık olarak okunuyor. */}
        <div className="mx-auto mt-12 max-w-3xl">
          <h3 className="text-card-title text-ink-950">{t("packs.title")}</h3>
          <p className="mt-1.5 text-helper leading-relaxed text-stone-600">
            {t("packs.description")}
          </p>

          <dl className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
            {PACK_KEYS.map((pack) => (
              <div key={pack.credits} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-helper text-stone-800" data-numeric>
                  {t(pack.contracts)}
                  <span className="block text-stone-600">{t(pack.credits)}</span>
                </dt>
                <dd className="text-right text-helper font-medium text-ink-950" data-numeric>
                  {t(pack.price)}
                  {approxTry(t(pack.price)) && (
                    <span className="block font-normal text-stone-600">
                      {approxTry(t(pack.price))}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 text-helper leading-relaxed text-stone-600">{t("packs.footnote")}</p>
          {/* Tahsilatın dolar olduğunu SÖYLEYEN cümle. Yukarıdaki TL rakamları
              yaklaşık ve bunu açıkça yazmayan bir ekran, kartına farklı bir
              tutar düşen kullanıcıya yalan söylemiş olurdu. */}
          <p className="mt-1.5 text-helper leading-relaxed text-stone-600">{tc("note")}</p>
        </div>
      </Container>
    </section>
  );
}
