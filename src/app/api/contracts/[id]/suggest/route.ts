import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import {
  MAX_SUGGESTIONS,
  SUGGEST_TOOL,
  buildSuggestSystemPrompt,
  suggestionsInputSchema,
  type SuggestionInput,
} from "@/lib/ai/suggest-tool";
import { sectionsSchema } from "@/lib/contracts/schema";
import { routing } from "@/i18n/routing";
import {
  uuidSchema,
  consumeCreditsResultSchema,
  contractOperationQuotaResultSchema,
} from "@/lib/db/schemas";
import { aiEnabledFor, toContractOrigin } from "@/lib/credits/operations";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
import { logAppError } from "@/lib/dev/error-log";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: madde önerisi tek bir sonnet çağrısı, maxTokens 16000.
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;


const suggestRequestSchema = z.object({
  locale: z.enum(routing.locales).default(routing.defaultLocale),
});

/**
 * POST /api/contracts/[id]/suggest — AI madde önerisi.
 *
 * `/review` ile aynı iskelet (tek çağrı, tek zorlanmış araç, akış yok), üç
 * farkla:
 *   - Sözleşmenin türüne karşılık gelen `contract_types.section_keys` okunup
 *     prompta veriliyor. Şablondan doğan bir sözleşmede bu liste şablonun
 *     madde anahtarlarıyla birebir aynıdır, yani model paralel bir
 *     isimlendirme icat etmez (bkz. 20260912100000_template_contract_types).
 *   - İstek gövdesi locale taşır: öneri metni BELGEYE girecek, sözleşmenin
 *     dilinde olmak zorunda.
 *   - Kredi düşümünden sonra başarısız olabilecek bir yazma adımı YOK
 *     (öneriler kalıcılaşmıyor), bu yüzden `refund_credits` dalı da yok.
 *
 * Öneriyi taslağa yazan yol burası değil: kullanıcı kartta "ekle" dediğinde
 * `applySuggestionAction` (src/actions/contracts.ts) çalışır.
 */
