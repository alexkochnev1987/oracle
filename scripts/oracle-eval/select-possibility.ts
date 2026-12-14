// Eval-only: the model selects an existing possibility; it cannot change the text.
export const selectionPrompt = "Проверяешь привязку к вопросу и ведущей карте. Выбери из двух вариантов наиболее конкретную возможность, которая следует из смысла этой карты. Вариант не подходит, если выдумывает новый факт о человеке, обещает исход, приписывает чужие реакции или просто повторяет действие. Минимальный образ, прямо связанный с уже названным действием, допустим; шутка не означает реальную сцену. Если ни один вариант не подходит, выбери NONE. Не сочиняй новый вариант. Выведи ровно A, B или NONE.";

export function resolvePossibility(
  candidates: Readonly<Record<"A" | "B", string>>,
  rawChoice: string,
): string | null {
  const choice = rawChoice.trim();
  if (choice === "NONE") return null;
  if (choice !== "A" && choice !== "B") {
    throw new Error("Expected A, B, or NONE");
  }
  const text = candidates[choice];
  if (!text.trim()) throw new Error("Selected possibility is empty");
  return text;
}
