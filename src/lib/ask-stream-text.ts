// JSON string syntax, including escaped quotes and brackets inside text.
const stringBody = String.raw`(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*`;
const askAnswerPrefix = new RegExp(
  String.raw`^\s*\{\s*"answer"\s*:\s*"(${stringBody})`,
);

/** Preview only the plain answer, never partial JSON or incomplete escapes. */
export function readPartialAskAnswer(json: string): string {
  const match = askAnswerPrefix.exec(json);
  if (!match) return "";
  try {
    return (JSON.parse('"' + match[1] + '"') as string).replace(/[\uD800-\uDBFF]$/, "");
  } catch {
    return "";
  }
}
