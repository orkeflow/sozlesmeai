"use server";

import { revalidatePath } from "next/cache";
// Kontrol-akışı yardımcısı; @/i18n/navigation kuralı yalnızca Link/redirect/router için.
import { unstable_rethrow } from "next/navigation";
import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { getWorkspaceContext, requireWorkspaceRole, verifySession } from "@/lib/dal";
import { validateContractTitle, type FieldErrors } from "@/lib/validation";
import type { AppErrorKey } from "@/lib/i18n-keys";
import {
  sectionToolInputSchema,
  sectionsSchema,
  upsertSections,
  type ContractSection,
} from "@/lib/contracts/schema";
import { withdrawApproval } from "@/lib/contracts/approval";
import { emptyInterviewState } from "@/lib/contracts/interview";
import { MAX_ANSWER_LENGTH, runInterviewTurn } from "@/lib/ai/interview-turn";
import { uuidSchema, createContractVersionResultSchema } from "@/lib/db/schemas";
import { dbRpc } from "@/lib/db/safe";
import { z } from "zod";
import { stripNul } from "@/lib/strip-nul";
import { logAppError } from "@/lib/dev/error-log";

/**
 * İlk görüşme turunun kullanıcıya anlamlı gelen başarısızlıkları. `AppErrorKey`
 * bunları taşıyamıyor (`errors.*` içinde kota karşılığı yok) ve zaten
 * doğru yeri orası değil: bunlar görüşmenin hataları, `dashboard.interview.errors.*`
 * altında iki dilde yazılı duruyorlar.
 */
export type DescribeStartError = "limit" | "generic";

export type ContractFormState =
  | {
      fieldErrors?: FieldErrors;
      formError?: AppErrorKey;
      startError?: DescribeStartError;
      /**
       * İlk tur başarısız olduğunda oluşturulmuş sözleşmenin kimliği. Panel
       * bunu gizli bir alanla geri gönderiyor ve bir sonraki deneme AYNI satırı
       * kullanıyor — yoksa her deneme yeni bir boş sözleşme bırakırdı.
       */
      contractId?: string;
    }
  | undefined;

/**
 * "Anlatarak" akışı: başlık + ihtiyacın serbest metin anlatımı. Sözleşme türü
 * BİLEREK sorulmaz ve `contract_type` null olarak açılır; türü ilk görüşme
 * turunda model `propose_contract_type` ile belirler (bkz. src/lib/ai/prompts.ts).
 * Şablon yolu ise türü kendi taşır (`actions/templates.ts` → contractTypeCode).
 *
 * İLK TUR BURADA, YÖNLENDİRMEDEN ÖNCE KOŞUYOR. Gerekçesi
 * `src/lib/ai/interview-turn.ts`in başlığında: ilk cümleyi `/contracts/[id]`ye
 * taşımanın diğer iki yolu ya transkripti ikizliyor ya da metni URL'e koyuyor.
 * Bedeli bu eylemin 5-30 saniye sürmesi; `/contracts/new/page.tsx` bu yüzden
 * `maxDuration` ilan ediyor.
 */
