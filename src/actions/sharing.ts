"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
// Locale'den bağımsız bir kontrol-akışı yardımcısı olduğu için `next/navigation`
// doğrudan kullanılıyor; @/i18n/navigation kuralı yalnızca Link/redirect/router
// için geçerli (bkz. CLAUDE.md i18n bölümü).
import { unstable_rethrow } from "next/navigation";

import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { verifySession, requireWorkspaceRole } from "@/lib/dal";
import { uuidSchema } from "@/lib/db/schemas";
import { logAppError } from "@/lib/dev/error-log";
import { isValidEmail } from "@/lib/validation";
import { EmailConfigError } from "@/lib/email/config";
import { sendEmail } from "@/lib/email/send";
import { buildShareEmail } from "@/lib/email/templates";

/**
 * design.md/plan C4 — paylaşım. Akış "bağlantıyı kopyala" temelli; 2026-09-26'dan
 * beri bağlantı Resend ile e-postayla da gönderilebiliyor (sendShareEmailAction).
 * Yalnızca onaylanmış ("ready") sürümler paylaşılabilir — design.md §8:
 * "AI çıktısı hiçbir zaman otomatik 'nihai' gösterilmemeli."
 *
 * Güvenlik sertleştirmesi: `verifySession()` zaten çağrılıyordu ama rol
 * kontrolü YOKTU — `contract_shares_insert` RLS politikası admin/editor
 * dışını reddediyordu, ama bu tek savunma hattıydı. `requireWorkspaceRole`
 * (dal.ts'te tanımlı ama hiç çağrılmıyordu) burada eklendi — hata artık
 * DB'ye gitmeden, daha net bir mesajla döner.
 */
export async function createShareAction(
  contractId: string,
): Promise<{ error?: string; token?: string }> {
  const parsedId = uuidSchema.safeParse(contractId);
  if (!parsedId.success) return { error: "invalid_input" };

  const { userId } = await verifySession();
  const supabase = await createClient();

  const { data: contract } = await supabase
    .from("contracts")
    .select("status, workspace_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (!contract || contract.status !== "ready") {
    return { error: "not_ready" };
  }

  try {
    await requireWorkspaceRole(contract.workspace_id, ["admin", "editor"]);
  } catch (err) {
    // requireWorkspaceRole -> verifySession() zinciri redirect() çağırabilir ve
    // onun NEXT_REDIRECT sinyali normal bir Error gibi görünür; çıplak bir
    // catch onu yutup yönlendirmeyi sessizce öldürür. Bugün erişilemez bir
    // durum (yukarıdaki verifySession() çağrısı try'ın dışında ve cache()'li),
    // ama o satır kalkarsa tuzak sessizce kurulur. unstable_rethrow framework
    // sinyallerini geçirir, yalnızca "yetersiz yetki" burada kalır.
    unstable_rethrow(err);
    return { error: "unauthorized" };
  }

  const token = randomBytes(24).toString("base64url");

  const { error } = await supabase
    .from("contract_shares")
    .insert({ contract_id: parsedId.data, token, created_by: userId });

  if (error) {
    logAppError("sharing: createShareAction", error.code, error.message);
    return { error: "generic" };
  }

  revalidatePath(`/contracts/${parsedId.data}`);
  return { token };
}

export async function revokeShareAction(
  shareId: string,
  contractId: string,
): Promise<{ error?: string }> {
  const parsedShareId = uuidSchema.safeParse(shareId);
  const parsedContractId = uuidSchema.safeParse(contractId);
  if (!parsedShareId.success || !parsedContractId.success) return { error: "invalid_input" };

  await verifySession();
  const supabase = await createClient();

  const { data: contract } = await supabase
    .from("contracts")
    .select("workspace_id")
    .eq("id", parsedContractId.data)
    .maybeSingle();
  if (!contract) return { error: "not_found" };

  try {
    await requireWorkspaceRole(contract.workspace_id, ["admin", "editor"]);
  } catch (err) {
    // Gerekçe için createShareAction'daki yorum.
    unstable_rethrow(err);
    return { error: "unauthorized" };
  }

  // Bağlantı BU sözleşmeye ait olmalı: rol yukarıda bu sözleşmenin
  // workspace'i için doğrulandı, başka bir sözleşmenin paylaşım kimliği
  // buradan iptal edilmesin.
  const { data: revoked, error } = await supabase
    .from("contract_shares")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", parsedShareId.data)
    .eq("contract_id", parsedContractId.data)
    .select("id");

  if (error) {
    logAppError("sharing: revokeShareAction", error.code, error.message);
    revalidatePath(`/contracts/${parsedContractId.data}`);
    return { error: "generic" };
  }
  if (!revoked?.length) return { error: "not_found" };
  revalidatePath(`/contracts/${parsedContractId.data}`);
  return {};
}

