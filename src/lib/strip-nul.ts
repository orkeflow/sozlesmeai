/**
 * Postgres `text` ve `jsonb` U+0000 kabul etmez; yazma 500'e düşer. Karakter
 * görünmez ve genellikle PDF'ten yapıştırılan metinle gelir, bu yüzden metin
 * reddedilmez, karakter atılır.
 */
export function stripNul(text: string): string {
  return text.replaceAll("\u0000", "");
}
