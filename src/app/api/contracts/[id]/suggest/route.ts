import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getLlmProvider } from "@/lib/ai/provider";
import { recordLlmUsage } from "@/lib/ai/usage";
import {
  MAX_SUGGESTIONS,
  SUGGEST_TOOL,
  buildFixSystemPrompt,
  buildFixUserMessage,
  buildSuggestSystemPrompt,
  suggestionsInputSchema,
  type FixFinding,
  type SuggestionInput,
} from "@/lib/ai/suggest-tool";
import { sectionsSchema } from "@/lib/contracts/schema";
import { routing } from "@/i18n/routing";
import {
  uuidSchema,
  contractOperationQuotaResultSchema,
} from "@/lib/db/schemas";
import { DbError } from "@/lib/db/errors";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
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
  /** "AI ile onar": tek bir tutarlılık bulgusu (`contract_findings.id`). */
  findingId: z.number().int().positive().optional(),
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
 *   - Öneriler kalıcılaşmıyor; sayaç satırı çağrıdan önce ayrılıyor.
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

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("id, workspace_id, contract_type")
    .eq("id", contractId)
    .maybeSingle();
  if (contractError) throw new DbError("contracts/suggest: contract read", contractError);
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) throw new DbError("contracts/suggest: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  const { data: latestVersion, error: versionError } = await supabase
    .from("contract_versions")
    .select("id, sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (versionError) throw new DbError("contracts/suggest: version read", versionError);

  const sections = latestVersion ? (sectionsSchema.safeParse(latestVersion.sections).data ?? []) : [];
  if (!latestVersion || sections.length === 0) {
    return Response.json({ error: "no_draft" }, { status: 400 });
  }

  /* "AI ile onar": bulgu satırı SUNUCUDAN okunur (istemcinin metni prompta
     girmez) ve en son sürüme ait olmalı — taslak kontrolden sonra
     değiştiyse bulgu bayattır, önce kontrol yeniden çalıştırılır. Kotadan
     ÖNCE: reddedilen istek sayaçtan düşmez. */
  let fixFinding: FixFinding | null = null;
  const findingId = parsedBody.data.findingId;
  if (findingId !== undefined) {
    const { data: finding, error: findingError } = await supabase
      .from("contract_findings")
      .select("code, section_key, detail, version_id")
      .eq("id", findingId)
      .eq("contract_id", contractId)
      .maybeSingle();
    if (findingError) throw new DbError("contracts/suggest: finding read", findingError);
    if (!finding) {
      return Response.json({ error: "not_found" }, { status: 404 });
    }
    if (finding.version_id !== latestVersion.id) {
      return Response.json({ error: "stale_findings" }, { status: 409 });
    }
    if (!finding.section_key || !sections.some((s) => s.key === finding.section_key)) {
      return Response.json({ error: "invalid_input" }, { status: 400 });
    }
    fixFinding = { code: finding.code, sectionKey: finding.section_key, detail: finding.detail };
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

  /* Sözleşme başına çalıştırma sınırı — gerekçe için bkz. review/route.ts.
     Atomik ayırma: sayaç satırı burada, sağlayıcı çağrısından ÖNCE yazılır. */
  const quotaResult = await dbRpc(
    "contracts/suggest:reserve",
    () =>
      supabase.rpc("reserve_contract_operation", {
        p_contract_id: contractId,
        p_operation: "ai_suggest",
        p_idempotency_key: crypto.randomUUID(),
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

  /* Ödeme kapısı YOK: bu işlem ücretsiz. Sağlayıcı harcamasının tek sınırı
     yukarıdaki sözleşme başına kota (operation_limits.per_contract_limit). */

  let suggestions: SuggestionInput[] = [];
  try {
    const result = await getLlmProvider("suggest").createMessage({
      system: [
        {
          text: fixFinding
            ? buildFixSystemPrompt(contract.contract_type, fixFinding)
            : buildSuggestSystemPrompt(contract.contract_type, standardSectionKeys),
        },
      ],
      tools: [SUGGEST_TOOL],
      // Aracın çağrılma garantisi sistem promptundan geliyor ("HER ZAMAN
      // propose_suggestions çağır", bkz. buildSuggestSystemPrompt) + aşağıdaki
      // toolCalls[0] kontrolünden.
      maxTokens: 16000,
      messages: [
        {
          role: "user",
          content: fixFinding
            ? buildFixUserMessage(fixFinding, JSON.stringify(sections, null, 2))
            : `Sözleşme bölümleri (JSON):\n${JSON.stringify(sections, null, 2)}`,
        },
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
    // Onarma tek bölüme yazar: model başka bir şey dönse bile yalnızca o
    // bölümün revizyonu geçer.
    const fixKey = fixFinding?.sectionKey;
    suggestions = fixKey
      ? parsed.data.suggestions
          .filter((s) => s.kind === "revise_clause" && s.sectionKey === fixKey)
          .slice(0, 1)
      : parsed.data.suggestions.slice(0, MAX_SUGGESTIONS);
  } catch (error) {
    logAppError("contracts/suggest", error);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  return Response.json({ suggestions });
});
