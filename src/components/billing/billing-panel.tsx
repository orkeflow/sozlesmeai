"use client";

import * as React from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Check } from "lucide-react";

import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { CheckboxField } from "@/components/ui/checkbox-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RightsQuantityPicker } from "@/components/billing/rights-quantity-picker";
import { PDF_CONSENT_POLICY_VERSION } from "@/lib/payments/consent";

type CancelMode = "period_end" | "now";

/** Ödeme sayfasından dönünce webhook'u bekleme: 5 × 2 sn (`router.refresh`). */
const RETURN_REFRESH_ATTEMPTS = 5;
const RETURN_REFRESH_DELAY_MS = 2000;

type BillingState = {
  balance: number;
  subscriptionActive: boolean;
  subscriptionStatus: string | null;
  renewsAt: string | null;
  endsAt: string | null;
} | null;

type Purchase = { id: string; quantity: number; used: number; status: string; paidAt: string | null };

const RIGHTS_INFO_KEYS = [
  "rights.info.i1",
  "rights.info.i2",
  "rights.info.i3",
  "rights.info.i4",
  "rights.info.i5",
  "rights.info.i6",
] as const;
const SUBSCRIPTION_FEATURE_KEYS = [
  "subscription.features.f1",
  "subscription.features.f2",
  "subscription.features.f3",
] as const;
const SUBSCRIPTION_INFO_KEYS = [
  "subscription.info.i1",
  "subscription.info.i2",
  "subscription.info.i3",
  "subscription.info.i4",
  "subscription.info.i5",
  "subscription.info.i6",
] as const;
/** `workspace_billing_state.subscription_status` → durum satırı. `ended_early` = abone "hemen sona ersin" dedi. */
const STATUS_KEYS = {
  on_trial: "subscription.status.active",
  active: "subscription.status.active",
  past_due: "subscription.status.pastDue",
  paused: "subscription.status.paused",
  unpaid: "subscription.status.unpaid",
  cancelled: "subscription.status.cancelled",
  expired: "subscription.status.expired",
  ended_early: "subscription.status.endedEarly",
} as const;
const PURCHASE_STATUS_KEYS = {
  paid: "history.status.paid",
  partially_refunded: "history.status.partiallyRefunded",
  refunded: "history.status.refunded",
} as const;

/**
 * /billing paneli (2026-10-14). Ekranın TEK birincil (kırmızı) eylemi hak
 * satın alma düğmesi; abonelik düğmesi `secondary` (design.md §3/§5).
 *
 * Her satın alma kutusu düğmenin HEMEN ÜSTÜNDE ve her açılışta BOŞ;
 * işaretlenmeden düğme kapalı. Sunucu tarafı kapı checkout rotalarında
 * (`consent: true` + `PDF_CONSENT_POLICY_VERSION`; onay niyet satırına yazılır).
 *
 * Viewer rolü satın alamaz (`canBuy`): düğmeler yerine bir not görür.
 */
