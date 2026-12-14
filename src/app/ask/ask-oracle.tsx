"use client";

import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { readReadingStream } from "@/lib/reading-stream";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ReadingAnswer } from "@/components/reading-answer";
import { spreadPositions } from "@/lib/spread-lab-questions";
import styles from "./ask-oracle.module.css";

export type AskCard = { id: string; name: { ru: string }; imageUrl: string };
type Draw = { requestId: string; question: string; cards: AskCard[] };
type Result = { id: string; text: string; credits: number };

function drawThree(deck: readonly AskCard[]) {
  const available = [...deck];
  return Array.from(crypto.getRandomValues(new Uint32Array(3)), (value) =>
    available.splice(value % available.length, 1)[0]);
}

const flipMs = 560;
const pauseMs = 220;
const messages = [
  "Оракул читает карты…",
  "Связывает карты с твоим вопросом…",
  "Собирает значения карт в один ответ…",
];
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export function AskOracle({ deck, startingCredits, showLab }: {
  deck: AskCard[]; startingCredits: number; showLab: boolean;
}) {
  const { update } = useSession();
  const [question, setQuestion] = useState("");
  const [draw, setDraw] = useState<Draw>();
  const [revealed, setRevealed] = useState(0);
  const [finishedFlips, setFinishedFlips] = useState(0);
  const [phase, setPhase] = useState<"idle" | "revealing" | "reading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result>();
  const [credits, setCredits] = useState(startingCredits);
  const [answer, setAnswer] = useState("");
  const [messageIndex, setMessageIndex] = useState(0);
  const section = useRef<HTMLElement>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const busy = phase === "revealing" || phase === "reading";

  useEffect(() => {
    if (phase !== "reading" || answer) return;
    const id = window.setInterval(() => setMessageIndex((index) => (index + 1) % messages.length), 2100);
    return () => window.clearInterval(id);
  }, [phase, answer]);

  async function generate(current: Draw, animate: boolean) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError("");
    setResult(undefined);
    setAnswer("");
    setMessageIndex(0);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      if (animate) {
        setDraw(current);
        setRevealed(0);
        setFinishedFlips(0);
        setPhase("revealing");
        await wait(reduced ? 0 : 240);
        if (controller.signal.aborted) return;
        section.current?.scrollIntoView?.({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
        for (let count = 1; count <= current.cards.length; count++) {
          setRevealed(count);
          if (!reduced) await wait(flipMs + 30);
          if (controller.signal.aborted) return;
          setFinishedFlips(count);
          if (!reduced && count < current.cards.length) await wait(pauseMs);
          if (controller.signal.aborted) return;
        }
      }
      if (controller.signal.aborted) return;
      setPhase("reading");
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
        signal: controller.signal,
        body: JSON.stringify({ requestId: current.requestId, question: current.question, cardIds: current.cards.map(({id}) => id) }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || "Запрос не удался.");
      }
      if (!response.body) throw new Error("Поток ответа недоступен.");
      const event = await readReadingStream(response.body, (text) => setAnswer((prior) => prior + text));
      if (event.type === "error") {
        throw new Error(event.code === "insufficient_credits"
          ? "Не хватает кредитов. Для расклада нужен 1 кредит."
          : "Не удалось получить расклад. Попробуй ещё раз.");
      }
      if (!event.id) throw new Error("Не удалось открыть сохранённый расклад.");
      setCredits(event.credits);
      setResult({ id: event.id, text: event.text, credits: event.credits });
      setPhase("done");
      void update().catch(() => undefined);
    } catch (reason) {
      if (controller.signal.aborted) return;
      setAnswer("");
      setError(reason instanceof Error ? reason.message : "Запрос не удался.");
      setPhase("error");
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (busy || credits < 1 || text.length < 3 || deck.length < 3) return;
    void generate({ requestId: crypto.randomUUID(), question: text, cards: drawThree(deck) }, true);
  }

  return (
    <>
      <header className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold">Задать вопрос</h1>
        <p className="text-muted-foreground">Откроются три карты. Оракул ответит на вопрос и объяснит, что каждая из них меняет в раскладе.</p>
        <p className="text-sm text-muted-foreground">1 кредит за готовый расклад · Осталось: {credits}</p>
      </header>
      <Card glow>
      <form className="space-y-4" onSubmit={submit}>
        <label className="block">
          <span className="mb-1 block">Твой вопрос</span>
          <textarea className="w-full rounded-lg border border-primary/40 bg-background/70 p-3 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" rows={3}
            value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500}
            placeholder="Например: чему стоит уделить внимание на этой неделе?" disabled={busy} required />
        </label>
        {credits > 0 ? (
          <Button type="submit" icon={<Sparkles />} disabled={busy || question.trim().length < 3}>
            Отправить вопрос
          </Button>
        ) : <Link className="text-primary underline" href="/billing">Пополнить кредиты</Link>}
      </form>
      </Card>
      {draw && (
        <section ref={section} key={draw.requestId} aria-label="Три карты" className="space-y-4">
          <ol className="grid grid-cols-3 gap-3 text-center sm:gap-6">
            {draw.cards.map((card, index) => (
              <li key={card.id} className="min-w-0">
                <div className={styles.slot}>
                  <div className={`${styles.flip} ${index < revealed ? styles.flipped : ""}`}>
                    <div className={styles.back} aria-hidden="true">✦</div>
                    <div className={styles.face} aria-hidden={index >= finishedFlips}>
                      <Image src={card.imageUrl} alt={card.name.ru} fill sizes="(max-width: 640px) 28vw, 150px" loading="eager" />
                    </div>
                  </div>
                </div>
                <span className="mt-2 block text-xs text-muted-foreground sm:text-sm">{spreadPositions[index]}</span>
                <span className="block min-h-8 text-xs font-medium sm:text-base">{index < finishedFlips ? card.name.ru : null}</span>
              </li>
            ))}
          </ol>
          {busy && !answer && (
            <p role="status" className="flex min-h-11 items-center justify-center gap-2 text-primary">
              <Sparkles aria-hidden="true" className="size-4 motion-safe:animate-pulse" />
              {phase === "revealing" ? "Открываю карты…" : messages[messageIndex]}
            </p>
          )}
          {phase === "reading" && answer && (
            <Card className="space-y-2">
              <h2 className="text-sm font-semibold">Короткий ответ</h2>
              <p className="whitespace-pre-wrap">{answer}<span aria-hidden="true" className="ml-1 inline-block h-4 w-0.5 align-middle bg-primary motion-safe:animate-pulse" /></p>
              <span role="status" className="sr-only">Ответ появляется</span>
            </Card>
          )}
          {error && <div>
            <p role="alert" className="text-red-300">{error}</p>
            <button type="button" className="mt-2 text-primary underline" onClick={() => void generate(draw, false)}>Повторить этот расклад</button>
          </div>}
          {result && <Card className="space-y-4">
            <ReadingAnswer text={result.text} locale="ru" expandDetails />
            <Link className="text-primary underline" href={`/readings/${result.id}`}>Открыть сохранённый расклад</Link>
            <span className="sr-only" role="status">Расклад готов.</span>
          </Card>}
        </section>
      )}
      {showLab && <Link href="/spread-lab" className="inline-block text-sm text-primary underline">Сравнение тестовых раскладов</Link>}
    </>
  );
}
