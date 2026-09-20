/**
 * Bakiyenin SÖZLEŞME karşılığı — "10 kredim var" değil, "iki sözleşmeye yetiyor".
 *
 * RAKAM BURADA YOK. 5 kredi `operation_costs` tablosunda veri olarak yaşıyor (aynı
 * kural `operations.ts` ve `dal.ts:getOperationCredits` başlıklarında da yazılı) —
 * bir işlemin kredi maliyetini değiştirmek bir migration, bir deploy değil. Bu modül
 * maliyeti ARGÜMAN olarak alır; çağıran onu DB'den okur.
 *
 * SAF: React yok, `server-only` yok, next-intl yok — `document-model.ts` ve
 * `operations.ts` ile aynı disiplin. Sebebi de aynı: aynı hesabı iki sayfa
 * (dashboard ve /settings) yapıyor ve ikisinin farklı sayı göstermesi, bu modülün
 * var olma sebebini ortadan kaldırırdı.
 *
 * 2026-09-20'ye kadar dönüş değeri iki alanlıydı (`{ ai, template }`), çünkü iki
 * fiyat vardı. Tek fiyatta tek sayı.
 */

/**
 * Maliyet okunamadıysa (`null`) ya da pozitif değilse `null` döner.
 *
 * `getOperationCredits` fırlatmıyor, `null` dönüyor — bu yüzden `null` burada
 * beklenen bir girdi, bir hata değil. Çağıran `null` gelince karşılık satırını HİÇ
 * göstermez ve kredi cinsine düşer: eksik bir cümle, yanlış bir rakamdan iyidir.
 * Pozitiflik kontrolü ayrıca sıfıra bölmeyi kapatıyor; `operation_costs` bir gün
 * ücretsiz bir PDF işlemi taşırsa "sonsuz sözleşme" yazmak yerine satır hiç çıkmaz.
 *
 * Aşağı yuvarlanır: 8 kredi "1 sözleşme"dir. Yukarı yuvarlamak ya da ondalık
 * göstermek, kullanıcıya alamayacağı bir sözleşmeyi vaat etmek olurdu.
 */
export function contractEquivalents(balance: number, cost: number | null): number | null {
  if (cost === null || cost <= 0) return null;
  return Math.floor(balance / cost);
}

/**
 * Hangi mesajın basılacağı. İki dal, çünkü sıfır ayrı bir cümle gerektiriyor:
 * "3 sözleşmeye yetiyor" ile "bir sözleşmenin PDF'ine yetmiyor" aynı kalıba
 * sığmıyor. Seçim burada yapılıyor ki iki çağıran aynı `if`i kopyalamasın.
 *
 * Dönüş tipi dar tutuldu: çağıran `dashboard.credits.equivalent.${kind}` diye
 * okuyor ve `tsc` bunu anahtar kümesiyle eşleştiriyor.
 */
export function equivalentMessageKind(count: number): "some" | "none" {
  return count > 0 ? "some" : "none";
}
