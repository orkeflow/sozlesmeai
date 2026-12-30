import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/db/schemas";
import { DbError } from "@/lib/db/errors";
import { withApiErrors } from "@/lib/db/safe";
import { interviewStateSchema } from "@/lib/contracts/interview";
import { applyGuidedOperation, guidedOperationSchema } from "@/lib/contracts/interview/guided";
import { runInterviewTurn } from "@/lib/ai/interview-turn";
import { routing } from "@/i18n/routing";

const requestSchema = z.object({ revision: z.number().int().min(0), operation: guidedOperationSchema,
  locale: z.enum(routing.locales).default(routing.defaultLocale) });
export const maxDuration = 60;

export const POST = withApiErrors("contracts/guided", async (request: Request, ctx: RouteContext<"/api/contracts/[id]/guided">) => {
  const id = uuidSchema.safeParse((await ctx.params).id);
  const body = requestSchema.safeParse(await request.json().catch(() => null));
  if (!id.success || !body.success) return Response.json({ error: "invalid_input" }, { status: 400 });
  const { revision, operation, locale } = body.data;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { data: contract, error: contractError } = await supabase.from("contracts").select("workspace_id").eq("id", id.data).maybeSingle();
  if (contractError) throw new DbError("contracts/guided: contract read", contractError);
  if (!contract) return Response.json({ error: "not_found" }, { status: 404 });
  const { data: membership, error: membershipError } = await supabase.from("workspace_members").select("role")
    .eq("workspace_id", contract.workspace_id).eq("user_id", userId).maybeSingle();
  if (membershipError) throw new DbError("contracts/guided: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) return Response.json({ error: "unauthorized" }, { status: 403 });
  const { data: row, error: rowError } = await supabase.from("contract_interviews").select("state, revision").eq("contract_id", id.data).maybeSingle();
  if (rowError) throw new DbError("contracts/guided: interview read", rowError);
  if (!row) return Response.json({ error: "not_found" }, { status: 404 });
  if (row.revision !== revision) return Response.json({ error: "stale_state" }, { status: 409 });
  const parsed = interviewStateSchema.safeParse(row.state);
  if (!parsed.success || !parsed.data.guided) return Response.json({ error: "state_unreadable" }, { status: 409 });
  if (parsed.data.status === "draft_ready") return Response.json({ error: "invalid_input" }, { status: 400 });
  if ((parsed.data.guided.draftLockUntil ?? 0) > Date.now()) return Response.json({ error: "stale_state" }, { status: 409 });
  // Structured edits share the draft's lock: never change facts while a saved draft exists.
  // Checked on versions directly: draft_generate now counts attempts (limit 3), not saved drafts.
  const { count: versionCount, error: versionError } = await supabase.from("contract_versions")
    .select("id", { count: "exact", head: true }).eq("contract_id", id.data);
  if (versionError) return Response.json({ error: "generic" }, { status: 500 });
  if ((versionCount ?? 0) > 0) return Response.json({ error: "invalid_input" }, { status: 409 });
  if (operation.action === "purpose") {
    const result = await runInterviewTurn({ contractId: id.data, answer: operation.answer, revision, locale, resetPurpose: true });
    return result.ok ? Response.json({ state: result.data.state, revision: result.data.revision })
      : Response.json({ error: result.error, ...result.extra }, { status: result.status });
  }
  let next;
  try { next = applyGuidedOperation(parsed.data, operation); }
  catch { return Response.json({ error: "invalid_input" }, { status: 400 }); }
  const { data: updated, error } = await supabase.from("contract_interviews").update({ state: next, revision: revision + 1 })
    .eq("contract_id", id.data).eq("revision", revision).select("revision").maybeSingle();
  if (error) return Response.json({ error: "generic" }, { status: 500 });
  if (!updated) return Response.json({ error: "stale_state" }, { status: 409 });
  if (operation.action === "title") {
    const { error: titleError } = await supabase.from("contracts").update({ title: next.guided!.title }).eq("id", id.data);
    if (titleError) return Response.json({ error: "generic" }, { status: 500 });
  }
  return Response.json({ state: next, revision: updated.revision });
});
