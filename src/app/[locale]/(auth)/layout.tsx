import type { Metadata } from "next";

import { NOINDEX } from "@/lib/seo/noindex";
import { AuthShell } from "@/components/auth/auth-shell";

/** Oturum arkası yüzey: dizine girmez (bkz. lib/seo/noindex.ts). */
export const metadata: Metadata = NOINDEX;

/**
 * Bu grup için ayrı bir `params`/`setRequestLocale` yok — locale zaten
 * `src/app/[locale]/layout.tsx`de ayarlandı, her sayfa kendi `setRequestLocale`
 * çağrısını tekrarlar (statik render için next-intl'in beklediği desen).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
