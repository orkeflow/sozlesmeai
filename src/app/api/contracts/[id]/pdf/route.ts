import { hasLocale } from "next-intl";
import { z } from "zod";

import { routing, type AppLocale } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { isFormRequirement, type FormRequirement } from "@/lib/contracts/form-requirement";
import { renderContractPdf } from "@/lib/pdf/render";
import { PdfRenderError } from "@/lib/pdf/provider";
import { sectionsSchema } from "@/lib/contracts/schema";
import { uuidSchema, consumeCreditsResultSchema } from "@/lib/db/schemas";
import { PDF_OPERATION } from "@/lib/credits/operations";
import { isBillingExempt } from "@/lib/credits/billing-exempt";
import { dbRpc, dbResultToResponse, withApiErrors } from "@/lib/db/safe";
import { logAppError } from "@/lib/dev/error-log";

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
 * zincirinin kökü kapatıldı). Kredi, render+upload BAŞARILI olduktan SONRA
 * düşülür (B6 — render/upload patlarsa kredi hiç yanmaz); idempotency
 * anahtarı çift harcamayı önler (B5).
 *
 * DİL (2026-09-14): belge, kullanıcının o an okuduğu arayüzün dilinde
 * basılır. Bu rota `[locale]` segmentinin DIŞINDA ve src/proxy.ts `/api`'yi
 * hariç tuttuğu için `getLocale()` burada sessizce varsayılana düşer; değer
 * istemciden gelir ve `hasLocale` ile doğrulanır — credits/checkout ile aynı
 * desen. `profiles.locale` BİLEREK kullanılmadı: kayıt sırasında seçilip bir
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

  const { data: contract } = await supabase
    .from("contracts")
    .select("id, title, status, workspace_id, contract_type")
    .eq("id", contractId)
    .maybeSingle();
  if (!contract) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (contract.status !== "ready") {
    return Response.json({ error: "not_ready" }, { status: 400 });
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

  const { data: latestVersion } = await supabase
    .from("contract_versions")
    .select("id, version_no, sections")
    .eq("contract_id", contractId)
    .order("version_no", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sections = latestVersion ? (sectionsSchema.safeParse(latestVersion.sections).data ?? []) : [];
  if (!latestVersion || sections.length === 0) {
    return Response.json({ error: "no_draft" }, { status: 400 });
  }

  /* Platform yöneticisi ücret ödemez (bkz. lib/credits/billing-exempt.ts).
     Muafiyet hem ön kapıyı hem tahsilatı atlar: kapının sorusu "çıktının
     bedelini ödeyebilecek mi", muaf kullanıcı zaten ödemiyor. */
  const billingExempt = await isBillingExempt();
  const idempotencyKey = `pdf:${contractId}`;

  /* Bu sözleşmenin ücreti daha önce alındıysa ön kapı SORULMAZ (2026-09-26).
     PDF'te ödeme modelinde bakiye ödemeden hemen sonra yine 0'a iner; kapı
     sorulsaydı parası ödenmiş sözleşmenin ikinci indirmesi 402 alır ve
     kullanıcıdan AYNI sözleşme için ikinci kez para istenirdi. consume_credits
     zaten aynı anahtarda kısa devre yapıyor; bu okuma yalnızca kapıyı ona
     hizalıyor. credit_ledger_select RLS'i satırları üyenin workspace'lerine
     kapsıyor. */
  let alreadyCharged = false;
  if (!billingExempt) {
    const { data: chargeRow } = await supabase
      .from("credit_ledger")
      .select("id")
      .eq("workspace_id", contract.workspace_id)
      .eq("idempotency_key", idempotencyKey)
      .limit(1)
      .maybeSingle();
    alreadyCharged = chargeRow !== null;
  }

  if (!billingExempt && !alreadyCharged) {
    const affordResult = await dbRpc(
      "contracts/pdf:can_afford",
      () => supabase.rpc("can_afford", { p_workspace_id: contract.workspace_id, p_operation: PDF_OPERATION }),
      z.boolean(),
    );
    if (!affordResult.ok) return dbResultToResponse(affordResult);
    if (!affordResult.data) {
      return Response.json({ error: "insufficient_credits" }, { status: 402 });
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
    // KURULUM boşluğudur, kod hatası değil — credits/checkout'taki
    // CreemConfigError ile aynı gerekçeyle 503. Kredi bu noktada henüz
    // düşülmedi, yani kullanıcı hiçbir şey kaybetmeden tekrar deneyebilir.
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
    // Kredi HENÜZ düşülmedi (tahsilat aşağıda) — telafi gerekmiyor.
    logAppError("contracts/pdf: signed url", signError?.message);
    return Response.json({ error: "generic" }, { status: 500 });
  }

  // Ücretin düştüğü tek an burası: kullanıcı sözleşmesinin PDF'ini alıyor.
  // Sohbet, taslak, düzenleme ve risk kontrolü 0 kredi (operation_costs,
  // 20260910120000_pay_as_you_go.sql).
  //
  // TUTAR tek: sözleşme nasıl doğmuş olursa olsun aynı işlem, aynı kredi
  // (2026-09-20, tek fiyat). "Sözleşme başına BİR kez" kuralı değişmedi.
  //
  // Anahtar SÖZLEŞMEYE sabit, rastgele değil: aynı sözleşmenin ikinci PDF'i
  // consume_credits'in idempotency kısa devresine takılır ve ücretsiz geçer.
  // "Sözleşme başına bir kez" kuralı böylece uygulamada değil VERİTABANINDA
  // duruyor — buradan atlanamaz.
  //
  // Muaf kullanıcıda bu çağrı hiç yapılmaz — "0 kredi" değil, defter satırı
  // YOK. Sonucu billing-exempt.ts'te yazılı: anahtar yanmadığı için aynı
  // sözleşmenin PDF'ini sonra muaf olmayan bir üye alırsa ondan ücret alınır.
  if (!billingExempt) {
    const consumeResult = await dbRpc(
      "contracts/pdf:consume_credits",
      () =>
        supabase.rpc("consume_credits", {
          p_workspace_id: contract.workspace_id,
          p_operation: PDF_OPERATION,
          p_contract_id: contractId,
          p_idempotency_key: idempotencyKey,
        }),
      consumeCreditsResultSchema,
    );
    if (!consumeResult.ok) return dbResultToResponse(consumeResult);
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
    // Kredi düşüldü ama belge satırı yazılamadı — telafi edilir.
    // BİLİNEN SINIRLI SIZINTI: iade sonrası anahtar (`pdf:<id>`) defterde
    // yanmış kalır, dolayısıyla bu nadir daldan sonraki deneme ücretsiz
    // geçer. Kapatmak PDF satırı yazımını da consume ile aynı transaction'a,
    // yani bir RPC'ye taşımayı gerektirir (bkz. create_contract_version).
    logAppError("contracts/pdf: document row", docError.message);
    // Muaf kullanıcıda düşülmüş bir kredi yok, iade edilecek bir şey de yok.
    if (!billingExempt) {
      await supabase.rpc("refund_credits", {
        p_workspace_id: contract.workspace_id,
        p_idempotency_key: idempotencyKey,
        p_reason: "document_row_failed",
      });
    }
    return Response.json({ error: "generic" }, { status: 500 });
  }

  return Response.json({ url: signed.signedUrl, path: storagePath });
});
