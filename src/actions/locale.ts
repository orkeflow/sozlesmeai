"use server";

import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { saveUserLocale } from "@/lib/locale-preference";

/**
 * Dil seçicinin (LocaleSwitcher) kaydı. Giriş yapmamış ziyaretçide hiçbir
 * şey yapmaz — onun seçimini next-intl'in NEXT_LOCALE çerezi taşır. Giriş
 * yapmış kullanıcıda seçim profile ve auth e-postalarının okuduğu metadata'ya
 * yazılır. Fırlatmaz: kayıt başarısız olsa da sayfa yeni dile geçer.
 */
export async function setLocaleAction(locale: string): Promise<void> {
  if (!hasLocale(routing.locales, locale)) return;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;

  await saveUserLocale(supabase, userId, locale);
}
