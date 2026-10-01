import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { routing, type AppLocale } from "@/i18n/routing";
import type { Database } from "@/lib/supabase/types";
import { logAppError } from "@/lib/dev/error-log";

/**
 * Kullanıcının arayüz dili İKİ yerde tutulur ve ikisi birlikte yazılır:
 *
 * - `profiles.locale` — uygulamanın okuduğu kayıt (giriş sonrası yönlendirme).
 * - `raw_user_meta_data.locale` — Supabase'in auth e-postaları (kayıt onayı,
 *   parola sıfırlama, e-posta değişikliği) şablonlarda `{{ .Data.locale }}`
 *   ile yalnızca bunu görebiliyor (supabase/templates/*.html).
 *
 * Asla fırlatmaz: dil kaydı başarısız olsa da dil değişimi URL ile sürer.
 */
export async function saveUserLocale(
  supabase: SupabaseClient<Database>,
  userId: string,
  locale: AppLocale,
): Promise<void> {
  const { error: profileError } = await supabase
    .from("profiles")
    .update({ locale })
    .eq("id", userId);
  if (profileError) logAppError("locale: profiles.locale", profileError);

  const { error: metaError } = await supabase.auth.updateUser({ data: { locale } });
  if (metaError) logAppError("locale: user_metadata.locale", metaError.code, metaError.message);
}

/** Kayıtlı dil; okunamazsa ya da geçersizse `null` (çağıran kendi yedeğine düşer). */
export async function readUserLocale(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<AppLocale | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("locale")
    .eq("id", userId)
    .maybeSingle();
  if (error) {
    logAppError("locale: read profiles.locale", error);
    return null;
  }
  const locale = data?.locale;
  return (routing.locales as readonly string[]).includes(locale ?? "") ? (locale as AppLocale) : null;
}
