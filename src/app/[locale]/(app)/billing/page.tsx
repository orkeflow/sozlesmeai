import { setRequestLocale, getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/dashboard/page-header";
import { BillingPanel } from "@/components/billing/billing-panel";
import { getRightPurchases, getWorkspaceBillingState, getWorkspaceContext } from "@/lib/dal";
import { isBillingExempt } from "@/lib/billing/billing-exempt";
import {
  PRICE_SUBSCRIPTION_FIRST_MONTH_TRY,
  PRICE_SUBSCRIPTION_MONTHLY_TRY,
  formatTry,
  normalizeRightsQuantity,
} from "@/lib/billing/price";
import {
  lemonSqueezyCheckoutConfigured,
  lemonSqueezySubscriptionConfigured,
} from "@/lib/payments/lemonsqueezy/config";

/**
 * /billing — "Planlar ve haklar" (2026-10-14, Txt.md).
 *
 * Kalan sözleşme hakkı, hak satın alma (adet seçici), Aylık Sınırsız abonelik
 * (satılabiliyorsa; etkinse durum + iptal) ve alım geçmişi. Landing'deki
 * fiyat kartları buraya `?qty=N` ile gelir. Ödeme sayfasından dönüş
 * `?payment=return` (webhook birkaç saniye sonra gelebilir; panel durumu
 * birkaç kez yeniden okur).
 *
 * Muaf hesaba (platform yöneticisi) satın alma yüzeyi gösterilmez — ondan
 * ücret alınmıyor; yalnızca açıklama görür.
 */
export default async function BillingPage({ params, searchParams }: PageProps<"/[locale]/billing">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { qty, payment } = await searchParams;

  const t = await getTranslations("billing");
  const workspacePromise = getWorkspaceContext();
  const [billingExempt, { workspace }, state, purchases] = await Promise.all([
    isBillingExempt(),
    workspacePromise,
    workspacePromise.then(({ workspace: ws }) => getWorkspaceBillingState(ws.id)),
    workspacePromise.then(({ workspace: ws }) => getRightPurchases(ws.id)),
  ]);

  const subscriptionForSale = lemonSqueezySubscriptionConfigured();

  return (
    <>
      <PageHeader title={t("page.title")} description={t("page.description")} />
      {billingExempt ? (
        <p className="max-w-lg text-body text-stone-600">{t("page.exempt")}</p>
      ) : (
        <BillingPanel
          workspaceId={workspace.id}
          canBuy={workspace.role === "admin" || workspace.role === "editor"}
          state={state}
          purchases={purchases.map((p) => ({
            id: p.id,
            quantity: p.quantity,
            used: p.used,
            status: p.status,
            paidAt: p.paid_at,
          }))}
          initialQuantity={normalizeRightsQuantity(typeof qty === "string" ? qty : undefined) ?? 1}
          rightsForSale={lemonSqueezyCheckoutConfigured()}
          subscription={
            subscriptionForSale && PRICE_SUBSCRIPTION_MONTHLY_TRY !== null
              ? {
                  monthly: formatTry(PRICE_SUBSCRIPTION_MONTHLY_TRY),
                  firstMonth:
                    PRICE_SUBSCRIPTION_FIRST_MONTH_TRY !== null ? formatTry(PRICE_SUBSCRIPTION_FIRST_MONTH_TRY) : null,
                }
              : null
          }
          returning={payment === "return"}
        />
      )}
    </>
  );
}
