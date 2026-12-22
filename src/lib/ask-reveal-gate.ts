/** Start reading while the cards flip, without exposing text or results early. */
export async function readAfterAskReveal<T>(
  start: (onDelta: (text: string) => void) => Promise<T>,
  reveal: () => Promise<void>,
  onDelta: (text: string) => void,
  signal: AbortSignal,
): Promise<T> {
  let visible = false;
  let buffered = "";
  // Handle failures immediately, even when the reveal is still in progress.
  const reading = start((text) => {
    if (signal.aborted) return;
    if (visible) onDelta(text);
    else buffered += text;
  }).then((result) => ({ result } as const), (error: unknown) => ({ error } as const));
  await reveal();
  signal.throwIfAborted();
  visible = true;
  if (buffered) onDelta(buffered);
  const outcome = await reading;
  signal.throwIfAborted();
  if ("error" in outcome) throw outcome.error;
  return outcome.result;
}
