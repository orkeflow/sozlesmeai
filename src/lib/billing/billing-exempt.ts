import "server-only";

import { isPlatformAdmin } from "@/lib/admin/dal";

/**
 * "Bu kullanıcıdan ücret alınır mı?" — 2026-09-19 kararı: platform yöneticisi
 * ürünü ücretsiz kullanır, PDF için ödeme istenmez.
 *
 * `isPlatformAdmin()`in ince bir örtüsü, ama bilerek ayrı bir ad: o fonksiyon
 * "bu kişi admin panelini GÖREBİLİR Mİ" sorusunu cevaplıyor, bu ise "bu kişiye
 * FATURA ÇIKAR MI" sorusunu. Bugün ikisinin yanıtı aynı yerden geliyor; PDF
 * kapısının yanında `isPlatformAdmin()` görmek ise bir yetkilendirme kontrolü
 * gibi okunur ve değildir. Muafiyet kümesi ileride genişlerse değişecek tek
 * yer burası olur.
 *
 * KAPSAM — yalnızca PDF. Sohbet, görüşme, taslak, tutarlılık kontrolü ve madde
 * önerisi zaten ücretsiz ve `contract_operation_runs`a sayaç satırı yazıyor;
 * o çağrılar muaf TUTULMAZ, yoksa `contract_operation_quota`nın saydığı
 * satırlar kaybolur ve sözleşme başına sınırlar sessizce boşalır.
 *
 * İKİ BİLİNEN SONUÇ, ikisi de kabul edildi:
 *
 * 1. Muaf bir kullanıcının PDF'i hiçbir ödeme satırı yazmaz ve sözleşmeyi
 *    "ödenmiş" yapmaz: aynı sözleşmenin PDF'ini sonra muaf OLMAYAN bir üye
 *    isterse ondan ödeme istenir.
 * 2. Muafiyet KULLANICIYA bağlı, çalışma alanına değil. Platform yöneticisi
 *    başkasının paylaşılan alanında bir PDF üretirse o alan ücretsiz bir PDF
 *    almış olur. "Admin ödeme yapmasın" kuralının doğrudan sonucu.
 */
export function isBillingExempt(): Promise<boolean> {
  return isPlatformAdmin();
}
