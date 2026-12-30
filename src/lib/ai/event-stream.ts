/**
 * NDJSON olay akışı — `/turn`ün yanıt gövdesi.
 *
 * İstemci akış sürerken ayrılabilir (sekme kapanır, bağlantı kopar). O anda
 * `enqueue` ve `close` FIRLATIR; fırlatmaları işin içine sızarsa tur yarıda
 * kesilir: asistan cevabı kaydedilmez, modelin istediği düzenleme yazılmaz.
 * Burada ayrılan istemci yalnızca olay GÖNDERİMİNİ durdurur, `run` sonuna
 * kadar koşar.
 *
 * SAF modül: sunucu bağımlılığı yok (scripts/turn-stream.test.mjs doğrudan yüklüyor).
 */
export function createEventStream<Event>(
  run: (emit: (event: Event) => void) => Promise<void>,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let open = true;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: Event) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false;
        }
      };
      try {
        await run(emit);
      } finally {
        if (open) {
          open = false;
          controller.close();
        }
      }
    },
    cancel() {
      open = false;
    },
  });
}
