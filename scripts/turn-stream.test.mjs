import assert from "node:assert/strict";
import test from "node:test";

import { createEventStream } from "../src/lib/ai/event-stream.ts";
import { stripNul } from "../src/lib/strip-nul.ts";

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

test("events arrive as one JSON object per line and the stream closes", async () => {
  const stream = createEventStream(async (emit) => {
    emit({ type: "text", text: "ı" });
    emit({ type: "done" });
  });
  assert.equal(await new Response(stream).text(), '{"type":"text","text":"ı"}\n{"type":"done"}\n');
});

test("the work finishes after the client disconnects", async () => {
  let saved = false;
  let failed = false;
  const stream = createEventStream(async (emit) => {
    try {
      emit({ type: "text", text: "a" });
      await tick();
      emit({ type: "text", text: "b" }); // istemci artık yok
      await tick();
      saved = true;
    } catch {
      failed = true;
    }
  });
  const reader = stream.getReader();
  await reader.read();
  await reader.cancel();
  await tick();
  await tick();
  await tick();
  assert.deepEqual({ saved, failed }, { saved: true, failed: false });
});

test("stripNul removes only U+0000", () => {
  assert.equal(stripNul("Kira\u0000 bedeli\n\tığüşöç İ"), "Kira bedeli\n\tığüşöç İ");
});
