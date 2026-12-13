const detailsMarker = /^<!-- oracle:details -->[\t ]*\r?$/m;

/** Old readings and fallback responses don't have a marker; show them unchanged. */
export function splitReadingAnswer(text: string) {
  const marker = detailsMarker.exec(text);
  if (!marker) return { answer: "", details: text };

  const answer = text.slice(0, marker.index).trim();
  if (!answer) return { answer: "", details: text };

  return {
    answer,
    details: text.slice(marker.index + marker[0].length).trim(),
  };
}
