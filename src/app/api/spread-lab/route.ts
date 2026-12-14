import { auth } from "@/lib/auth";
import { isSpreadLabOwner } from "@/lib/spread-lab-access";
import { resolveLabCards } from "@/lib/spread-lab-fixtures";
import { createSpreadReading } from "@/lib/openai";
import { z } from "zod";

export const maxDuration = 60;
const input = z.object({
  question: z.string().trim().min(3).max(500),
  spreadId: z.string().max(40),
}).strict();

export async function POST(request: Request) {
  const session = await auth();
  if (!isSpreadLabOwner(session?.user?.email)) {
    return Response.json({ error: "Нет доступа." }, { status: 403 });
  }
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Проверь вопрос и расклад." }, { status: 400 });
  const cards = resolveLabCards(parsed.data.spreadId);
  if (!cards) return Response.json({ error: "Неизвестный расклад." }, { status: 400 });
  try {
    return Response.json(await createSpreadReading(parsed.data.question, cards), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json({ error: "Генерация не завершилась. Попробуй ещё раз." }, { status: 502 });
  }
}
