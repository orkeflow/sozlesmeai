/**
 * Aktör adı çözülemediğinde kısaltılmış UUID'ye düşer: `actor_id` append-only
 * kuralı gereği FK'siz düz uuid, yani profili silinmiş bir aktörün adı yok.
 * Hiçbir şey göstermemektense kaynağı izlenebilir bırakmak yeğdir.
 */
export function actorLabel(actorName: string | null, actorId: string | null): string {
  return actorName ?? actorId?.slice(0, 8) ?? "—";
}