export async function createContractAction(
  _prev: ContractFormState,
  formData: FormData,
): Promise<ContractFormState> {
  const guided = formData.get("guided") === "true";
  const title = guided ? "Yeni sözleşme" : String(formData.get("title") ?? "");
  const firstMessage = stripNul(String(formData.get("firstMessage") ?? "")).trim();
  const locale = (await getLocale()) as AppLocale;

  const fieldErrors: FieldErrors = {};
  const titleError = validateContractTitle(title);
  if (titleError) fieldErrors.title = titleError;
  if (firstMessage.length === 0) fieldErrors.firstMessage = "required";
  else if (firstMessage.length > MAX_ANSWER_LENGTH) fieldErrors.firstMessage = "describeTooLong";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  // Aktif workspace + rol her zaman sunucuda yeniden okunur; formdan gelen
  // hiçbir workspace kimliğine güvenilmez (dal.ts zaten çerezi doğrular).
  const { userId } = await verifySession();
  const { workspace } = await getWorkspaceContext();
  const supabase = await createClient();
  const interviewState = emptyInterviewState(locale);
  if (guided) interviewState.guided = { purpose: firstMessage, confirmed: false, title, currentField: null, deferred: [], history: [] };

  /**
   * Önceki denemeden kalan sözleşme varsa yeniden kullanılır. Kimliğe
   * GÜVENİLMİYOR: uuid biçimi doğrulanıyor ve satır aktif workspace'in
   * içinde mi diye okunuyor — aksi hâlde gizli alan başka bir workspace'in
   * sözleşmesine tur yazdırmanın yolu olurdu. (runInterviewTurn ayrıca kendi
   * üyelik kapısını koşuyor; bu ilk elemedir, tek kat değil.)
   */
  const reuse = uuidSchema.safeParse(formData.get("contractId"));
  if (reuse.success) {
    const { data: existing } = await supabase
      .from("contracts")
      .select("id")
      .eq("id", reuse.data)
      .eq("workspace_id", workspace.id)
      .maybeSingle();
    if (existing) {
      const { data: interviewRow } = await supabase
        .from("contract_interviews")
        .select("revision, state")
        .eq("contract_id", existing.id)
        .maybeSingle();
      if (interviewRow) {
        if (guided && interviewRow.revision > 0) {
          redirect({ href: `/contracts/${existing.id}`, locale });
        }
        return startInterview({
          contractId: existing.id,
          firstMessage,
          locale,
          revision: interviewRow.revision,
        });
      }
      const { error: recoveryError } = await supabase.from("contract_interviews")
        .insert({ contract_id: existing.id, state: interviewState, revision: 0 });
      if (recoveryError) return { startError: "generic", contractId: existing.id };
      return startInterview({ contractId: existing.id, firstMessage, locale, revision: 0 });
    }
  }

  const { data, error } = await supabase
    .from("contracts")
    .insert({
      workspace_id: workspace.id,
      title: title.trim(),
      contract_type: null,
      created_by: userId,
      // Sözleşmenin doğuş yolunun KAYDI — 2026-09-20'den beri ne fiyat ne
      // yetki belirliyor (tek fiyat, AI her yolda açık). Oluşturmada yazılır ve
      // bir daha DEĞİŞMEZ (contracts_immutable_origin). Kolonun DB default'u da
      // 'ai' ama açıkça yazılıyor: default bir emniyet ağı, sözleşme değil.
      origin: "ai",
    })
    .select("id")
    .single();

  // Günlük sözleşme sınırı (20260926110000) bir iş kuralı reddi, hata değil:
  // log'a yazılmaz, kullanıcıya kendi mesajıyla döner.
  if (error?.message === "daily_contract_limit") {
    return { formError: "dailyContractLimit" };
  }
  if (error || !data) {
    // RLS contracts_insert politikası viewer rolünü zaten reddeder — bu dal
    // öncelikle beklenmeyen hatalar (ağ, kısıt ihlali) içindir.
    logAppError("contracts: createContractAction", error?.code, error?.message);
    return { formError: "generic" };
  }

  /**
   * Görüşme satırı — sözleşme ekranının hangi moda düşeceğini bu belirliyor
   * (sürüm yok + görüşme satırı var => görüşme).
   *
   * Başarısız olursa sözleşme satırı BIRAKILIYOR ve kullanıcı klasik sohbet
   * yoluna düşüyor: `createFromTemplateAction`ın "sürüm yazılamazsa boş
   * sözleşme satırı bilerek kalır" kararıyla aynı gerekçe — `workspace_activity`
   * zaten bir `contract_created` satırı yazdı ve silme yolu ayrıca tasarlanmalı.
   *
   * BOŞ state yazılıyor ve ilk mesaj hemen ardından bir TUR olarak işleniyor
   * (aşağıdaki `startInterview`). Doğrudan `facts`/`transcript` tohumlamak
   * yanlış olurdu: olguları çıkaran şey model, ve `mergeInterviewStep` cevabı
   * transkripte kendisi ekliyor.
   */
  const { error: interviewError } = await supabase
    .from("contract_interviews")
    .insert({ contract_id: data.id, state: interviewState, revision: 0 });
  if (interviewError) {
    // Görüşme satırı yazılamadıysa ilk tur da koşamaz (rota bu satırın
    // yokluğunda 404 veriyor). Sözleşme BIRAKILIYOR ve kullanıcı klasik
    // sohbet yoluna düşüyor — yukarıdaki gerekçenin aynısı.
    logAppError("contracts: interview row", interviewError.code, interviewError.message);
    return { startError: "generic", contractId: data.id };
  }

  return startInterview({ contractId: data.id, firstMessage, locale, revision: 0 });
}

