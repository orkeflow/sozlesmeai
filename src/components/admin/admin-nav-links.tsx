"use client";

import { useTranslations } from "next-intl";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** design.md §9 admin sidebar navigasyonu — minimalist: az öğe, sessiz kabuk.
 *
 * "Yakında" satırları (Şablonlar, Sistem bildirimleri, Destek talepleri)
 * SİLİNDİ, gizlenmedi: arkalarında tablo, DAL fonksiyonu veya route yoktu ve
 * CLAUDE.md'nin kuralı net — arkasında hiçbir şey olmayan nav öğesi stub'lanmaz,
 * silinir ("Hatırlatmalar" 2026-09-12'de aynı gerekçeyle gitmişti). Özellik
 * gerçekten yazıldığında satır geri eklenir.
 *
 * Aktif durum dolu kırmızı blok DEĞİL, 2px'lik sol şerit: design.md §9'un özel
 * kuralı "admin arayüzünde kırmızı, normal navigasyon rengi değil kritik eylem
 * rengidir" diyor; aynı §9'un renk listesi ise aktif öğeyi `brand-red-600`
 * olarak veriyor. Şerit ikisini birden sağlar — renk aynı kalır, kapladığı alan
 * §3'ün %5 kırmızı oranını sidebar'da tek başına tüketmeyecek kadar iner.
 * Kullanıcı dashboard'u (`dashboard/sidebar-nav-links.tsx`) dolu bloğu KORUR:
 * orası design.md §7.1'e bağlı, bu bilinçli bir ayrım — kopyalamayın.
 *
 * Şerit her satırda var, pasiflerde `border-transparent`: yalnızca aktife
 * verilseydi aktif satır 2px sağa kayardı. Aynı nedenle "Uygulamaya dön"
 * bağlantısı da saydam şeridi taşır.
 */
export function AdminNavLinks() {
  const t = useTranslations("admin.sidebar");
  const pathname = usePathname();

  /* `exact`: /admin artık bir yönlendirme değil, gerçek bir genel bakış
     sayfası. startsWith ile eşleştirilirse her alt sayfada da aktif görünür. */
  const items = [
    { href: "/admin" as const, label: t("overview"), exact: true },
    { href: "/admin/users" as const, label: t("users"), exact: false },
    { href: "/admin/contracts" as const, label: t("contracts"), exact: false },
    { href: "/admin/audit-log" as const, label: t("auditLog"), exact: false },
    { href: "/admin/billing" as const, label: t("billing"), exact: false },
  ];

  return (
    <nav aria-label={t("navLabel")} className="flex flex-col gap-1">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-l-2 px-3 py-2 text-body transition-colors",
              active
                ? "border-brand-red-600 text-paper-50"
                : "border-transparent text-stone-400 hover:text-paper-50",
            )}
          >
            {item.label}
          </Link>
        );
      })}
      <div className="my-2 border-t border-ink-800" />
      <Link
        href="/dashboard"
        className="border-l-2 border-transparent px-3 py-2 text-body text-stone-400 transition-colors hover:text-paper-50"
      >
        {t("backToApp")}
      </Link>
    </nav>
  );
}
