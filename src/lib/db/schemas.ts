import { z } from "zod";

/**
 * DB SINIRINDA ikinci bir doğrulama katmanı — 2. sütun (SQL Injection
 * Önleme ve Girdi Doğrulama). `src/lib/validation.ts`'in YERİNE geçmez: o
 * dosya form/UX doğrulaması yapar ve i18n anahtarı döndürmek için Zod'u
 * bilinçli olarak reddetmiştir (bkz. validation.ts başlığı). Burası,
 * rota/action parametrelerinin DB'ye ulaşmadan önce geçtiği son kapı.
 */

export const uuidSchema = z.uuid();

/** src/actions/sharing.ts: randomBytes(24).toString("base64url") → 32 karakter. */
export const shareTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{22,128}$/);

export const idempotencyKeySchema = z.string().min(8).max(200);

/** RPC dönüş şekilleri — dbRpc'nin ikinci doğrulama katmanı. */
export const createContractVersionResultSchema = z
  .array(
    z.object({
      version_id: z.uuid(),
      version_no: z.number().int(),
    }),
  )
  .length(1);

/**
 * `contract_operation_quota` — SIFIR satır geçerli bir cevaptır ve
 * "bilinmeyen işlem" demektir; çağıran bunu reddetme olarak işler, o yüzden
 * `.max(1)` (get_shared_contract'takiyle aynı disiplin), `.length(1)` değil.
 */
export const contractOperationQuotaResultSchema = z
  .array(
    z.object({
      used: z.number().int(),
      quota: z.number().int().nullable(),
      allowed: z.boolean(),
    }),
  )
  .max(1);

/** `returns void` RPC'leri (record_contract_operation, mark_pdf_delivered) —
 *  PostgREST gövdesi boş, supabase-js `null` döndürür. */
export const voidRpcResultSchema = z.null().or(z.literal("")).or(z.undefined());

/** `replace_contract_findings` (20261010120000) — yazılan bulgu satırları. */
export const replaceContractFindingsResultSchema = z.array(
  z.object({
    id: z.number().int(),
    code: z.string(),
    severity: z.enum(["info", "warning", "error"]),
    section_key: z.string().nullable(),
    detail: z.string(),
  }),
);

/** `record_pdf_consent` — yeni onay satırının kimliği. */
export const recordPdfConsentResultSchema = z.uuid();

/** `create_rights_intent` / `create_subscription_intent` (20261015120000) — niyet satırının kimliği. */
export const intentResultSchema = z.uuid();

/** `spend_contract_right` (20261015120000) — tek satır: ödeme satırı + kalan hak. */
export const spendContractRightResultSchema = z
  .array(z.object({ payment_id: z.uuid(), remaining: z.number().int() }))
  .length(1);

/** `unlock_contract_with_subscription` (20261015120000) — ödeme satırının kimliği. */
export const unlockWithSubscriptionResultSchema = z.uuid();

/** `record_rights_purchase` (20261015120000, webhook) — tek satır. */
export const recordRightsPurchaseResultSchema = z
  .array(z.object({ newly_paid: z.boolean(), spent_contract_id: z.uuid().nullable() }))
  .length(1);

/** `record_subscription_state` (20261015120000, webhook) — tek satır. */
export const recordSubscriptionStateResultSchema = z
  .array(
    z.object({
      changed: z.boolean(),
      previous_status: z.string(),
      ended_early: z.boolean(),
      subscriber_id: z.uuid(),
    }),
  )
  .length(1);

/** `workspace_billing_state` (20261015120000) — tek satır; üye olmayana 0/false. */
export const workspaceBillingStateResultSchema = z
  .array(
    z.object({
      balance: z.number().int(),
      subscription_active: z.boolean(),
      subscription_status: z.string().nullable(),
      renews_at: z.string().nullable(),
      ends_at: z.string().nullable(),
    }),
  )
  .length(1);

export const sharedContractResultSchema = z
  .array(
    z.object({
      contract_id: z.uuid(),
      title: z.string(),
      status: z.enum(["draft", "review", "ready", "shared", "error"]),
      version_id: z.uuid().nullable(),
      sections: z.unknown(),
      storage_path: z.string().nullable(),
    }),
  )
  .max(1);

/**
 * `auth/confirm/route.ts`'teki açık yönlendirme açığının (B16) çözümü:
 * `next` her zaman TEK `/` ile başlayan, aynı origin'e kalan bir yol olmak
 * zorunda. `//evil.com/x` gibi protokol-göreli bir değer (`new URL(next,
 * base)` ile origin dışına çıkan) burada reddedilir — regex `/(?!\/)` ile
 * ikinci bir `/` ile başlamayı baştan engeller.
 */
export const authNextPathSchema = z
  .string()
  .regex(/^\/(?!\/)[A-Za-z0-9\-._~!$&'()*+,;=:@%/]*$/)
  .catch("/");
