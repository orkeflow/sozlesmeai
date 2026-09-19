import { cn } from "cn"

export { cn }

/**
 * `cn` projenin ÖZEL tipografi ölçeğini TANIMIYOR ve bu sessizce punto düşürür.
 *
 * `cn` tailwind-merge uyumlu bir birleştirici: çakışan sınıfları gruplara ayırıp
 * sonuncuyu bırakır. Grup tablosu Tailwind'in KENDİ `text-*` ölçeğinden türer
 * (`text-sm`, `text-lg`, …). Bizim ölçeğimiz `globals.css`'te `--text-body`,
 * `--text-helper`, `--text-card-title` gibi kendi adlarımızla tanımlı ve o
 * tabloda yok; `cn` bunları tanımadığı için `text-helper` ile `text-stone-600`
 * AYNI çakışma grubuna düşüyor ve sonra gelen öncekini siliyor:
 *
 *   cn("text-helper text-stone-600")            // -> "text-stone-600"
 *   cn("text-card-title", "text-ink-950")       // -> "text-ink-950"
 *
 * Sonuç görünür ama teşhisi zor: punto token'ı kayboluyor, yazı gövde boyutunda
 * ve gövde ağırlığında çiziliyor. Aynı dize içinde olması da kurtarmıyor.
 *
 * İki istisna çalışıyor ve bilinçli olarak kullanılıyor:
 *  - Varyant önekli sınıflar kendi grubunda kalır (`lg:text-section` güvenli).
 *  - Keyfi değerler doğru sınıflanır (`text-[0.9688rem]` font-size sayılır) —
 *    `ui/button.tsx`'te `size="lg"` bu yüzden hâlâ ham değer kullanıyor.
 *
 * Kalıcı çözüm `cn`'i projenin ölçeğiyle derlemek (`npx cn build --config`),
 * yani repoya üretilmiş bir tablo dosyası ve bir derleme adımı eklemek.
 * O yapılana kadar kural şu: **ölçü sınıfını `cn`'in dışında tut.**
 * `cnType` bunu tek satırda yapar ve niyeti görünür kılar.
 */
export function cnType(
  typeClass: string,
  ...inputs: Parameters<typeof cn>
): string {
  return `${typeClass} ${cn(...inputs)}`
}
