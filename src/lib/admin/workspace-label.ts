/**
 * Bir çalışma alanının admin ekranlarında görünen adı.
 *
 * Kişisel workspace'in `name` alanı KİMSEYİ tanımlamıyor: /admin/billing'de
 * bütün kişisel satırlar "Kişisel" yazıyordu, iki satır birbirinden ayırt
 * edilemiyordu ve admin kredinin kime gittiğini bilmeden onaylıyordu. Artık
 * sahibinin adıyla — adı boşsa e-postasıyla — yazılır; kural yeni değil,
 * `profileNames()`'in (dal.ts) zaten uyguladığı `full_name || email`.
 *
 * i18n fallback'i DIŞARIDAN alır: bu dosya hem sunucu bileşenlerinden
 * çağrılıyor hem de next-intl'e bağlanmamalı (aynı gerekçe için bkz.
 * buildTemplateLabels). Sahibi çözülemezse (profili silinmiş bir kullanıcı)
 * eski genel etikete düşer — `actorLabel` ile aynı disiplin: hiçbir şey
 * göstermektense genel bir etiket yeğdir. `admin.workspaces.personal`
 * anahtarının hâlâ var olmasının nedeni budur.
 */
export function workspaceLabel(
  workspace: { name: string; isPersonal: boolean; ownerLabel: string | null } | null,
  personalFallback: string,
): string {
  if (!workspace) return "—";
  if (!workspace.isPersonal) return workspace.name;
  return workspace.ownerLabel ?? personalFallback;
}
