"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu, X } from "lucide-react";

import { BrandLockup } from "@/components/brand/brand-lockup";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/landing/container";
import { LocaleSwitcher } from "@/components/landing/locale-switcher";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { key: "product", href: "#product" },
  { key: "how", href: "#how-it-works" },
  { key: "pricing", href: "#pricing" },
  { key: "faq", href: "#faq" },
] as const;

/**
 * Menü maddeleri landing'in kendi bölümlerine işaret eder. Landing üzerinde
 * bunlar gerçek sayfa içi çapadır ve düz `<a>` ile kaymalıdır. `/about`,
 * `/contact`, `/terms` ve `/privacy` gibi bağımsız sayfalarda ise o bölümler
 * sayfada YOKTUR: çapa kullanıcıyı hiçbir yere götürmez, yalnızca URL'e ölü
 * bir fragment ekler. Orada aynı hedef, landing'e giden locale önekli bir
 * route olmalı — bu yüzden `@/i18n/navigation`ın `Link`i devreye giriyor,
 * `next/link` dil önekini düşürürdü.
 *
 * Aynı ayrım footer'da `isAnchor()` olarak zaten var; burada `NAV_ITEMS` iki
 * kez (masaüstü ve mobil çekmece) dönüldüğü için ayrı bir bileşene çıkarıldı.
 */
function NavLink({
  href,
  onLanding,
  className,
  onClick,
  children,
}: {
  href: string;
  onLanding: boolean;
  className: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  if (onLanding) {
    return (
      <a href={href} onClick={onClick} className={className}>
        {children}
      </a>
    );
  }

  return (
    <Link href={`/${href}`} onClick={onClick} className={className}>
      {children}
    </Link>
  );
}

/**
 * design.md §6.1 — ink-950 zemin, stone-400 navigasyon metni,
 * paper-50 hover, brand-red-600 ana buton. Menü sade tutulur.
 */
export function SiteHeader() {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  // `usePathname` locale önekini soyar: landing'de "/", diğerlerinde "/about".
  const onLanding = usePathname() === "/";

  /*
    Açık menü sayfanın üstüne biniyor; arkadaki gövdenin kaymaya devam etmesi
    ve Escape'in hiçbir şey yapmaması iki ayrı kusurdu. Panel yapısı olduğu
    gibi kalıyor (dört maddelik pazarlama menüsü için diyalog fazla), yalnızca
    bu ikisi kapanıyor.
  */
  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 bg-ink-950">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius)] focus:bg-paper-50 focus:px-4 focus:py-2 focus:text-ink-950"
      >
        {t("skipToContent")}
      </a>

      <Container className="flex h-16 items-center justify-between gap-6">
        {/*
          Landing'de `#main` doğru davranış (içeriğin başına dön); bağımsız bir
          sayfada marka kilidi eve götürmeli, yoksa hiçbir şey yapmaz.
        */}
        {onLanding ? (
          <a
            href="#main"
            className="text-card-title font-heading font-bold tracking-tight text-paper-50"
          >
            <BrandLockup />
          </a>
        ) : (
          <Link
            href="/"
            className="text-card-title font-heading font-bold tracking-tight text-paper-50"
          >
            <BrandLockup />
          </Link>
        )}

        <nav
          className="hidden items-center gap-7 lg:flex"
          aria-label={t("brand")}
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.key}
              href={item.href}
              onLanding={onLanding}
              className="text-helper text-stone-400 transition-colors hover:text-paper-50"
            >
              {t(item.key)}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <LocaleSwitcher />
          <Link
            href="/login"
            className="text-helper text-stone-400 transition-colors hover:text-paper-50"
          >
            {t("login")}
          </Link>
          {/*
            Navbar'ın ana butonu design.md §6.1 uyarınca brand-red-600'dür ve
            doğrudan kayıt akışına (/signup) götürür. Hero'nun kırmızı CTA'sı ile
            aynı anda görünür olması bilinçli bir tercihtir: header'daki tek
            aksiyon budur, diğer bölümler kendi tek birincil aksiyonunu taşır.
          */}
          <Button size="sm" asChild>
            <Link href="/signup">{t("signup")}</Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t("closeMenu") : t("openMenu")}
          className="inline-flex size-10 items-center justify-center rounded-[var(--radius)] text-paper-50 transition-colors hover:bg-paper-50/10 lg:hidden"
        >
          {open ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </Container>

      {/*
        `grid-rows-[0fr→1fr]`: otomatik yükseklik animasyonunun geçiş yapılabilir
        hâli. Kapalıyken `inert`, yani içindeki bağlantılar sekmeyle gezilemez —
        `hidden` ile anında açılıp kapanan eski hâlde bu zaten böyleydi, geçiş
        eklerken kaybedilmemesi gerekiyor.
      */}
      <div
        id="mobile-menu"
        inert={!open}
        className={cn(
          "grid overflow-hidden transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden",
          open ? "grid-rows-[1fr] border-t border-ink-800" : "grid-rows-[0fr]",
        )}
      >
        <Container className="flex min-h-0 flex-col gap-1 overflow-hidden py-4">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.key}
              href={item.href}
              onLanding={onLanding}
              onClick={() => setOpen(false)}
              className="rounded-[var(--radius)] px-2 py-2.5 text-stone-400 transition-colors hover:bg-paper-50/5 hover:text-paper-50"
            >
              {t(item.key)}
            </NavLink>
          ))}
          <div className="mt-2 flex items-center justify-between gap-3 border-t border-ink-800 pt-4">
            <LocaleSwitcher />
            <div className="flex items-center gap-4">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="text-helper text-stone-400 transition-colors hover:text-paper-50"
              >
                {t("login")}
              </Link>
              <Button size="sm" asChild>
                <Link href="/signup" onClick={() => setOpen(false)}>
                  {t("signup")}
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </div>
    </header>
  );
}