/**
 * İlk turu koşturur ve sonucuna göre ya yönlendirir ya da paneli hatasıyla
 * yerinde bırakır. `redirect()` bir istisna fırlatıyor, o yüzden başarı dalı
 * hiç dönmüyor — dönüş tipi yalnızca başarısızlık için.
 */
async function startInterview({
  contractId,
  firstMessage,
  locale,
  revision,
}: {
  contractId: string;
  firstMessage: string;
  locale: AppLocale;
  revision: number;
}): Promise<ContractFormState> {
  const result = await runInterviewTurn({ contractId, answer: firstMessage, locale, revision });

  if (!result.ok) {
    // Boş sözleşme satırı BIRAKILIYOR; `contractId` panele geri veriliyor ki
    // tekrar deneme ikinci bir satır açmasın.
    return { startError: toStartError(result.error), contractId };
  }

  revalidatePath("/", "layout");
  redirect({ href: `/contracts/${contractId}`, locale });
}

function toStartError(error: string): DescribeStartError {
  if (error === "operation_limit_reached") return "limit";
  return "generic";
}

// archiveContractAction/restoreContractAction bir <form action={...}>'a
// DOĞRUDAN bağlanıyor (bkz. contracts-table.tsx, archive/page.tsx) — bu,
// dönüş tipini `void | Promise<void>` ile sınırlar (TS'in "void kabul eden
// fonksiyon tipi her şeyi kabul eder" istisnası Promise<T> için GEÇERLİ
// DEĞİL). Buradaki sertleştirme dönüş DEĞERİNDE değil: eskiden hiçbir
// kimlik/girdi kontrolü yoktu (yalnızca RLS'e güveniliyordu) ve DB hatası
// sessizce yutuluyordu (yalnızca console.error, revalidate her koşulda
// çalışıyordu). Şimdi geçersiz contractId RLS'e/DB'ye hiç gitmiyor.

export async function archiveContractAction(formData: FormData): Promise<void> {
  await verifySession();
  const parsed = uuidSchema.safeParse(formData.get("contractId"));
  if (!parsed.success) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("contracts")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", parsed.data);

  if (error) {
    logAppError("contracts: archiveContractAction", error.code, error.message);
  }
  revalidatePath("/", "layout");
}

export async function restoreContractAction(formData: FormData): Promise<void> {
  await verifySession();
  const parsed = uuidSchema.safeParse(formData.get("contractId"));
  if (!parsed.success) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("contracts")
    .update({ archived_at: null })
    .eq("id", parsed.data);

  if (error) {
    logAppError("contracts: restoreContractAction", error.code, error.message);
  }
  revalidatePath("/", "layout");
}

/* Boyut tavanı: bu sürüm /review (opus) ve /suggest prompt'una OLDUĞU GİBİ
   giriyor. Tavan yokken tek bir kayıt server-action gövde sınırına (1 MB)
   kadar büyüyebiliyor ve sözleşme başına çağrı kotası maliyeti
   sınırlamıyordu. En uzun hazır şablon bunun çok altında. */
