import { after } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getRandomSpread } from "@/lib/tarot-cards";
import { createSpreadReading } from "@/lib/openai";
import { formatTelegramSpread } from "@/lib/spread-reading";
import { buildTelegramAlbum, getTelegramQuestion, matchesTelegramSecret } from "@/lib/telegram-spread";

export const maxDuration = 60;

async function send(token: string, method: "sendMessage" | "sendMediaGroup", body: object) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(6000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.ok !== true) throw new Error("Telegram delivery failed");
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const chatIds = process.env.TELEGRAM_ALLOWED_CHAT_IDS;
  const base = process.env.TELEGRAM_CARD_BASE_URL;
  const instance = process.env.TELEGRAM_BOT_INSTANCE;
  if (!token || !secret || !chatIds || !base || !instance) return new Response(null, { status: 404 });
  if (!matchesTelegramSecret(request.headers.get("x-telegram-bot-api-secret-token"), secret)) {
    return new Response(null, { status: 403 });
  }
  const input = getTelegramQuestion(await request.json().catch(() => null), chatIds);
  if (!input) return Response.json({ ok: true });

  const chatId = String(input.chatId);
  let outcome: "run" | "limit" | "duplicate";
  try {
    outcome = await prisma.$transaction(async (tx) => {
      // Serialize claims per chat so concurrent deliveries cannot bypass the quota.
      const lockKey = `oracle-telegram:${chatId}`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;
      const id = `${instance}:${input.updateId}`;
      if (await tx.telegramSpreadUpdate.findUnique({ where: { id }, select: { id: true } })) return "duplicate";
      const since = new Date(Date.now() - 3_600_000);
      const recent = await tx.telegramSpreadUpdate.count({ where: { chatId, createdAt: { gte: since } } });
      if (recent >= 8) return "limit";
      await tx.telegramSpreadUpdate.create({ data: { id, chatId } });
      return "run";
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ ok: true });
    }
    return new Response(null, { status: 503 });
  }
  if (outcome !== "run") return Response.json({ ok: true });
  after(async () => {
    try {
      const say = (text: string) => send(token, "sendMessage", { chat_id: input.chatId, text });
      if (input.text.startsWith("/") || input.text.length < 3 || input.text.length > 500) {
        await say("Задай вопрос одним сообщением (от 3 до 500 символов). Я пришлю три карты и объясню расклад. В тестовом режиме доступно до восьми сообщений в час.");
        return;
      }
      const cards = getRandomSpread(3);
      await send(token, "sendMediaGroup", { chat_id: input.chatId, media: buildTelegramAlbum(cards, base) });
      const result = await createSpreadReading(input.text, cards);
      await say(formatTelegramSpread(result, cards));
    } catch {
      await send(token, "sendMessage", {
        chat_id: input.chatId,
        text: "Не получилось закончить расклад. Если хочешь, отправь вопрос ещё раз: это будет новый расклад.",
      }).catch(() => console.warn("Telegram spread delivery failed"));
    }
  });
  return Response.json({ ok: true });
}
