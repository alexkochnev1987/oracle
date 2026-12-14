export type ReadingFailure = "generation_failed" | "insufficient_credits";

export type ReadingEvent =
  | { type: "delta"; text: string }
  | { type: "complete"; text: string; credits: number; id?: string }
  | { type: "error"; code: ReadingFailure };

export function isDashboardReadingId(id: string) {
  // Legacy CUID drafts (and QR drafts) used a different charging lifecycle.
  return /^dash_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
}

export async function readReadingStream(
  body: ReadableStream<Uint8Array>,
  onDelta: (text: string) => void,
): Promise<Extract<ReadingEvent, { type: "complete" | "error" }>> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) throw new Error("Missing final generation event");
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const event = JSON.parse(buffer.slice(0, newline)) as ReadingEvent;
        buffer = buffer.slice(newline + 1);
        if (event.type === "delta") onDelta(event.text);
        else if (event.type === "complete" || event.type === "error") return event;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}
