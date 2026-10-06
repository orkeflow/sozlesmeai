import { useTranslations } from "next-intl";

import { BrandLockup } from "@/components/brand/brand-lockup";
import { InstagramIcon } from "@/components/brand/instagram-icon";
import { Container } from "@/components/landing/container";
import { Link } from "@/i18n/navigation";
import { SOCIAL_PROFILES, type SocialProfileKey } from "@/lib/social";

const SOCIAL_ICONS: Record<SocialProfileKey, typeof InstagramIcon> = {
  instagram: InstagramIcon,
};

const COLUMNS = [
  { title: "productTitle", links: ["how", "pricing", "faq"] },
  { title: "companyTitle", links: ["about", "contact"] },
  { title: "legalTitle", links: ["privacy", "terms", "acceptableUse", "refunds"] },
] as const;

const HREFS: Record<string, string> = {
  how: "#how-it-works",
  pricing: "#pricing",
  faq: "#faq",
  about: "/about",
  contact: "/contact",
  privacy: "/privacy",
  terms: "/terms",
  acceptableUse: "/acceptable-use",
  // Ayrı sayfa (2026-09-30): ödeme sağlayıcısı incelemesi iade politikasını
  // Koşullar ve Gizlilik gibi footer'dan erişilen kendi sayfasında istiyor.
  // Koşullar'ın `refunds` maddesi (`/terms#refunds`) artık buraya yönlendiriyor.
  refunds: "/refunds",
};

/** `#...` sayfa içi çapa, geri kalanı locale önekli gerçek route. */
function isAnchor(href: string) {
  return href.startsWith("#");
}

/**
 * Footer design.md'de ayrıca tanımlanmadı; landing'i ink-950 ile açıp
 * ink-950 ile kapatmak için aynı koyu marka yüzeyi kullanıldı.
 *
 * Kurumsal ve yasal bağlantıların tamamı artık gerçek sayfalara gidiyor
 * (`/about`, `/contact`, `/privacy`, `/terms`, `/refunds`); sayfa içi çapa olarak kalanlar
 * yalnızca landing'in kendi bölümleri. Yeni bir bağlantı eklerken kural şu:
 * arkasında sayfa yoksa `HREFS`e çapa yazılmaz, bağlantı hiç eklenmez.
 */
export function SiteFooter() {
  const t = useTranslations("footer");
  const tNav = useTranslations("nav");
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink-950 py-14">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div>
            {/*
              Header ile aynı kilit: footer eskiden markayı düz metin olarak
              basıyordu, yani aynı wordmark sayfada iki farklı biçimde
              görünüyordu. `BrandLockup` adı hâlâ `nav.brand`tan okur.
            */}
            <p className="font-heading text-card-title font-bold tracking-tight text-paper-50">
              <BrandLockup />
            </p>
            <p className="mt-3 max-w-xs text-helper leading-relaxed text-stone-400">
              {t("tagline")}
            </p>
            {/*
              Profil bağlantıları `src/lib/social.ts`ten — JSON-LD `sameAs` da
              aynı listeyi okur. Harici adres: `@/i18n/navigation` değil düz
              `<a>`. `rel="me"` profil sahipliğini bildirir.
            */}
            <ul className="mt-5 flex items-center gap-4">
              {SOCIAL_PROFILES.map((profile) => {
                const Icon = SOCIAL_ICONS[profile.key];
                return (
                  <li key={profile.key}>
                    <a
                      href={profile.href}
                      target="_blank"
                      rel="noopener noreferrer me"
                      aria-label={t(`social.${profile.key}`)}
                      className="-m-1 inline-flex rounded-md p-1 text-stone-400 transition-colors hover:text-paper-50"
                    >
                      <Icon className="size-5" />
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-helper font-semibold text-paper-50">
                {t(column.title)}
              </p>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => {
                  const href = HREFS[link];
                  const className =
                    "text-helper text-stone-400 transition-colors hover:text-paper-50";

                  return (
                    <li key={link}>
                      {isAnchor(href) ? (
                        <a href={href} className={className}>
                          {t(`links.${link}`)}
                        </a>
                      ) : (
                        <Link href={href} className={className}>
                          {t(`links.${link}`)}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* Koyu yüzeyde stone-400: stone-600 AA kontrast eşiğini geçmiyor. */}
        <div className="mt-12 flex flex-col gap-2 border-t border-ink-800 pt-6 text-helper text-stone-400 sm:flex-row sm:items-center sm:justify-between">
          <p data-numeric>
            © {year} {tNav("brand")}. {t("rights")}
          </p>
          <p>{t("disclaimer")}</p>
        </div>
      </Container>
    </footer>
  );
}
