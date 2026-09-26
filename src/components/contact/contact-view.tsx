import { useTranslations } from "next-intl";
import { Mail, ShieldCheck } from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";
import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";

const CHANNELS = [
  { key: "support", Icon: Mail },
  { key: "privacy", Icon: ShieldCheck },
] as const;

/**
 * İletişim sayfasının gövdesi.
 *
 * Ayrı bir bileşen, çünkü `page.tsx` `params`ı beklemek zorunda olduğu için
 * `async`; senkron `useTranslations` orada çalışmaz. `LegalDocument` aynı
 * nedenle ayrılmıştı.
 *
 * ÖLÇÜ VE KABUK `LegalDocument` İLE AYNI (720 px, `text-page-title`): bu sayfa
 * da landing bölümü değil, footer'dan ulaşılan bağımsız bir metin sayfası —
 * ikisinin farklı genişlikte olması aynı aileyi iki ayrı ürün gibi gösterirdi.
 *
 * ADRES KODDA SABİT DEĞİL, `legal.entity.email`DEN OKUNUYOR. CLAUDE.md o
 * namespace'i "tek doldurma noktası" ilan ediyor ve adres zaten iki yasal
 * belgenin künyesinde basılıyor; buraya ayrı bir sabit koymak, adresin üçüncü
 * kopyası ve ilk değişiklikte ayrışacak bir kaynak olurdu.
 *
 * FORM VAR (2026-09-26): Resend ile teslim edilecek bir yer oldu
 * (contact-form.tsx, actions/contact.ts). `mailto:` adresi formun üstünde,
 * kanal kartında yedek olarak duruyor — form kapalıyken de ulaşılabilir kalsın.
 *
 * KIRMIZI DAĞILIMI (design.md §3): sayfanın tek kırmızı eylemi formun
 * "Gönder"i; adres bu yüzden kırmızı değil, altı çizili koyu metin. Uyarı notundaki sol çizgi CTA değil önem işareti — aynı kalıp
 * `trust-section.tsx`te de bu iş için kullanılıyor. Ana sayfa dönüş linki
 * `/terms` ve `/privacy` ile aynı biçimde bırakıldı.
 *
 * Navbar'a EKLENMEDİ: design.md §6.1 menüyü dört başlıkta sabitliyor.
 */
export function ContactView() {
  const t = useTranslations("contact");
  const tEntity = useTranslations("legal.entity");
  const tLegal = useTranslations("legal");
  const email = tEntity("email");

  return (
    <Container className="max-w-[720px] py-16 sm:py-20">
      <header>
        <h1 className="font-heading text-page-title text-ink-950">{t("title")}</h1>
        <p className="mt-4 max-w-[68ch] text-body leading-relaxed text-stone-600">
          {t("description")}
        </p>
      </header>

      <ul className="mt-10 grid gap-4">
        {CHANNELS.map(({ key, Icon }) => (
          <li
            key={key}
            className="flex gap-4 rounded-[var(--radius)] border border-stone-200 p-5"
          >
            <Icon className="mt-0.5 size-5 shrink-0 text-ink-900" aria-hidden="true" />
            <div>
              <h2 className="text-card-title text-ink-950">
                {t(`channels.${key}.title`)}
              </h2>
              <p className="mt-2 max-w-[68ch] text-body leading-relaxed text-stone-600">
                {t(`channels.${key}.body`)}
              </p>

              {key === "support" ? (
                /*
                  Düz `<a>`: `@/i18n/navigation`ın `Link`i dil öneki eklemeye
                  çalışır, `mailto:` şeması bunu kaldırmaz.
                */
                <a
                  href={`mailto:${email}`}
                  className="mt-3 inline-block text-body font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
                >
                  {email}
                </a>
              ) : (
                <p className="mt-3">
                  <Link
                    href="/privacy#contact"
                    className="text-helper font-medium text-ink-950 underline decoration-stone-400 underline-offset-4 hover:decoration-ink-950"
                  >
                    {t("channels.privacy.link")}
                  </Link>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8">
        <ContactForm />
      </div>

      {/* Kritik vurgu — kırmızı burada dekorasyon değil, sınır işareti. */}
      <div className="mt-8 rounded-[var(--radius)] border-l-2 border-brand-red-600 bg-paper-100 px-6 py-5">
        <h2 className="text-card-title text-ink-950">
          {t("noticeTitle")}
        </h2>
        <p className="mt-2 text-helper leading-relaxed text-stone-600">
          {t("notice")}
        </p>
      </div>

      {/*
        `legal.backHome` yeniden kullanılıyor: metin belgeye bağlı değil
        ("Ana sayfaya dön") ve ikinci bir kopya, iki metnin ayrışması demekti.
      */}
      <p className="mt-14 text-helper">
        <Link
          href="/"
          className="font-medium text-brand-red-600 hover:text-brand-red-700"
        >
          {tLegal("backHome")}
        </Link>
      </p>
    </Container>
  );
}
