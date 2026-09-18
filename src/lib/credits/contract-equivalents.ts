/**
 * Bakiyenin SÖZLEŞME karşılığı — "10 kredim var" değil, "bir AI sözleşmesine
 * ya da üç şablon sözleşmesine yetiyor".
 *
 * RAKAMLAR BURADA YOK. 10 ve 3 `operation_costs` tablosunda veri olarak yaşıyor
 * (20260907160000'den beri süren doktrin; aynı kural `operations.ts` ve
 * `dal.ts:getOperationCredits` başlıklarında da yazılı) — bir işlemin kredi
 * maliyetini değiştirmek bir migration, bir deploy değil. Bu modül maliyetleri
 * ARGÜMAN olarak alır; çağıran onları DB'den okur.
 *
 * SAF: React yok, `server-only` yok, next-intl yok — `document-model.ts` ve
 * `operations.ts` ile aynı disiplin. Sebebi de aynı: aynı hesabı iki sayfa
 * (dashboard ve /settings) yapıyor ve ikisinin farklı sayı göstermesi, bu
 * modülün var olma sebebini ortadan kaldırırdı.
 */

export type ContractEquivalents = { ai: number; template: number };

/**
 * Maliyetlerden biri okunamadıysa (`null`) ya da pozitif değilse `null` döner.
 *
 * `getOperationCredits` fırlatmıyor, `null` dönüyor — bu yüzden `null` burada
 * beklenen bir girdi, bir hata değil. Çağıran `null` gelince karşılık satırını
 * HİÇ göstermez ve kredi cinsine düşer: eksik bir cümle, yanlış bir rakamdan
 * iyidir. Pozitiflik kontrolü ayrıca sıfıra bölmeyi kapatıyor; `operation_costs`
 * bir gün ücretsiz bir PDF işlemi taşırsa "sonsuz sözleşme" yazmak yerine satır
 * hiç çıkmaz.
 */
export function contractEquivalents(
  balance: number,
  aiCost: number | null,
  templateCost: number | null,
): ContractEquivalents | null {
  if (aiCost === null || templateCost === null) return null;
  if (aiCost <= 0 || templateCost <= 0) return null;

  /* Aşağı yuvarlanır: 14 kredi "1 AI sözleşmesi ya da 4 şablon"dur. Yukarı
     yuvarlamak ya da ondalık göstermek, kullanıcıya alamayacağı bir sözleşmeyi
     vaat etmek olurdu. */
  return {
    ai: Math.floor(balance / aiCost),
    template: Math.floor(balance / templateCost),
  };
}

/**
 * Hangi mesajın basılacağı. Üç dal, çünkü üç farklı gerçek var ve ikisi tek bir
 * cümleye sığmıyor: bakiye AI'ya yetiyor, yalnızca şablona yetiyor, hiçbirine
 * yetmiyor. Seçim burada yapılıyor ki iki çağıran aynı `if` merdivenini
 * kopyalamasın — kopyaların biri güncellenmeyi unutulursa sonuç, kullanıcıya
 * bakiyesi hakkında yanlış cümle kurmak olur.
 *
 * Dönüş tipi dar tutuldu: çağıran `dashboard.credits.equivalent.${kind}` diye
 * okuyor ve `tsc` bunu anahtar kümesiyle eşleştiriyor.
 */
export function equivalentMessageKind(
  equivalents: ContractEquivalents,
): "both" | "templateOnly" | "none" {
  if (equivalents.ai > 0) return "both";
  if (equivalents.template > 0) return "templateOnly";
  return "none";
}
