import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";

import { recordError } from "@/lib/dev/error-log";

/**
 * İstemciye giden hata sözlüğü — 5. sütun (denetim izi ve hassas veri
 * koruma) uygulama yarısı. Buradaki kod dışında HİÇBİR şey (tablo adı, SQL
 * sözdizim hatası, kolon adı) istemciye ulaşmaz; ham hata her zaman
 * `console.error`'a `reference` ile birlikte yazılır, sunucu logunda kalır.
 */
export type PublicErrorCode =
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "invalid_input"
  | "generic";

/**
 * PostgreSQL SQLSTATE → public kod. `.includes("<etiket>")`
 * gibi mesaj-string eşlemesi YERİNE — mesaj metni değişirse (lokalizasyon,
 * Postgres sürümü) sessizce bozulmaz, kod sabit kalır.
 * Bkz. https://www.postgresql.org/docs/current/errcodes-appendix.html
 */
const PG_CODE_MAP: Record<string, PublicErrorCode> = {
  "23505": "conflict", // unique_violation
  "23503": "conflict", // foreign_key_violation
  "23514": "invalid_input", // check_violation
  "22P02": "invalid_input", // invalid_text_representation (bozuk uuid vb.)
  "22023": "invalid_input", // invalid_parameter_value (RPC'lerimizin unknown_operation/invalid_amount'ı)
  "42501": "forbidden", // insufficient_privilege (RPC'lerimizin unauthorized/immutable_column/append_only'si)
  // P0001 Postgres'in GENEL raise_exception kodudur, bir ürün sinyali değil:
  // errcode'u açıkça verilmemiş her `raise exception` buraya düşer. Kendi
  // etiketlerimiz aşağıdaki MESSAGE_ALLOWLIST eşlemesiyle daraltılır.
  "P0001": "generic",
  "P0002": "not_found", // raise exception 'not_found'
  PGRST116: "not_found", // PostgREST: .single() sıfır/çoklu satır
  PGRST301: "unauthorized", // PostgREST: JWT geçersiz/süresi dolmuş
};

/**
 * Yalnızca KENDİ RPC'lerimizin `raise exception '<etiket>'` metinleri.
 * Buradaki listede olmayan hiçbir mesaj metni dışarı çıkmaz — Postgres'in
 * kendi ürettiği (tablo/kolon adı içerebilen) mesajlar bu listeye ASLA
 * eklenmez, yalnızca yukarıdaki PG_CODE_MAP'teki SQLSTATE ile sınıflandırılır.
 */
const MESSAGE_ALLOWLIST = new Set([
  "unauthorized",
  "unknown_operation",
  "invalid_amount",
  "invalid_input", // record_pdf_consent / record_contract_payment: boş ya da aşırı uzun girdi
  "not_found",
  "append_only",
  "immutable_column",
  "daily_contract_limit", // 20260926110000: kullanıcı başına 24 saatte 5 sözleşme
  "insufficient_rights", // 20261015120000: spend_contract_right — havuzda hak kalmadı
  "consent_mismatch", // spend_contract_right / create_rights_intent / record_contract_payment: onay bu sözleşmenin/kullanıcının değil
  "purchase_mismatch", // 20261015120000: record_rights_purchase / record_subscription_state — niyet satırı tutmadı
  "already_paid", // 20261015120000: record_contract_payment — sözleşme zaten ödenmiş
  "already_subscribed", // 20261015120000: create_subscription_intent — etkin abonelik var
  "subscription_inactive", // 20261015120000: unlock_contract_with_subscription — etkin abonelik yok
]);

function reference(): string {
  return crypto.randomUUID().slice(0, 8).toUpperCase();
}

/**
 * Ham PostgrestError'ı sunucu logunda tutar (tablo/kolon/SQL detayları
 * DAHİL), istemciye yalnızca { code, reference } döner. `scope` çağıran
 * fonksiyonun/rotanın adıdır (ör. "contracts/turn:upsert_sections").
 */
export function toPublicError(
  scope: string,
  error: Pick<PostgrestError, "code" | "message" | "details" | "hint"> | null | undefined,
): { code: PublicErrorCode; reference: string } {
  const ref = reference();
  const pgCode = error?.code ?? "";
  const code = narrow(PG_CODE_MAP[pgCode] ?? "generic", error?.message);
  const detail = {
    code: pgCode,
    message: error?.message,
    details: error?.details,
    hint: error?.hint,
  };

  console.error(`[${scope}] ${ref}`, detail);
  // Konsol satırı terminal scrollback'inde kaybolduğu için aynı hata
  // `hata.md`'ye de yazılır (dev-only, bkz. lib/dev/error-log.ts). Burası
  // projedeki en geniş boğaz noktası: her DAL/action/route DB hatası buradan
  // geçer ve SQLSTATE ile referans kodu zaten elimizde.
  recordError({ scope, code: pgCode, reference: ref, publicCode: code }, [detail]);

  return { code, reference: ref };
}

/**
 * Mesaj metnini yalnızca allowlist'teyse (kendi RPC etiketlerimiz) ve SQLSTATE
 * zaten P0001/42501/22023 gibi "kendi raise'imiz" bir koda eşleniyorsa daha
 * isabetli bir public koda daraltır.
 */
function narrow(code: PublicErrorCode, message: string | undefined): PublicErrorCode {
  const label = (message ?? "").trim();
  if (!MESSAGE_ALLOWLIST.has(label)) return code;

  if (label === "unauthorized") return "forbidden";
  if (label === "not_found") return "not_found";
  if (label === "unknown_operation" || label === "invalid_amount" || label === "invalid_input") {
    return "invalid_input";
  }
  if (label === "append_only" || label === "immutable_column") return "forbidden";
  if (label === "already_subscribed" || label === "already_paid" || label === "subscription_inactive") {
    return "conflict";
  }
  return code;
}

/**
 * `src/lib/dal.ts` gibi throw-eden yerler için: mesaj HER ZAMAN public kod,
 * ham PostgrestError asla Error.message'a taşınmaz. Next'in hata sınırına
 * (error.tsx) bu sayede prod'da da dev'de de yalnızca kod + reference gider.
 */
export class DbError extends Error {
  readonly code: PublicErrorCode;
  readonly reference: string;

  constructor(scope: string, error: Pick<PostgrestError, "code" | "message" | "details" | "hint">) {
    const { code, reference: ref } = toPublicError(scope, error);
    super(code);
    this.name = "DbError";
    this.code = code;
    this.reference = ref;
  }
}