const MAX_MANUAL_SECTIONS = 60;
const MAX_MANUAL_SECTION_BODY = 20000;
const MAX_MANUAL_TOTAL_CHARS = 150000;
const manualSectionsInputSchema = z
  .array(
    sectionToolInputSchema.extend({
      title: z.string().overwrite(stripNul).min(1),
      body: z.string().max(MAX_MANUAL_SECTION_BODY).overwrite(stripNul),
    }),
  )
  .min(1)
  .max(MAX_MANUAL_SECTIONS)
  .refine((sections) => sections.reduce((n, s) => n + s.title.length + s.body.length, 0) <= MAX_MANUAL_TOTAL_CHARS);

/**
 * FR-06 — elle düzenleme. İstemci TÜM bölüm dizisini (ekleme/silme/sıra
 * dahil) tek seferde gönderir, tek bir "manual" sürüm olarak kaydedilir.
 *
 * Güvenlik sertleştirmesi: artık `create_contract_version` RPC'sinden
 * geçer (bu, `contract_versions` INSERT grant'inin authenticated'tan
 * kaldırılmasının doğrudan sonucu — tek yazma yolu RPC). Elle düzenleme
 * sınırsızdır: RPC 'manual' kaynağını 'manual_edit' işlem koduna eşler ve o
 * işlemin sözleşme başına sınırı yoktur.
 */
export async function saveManualSectionsAction(
  contractId: string,
  sections: ContractSection[],
): Promise<{ error?: string; sections?: ContractSection[] }> {
  const parsedId = uuidSchema.safeParse(contractId);
  if (!parsedId.success) return { error: "invalid_input" };

  const parsedSections = manualSectionsInputSchema.safeParse(sections);
  if (!parsedSections.success) return { error: "invalid_input" };

  await verifySession();
  const supabase = await createClient();

  /* Rol kontrolü RPC'den ÖNCE de (savunma derinliği). RPC'nin kendi guard'ı
     üye olmayanı 20261009120000'e kadar NULL yüzünden geçiriyordu ve bu action
     yalnızca oturuma bakıyordu (güvenlik denetimi 2026-10-09). */
  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("workspace_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (contractError) {
    logAppError("contracts: saveManualSectionsAction", contractError.code, contractError.message);
    return { error: "generic" };
  }
  if (!contract) return { error: "not_found" };
  try {
    await requireWorkspaceRole(contract.workspace_id, ["admin", "editor"]);
  } catch (err) {
    // NEXT_REDIRECT gibi framework sinyalleri geçer — bkz. actions/sharing.ts.
    unstable_rethrow(err);
    return { error: "unauthorized" };
  }

  // İstemci TÜM bölüm dizisini (ekleme/silme/sıra dahil) tek seferde
  // gönderir — mevcut sürümle BİRLEŞTİRİLMEZ, olduğu gibi yeni sürüm olur.
  const merged: ContractSection[] = parsedSections.data.map((s) => ({ ...s, lastEditedBy: "user" as const }));

  if (!(await withdrawApproval(supabase, parsedId.data))) return { error: "generic" };

  const result = await dbRpc(
    "contracts:saveManualSectionsAction",
    () =>
      supabase.rpc("create_contract_version", {
        p_contract_id: parsedId.data,
        p_sections: merged,
        p_source: "manual",
        p_idempotency_key: crypto.randomUUID(),
      }),
    createContractVersionResultSchema,
  );

  if (!result.ok) {
    return { error: result.code };
  }

  revalidatePath(`/contracts/${parsedId.data}`);
  return { sections: merged };
}

