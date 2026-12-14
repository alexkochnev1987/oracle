/** Decode only the leading answer string from an incomplete JSON response.
 * Do not expose card fields, raw JSON or incomplete escapes to the page. */
export function readPartialAskAnswer(json: string): string {
  const match = /^\s*\{\s*"answer"\s*:\s*"((?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*)/.exec(json);
  if (!match) return "";
  try {
    return (JSON.parse('"' + match[1] + '"') as string).replace(/[\uD800-\uDBFF]$/, "");
  } catch {
    return "";
  }
}
