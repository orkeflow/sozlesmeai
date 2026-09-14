/**
 * Şekil şartı kodları — `contract_types.form_requirement` CHECK'inin TS aynası
 * (20260914100000_contract_type_form_requirement.sql).
 *
 * `codes.ts` ile aynı disiplin: `server-only` yok, React yok, zod yok — hem
 * sunucu rotaları hem sözleşme ekranındaki istemci bileşeni import ediyor.
 *
 * AYNALANAN ŞEY YALNIZCA KÜME, VERİ DEĞİL. Hangi türün hangi şekle tabi
 * olduğu burada YAZMAZ; o eşleme veritabanında satır olarak durur ve sunucu
 * okuyup gönderir (`registry.ts`teki "section_keys TS'e KOPYALANMIYOR"
 * kuralının aynısı). Burada olan tek şey, o değerin arayüzde hangi mesaj
 * anahtarına ve hangi sürtünmeye karşılık geldiği.
 *
 * UYARI BİR GARANTİ DEĞİLDİR. `simple_written` "bu sözleşme geçerlidir"
 * demek değil, "bu tür için ÖZEL bir şekil şartı yok" demektir (TBK m.12).
 * design.md §1 ve PRD FR-07 aynen duruyor.
 */
export const FORM_REQUIREMENTS = [
  /** Özel şekil şartı yok; imzalı yazılı nüsha yeterli (TBK m.12). */
  "simple_written",
  /** Yazılı şekil zorunlu — sözlü anlaşma geçersiz (ör. İş K. m.8/2). */
  "written_mandatory",
  /** Noterde düzenlenmedikçe geçersiz (ör. 2918 SK m.20/d, TTK m.595). */
  "notarized",
  /** Resmî senet şart — tapu müdürlüğü (TBK m.237). */
  "official_deed",
  /** Kefilin EL YAZISIYLA yazması gereken unsurlar var (TBK m.583). */
  "handwritten_surety",
] as const;

export type FormRequirement = (typeof FORM_REQUIREMENTS)[number];

export function isFormRequirement(value: string): value is FormRequirement {
  return (FORM_REQUIREMENTS as readonly string[]).includes(value);
}

/**
 * Belgenin kendi başına YETMEDİĞİ şekiller. Ekrandaki uyarı kutusu ve PDF
 * öncesi onay yalnızca bunlarda çıkar.
 *
 * `written_mandatory` bilerek DIŞARIDA: orada ürünün ürettiği ıslak imzalı
 * yazılı nüsha şartı zaten KARŞILIYOR, yani mesaj bir uyarı değil teyit.
 * Onay diyaloğu koymak, hiçbir şeyi engellemeyen bir sürtünme olurdu
 * (design.md §3 — indirme akışına bedelsiz friction eklenmez).
 */
const BLOCKING = ["notarized", "official_deed", "handwritten_surety"] as const;

/** Belgenin dışında bir işlem gerektiren şekiller. */
export type ExternalFormRequirement = (typeof BLOCKING)[number];

/**
 * Belge tek başına geçerlilik için yetmiyor mu?
 *
 * Tip daraltıcı (`value is ...`) olması şart: çağıran taraf sonucu bir mesaj
 * anahtarı kurmakta kullanıyor (`formRequirement.kinds.${kind}`) ve
 * `simple_written`in öyle bir anahtarı YOK — düz `boolean` dönseydi `tsc`
 * çapraz-çarpımda var olmayan bir yol üretip derlemeyi kırardı. Anahtar
 * kümesi ile bu küme böylece birbirine bağlı kalıyor.
 */
export function requiresExternalForm(
  value: FormRequirement | null,
): value is ExternalFormRequirement {
  return value !== null && (BLOCKING as readonly string[]).includes(value);
}