export type ShareEmailError = "invalid" | "quota" | "unavailable" | "unauthorized" | "not_found" | "generic";

const SHARE_NOTE_MAX = 500;

/**
 * Paylaşım bağlantısını e-postayla gönderir (2026-09-26, Resend).
 *
 * Kapılar `createShareAction` ile aynı: sözleşme okunabilir mi, durumu
 * `ready`/`shared` mi, rol admin/editor mi. Ek olarak bağlantının AKTİF olduğu
 * (iptal edilmemiş, bu sözleşmeye ait) DB'den okunuyor — istemcinin verdiği
 * token'a güvenilmiyor, yoksa başka bir sözleşmenin bağlantısı bu sözleşmenin
 * adıyla gönderilebilirdi.
 *
 * KOTA: kullanıcı başına 24 saatte 10 (`claim_email_send('share')`,
 * 20260926120000). Alıcıyı kullanıcı seçtiği için bu yol bir spam aracına
 * dönüşebilir; sınır DB'de, anahtar zorla auth.uid().
 *
 * `reply_to` gönderenin kendi adresi: alıcının yanıtı ona gitmeli, bize değil.
 */
export async function sendShareEmailAction(input: {
  contractId: string;
  token: string;
  to: string;
  note: string;
  locale: string;
}): Promise<{ ok?: true; error?: ShareEmailError }> {
  const parsedId = uuidSchema.safeParse(input.contractId);
  if (!parsedId.success || typeof input.token !== "string" || input.token.length === 0) {
    return { error: "generic" };
  }
  const to = input.to.trim();
  if (!isValidEmail(to)) return { error: "invalid" };
  const note = input.note.trim().slice(0, SHARE_NOTE_MAX);
  const locale = hasLocale(routing.locales, input.locale) ? input.locale : routing.defaultLocale;

  const { userId } = await verifySession();
  const supabase = await createClient();

  const { data: contract } = await supabase
    .from("contracts")
    .select("title, status, workspace_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (!contract || (contract.status !== "ready" && contract.status !== "shared")) {
    return { error: "not_found" };
  }

  try {
    await requireWorkspaceRole(contract.workspace_id, ["admin", "editor"]);
  } catch (err) {
    // Gerekçe için createShareAction'daki yorum.
    unstable_rethrow(err);
    return { error: "unauthorized" };
  }

  const { data: share } = await supabase
    .from("contract_shares")
    .select("id")
    .eq("contract_id", parsedId.data)
    .eq("token", input.token)
    .is("revoked_at", null)
    .maybeSingle();
  if (!share) return { error: "not_found" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email")
    .eq("id", userId)
    .maybeSingle();
  if (!profile?.email) return { error: "generic" };

  // Anahtar alıcının özeti: kullanıcı başına sınırın yanında alıcı başına ve
  // platform geneli tavan da RPC'de (20261010120000). Ham adres saklanmaz.
  const { data: allowed, error: quotaError } = await supabase.rpc("claim_email_send", {
    p_kind: "share",
    p_key: createHash("sha256").update(to.toLowerCase()).digest("hex"),
  });
  if (quotaError) {
    logAppError("sharing: claim_email_send", quotaError.code, quotaError.message);
    return { error: "generic" };
  }
  if (!allowed) return { error: "quota" };

  try {
    const email = await buildShareEmail({
      locale,
      senderName: profile.full_name?.trim() || profile.email,
      senderEmail: profile.email,
      contractTitle: contract.title,
      token: input.token,
      note: note.length > 0 ? note : null,
    });
    await sendEmail({ to, ...email, replyTo: profile.email });
    return { ok: true };
  } catch (error) {
    if (error instanceof EmailConfigError) return { error: "unavailable" };
    logAppError("sharing: sendShareEmailAction", error instanceof Error ? error.message : String(error));
    return { error: "generic" };
  }
}