export function BillingPanel({
  workspaceId,
  canBuy,
  state,
  purchases,
  initialQuantity,
  rightsForSale,
  subscription,
  returning,
}: {
  workspaceId: string;
  canBuy: boolean;
  state: BillingState;
  purchases: Purchase[];
  initialQuantity: number;
  rightsForSale: boolean;
  /** Satılabiliyorsa biçimlenmiş fiyatlar; değilse null ve kart yok. */
  subscription: { monthly: string; firstMonth: string | null } | null;
  returning: boolean;
}) {
  const t = useTranslations("billing");
  const locale = useLocale();
  const format = useFormatter();
  const router = useRouter();

  const [quantity, setQuantity] = React.useState<number | null>(initialQuantity);
  const [rightsConsent, setRightsConsent] = React.useState(false);
  const [subscriptionInfoConsent, setSubscriptionInfoConsent] = React.useState(false);
  const [subscriptionStartConsent, setSubscriptionStartConsent] = React.useState(false);
  const [pending, setPending] = React.useState<null | "rights" | "subscription" | "cancel" | "portal">(null);
  const [error, setError] = React.useState<null | "generic" | "unavailable" | "alreadySubscribed">(null);
  const [refreshing, setRefreshing] = React.useState(returning);
  const [notice, setNotice] = React.useState<string | null>(null);

  /* Ödeme sayfasından dönüş: işaret adresten silinir, durum birkaç kez
     yeniden okunur (webhook dönüşten birkaç saniye sonra gelebilir). */
  const returnHandled = React.useRef(false);
  React.useEffect(() => {
    if (!returning || returnHandled.current) return;
    returnHandled.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete("payment");
    window.history.replaceState(window.history.state, "", url.toString());
    let attempt = 0;
    const timer = window.setInterval(() => {
      attempt += 1;
      router.refresh();
      if (attempt >= RETURN_REFRESH_ATTEMPTS) {
        window.clearInterval(timer);
        setRefreshing(false);
      }
    }, RETURN_REFRESH_DELAY_MS);
    return () => window.clearInterval(timer);
  }, [returning, router]);

  const post = async (path: string, body: Record<string, unknown>) => {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as { checkoutUrl?: string; url?: string; error?: string } | null;
    return { res, data };
  };

  const startCheckout = async (kind: "rights" | "subscription") => {
    setError(null);
    setPending(kind);
    let leaving = false;
    try {
      const { res, data } =
        kind === "rights"
          ? await post("/api/billing/rights/checkout", {
              workspaceId,
              quantity,
              consent: true,
              policyVersion: PDF_CONSENT_POLICY_VERSION,
              locale,
            })
          : await post("/api/billing/subscription/checkout", {
              workspaceId,
              consent: true,
              policyVersion: PDF_CONSENT_POLICY_VERSION,
              locale,
            });
      if (res.status === 409) {
        setError("alreadySubscribed");
        return;
      }
      if (!res.ok || !data?.checkoutUrl) {
        setError(res.status === 503 ? "unavailable" : "generic");
        return;
      }
      leaving = true;
      window.location.assign(data.checkoutUrl);
    } catch {
      setError("generic");
    } finally {
      // Sayfadan ayrılırken düğme kapalı kalsın; çift tıklama yeni checkout açmasın.
      if (!leaving) setPending(null);
    }
  };

  const subscriptionAction = async (action: "cancel" | "portal", mode?: CancelMode) => {
    setError(null);
    setNotice(null);
    setPending(action);
    let leaving = false;
    try {
      const { res, data } = await post(`/api/billing/subscription/${action}`, { workspaceId, mode });
      if (!res.ok) {
        setError(res.status === 503 ? "unavailable" : "generic");
        return;
      }
      if (action === "portal" && data?.url) {
        leaving = true;
        window.location.assign(data.url);
        return;
      }
      setNotice(
        mode === "now"
          ? t("subscription.cancel.doneNow")
          : t("subscription.cancel.done", { endsAt: formatDate(state?.renewsAt ?? null) }),
      );
      // İptal: Lemon Squeezy durumu webhook'la yazılır; birkaç saniye sonra yeniden oku.
      window.setTimeout(() => router.refresh(), RETURN_REFRESH_DELAY_MS);
    } catch {
      setError("generic");
    } finally {
      if (!leaving) setPending(null);
    }
  };

  const formatDate = (iso: string | null) =>
    iso ? format.dateTime(new Date(iso), { dateStyle: "long" }) : "";

  const status = state?.subscriptionStatus as keyof typeof STATUS_KEYS | null | undefined;
  const subscriptionLive = state?.subscriptionActive === true;
  const cancelled = status === "cancelled";

  return (
    <div className="max-w-5xl space-y-6">
      {refreshing && (
        <p className="text-helper text-stone-600" aria-live="polite">
          {t("returning")}
        </p>
      )}
      {error && (
        <p className="text-helper text-state-error" role="alert">
          {t(`errors.${error}`)}
        </p>
      )}

      {/* Telefonda sıra: durum → satın alma → geçmiş. `lg`den itibaren satın
          alma solda, durum ve geçmiş sağda (design.md §7.5). */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        {/* ── Durum ── */}
        <Card className="lg:col-start-2 lg:row-start-1">
          <CardHeader>
            <CardTitle>{t("balance.title")}</CardTitle>
            <CardDescription>{t("balance.hint")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {state && (
              <p className="text-body text-stone-800">
                {t("balance.countLabel")}{" "}
                <span className="block font-heading text-page-title text-ink-950" data-numeric>
                  {state.balance}
                </span>
              </p>
            )}
            {state && status && STATUS_KEYS[status] && (
              <p className="text-body text-stone-800">
                {t(STATUS_KEYS[status], {
                  renewsAt: formatDate(state.renewsAt),
                  endsAt: formatDate(state.endsAt),
                })}
              </p>
            )}
            {notice && (
              <p className="text-helper text-stone-800" role="status">
                {notice}
              </p>
            )}
            {canBuy && subscriptionLive && (
              <div className="flex flex-wrap gap-3 pt-2">
                <SubscriptionCancelDialog
                  periodEndOffered={!cancelled}
                  periodEnd={formatDate(cancelled ? (state?.endsAt ?? null) : (state?.renewsAt ?? null))}
                  pending={pending === "cancel"}
                  disabled={pending !== null}
                  onChoose={(mode) => void subscriptionAction("cancel", mode)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void subscriptionAction("portal")}
                  disabled={pending !== null}
                >
                  {t("subscription.portal")}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {/* ── Sözleşme hakkı ── */}
          <Card id="rights">
            <CardHeader>
              <CardTitle>{t("rights.title")}</CardTitle>
              <CardDescription>{t("rights.lead")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <RightsQuantityPicker id="billing-rights-quantity" value={quantity} onChange={setQuantity} />
              {canBuy ? (
                <>
                  <ul className="list-disc space-y-2 border-t border-stone-200 pl-5 pt-4 text-helper leading-relaxed text-stone-800 marker:text-stone-400">
                    {RIGHTS_INFO_KEYS.map((key) => (
                      <li key={key}>{t(key)}</li>
                    ))}
                  </ul>
                  <CheckboxField
                    id="billing-rights-consent"
                    required
                    label={t.rich("rights.consentLabel", {
                      link: (chunks) => (
                        <Link href="/refunds" className="font-medium text-brand-red-600 hover:text-brand-red-700">
                          {chunks}
                        </Link>
                      ),
                    })}
                  >
                    <Checkbox checked={rightsConsent} onCheckedChange={(checked) => setRightsConsent(checked === true)} />
                  </CheckboxField>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Button
                      onClick={() => void startCheckout("rights")}
                      disabled={!rightsForSale || quantity === null || !rightsConsent || pending !== null}
                    >
                      {t("rights.action", { count: quantity ?? 1 })}
                    </Button>
                    <p className="text-helper text-stone-600">
                      {rightsForSale ? t("rights.redirectNote") : t("errors.unavailable")}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-helper text-stone-600">{t("viewerNote")}</p>
              )}
            </CardContent>
          </Card>

          {/* ── Aylık Sınırsız ── (yalnızca satılabiliyorsa ve etkin değilse) */}
          {subscription && !subscriptionLive && (
            <Card id="subscription">
              <CardHeader>
                <CardTitle>{t("subscription.title")}</CardTitle>
                <CardDescription>{t("subscription.audience")}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="font-heading text-[1.375rem] font-bold leading-snug text-ink-950" data-numeric>
                  {subscription.firstMonth
                    ? t("subscription.priceWithIntro", { first: subscription.firstMonth, monthly: subscription.monthly })
                    : t("subscription.price", { monthly: subscription.monthly })}
                </p>
                {/* Adil kullanım satırı fiyatın hemen altında (/lawyer hak-ve-abonelik R4). */}
                <p className="text-helper text-stone-800">{t("subscription.fairUse")}</p>
                <ul className="space-y-2">
                  {SUBSCRIPTION_FEATURE_KEYS.map((key) => (
                    <li key={key} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-state-success" aria-hidden="true" />
                      <span className="text-helper text-stone-800">{t(key)}</span>
                    </li>
                  ))}
                </ul>
                {canBuy ? (
                  <>
                    <ul className="list-disc space-y-2 border-t border-stone-200 pl-5 pt-4 text-helper leading-relaxed text-stone-800 marker:text-stone-400">
                      {SUBSCRIPTION_INFO_KEYS.map((key) => (
                        <li key={key}>{t(key)}</li>
                      ))}
                    </ul>
                    <CheckboxField
                      id="billing-subscription-consent"
                      required
                      label={t.rich("subscription.consentLabel", {
                        link: (chunks) => (
                          <Link href="/refunds" className="font-medium text-brand-red-600 hover:text-brand-red-700">
                            {chunks}
                          </Link>
                        ),
                      })}
                    >
                      <Checkbox
                        checked={subscriptionInfoConsent}
                        onCheckedChange={(checked) => setSubscriptionInfoConsent(checked === true)}
                      />
                    </CheckboxField>
                    <CheckboxField id="billing-subscription-start" required label={t("subscription.startConsentLabel")}>
                      <Checkbox
                        checked={subscriptionStartConsent}
                        onCheckedChange={(checked) => setSubscriptionStartConsent(checked === true)}
                      />
                    </CheckboxField>
                    <Button
                      variant="secondary"
                      onClick={() => void startCheckout("subscription")}
                      disabled={!subscriptionInfoConsent || !subscriptionStartConsent || pending !== null}
                    >
                      {t("subscription.action")}
                    </Button>
                  </>
                ) : (
                  <p className="text-helper text-stone-600">{t("viewerNote")}</p>
                )}
              </CardContent>
            </Card>
          )}

        </div>

        {/* ── Geçmiş ── */}
        <Card className="lg:col-start-2 lg:row-start-2">
          <CardHeader>
            <CardTitle>{t("history.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            {purchases.length === 0 ? (
              <p className="text-helper text-stone-600">{t("history.empty")}</p>
            ) : (
              <ul className="divide-y divide-stone-200">
                {purchases.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                    <span className="text-body text-stone-800" data-numeric>
                      {t("history.row", { quantity: p.quantity, used: p.used })}
                    </span>
                    <span className="text-helper text-stone-600">
                      {p.paidAt ? `${formatDate(p.paidAt)} · ` : ""}
                      {p.status in PURCHASE_STATUS_KEYS
                        ? t(PURCHASE_STATUS_KEYS[p.status as keyof typeof PURCHASE_STATUS_KEYS])
                        : p.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        </div>
    </div>
  );
}

/**
 * Abonelik iptal penceresi (/lawyer hak-ve-abonelik §3.2-e, R1): iki seçenek.
 * "Dönem sonunda" (aboneliğin bittiği tarihe kadar sürer, sonrasında ücret
 * alınmaz) ve "hemen" (abonelik şimdi biter, kalan günlerin ücreti 15 gün
 * içinde iade edilir — 6502 m. 52/5; Abonelik Yön. 24/1, 25/3). Abonelik
 * zaten dönem sonunda bitmek üzere iptal edildiyse yalnızca "hemen" kalır.
 *
 * İki seçenek de `secondary`: ikisi de kullanıcının yasal hakkı, biri öne
 * çıkarılmaz; `danger` yalnızca ConfirmDialog'dan (design.md §10).
 */
function SubscriptionCancelDialog({
  periodEndOffered,
  periodEnd,
  pending,
  disabled,
  onChoose,
}: {
  periodEndOffered: boolean;
  periodEnd: string;
  pending: boolean;
  disabled: boolean;
  onChoose: (mode: CancelMode) => void;
}) {
  const t = useTranslations("billing.subscription.cancel");
  const [open, setOpen] = React.useState(false);
  const choose = (mode: CancelMode) => {
    setOpen(false);
    onChoose(mode);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm" disabled={disabled}>
          {periodEndOffered ? t("trigger") : t("triggerNow")}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>
            {periodEndOffered ? t("description", { endsAt: periodEnd }) : t("descriptionNow")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            {t("cancel")}
          </Button>
          {periodEndOffered && (
            <Button variant="secondary" onClick={() => choose("period_end")} disabled={pending}>
              {t("confirm", { endsAt: periodEnd })}
            </Button>
          )}
          <Button variant="secondary" onClick={() => choose("now")} disabled={pending}>
            {t("confirmNow")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
