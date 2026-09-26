"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";

import { sendContactAction, type ContactFormState } from "@/actions/contact";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";

/**
 * /contact formu (2026-09-26). Sayfanın kırmızısı destek adresindeydi; artık
 * sayfanın tek birincil eylemi bu formun "Gönder"i, adres bağlantısı ikincil
 * görünüme çekildi (contact-view.tsx) — design.md §3: tek kırmızı.
 *
 * `website` alanı bir honeypot: ekran okuyuculardan ve klavyeden gizli
 * (`aria-hidden`, `tabIndex=-1`), yalnızca formu körü körüne dolduran botlar
 * doldurur. Sunucu onu görünce sessizce "gönderildi" der.
 */
export function ContactForm() {
  const t = useTranslations("contact.form");
  const tValidation = useTranslations("validation");
  const [state, action, pending] = useActionState<ContactFormState, FormData>(sendContactAction, undefined);

  if (state?.success) {
    return (
      <div className="rounded-[var(--radius)] border border-stone-200 bg-state-success-surface px-5 py-4">
        <p className="text-body text-state-success-text">{t("success")}</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4 rounded-[var(--radius)] border border-stone-200 p-5" noValidate>
      <div>
        <h2 className="text-card-title text-ink-950">{t("title")}</h2>
        <p className="mt-2 text-body leading-relaxed text-stone-600">{t("description")}</p>
      </div>

      <Field
        id="contact-name"
        label={t("name")}
        error={state?.fieldErrors?.name ? tValidation(state.fieldErrors.name) : undefined}
        required
      >
        <Input name="name" autoComplete="name" maxLength={80} disabled={pending} />
      </Field>

      <Field
        id="contact-email"
        label={t("email")}
        error={state?.fieldErrors?.email ? tValidation(state.fieldErrors.email) : undefined}
        required
      >
        <Input name="email" type="email" autoComplete="email" disabled={pending} />
      </Field>

      <Field
        id="contact-message"
        label={t("message")}
        description={t("messageHint")}
        error={state?.fieldErrors?.message ? tValidation(state.fieldErrors.message) : undefined}
        required
      >
        <Textarea name="message" rows={6} maxLength={4000} disabled={pending} />
      </Field>

      <div aria-hidden="true" className="absolute left-[-9999px] size-px overflow-hidden">
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {state?.formError && <p className="text-helper text-state-error">{t(`errors.${state.formError}`)}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? t("submitting") : t("submit")}
      </Button>

      <p className="text-helper leading-relaxed text-stone-600">
        {t("privacy")}{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink-950">
          {t("privacyLink")}
        </Link>
      </p>
    </form>
  );
}
