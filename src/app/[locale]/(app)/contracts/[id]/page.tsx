import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";

import { ContractWorkspace } from "@/components/contracts/contract-workspace";
import { InterviewWorkspace } from "@/components/contracts/interview-workspace";
import type { ChatMessage } from "@/components/contracts/chat-panel";
import type { Finding, VersionEntry } from "@/components/contracts/draft-panel";
import type { ShareEntry } from "@/components/contracts/share-panel";
import {
  getContract,
  getContractFindings,
  getContractFormRequirement,
  getContractInterview,
  getContractMessages,
  getContractShares,
  getContractVersions,
  getMembershipRole,
  getOperationCredits,
} from "@/lib/dal";
import { sectionsSchema } from "@/lib/contracts/schema";
import { aiEnabledFor, pdfOperationFor, toContractOrigin } from "@/lib/credits/operations";
import { interviewStateSchema } from "@/lib/contracts/interview";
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
   * Şablondan doğan sözleşmede AI YÜZEYİ YOK (fiyat kararı 2026-09-15): o
   * katman 3 krediye doldur-ve-indir satılıyor, AI'lı katman 10 krediye.
   * Düğmeler gizlenir (disabled DEĞİL — satın alınmamış bir şeyin gri düğmesi
   * onu var gibi gösterir); sunucu tarafı ayrıca 403 döner.
   */
  const origin = toContractOrigin(contract.origin);
  const aiEnabled = aiEnabledFor(origin);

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
  if (aiEnabled && rawVersions.length === 0 && interviewState?.success) {
    return (
      <div>
        <h1 className="mb-4 text-page-title font-heading text-ink-950">
          {contract.title || t("untitled")}
        </h1>
        <InterviewWorkspace
          contractId={id}
          locale={locale as AppLocale}
          canEdit={canEdit}
          initialState={interviewState.data}
          initialRevision={rawInterview!.revision}
        />
      </div>
    );
  }

  /**
   * PDF'in kaç krediye mal olacağı — onay diyaloğundaki ücret cümlesi için.
   * DB'den okunuyor, TS'e yazılmıyor: rakam `operation_costs`ta veri
   * (bkz. getOperationCredits). `null` gelirse cümle hiç gösterilmez.
   *
   * Yukarıdaki Promise.all'a katılmıyor çünkü görüşme dalı bu noktaya hiç
   * gelmiyor — orada PDF düğmesi yok, yani okuma da boşa giderdi.
   */
  const pdfCredits = await getOperationCredits(pdfOperationFor(origin));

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
        aiEnabled={aiEnabled}
        pdfCredits={pdfCredits}
      />
    </div>
  );
}
