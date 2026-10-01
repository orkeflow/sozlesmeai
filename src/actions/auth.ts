"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { getBaseUrl } from "@/lib/site-url";
import { authErrorKey } from "@/lib/auth-errors";
import type { AuthErrorKey } from "@/lib/i18n-keys";
import {
  validateEmailOnly,
  validateLogin,
  validatePasswordReset,
  validateSignup,
  type FieldErrors,
} from "@/lib/validation";
import { logAppError } from "@/lib/dev/error-log";
import { readUserLocale, saveUserLocale } from "@/lib/locale-preference";

export type AuthFormState =
  | { fieldErrors?: FieldErrors; formError?: AuthErrorKey; success?: boolean }
  | undefined;

export async function signupAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  // İşaretlenmemiş bir checkbox FormData'da hiç bulunmaz.
  const terms = String(formData.get("terms") ?? "");
  const privacy = String(formData.get("privacy") ?? "");
  const locale = (await getLocale()) as AppLocale;

  const fieldErrors = validateSignup({ name, email, password, terms, privacy });
  if (fieldErrors) return { fieldErrors };

  const supabase = await createClient();
  const baseUrl = await getBaseUrl();

  // İki belge ayrı ayrı onaylanıyor; damgalar aynı istekte üretildiği için
  // aynı değeri taşır ama bağımsız iki onaya karşılık gelir.
  // Not: raw_user_meta_data kullanıcının kendi updateUser({ data }) çağrısıyla
  // değiştirilebilir — bu bir kayıt izi, denetim kanıtı değil.
  const consentedAt = new Date().toISOString();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name.trim(),
        locale,
        terms_accepted_at: consentedAt,
        privacy_accepted_at: consentedAt,
      },
      emailRedirectTo: `${baseUrl}/auth/confirm?next=/${locale}/dashboard`,
    },
  });

  if (error) {
    return { formError: authErrorKey(error) };
  }

  // Supabase'in "Confirm email" ayarı KAPALIYSA GoTrue oturumu doğrudan
  // döndürür, SSR istemcisi çerezleri yazar ve doğrulama maili hiç gitmez —
  // kullanıcı zaten girmiş durumdadır, /verify-email'e göndermek yanlış olur.
  // Ayar AÇIKSA session null gelir ve eski akış (onay maili) sürer. Ayar
  // Dashboard'da yaşıyor, repoda izlenmiyor; bu yüzden davranış koda
  // gömülmüyor, dönen oturuma bakılıyor.
  //
  // Var olan bir e-postayla kayıt denendiğinde GoTrue oturumsuz sahte bir
  // kullanıcı döndürür; o durumda da bu dal çalışmaz ve kullanıcı sayımı
  // hijyeni korunur (bkz. loginAction'daki aynı gerekçe).
  if (data.session) {
    revalidatePath("/", "layout");
    redirect({ href: "/dashboard", locale });
  }

  redirect({
    href: `/verify-email?email=${encodeURIComponent(email)}`,
    locale,
  });
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const locale = (await getLocale()) as AppLocale;

  const fieldErrors = validateLogin({ email, password });
  if (fieldErrors) return { fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Kullanıcı sayımı hijyeni: yanlış parola ile bilinmeyen e-posta için
    // Supabase zaten aynı invalid_credentials kodunu döndürür.
    return { formError: authErrorKey(error) };
  }

  // Panonun dili: /en üzerinden giriş İngilizceyi seçmektir ve profile yazılır.
  // /tr (varsayılan dil — önekli olmayan her ziyaret buraya düşebilir) ise bir
  // seçim sayılmaz; kayıtlı dil açılır, okunamazsa sayfanın dili.
  let dashboardLocale: AppLocale = locale;
  if (locale === "en") {
    await saveUserLocale(supabase, data.user.id, "en");
  } else {
    dashboardLocale = (await readUserLocale(supabase, data.user.id)) ?? locale;
  }

  revalidatePath("/", "layout");
  redirect({ href: "/dashboard", locale: dashboardLocale });
}

export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const locale = (await getLocale()) as AppLocale;

  const fieldErrors = validateEmailOnly(email);
  if (fieldErrors) return { fieldErrors };

  const supabase = await createClient();
  const baseUrl = await getBaseUrl();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${baseUrl}/auth/confirm?next=/${locale}/reset-password`,
  });

  // Kullanıcı sayımı hijyeni: sonuç ne olursa olsun aynı başarı durumu
  // gösterilir; gerçek hata yalnızca sunucu tarafında loglanır.
  if (error) logAppError("auth: requestPasswordResetAction", error.code, error.message);

  return { success: true };
}

export async function updatePasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const locale = (await getLocale()) as AppLocale;

  const fieldErrors = validatePasswordReset({ password, confirmPassword });
  if (fieldErrors) return { fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { formError: authErrorKey(error) };
  }

  redirect({ href: "/dashboard", locale });
}

export async function resendConfirmationAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "");
  const locale = (await getLocale()) as AppLocale;

  const fieldErrors = validateEmailOnly(email);
  if (fieldErrors) return { fieldErrors };

  const supabase = await createClient();
  const baseUrl = await getBaseUrl();

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${baseUrl}/auth/confirm?next=/${locale}/dashboard` },
  });

  if (error) {
    return { formError: authErrorKey(error) };
  }

  return { success: true };
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();

  const locale = (await getLocale()) as AppLocale;
  revalidatePath("/", "layout");
  redirect({ href: "/login", locale });
}
