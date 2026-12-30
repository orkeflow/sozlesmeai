import { hasLocale } from "next-intl";

import { routing, type AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { isFormRequirement, type FormRequirement } from "@/lib/contracts/form-requirement";
import { renderContractPdf } from "@/lib/pdf/render";
import { PdfRenderError } from "@/lib/pdf/provider";
import { sectionsSchema } from "@/lib/contracts/schema";
import {
  unlockWithSubscriptionResultSchema,
  uuidSchema,
  voidRpcResultSchema,
  workspaceBillingStateResultSchema,
} from "@/lib/db/schemas";
import { isBillingExempt } from "@/lib/billing/billing-exempt";
import { DbError } from "@/lib/db/errors";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";
import { lemonSqueezySubscriptionConfigured } from "@/lib/payments/lemonsqueezy/config";

export const dynamic = "force-dynamic";
/**
 * Vercel fonksiyon süresi. Varsayılan sınır bu iş için yetersiz: Chromium'un soğuk başlangıcı tek başına birkaç saniye, üstüne render
 * (30 sn tavan), Storage yüklemesi ve 6-7 Supabase gidiş-gelişi biniyor.
 * `maxDuration` ayarlanmazsa istek sağlayıcı cevap vermeden kesilir ve
 * kullanıcı sebebi anlaşılmayan bir hata görür.
 *
 * Vercel dışı bir ortamda (VPS/Docker) bu satırın hiçbir etkisi yoktur.
 */
export const maxDuration = 60;


const SIGNED_URL_TTL_SECONDS = 300;

/**
 * İmzalı URL'e verilecek dosya adı.
 *
 * İki iş yapar. (1) Supabase'e `download` seçeneği geçildiğinde yanıta
 * `Content-Disposition: attachment` ekleniyor — onsuz tarayıcı PDF'i gömülü
 * görüntüleyicide AÇIYOR, yani "İndir" butonu indirmiyor önizliyor.
 * (2) Depodaki yol sürüme göre `v3.pdf` diye adlandırılmış durumda (tetikleyici
 * öyle üretiyor, değişmiyor); kullanıcının diskine düşen ad ise sözleşmenin
 * kendi adı olmalı.
 *
 * ASCII'ye indirgeniyor, çünkü dosya adı bir HTTP başlığında taşınıyor ve
 * `Content-Disposition`ın düz `filename=` biçimi latin-1 dışına çıkamaz —
 * "Kira Sözleşmesi" burada "kira-sozlesmesi" olur. Başlık tamamen ASCII dışı
 * ise (ör. yalnızca noktalama) geriye `sozlesme` kalır.
 */
const TR_ASCII: Record<string, string> = {
  ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u",
  Ç: "c", Ğ: "g", İ: "i", Ö: "o", Ş: "s", Ü: "u",
};

function pdfFileName(title: string, versionNo: number): string {
  const slug = title
    .replace(/[çğıöşüÇĞİÖŞÜ]/g, (ch) => TR_ASCII[ch] ?? ch)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "sozlesme"}-v${versionNo}.pdf`;
}

/**
 * POST /api/contracts/[id]/pdf — FR-08. Plan C2: yalnız `ready` durumundaki
 * ("onaylanmış") sürümlerden üretilir; dosya adı sürüme bağlıdır
 * ({workspace_id}/{contract_id}/v{n}.pdf).
 *
 * Güvenlik sertleştirmesi: `storage_path` artık İSTEMCİDEN gönderilmiyor —
 * `contract_documents_normalize_path` tetikleyicisi contract_id + version_no
 * üzerinden sunucuda yeniden hesaplıyor (B1 — çapraz-kiracı dosya sızıntısı
 * zincirinin kökü kapatıldı).
 *
 * ÖDEME: bir sözleşmenin İLK PDF'i bir sözleşme hakkı ya da etkin bir Aylık
 * Sınırsız abonelik ister (2026-10-14). Bu rota para almaz; sözleşmenin
 * ödenmiş (iade edilmemiş) bir `contract_payments` satırı var mı diye bakar.
 * Yoksa ve abonelik etkinse satırı `unlock_contract_with_subscription` yazar
 * (hak düşmez); değilse 402 `{ balance, subscriptionAvailable }` — ekran hak
 * harcama onayını ya da /billing bağlantısını açar. Satırı olan
 * sözleşmelerin ve muaf hesapların PDF'i çalışır. Satır `refunded` olursa
 * kapı yeniden kapanır.
 *
 * DİL (2026-09-14): belge, kullanıcının o an okuduğu arayüzün dilinde
 * basılır. Bu rota `[locale]` segmentinin DIŞINDA ve src/proxy.ts `/api`'yi
 * hariç tuttuğu için `getLocale()` burada sessizce varsayılana düşer; değer
 * istemciden gelir ve `hasLocale` ile doğrulanır.
 * `profiles.locale` BİLEREK kullanılmadı: kayıt sırasında seçilip bir
 * daha dönülmeyen bir tercih, ekrandaki ön izlemeyle PDF'i ayrıştırırdı ve
 * ortak belge modelinin var oluş sebebi tam olarak bunu engellemek.
 */
export const POST = withApiErrors("contracts/pdf", async function POST(
  request: Request,
  ctx: RouteContext<"/api/contracts/[id]/pdf">,
) {
  const { id: rawContractId } = await ctx.params;
  const parsedId = uuidSchema.safeParse(rawContractId);
  if (!parsedId.success) {
    return Response.json({ error: "invalid_input" }, { status: 400 });
  }
  const contractId = parsedId.data;

  let locale: AppLocale = routing.defaultLocale;
  try {
    const body: unknown = await request.json();
    const requested = (body as { locale?: unknown } | null)?.locale;
    if (typeof requested === "string" && hasLocale(routing.locales, requested)) {
      locale = requested;
    }
  } catch {
    // Gövdesiz istek geçerli: varsayılan dile düşülür.
  }

  const supabase = await createClient();

  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub as string | undefined;
  if (!userId) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { data: contract, error: contractError } = await supabase
    .from("contracts")
    .select("id, title, status, workspace_id, contract_type")
    .eq("id", contractId)
    .maybeSingle();
  if (contractError) throw new DbError("contracts/pdf: contract read", contractError);
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (contract.status !== "ready") {
    return Response.json({ error: "not_ready" }, { status: 400 });
  }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", contract.workspace_id)
    .eq("user_id", userId)
    .maybeSingle();
  if (membershipError) throw new DbError("contracts/pdf: membership read", membershipError);
  if (!membership || !["admin", "editor"].includes(membership.role)) {
    return Response.json({ error: "unauthorized" }, { status: 403 });
  }

  const { data: latestVersion, error: versionError } = await supabase
    .from("contract_versions")
    .select("id, version_no, sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (versionError) throw new DbError("contracts/pdf: version read", versionError);

  const sections = latestVersion ? (sectionsSchema.safeParse(latestVersion.sections).data ?? []) : [];
  if (!latestVersion || sections.length === 0) {
    return Response.json({ error: "no_draft" }, { status: 400 });
  }

  /* Platform yöneticisi ücret ödemez (bkz. lib/billing/billing-exempt.ts):
     kapı sorulmaz, ödeme penceresi hiç açılmaz. */
  const billingExempt = await isBillingExempt();
  if (!billingExempt) {
    /* contract_payments_select RLS'i satırları üyenin workspace'lerine
       kapsıyor; sözleşmeye erişimi olan herkes ödemesini de görür. */
    const { data: payment, error: paymentError } = await supabase
      .from("contract_payments")
      .select("id")
      .eq("contract_id", contractId)
      .eq("status", "paid")
      .limit(1)
      .maybeSingle();
    if (paymentError) {
      logAppError("contracts/pdf: payment read", paymentError.message);
      return Response.json({ error: "generic" }, { status: 500 });
    }
    if (!payment) {
      /* Ödenmemiş sözleşme (2026-10-14): etkin Aylık Sınırsız abonelik varsa
         sözleşme hak düşmeden açılır — onay abonelik checkout'unda alındı.
         Yoksa 402 ve ekran, kalan hak varsa harcama onayını, yoksa satın
         alma seçeneklerini açar. Durum OKUNAMAZSA 5xx: kapı yine kapalı, ama
         hakkı ya da aboneliği olan kullanıcıya "hakkın yok" denmez. */
      const state = await dbRpc(
        "contracts/pdf:workspace_billing_state",
        () => supabase.rpc("workspace_billing_state", { p_workspace_id: contract.workspace_id }),
        workspaceBillingStateResultSchema,
      );
      if (!state.ok) return dbResultToResponse(state);
      const billing = state.data[0];
      if (!billing?.subscription_active) {
        return Response.json(
          {
            error: "payment_required",
            balance: billing?.balance ?? 0,
            subscriptionAvailable: lemonSqueezySubscriptionConfigured(),
          },
          { status: 402 },
        );
      }
      const unlocked = await dbRpc(
        "contracts/pdf:unlock_contract_with_subscription",
        () => supabase.rpc("unlock_contract_with_subscription", { p_contract_id: contractId }),
        unlockWithSubscriptionResultSchema,
      );
      if (!unlocked.ok) return dbResultToResponse(unlocked);
    }
  }

  // Şekil şartı: belgeye basılan not ekrandaki ön izlemedekiyle aynı olsun
  // diye burada da okunuyor. Tür null ise (sıfırdan açılıp henüz
  // sınıflandırılmamış sözleşme) sorgu atlanır ve not basılmaz.
  let formRequirement: FormRequirement | null = null;
  if (contract.contract_type) {
    const { data: typeRow } = await supabase
      .from("contract_types")
      .select("form_requirement")
      .eq("code", contract.contract_type)
      .maybeSingle();
    if (typeRow && isFormRequirement(typeRow.form_requirement)) {
      formRequirement = typeRow.form_requirement;
    }
  }

  let buffer: Buffer;
  try {
    buffer = await renderContractPdf({
      title: contract.title,
      versionNo: latestVersion.version_no,
      generatedAt: new Date(),
      sections,
      locale,
      formRequirement,
    });
  } catch (error) {
    logAppError("contracts/pdf: render", error);
    // `busy` (havuz dolu) ve `launch` (Chromium açılmıyor) KAPASİTE ya da
    // KURULUM boşluğudur, kod hatası değil — bu yüzden 503. Ödenmiş bir
    // sözleşmede kullanıcı hiçbir şey kaybetmeden tekrar deneyebilir.
    const kind = error instanceof PdfRenderError ? error.kind : null;
    if (kind === "busy" || kind === "launch") {
      return Response.json({ error: "unavailable" }, { status: 503 });
    }
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // storage_path İSTEMCİDEN gelmiyor — tetikleyici contract_id + version_no
  // üzerinden sunucuda üretiyor (contract_documents_normalize_path, B1).
  // Upload yolu yalnızca o üretimin AYNISI olmak zorunda; burada iskeleti
  // yalnızca upload HEDEFİ için tekrar hesaplıyoruz, DB satırı için değil.
  const storagePath = `${contract.workspace_id}/${contractId}/v${latestVersion.version_no}.pdf`;

  const { error: uploadError } = await supabase.storage
    .from("contracts")
    .upload(storagePath, buffer, { contentType: "application/pdf", upsert: true });
  if (uploadError) {
    logAppError("contracts/pdf: upload", uploadError.message);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("contracts")
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS, {
      download: pdfFileName(contract.title, latestVersion.version_no),
    });
  if (signError || !signed) {
    logAppError("contracts/pdf: signed url", signError?.message);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  const { error: docError } = await supabase.from("contract_documents").upsert(
    {
      contract_id: contractId,
      version_id: latestVersion.id,
      // storage_path YİNE DE bir değer istiyor (kolon NOT NULL) — tetikleyici
      // BEFORE INSERT/UPDATE'te bunu üzerine yazıyor, burada gönderilen değer
      // asla DB'ye ulaşmıyor. Aynı iskelet olsun diye yine de doğru hesaplanmış
      // hali gönderiliyor (okunabilirlik; güvenlik burada YOK, tetikleyicide).
      storage_path: storagePath,
      created_by: userId,
    },
    { onConflict: "version_id" },
  );
  if (docError) {
    logAppError("contracts/pdf: document row", docError.message);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  /* İlk teslim anı — iade politikasındaki "PDF hiç indirilmediyse" koşulunun
     kanıtı. Yalnızca bir kez yazılır (RPC `first_delivered_at is null` iken
     günceller). Muaf hesapta ödeme satırı yok, çağrı da yok. Yazılamazsa PDF
     yine teslim edilir: kayıt kullanıcının aleyhine bir kapı olmamalı. */
  if (!billingExempt) {
    const delivered = await dbRpc(
      "contracts/pdf:mark_pdf_delivered",
      () => supabase.rpc("mark_pdf_delivered", { p_contract_id: contractId }),
      voidRpcResultSchema,
    );
    if (!delivered.ok) {
      logAppError("contracts/pdf: mark_pdf_delivered", `${delivered.code} (${delivered.reference})`);
    }
  }

  return Response.json({ url: signed.signedUrl, path: storagePath });
});
