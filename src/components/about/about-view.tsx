import { useTranslations } from "next-intl";
import {
  CircleSlash,
  Eye,
  MessagesSquare,
  PencilLine,
  Receipt,
} from "lucide-react";

import { Container } from "@/components/landing/container";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { subscriptionPriced } from "@/lib/billing/price";

const APPROACH_ITEMS = [
  { key: "ask", Icon: MessagesSquare },
  { key: "neverInvent", Icon: CircleSlash },
  { key: "draft", Icon: PencilLine },
  { key: "sameDocument", Icon: Eye },
  { key: "payAtPdf", Icon: Receipt },
] as const;

const BOUNDARY_ITEMS = ["signature", "compliance"] as const;

/**
 * Hakkımızda sayfasının gövdesi.
 *
 * Ayrı bir bileşen, çünkü `page.tsx` `params`ı beklemek zorunda olduğu için
 * `async`; senkron `useTranslations` orada çalışmaz. `ContactView` ve
 * `LegalDocument` aynı nedenle ayrılmıştı.
 *
 * DESIGN.MD'DE SPEC BÖLÜMÜ YOK, bu bir eksiklik değil: `/terms`, `/privacy` ve
 * `/contact` de yok. Bu projede bağımsız sayfalar numaralı bir spec bölümüyle
 * değil, bileşenin kendi yorumu + CLAUDE.md paragrafıyla tanımlanıyor. §6'ya
 * bir alt başlık eklemek landing dışı bir sayfayı "Landing page design"ın
 * içine koyar ve §7–§13'ü kaydırıp onlarca dosyadaki `design.md §N` yorumunu
 * sürüklerdi — bu kaskad daha önce iki kez yaşandı.
 *
 * ÖLÇÜ VE KABUK `(site)` AİLESİYLE AYNI (720 px, `text-page-title`). Bölüm
 * başlıkları `SectionHeading` DEĞİL: onun `h2`si `lg:text-section` (40 px),
 * tam genişlik landing bantları için ayarlı ve okuma sütununun içinde aşırı
 * ağır kalıyor. Bunun yerine `text-subsection` (22 px) kullanılıyor: 30 px ile
 * 17 px arasındaki bu basamak eskiden boştu ve burada ham
 * `text-[1.375rem]` ile doldurulmuştu; artık globals.css'te adı olan bir
 * token.
 *
 * ÖZNE "BİZ" DEĞİL, ÜRÜN. "Hakkımızda" başlığı bir *biz* ima ediyor ama
 * arkasında duracak tüzel kişi yok: `legal.entity.*` alanlarının neredeyse
 * tamamı boş (tescilli şirket yok, CLAUDE.md bunu bilinçli bir açık madde
 * olarak kaydediyor). Bu yüzden sayfada kuruluş yılı, ekip, adres ya da unvan
 * iddiası YOK ve künye bloğu da yok — künyenin tek yeri `legal.entity.*` ve
 * onu basan yasal belgeler. Tek istisna "kim işletiyor" bölümü (2026-09-30,
 * sahibin metni): bireysel satıcının adını `{ownerName}`
 * ile `legal.entity.ownerName`dan alır, elle yazmaz.
 *
 * RAKAM YOK. `payAtPdf` ücretin PDF'te ve sözleşme başına bir kez alındığını
 * söylüyor ama kaç dolar olduğunu yazmıyor; fiyatın tek yeri
 * `PRICE_PDF_TRY` (src/lib/billing/price.ts). İkinci bir kopya, bir migration'dan sonra arayüzün
 * yalan söyleyeceği yer olurdu; bunun yerine `/#pricing`e bağlanıyor.
 *
 * "YAPMADIKLARI" BLOĞU GELECEK ZAMAN KULLANMIYOR: e-imza ERTELENMİŞ değil
 * İPTAL, dolayısıyla hiçbir yüzeyde gelecek vaadi yok.
 *
 * KIRMIZI DAĞILIMI (design.md §3): sayfa gövdesindeki tek kırmızı, sınırlar
 * bloğunun sol çizgisi — CTA değil önem işareti, aynı kalıp `trust-section` ve
 * `ContactView`te de bu iş için kullanılıyor. Kapanış butonu `secondary`,
 * çünkü ekranın birincil aksiyonu zaten navbar'daki kırmızı `/signup`.
 *
 * `legal.backHome` DÖNÜŞ LİNKİ BİLİNÇLİ OLARAK YOK — ailedeki tek sapma.
 * `/terms`, `/privacy` ve `/contact` kendi aksiyonu olmadığı için o linkle
 * biter; bu sayfa kendi aksiyonuyla bitiyor ve kırmızı bir metin bağlantısı,
 * yanındaki ikincil butonu görsel olarak bastırırdı. Ana sayfaya dönüş zaten
 * header'daki marka kilidinde ve footer'da.
 *
 * Navbar'a EKLENMEDİ: design.md §6.1 menüyü dört başlıkta sabitliyor.
 */