export const POST = withApiErrors("contracts/suggest", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/suggest">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const contractId = parsedId.data;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }
  const parsedBody = suggestRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const { locale } = parsedBody.data;

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type, origin")
    .eq("id", contractId)
    .maybeSingle();
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  /**
   * ŞABLON KATMANI AI KAPSAMAZ (fiyat kararı 2026-09-15). Şablondan doğan
   * sözleşmenin PDF'i 3 kredi, AI ile üretilenin 10 — aradaki farkın karşılığı
   * tam olarak bu kapı.
   *
   * 403, 402 değil: para sorunu yok, kredi yüklemek bu kapıyı açmaz. 429 de
   * değil: kota dolmadı, durum kalıcı (contracts.origin DEĞİŞMEZ), yani tekrar
   * denemek hiçbir zaman işe yaramaz. İstemcide düğmeler zaten render
   * edilmiyor; bu kapı eski bir sekme ya da doğrudan istek içindir.
   *
   * İkinci kat DB'de: create_contract_version şablon origin'de 'manual'
   * dışındaki her kaynağı reddediyor (20260915110000).
   */
  if (!aiEnabledFor(toContractOrigin(contract.origin))) {
    return Response.json({ error: "ai_not_available" }, { status: 403 });
  }

  const { data: latestVersion } = await supabase
    .from("contract_versions")
    .select("id, sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sections = latestVersion ? (sectionsSchema.safeParse(latestVersion.sections).data ?? []) : [];
  if (!latestVersion || sections.length === 0) {
    return Response.json({ error: "no_draft" }, { status: 400 });
  }

  // `section_keys`in ilk uygulama tüketicisi. Kolon zaten "AI'a önerilen bölüm
  // iskeleti ve sistem promptuna girdi" gerekçesiyle doldurulmuştu; tür null
  // ise (sıfırdan açılıp henüz tür önerilmemiş sözleşme) liste boş kalır ve
  // prompt anahtarları modele bırakır.
  let standardSectionKeys: string[] = [];
  if (contract.contract_type) {
    const { data: contractType } = await supabase
      .from("contract_types")
      .select("section_keys")
      .eq("code", contract.contract_type)
      .maybeSingle();
    standardSectionKeys = contractType?.section_keys ?? [];
  }

  // Öneri üretimi 0 kredi (ücret PDF'te düşüyor), o yüzden kapı PDF'in
  // işlemini sorar — turn/review rotalarındakiyle aynı gerekçe: sıfır bakiyeli
  // bir hesabın sınırsız LLM token'ı yakmasını engellemek. Kapı "çıktının
  // parası ödenebilecek mi" diye sorar, bu işlemin maliyetini değil. Origin
  // kapısından sonra işlem sabit `pdf_generate_ai` (10 kredi).
  /* Sözleşme başına çalıştırma sınırı — gerekçe için bkz. review/route.ts. */
  const quotaResult = await dbRpc(
    "contracts/suggest:quota",
    () =>
      supabase.rpc("contract_operation_quota", {
        p_contract_id: contractId,
        p_operation: "ai_suggest",
      }),
    contractOperationQuotaResultSchema,
  );
  if (!quotaResult.ok) return dbResultToResponse(quotaResult);
  const quota = quotaResult.data[0];
  if (!quota?.allowed) {
    return Response.json(
      { error: "operation_limit_reached", used: quota?.used ?? 0, quota: quota?.quota ?? 0 },
      { status: 429 },
    );
  }

  /* Platform yöneticisi ücret ödemediği için bu ön kapı ona kapanmaz
     (bkz. lib/credits/billing-exempt.ts). Kapının sorusu "kullanıcı PDF'in
     bedelini ödeyebilecek mi" — muaf kullanıcı için cevabı her zaman evet. */
  if (!(await isBillingExempt())) {
    const affordResult = await dbRpc(
      "contracts/suggest:can_afford",
      () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: "pdf_generate_ai" }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbResultToResponse(affordResult);
    if (!affordResult.data) {
      return Response.json({ error: "insufficient_credits" }, { status: 402 });
    }
  }

  let suggestions: SuggestionInput[] = [];
  try {
    const result = await getLlmProvider("suggest").createMessage({
      system: [{ text: buildSuggestSystemPrompt(locale, contract.contract_type, standardSectionKeys) }],
      tools: [SUGGEST_TOOL],
      // Aracın çağrılma garantisi sistem promptundan geliyor ("HER ZAMAN
      // propose_suggestions çağır", bkz. buildSuggestSystemPrompt) + aşağıdaki
      // toolCalls[0] kontrolünden.
      maxTokens: 16000,
      messages: [
        { role: "user", content: `Sözleşme bölümleri (JSON):\n${JSON.stringify(sections, null, 2)}` },
      ],
    });

    await recordLlmUsage(result.usage, {
      workspaceId: contract.workspace_id,
      contractId,
      operation: "suggest",
    });

    const toolCall = result.toolCalls[0];
    if (!toolCall) {
      return Response.json({ error: "generic" }, { status: 500 });
    }
    const parsed = suggestionsInputSchema.safeParse(toolCall.input);
    if (!parsed.success) {
      return Response.json({ error: "generic" }, { status: 500 });
    }
    // Sınır burada uygulanır: şemaya `maxItems` yazılamıyor (OpenAI strict
    // alt kümesi reddediyor), araç açıklamasındaki "en fazla 5" bağlayıcı değil.
    suggestions = parsed.data.suggestions.slice(0, MAX_SUGGESTIONS);
  } catch (error) {
    logAppError("contracts/suggest", error);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // LLM BAŞARILI oldu — 0 maliyetli de olsa denetim izi için defter satırı
  // yazılır (CLAUDE.md "Billing model"). Bundan sonra başarısız olabilecek
  // bir kalıcılaştırma adımı yok, o yüzden telafi (refund) dalı da yok.
  const consumeResult = await dbRpc(
    "contracts/suggest:consume_credits",
    () =>
      supabase.rpc("consume_credits", {
        p_workspace_id: contract.workspace_id,
        p_operation: "ai_suggest",
        p_contract_id: contractId,
        p_idempotency_key: crypto.randomUUID(),
      }),
    consumeCreditsResultSchema,
  );
  if (!consumeResult.ok) return dbResultToResponse(consumeResult);

  return Response.json({ suggestions });
});
