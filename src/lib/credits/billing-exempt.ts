import "server-only";

import { isPlatformAdmin } from "@/lib/admin/dal";

/**
 * "Bu kullanıcıdan ücret alınır mı?" — 2026-09-19 kararı: platform yöneticisi
 * ürünü ücretsiz kullanır, PDF'te kredi düşmez.
 *
 * `isPlatformAdmin()`in ince bir örtüsü, ama bilerek ayrı bir ad: o fonksiyon
 * "bu kişi admin panelini GÖREBİLİR Mİ" sorusunu cevaplıyor, bu ise "bu kişiye
 * FATURA ÇIKAR MI" sorusunu. Bugün ikisinin yanıtı aynı yerden geliyor;
 * `consume_credits`in yanında `isPlatformAdmin()` görmek ise bir yetkilendirme
 * kontrolü gibi okunur ve değildir. Muafiyet kümesi ileride genişlerse
 * (deneme hesabı, iç ekip) değişecek tek yer burası olur.
 *
 * KAPSAM — yalnızca PDF. Sohbet, görüşme, taslak, risk kontrolü ve madde
 * önerisi zaten 0 kredi ve denetim sürekliliği için `amount = 0` defter satırı
 * yazıyorlar; o çağrılar muaf TUTULMAZ, yoksa `contract_operation_quota`nın
 * saydığı satırlar ile `getAdminInterviewFunnel`in beslendiği satırlar kaybolur.
 * PDF rotasındaki `can_afford` kapısı da muaf tutulur, yani muaf kullanıcıya
 * ödeme penceresi hiç açılmaz. (AI rotalarının bakiye kapısı 2026-09-26'da
 * herkes için kalktı.)
 *
 * İKİ BİLİNEN SONUÇ, ikisi de kabul edildi:
 *
 * 1. Muaf bir kullanıcının PDF'i `credit_ledger`e HİÇBİR satır yazmaz — ücret
 *    0 değil, çağrı hiç yapılmıyor. Dolayısıyla `pdf:<contract_id>` idempotency
 *    anahtarı da yanmaz: aynı sözleşmenin PDF'ini sonra muaf OLMAYAN bir üye
 *    alırsa ondan ücret alınır. Pratikte admin kendi kişisel çalışma alanında
 *    çalıştığı için bu yol nadir; kapatmak `consume_credits`e muafiyeti
 *    öğretmek, yani bir migration demek.
 * 2. Muafiyet KULLANICIYA bağlı, çalışma alanına değil. Platform yöneticisi
 *    başkasının paylaşılan alanında bir PDF üretirse o alan ücretsiz bir PDF
 *    almış olur. "Admin ödeme yapmasın" kuralının doğrudan sonucu.
 *
 * Bu, uygulama katmanında duran bir karar: `consume_credits` veritabanında
 * herkesten aynı şekilde düşmeye devam ediyor.
 */
export function isBillingExempt(): Promise<boolean> {
  return isPlatformAdmin();
}
