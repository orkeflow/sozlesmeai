import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";

import { ContractWorkspace } from "@/components/contracts/contract-workspace";
import { InterviewWorkspace } from "@/components/contracts/interview-workspace";
import type { ChatMessage } from "@/components/contracts/chat-panel";
import type { Finding, PaddlePricing, VersionEntry } from "@/components/contracts/draft-panel";
import type { ShareEntry } from "@/components/contracts/share-panel";
import {
  getContract,
  getContractFindings,
  getContractFormRequirement,
  getContractInterview,
  getContractMessages,
  getContractShares,
  getContractVersions,
  getContractPaid,
  getMembershipRole,
} from "@/lib/dal";
import { isBillingExempt } from "@/lib/billing/billing-exempt";
import { sectionsSchema } from "@/lib/contracts/schema";
import { interviewStateSchema } from "@/lib/contracts/interview";
import { pdfPricingContext } from "@/lib/payments/paddle/config";
import type { AppLocale } from "@/i18n/routing";

/**
 * design.md §8 — sözleşme oluşturma/düzenleme ekranı. RLS zaten başka bir
 * workspace'in sözleşmesini döndürmez (getContract → null → notFound).
 */
export default async function ContractDetailPage({ params }: PageProps<"/[locale]/contracts/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const contract = await getContract(id);
  if (!contract) notFound();

  const t = await getTranslations("dashboard.contracts");

  const [role, rawMessages, rawVersions, rawFindings, rawShares, rawInterview, formRequirement] =
    await Promise.all([
      getMembershipRole(contract.workspace_id),
      getContractMessages(id),
      getContractVersions(id),
      getContractFindings(id),
      getContractShares(id),
      getContractInterview(id),
      // Şekil şartı türden geliyor; `contract_type` null ise sorgu hiç
      // atılmıyor (bkz. getContractFormRequirement).
      getContractFormRequirement(contract.contract_type),
    ]);

  const canEdit = role !== null && role !== "viewer";

  /**
   * EKRAN SEÇİMİ SÜRÜM VARLIĞINDAN türetiliyor, `contracts.status`tan değil.
   *
   * `status` beş değerli bir enum ve işi gözden geçirme yaşam döngüsü; her
   * sözleşme kökeni ne olursa olsun `draft` diye başlıyor ve `get_shared_contract`
   * onu okuyor — görüşme ilerlemesini oraya yüklemek başka işi olan bir kolonu
   * aşırı yüklemek olurdu. Sürüm satırı ise TASLAĞIN KENDİSİ; gerçeklikten
   * ayrışamaz (`contracts.current_version_id` aynı olguyu taşıyor ama
   * `getContract` onu seçmiyor ve `rawVersions` zaten elimizde). Yan faydası: şablondan doğan sözleşme daha oluşturulurken v1
   * yazdığı için hiç özel duruma gerek kalmadan doğrudan sözleşme ekranına
   * düşüyor.
   *
   * Üçüncü dal (ne sürüm ne görüşme satırı) motor gelmeden önce açılmış
   * sözleşmeleri çalışır tutuyor.
   */
  const interviewState = rawInterview ? interviewStateSchema.safeParse(rawInterview.state) : null;
  if (rawVersions.length === 0 && interviewState?.success) {
    return (
      <div>
        <h1 className="mb-4 text-page-title font-heading text-ink-950">
          {contract.title || t("untitled")}
        </h1>
        <InterviewWorkspace
          contractId={id}
          contractTitle={contract.title || t("untitled")}
          locale={locale as AppLocale}
          canEdit={canEdit}
          initialState={interviewState.data}
          initialRevision={rawInterview!.revision}
        />
      </div>
    );
  }

  /**
   * Bu sözleşmenin PDF'i ücretsiz mi — ödenmiş bir sözleşme ya da ücret
   * alınmayan bir hesap. Yalnızca onay diyaloğundaki ücret cümlesini seçer;
   * kapının kendisi PDF rotasında.
   *
   * Yukarıdaki Promise.all'a katılmıyor çünkü görüşme dalı bu noktaya hiç
   * gelmiyor — orada PDF düğmesi yok, yani okuma da boşa giderdi.
   */
  const [paid, exempt] = await Promise.all([getContractPaid(id), isBillingExempt()]);
  const pdfFree = paid || exempt;

  /**
   * Ödeme adımının fiyat önizlemesi için PROP olarak geçecek bağlam —
   * `Paddle.PricePreview()` çağrısı istemcide yapılır (bkz. draft-panel.tsx),
   * burada yalnızca kimlik/ortam/ülke okunur. Public bir env değişkeni YOK.
   */
  const pricingConfig = pdfPricingContext();
  const countryCode = (await headers()).get("x-vercel-ip-country") ?? undefined;
  const paddlePricing: PaddlePricing | null = pricingConfig ? { ...pricingConfig, countryCode } : null;

  const messages: ChatMessage[] = rawMessages.map((m) => ({
    id: String(m.id),
    role: m.role,
    content: m.content,
  }));

  const versions: VersionEntry[] = rawVersions.map((v) => ({
    id: v.id,
    versionNo: v.version_no,
    source: v.source,
    sections: sectionsSchema.safeParse(v.sections).data ?? [],
  }));

  const findings: Finding[] = rawFindings.map((f) => ({
    id: f.id,
    code: f.code,
    severity: f.severity,
    sectionKey: f.section_key,
    detail: f.detail,
  }));

  const shares: ShareEntry[] = rawShares.map((s) => ({ id: s.id, token: s.token }));

  const heading = contract.title || t("untitled");

  return (
    <div>
      <h1 className="mb-4 text-page-title font-heading text-ink-950">{heading}</h1>
      <ContractWorkspace
        contractId={id}
        contractTitle={heading}
        locale={locale as AppLocale}
        initialStatus={contract.status}
        canEdit={canEdit}
        initialMessages={messages}
        initialVersions={versions}
        initialFindings={findings}
        initialShares={shares}
        initialFormRequirement={formRequirement}
        pdfFree={pdfFree}
        paddlePricing={paddlePricing}
      />
    </div>
  );
}