/**
 * Öneriyi taslağa yazar — AI madde önerisi panelindeki "taslağa ekle".
 *
 * `saveManualSectionsAction`ın kardeşi, üç farkla:
 *   - İstemci TÜM bölüm dizisini göndermez, yalnızca kabul ettiği öneriyi.
 *     Güncel bölümler SUNUCUDA yeniden okunur; art arda iki öneri kabul
 *     edildiğinde ikincisinin birinciyi ezmesi böyle yapısal olarak engellenir.
 *   - Sürüm kaynağı `ai_edit` (elle düzenleme değil) — RPC bunu `ai_edit`
 *     işlem koduna eşler, maliyeti 0'dır.
 *   - `status` her zaman "draft", `lastEditedBy` her zaman "ai"; ikisi de
 *     istemciden GELMEZ. design.md §8: AI çıktısı otomatik "nihai" gösterilmez.
 *
 * `rationale` bilerek kabul edilmez: o bir açıklama, sözleşme metni değil.
 */
const suggestionInputSchema = z.object({
  sectionKey: z.string().min(1).max(80),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(8000),
  missing: z.array(z.string().max(200)).max(20),
});

export async function applySuggestionAction(
  contractId: string,
  suggestion: z.infer<typeof suggestionInputSchema>,
): Promise<{ error?: string; sections?: ContractSection[] }> {
  const parsedId = uuidSchema.safeParse(contractId);
  if (!parsedId.success) return { error: "invalid_input" };

  const parsedSuggestion = suggestionInputSchema.safeParse(suggestion);
  if (!parsedSuggestion.success) return { error: "invalid_input" };

  await verifySession();
  const supabase = await createClient();

  const { data: latestVersion, error: versionError } = await supabase
    .from("contract_versions")
    .select("sections")
    .eq("contract_id", parsedId.data)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (versionError) {
    logAppError("contracts: applySuggestionAction", versionError.code, versionError.message);
    return { error: "generic" };
  }

  const current = latestVersion ? (sectionsSchema.safeParse(latestVersion.sections).data ?? []) : [];
  if (current.length === 0) return { error: "not_found" };

  const { sectionKey, title, body, missing } = parsedSuggestion.data;
  const merged = upsertSections(
    current,
    [{ key: sectionKey, title, body, status: "draft", missing }],
    "ai",
  );

  if (!(await withdrawApproval(supabase, parsedId.data))) return { error: "generic" };

  const result = await dbRpc(
    "contracts:applySuggestionAction",
    () =>
      supabase.rpc("create_contract_version", {
        p_contract_id: parsedId.data,
        p_sections: merged,
        p_source: "ai_edit",
        p_idempotency_key: crypto.randomUUID(),
      }),
    createContractVersionResultSchema,
  );

  if (!result.ok) {
    return { error: result.code };
  }

  revalidatePath(`/contracts/${parsedId.data}`);
  return { sections: merged };
}

/**
 * Kullanıcı onayı — design.md §8: "AI çıktısı hiçbir zaman otomatik olarak
 * 'nihai' gösterilmemeli." Bu yüzden `ready` durumuna YALNIZCA bu açık
 * aksiyon geçirir, hiçbir AI tool çağrısı otomatik geçiremez.
 */
export async function approveContractAction(contractId: string): Promise<{ error?: string }> {
  await verifySession();
  const parsed = uuidSchema.safeParse(contractId);
  if (!parsed.success) return { error: "invalid_input" };

  const supabase = await createClient();
  const { data: approved, error } = await supabase
    .from("contracts")
    .update({ status: "ready" })
    .eq("id", parsed.data)
    // `ready` da kabul: çift tıklama ya da ikinci sekme hata almasın.
    .in("status", ["draft", "review", "ready"])
    .not("current_version_id", "is", null)
    .select("id");

  if (error) {
    logAppError("contracts: approveContractAction", error.code, error.message);
    return { error: "generic" };
  }
  // RLS yetkisiz güncellemeyi HATASIZ sıfır satıra indirir; bu bir başarı değildir.
  if (approved.length === 0) return { error: "not_found" };
  revalidatePath(`/contracts/${parsed.data}`);
  return {};
}
