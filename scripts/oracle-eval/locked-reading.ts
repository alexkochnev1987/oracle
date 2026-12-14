import { z } from "zod";

const plainLine = z.string().trim().min(1).max(240).regex(/^[^\n\r<>]+$/u);
export const explanationSchema = z.object({
  links: z.tuple([plainLine, plainLine, plainLine]),
  uncertainty: z.string().trim().max(240).regex(/^[^\n\r<>]*$/u),
}).strict();

const fixedReading = z.object({
  opening: plainLine,
  cards: z.tuple([plainLine, plainLine, plainLine]),
}).strict();

// Eval-only: malformed output fails rather than becoming a public reading.
// Shape validation does not establish faithfulness or good writing.
export function assembleLockedReading(input: z.input<typeof fixedReading>, rawExplanation: string) {
  const validated = fixedReading.parse(input);
  const explanation = explanationSchema.parse(JSON.parse(rawExplanation));
  const details = validated.cards.map((name, i) => `- ${name}: ${explanation.links[i]}`);
  if (explanation.uncertainty) details.push("", explanation.uncertainty);
  return `${validated.opening}\n\n<!-- oracle:details -->\n\n${details.join("\n")}`;
}
