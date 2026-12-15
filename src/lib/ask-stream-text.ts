// JSON string syntax, including escaped quotes and brackets inside text.
const stringBody = String.raw`(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*`;
const stringLiteral = `"${stringBody}"`;
const askAnswerPrefix = new RegExp(
  String.raw`^\s*\{\s*"cards"\s*:\s*\[\s*${stringLiteral}\s*,\s*${stringLiteral}\s*,\s*${stringLiteral}\s*\]\s*,\s*"synthesis"\s*:\s*${stringLiteral}\s*,\s*"answer"\s*:\s*"(${stringBody})`,
);

/** Stream only the answer, once the model has emitted the three positional
 * interpretations and synthesis. No partial JSON or incomplete escapes leak. */
export function readPartialAskAnswer(json: string): string {
  const match = askAnswerPrefix.exec(json);
  if (!match) return "";
  try {
    return (JSON.parse('"' + match[1] + '"') as string).replace(/[\uD800-\uDBFF]$/, "");
  } catch {
    return "";
  }
}