export function AboutView() {
  const t = useTranslations("about");
  const tEntity = useTranslations("legal.entity");

  return (
    <Container className="max-w-[720px] py-16 sm:py-20">
      <header>
        <h1 className="font-heading text-page-title text-ink-950">
          {t("title")}
        </h1>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("lead")}
        </p>
      </header>

      <section className="mt-14">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("why.title")}
        </h2>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("why.p1")}
        </p>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("why.p2")}
        </p>
      </section>

      <section className="mt-14">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("approach.title")}
        </h2>
        <p className="mt-3 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("approach.description")}
        </p>

        {/*
          Kart ızgarası değil düz liste: `sm:grid-cols-2` bir kart ızgarası,
          hemen altındaki "yapmadıkları" bloğunu görsel olarak ezerdi ve o blok
          sayfanın dürüst yarısı (design.md §5 — her içerik kartın içine
          konmaz).
        */}
        <ul className="mt-8 grid gap-6">
          {APPROACH_ITEMS.map(({ key, Icon }) => (
            <li key={key} className="flex gap-4">
              <Icon
                className="mt-0.5 size-5 shrink-0 text-ink-900"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-card-title text-ink-950">
                  {t(`approach.items.${key}.title`)}
                </h3>
                <p className="mt-2 text-helper leading-relaxed text-stone-600">
                  {key === "payAtPdf" && !subscriptionPriced()
                    ? t("approach.items.payAtPdf.bodyRightsOnly")
                    : t(`approach.items.${key}.body`)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-8 text-helper leading-relaxed text-stone-600">
          {t("approach.pricingNote")}{" "}
          <Link
            href="/#pricing"
            className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
          >
            {t("approach.pricingLink")}
          </Link>
        </p>
      </section>

      <section className="mt-14">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("boundaries.title")}
        </h2>
        <p className="mt-3 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("boundaries.description")}
        </p>

        {/* Kritik vurgu — kırmızı burada dekorasyon değil, sınır işareti. */}
        <ul className="mt-6 rounded-[var(--radius)] border-l-2 border-brand-red-600 bg-paper-100 px-6 py-5">
          {BOUNDARY_ITEMS.map((key) => (
            <li
              key={key}
              className="border-t border-stone-200 pt-5 first:border-t-0 first:pt-0 [&+li]:mt-5"
            >
              <h3 className="text-card-title text-ink-950">
                {t(`boundaries.items.${key}.title`)}
              </h3>
              <p className="mt-2 text-helper leading-relaxed text-stone-600">
                {t(`boundaries.items.${key}.body`)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("data.title")}
        </h2>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("data.body")}
        </p>
        {/*
          Model sağlayıcı beyanı: ürünün üçüncü taraf modeller üzerinde
          çalıştığı herkese açık bir sayfada söyleniyor (2026-09-29). Ayrıntısı
          /acceptable-use#ai-models maddesinde.
        */}
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("data.aiModels")}
        </p>
        {/*
          Gizlilik ayrıntıları (barındırma bölgesi, paylaşım bağlantısının
          davranışı, arşiv silme değildir) burada PARAFRAZ EDİLMİYOR: o metinler
          olgusal iddialar taşıyor ve buradaki bir özet, bölge ya da sağlayıcı
          değiştiğinde güncellenmesi unutulacak ikinci kaynak olurdu.
        */}
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-helper">
          <Link
            href="/privacy"
            className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
          >
            {t("data.privacyLink")}
          </Link>
          <Link
            href="/terms"
            className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
          >
            {t("data.termsLink")}
          </Link>
          <Link
            href="/acceptable-use"
            className="font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
          >
            {t("data.acceptableUseLink")}
          </Link>
        </p>
      </section>

      <section className="mt-14">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("whoOperates.title")}
        </h2>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("whoOperates.body", { ownerName: tEntity("ownerName") })}
        </p>
      </section>

      <section className="mt-14 border-t border-stone-200 pt-10">
        <h2 className="font-heading text-subsection text-ink-950">
          {t("cta.title")}
        </h2>
        <p className="mt-3 max-w-lg text-body leading-relaxed text-stone-600">
          {t("cta.body")}
        </p>
        <Button variant="secondary" size="lg" asChild className="mt-6">
          <Link href="/signup">{t("cta.action")}</Link>
        </Button>
      </section>
    </Container>
  );
}
