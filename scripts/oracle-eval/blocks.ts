export const blockNames = ["grounding", "opening", "details"] as const;
export type BlockName = (typeof blockNames)[number];

// Replace a single, exact production section. Everything else stays byte-identical.
const sections: Record<BlockName, RegExp> = {
  grounding: /^Before drafting,[^\n]+$/gm,
  opening: /^1\. Begin with[^\n]+$/gm,
  details: /^3\. Connect the drawn[^\n]+$/gm,
};

export const experimentalBlocks: Record<BlockName, string> = {
  grounding: "## How the cards change the prediction\n\nBefore writing, silently choose one drawn card that gives a reason specific to this question, not just a positive mood. Turn its meaning into one concrete possibility tied to the user's words: what might become easier, what might surprise them, or what condition would make one option better. For a choice, compare how the meanings fit each option before picking. The other cards can limit or complicate the lead card; don't bend a conflicting card to support your pick. If the choice stays the same when the cards change, the scene, reason, or condition should still change. Don't print your planning.",
  opening: "1. Open with one specific, hopeful possibility that answers the question, not a command, greeting, or recap. In one or two sentences (up to 45 words), describe what might unfold in the situation named by the user. For an either/or question, make your leaning clear through that scene or a concrete condition, not through an order. Keep uncertain events uncertain: use wording like “could” or “may”, not “will”, “is certain”, or “the card promises”. For a playful question, land the joke; for a broad question, name a concrete theme.",
  details: "3. In one or two short paragraphs, connect the actual cards using their localized names in draw order. Explain each in plain language through the role it plays in this specific reading: which gives an opening, which qualifies it, which leaves something uncertain. Not every card needs to support the verdict. Describe artwork only if a verified detail is supplied and it helps. If no cards are supplied, give a short symbolic reflection without naming cards. Keep the whole answer under about 220 words.",
};

export function withBlocks(template: string, variants: Partial<Record<BlockName, string>>) {
  return blockNames.reduce((result, name) => {
    const replacement = variants[name];
    if (replacement === undefined) return result;
    if ([...result.matchAll(sections[name])].length !== 1) {
      throw new Error(`Expected one ${name} block in the baseline`);
    }
    return result.replace(sections[name], () => replacement);
  }, template);
}
