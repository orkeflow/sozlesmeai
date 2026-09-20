"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";

import { createContractAction } from "@/actions/contracts";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/**
 * `/contracts/new` → "Anlatarak" sekmesi: görüşmenin `prompt` fazı.
 *
 * Landing demosunun (`demo-ai-panel.tsx`) canlı karşılığı, iki farkla:
 *
 * 1. ÖRNEK ÇİPLERİ YOK. Demoda çip bir senaryo kimliği taşıyor ve panelin
 *    ürettiği metin önceden yazılmış; burada senaryo diye bir şey yok, metni
 *    modelin kendisi kullanıcının cümlelerinden üretiyor. Hazır bir cümle
 *    sunmak kullanıcıyı kendi durumunu anlatmaktan alıkoyardı.
 * 2. BAŞLIK ALANI VAR. Sözleşmeyi sonradan yeniden adlandırma yolu yok, alan
 *    kalkarsa her sözleşme kalıcı olarak adsız kalırdı — kaldırılan "sözleşme
 *    türü" seçiciyle karıştırılmamalı, o başka bir gerekçeyle gitmişti.
 *
 * Sözleşme türü SORULMUYOR: `contract_type` null açılıyor ve ilk turda model
 * `propose_contract_type` ile belirliyor.
 *
 * "Başla" gerçekten uzun sürüyor (ilk görüşme turu sunucuda koşuyor, 5-30 sn).
 * Sahte bir ilerleme çubuğu yok; düğme metni değişiyor, o kadar.
 */
function DescribePanel() {
  const t = useTranslations("dashboard.describe");
  const tInterview = useTranslations("dashboard.interview");
  const tValidation = useTranslations("validation");
  const tErrors = useTranslations("errors");
  const [state, formAction, pending] = useActionState(createContractAction, undefined);

  return (
    <form action={formAction} className="max-w-xl space-y-5 p-5">
      <p className="text-body leading-relaxed text-stone-800">{t("intro")}</p>

      {/* İlk tur başarısız olduysa oluşturulmuş sözleşme yeniden kullanılır;
          yoksa her deneme yeni bir boş sözleşme satırı bırakırdı. */}
      {state?.contractId && <input type="hidden" name="contractId" value={state.contractId} />}

      <Field
        id="contract-title"
        label={t("titleLabel")}
        error={state?.fieldErrors?.title ? tValidation(state.fieldErrors.title) : undefined}
        required
      >
        <Input name="title" autoComplete="off" placeholder={t("titlePlaceholder")} disabled={pending} />
      </Field>

      <Field
        id="contract-describe"
        label={t("promptLabel")}
        error={
          state?.fieldErrors?.firstMessage ? tValidation(state.fieldErrors.firstMessage) : undefined
        }
        required
      >
        <Textarea
          name="firstMessage"
          rows={5}
          maxLength={4000}
          placeholder={t("promptPlaceholder")}
          disabled={pending}
        />
      </Field>

      {state?.formError && <p className="text-helper text-state-error">{tErrors(state.formError)}</p>}

      {state?.startError === "generic" && (
        <p className="text-helper text-state-error">{tInterview("errors.generic")}</p>
      )}
      {state?.startError === "limit" && (
        <p className="text-helper text-state-error">{tInterview("errors.limit")}</p>
      )}
      {state?.startError === "credits" && (
        <p className="text-helper text-state-error">
          {tInterview("errors.credits")}{" "}
          <Link href="/settings" className="text-ink-950 underline underline-offset-2">
            {tInterview("errors.creditsLink")}
          </Link>
        </p>
      )}

      {/* Ekrandaki tek kırmızı. Şablon sekmesinin kartları `secondary`. */}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? t("starting") : t("start")}
      </Button>

      <p className="text-helper leading-relaxed text-stone-600">{tInterview("disclaimer")}</p>
    </form>
  );
}

export { DescribePanel };
