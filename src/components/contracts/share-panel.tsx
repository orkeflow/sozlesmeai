"use client";

import * as React from "react";
import { Copy, Mail, Share2 } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  createShareAction,
  revokeShareAction,
  sendShareEmailAction,
  type ShareEmailError,
} from "@/actions/sharing";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AppLocale } from "@/i18n/routing";

export type ShareEntry = { id: string; token: string };

/**
 * Plan C4 — paylaşım. Yalnızca `ready` durumundaki sözleşmelerde etkin
 * (design.md §8: AI çıktısı asla otomatik "nihai" gösterilmez, paylaşım da
 * ancak kullanıcı onayından sonra anlamlıdır).
 */
function SharePanel({
  contractId,
  locale,
  status,
  canEdit,
  initialShares,
}: {
  contractId: string;
  locale: AppLocale;
  status: "draft" | "review" | "ready" | "shared" | "error";
  canEdit: boolean;
  initialShares: ShareEntry[];
}) {
  const t = useTranslations("dashboard.contractScreen.share");
  const [open, setOpen] = React.useState(false);
  const [shares, setShares] = React.useState(initialShares);
  const [creating, setCreating] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  /* E-postayla gönderme (2026-09-26, Resend). Aynı diyalogun ikinci görünümü —
     iç içe diyalog açmak yerine; "Geri" listeye döner. */
  const [emailFor, setEmailFor] = React.useState<ShareEntry | null>(null);
  const [emailTo, setEmailTo] = React.useState("");
  const [emailNote, setEmailNote] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [emailError, setEmailError] = React.useState<ShareEmailError | null>(null);
  const [sentId, setSentId] = React.useState<string | null>(null);

  if (!canEdit || status !== "ready") return null;

  const shareUrl = (token: string) => `${window.location.origin}/${locale}/s/${token}`;

  const create = async () => {
    setCreating(true);
    const result = await createShareAction(contractId);
    setCreating(false);
    if (result.token) {
      setShares((prev) => [{ id: `pending-${Date.now()}`, token: result.token! }, ...prev]);
    }
  };

  const copy = async (entry: ShareEntry) => {
    await navigator.clipboard.writeText(shareUrl(entry.token));
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openEmail = (entry: ShareEntry) => {
    setEmailFor(entry);
    setEmailTo("");
    setEmailNote("");
    setEmailError(null);
  };

  const sendEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!emailFor) return;
    setSending(true);
    setEmailError(null);
    const result = await sendShareEmailAction({
      contractId,
      token: emailFor.token,
      to: emailTo,
      note: emailNote,
      locale,
    });
    setSending(false);
    if (result.ok) {
      setSentId(emailFor.id);
      setEmailFor(null);
      setTimeout(() => setSentId(null), 4000);
      return;
    }
    setEmailError(result.error ?? "generic");
  };

  /* Sunucu hata kodu → ekrandaki metin. `not_found`/`unauthorized` kullanıcının
     düzeltebileceği bir şey değil; genel metne iner. */
  const emailErrorText = (error: ShareEmailError) =>
    error === "invalid" || error === "quota" || error === "unavailable"
      ? t(`emailErrors.${error}`)
      : t("emailErrors.generic");

  const revoke = async (entry: ShareEntry) => {
    setShares((prev) => prev.filter((s) => s.id !== entry.id));
    await revokeShareAction(entry.id, contractId);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setEmailFor(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Share2 className="size-4" aria-hidden="true" />
          {t("title")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        {emailFor ? (
          <form onSubmit={sendEmail} className="space-y-4" noValidate>
            <DialogHeader>
              <DialogTitle>{t("emailTitle")}</DialogTitle>
              <DialogDescription>{t("emailDescription")}</DialogDescription>
            </DialogHeader>
            <Field
              id="share-email-to"
              label={t("emailTo")}
              error={emailError === "invalid" ? t("emailErrors.invalid") : undefined}
              required
            >
              <Input
                type="email"
                autoComplete="email"
                value={emailTo}
                onChange={(e) => setEmailTo(e.target.value)}
                disabled={sending}
              />
            </Field>
            <Field id="share-email-note" label={t("emailNote")} description={t("emailNoteHint")}>
              <Textarea
                rows={3}
                maxLength={500}
                value={emailNote}
                onChange={(e) => setEmailNote(e.target.value)}
                disabled={sending}
              />
            </Field>
            {emailError && emailError !== "invalid" && (
              <p className="text-helper text-state-error">{emailErrorText(emailError)}</p>
            )}
            {/* Bu görünümün tek birincil eylemi "Gönder"; "Geri" ghost. */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setEmailFor(null)} disabled={sending}>
                {t("emailBack")}
              </Button>
              <Button type="submit" size="sm" disabled={sending}>
                {sending ? t("emailSending") : t("emailSend")}
              </Button>
            </div>
          </form>
        ) : (
        <>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
        </DialogHeader>

        <Button size="sm" onClick={create} disabled={creating} className="mb-4">
          {creating ? t("creating") : t("create")}
        </Button>

        <p className="mb-2 text-helper font-medium text-stone-600">{t("activeLinks")}</p>
        {shares.length === 0 ? (
          <p className="text-helper text-stone-600">{t("noActiveLinks")}</p>
        ) : (
          <ul className="space-y-2">
            {shares.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-2 rounded-[var(--radius)] border border-stone-200 p-2.5"
              >
                <span className="truncate text-helper text-stone-800">{entry.token}</span>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => copy(entry)}
                    aria-label={t("copy")}
                    className="flex size-8 items-center justify-center rounded-[var(--radius)] text-stone-600 hover:bg-paper-100"
                  >
                    <Copy className="size-4" aria-hidden="true" />
                  </button>
                  <Button variant="secondary" size="sm" onClick={() => openEmail(entry)}>
                    <Mail className="size-4" aria-hidden="true" />
                    {t("emailOpen")}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => revoke(entry)}>
                    {t("revoke")}
                  </Button>
                </div>
                {copiedId === entry.id && (
                  <span className="text-helper text-state-success">{t("copied")}</span>
                )}
                {sentId === entry.id && (
                  <span className="text-helper text-state-success">{t("emailSent")}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export { SharePanel };
