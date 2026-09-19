/**
 * `admin_audit_log.action` DEĞERLERİ — messages/*.json → admin.auditLog.actions
 * ile birebir. Yeni bir admin aksiyonu eklendiğinde buraya ve her iki mesaj
 * dosyasına da eklenmeli.
 *
 * Bugün tek yazıcı `admin_add_credits` RPC'si (20260908130000:43), yani
 * liste tek elemanlı. Onu çağıran tek yol `/admin/billing`deki kredi ekleme
 * aksiyonu; 2026-09-19'da bir kez kaldırılıp aynı gün geri getirildi, o yüzden
 * "hiç yazıcısı yok" diyen bir yorum görürsen bayattır.
 *
 * Liste ayrıca APPEND-ONLY bir tabloyu etiketliyor: bir aksiyon yolu kapansa
 * bile geçmiş satırlar orada kalır ve basılmak zorundadır, yani buradan bir
 * değer silmek neredeyse hiçbir zaman doğru olmaz — `KNOWN_REASON_KEYS`teki
 * `signup_starter_grant` ile birebir aynı gerekçe.
 *
 * Liste bileşenin içinde değil burada: hem özet sayfası (/admin) hem tam tablo
 * (/admin/audit-log) aynı etiketi basıyor. Aynı gerekçe için bkz.
 * src/lib/credits/reasons.ts.
 */
export const KNOWN_ACTIONS = ["add_credits"] as const;

export type KnownAction = (typeof KNOWN_ACTIONS)[number];

export function isKnownAction(action: string): action is KnownAction {
  return (KNOWN_ACTIONS as readonly string[]).includes(action);
}

/**
 * Aktör adı çözülemediğinde kısaltılmış UUID'ye düşer: `actor_id` append-only
 * kuralı gereği FK'siz düz uuid, yani profili silinmiş bir aktörün adı yok.
 * Hiçbir şey göstermemektense kaynağı izlenebilir bırakmak yeğdir.
 */
export function actorLabel(actorName: string | null, actorId: string | null): string {
  return actorName ?? actorId?.slice(0, 8) ?? "—";
}
