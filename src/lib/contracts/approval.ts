import "server-only";

import { logAppError } from "@/lib/dev/error-log";
import type { createClient } from "@/lib/supabase/server";

/**
 * Metin değişecekse onay düşer (sahip kararı 2026-12-31): `ready` yalnızca
 * kullanıcının GÖRDÜĞÜ metnin onayıdır. Yeni sürüm yazılmadan ÖNCE çağrılır;
 * sürüm yazımı sonradan düşerse kullanıcı yalnızca yeniden onaylar. Ters sıra,
 * onaylanmamış metni bir an "onaylı" bırakırdı.
 *
 * `false` → durum yazılamadı, çağıran sürümü YAZMAMALI.
 */
export async function withdrawApproval(
  supabase: Awaited<ReturnType<typeof createClient>>,
  contractId: string,
): Promise<boolean> {
  const { error } = await supabase
    .from("contracts")
    .update({ status: "draft" })
    .eq("id", contractId)
    .in("status", ["ready", "shared"]);
  if (error) logAppError("contracts: withdrawApproval", error.code, error.message);
  return !error;
}
