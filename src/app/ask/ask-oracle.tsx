"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { flushSync } from "react-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { readAfterAskReveal } from "@/lib/ask-reveal-gate";
import { readReadingStream } from "@/lib/reading-stream";
import { useSession } from "next-auth/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { splitReadingAnswer } from "@/lib/reading-answer";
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
  const flips = useRef<(HTMLDivElement | null)[]>([]);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const busy = phase === "revealing" || phase === "reading";
  const lastCardOpen = !!draw && finishedFlips === draw.cards.length;
  const completed = result && lastCardOpen ? splitReadingAnswer(result.text) : null;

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
      const event = await readAfterAskReveal(async (onDelta) => {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/x-ndjson" },
          signal: controller.signal,
          body: JSON.stringify({ requestId: current.requestId, question: current.question, cardIds: current.cards.map(({ id }) => id) }),
        });
        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          throw new Error(payload?.error || "Запрос не удался.");
        }
        if (!response.body) throw new Error("Поток ответа недоступен.");
        return readReadingStream(response.body, onDelta);
      }, async () => {
        if (animate) {
          setDraw(current);
          setRevealed(0);
          setFinishedFlips(0);
          setPhase("revealing");
          await wait(reduced ? 0 : 240);
          controller.signal.throwIfAborted();
          section.current?.scrollIntoView?.({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
          for (let count = 1; count <= current.cards.length; count++) {
            // Commit the class before asking the browser for the actual CSS transition.
            flushSync(() => setRevealed(count));
            if (!reduced) {
              const animations = flips.current[count - 1]?.getAnimations?.();
              await Promise.all([
                wait(flipMs + 30),
                ...((animations ?? []).map((animation) => animation.finished.catch(() => undefined))),
              ]);
            }
            controller.signal.throwIfAborted();
            setFinishedFlips(count);
            if (!reduced && count < current.cards.length) await wait(pauseMs);
            controller.signal.throwIfAborted();
          }
        }
        setPhase("reading");
      }, (text) => setAnswer((prior) => prior + text), controller.signal);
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
      controller.abort();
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
      <header className={styles.hero}>
        <h1 className="text-3xl font-semibold sm:text-4xl">Задать вопрос</h1>
        <p>Три карты, три позиции и один ответ на твой вопрос.</p>
      </header>

      <form className={`${styles.panel} ${styles.form}`} onSubmit={submit}>
        <label htmlFor="oracle-question" className="font-medium">Твой вопрос</label>
        <textarea id="oracle-question" className={styles.input} rows={3}
          value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500}
          placeholder="Например: чему стоит уделить внимание на этой неделе?" readOnly={busy} required />
        <div className={styles.formFooter}>
          {credits > 0 ? (
            <button type="submit" className={styles.action} disabled={busy || question.trim().length < 3 || deck.length < 3}>
              <Sparkles aria-hidden="true" size={18} />
              Открыть три карты
            </button>
          ) : <Link className={styles.link} href="/billing">Пополнить кредиты</Link>}
          <p className={styles.meta}>1 кредит за готовый расклад · Осталось: {credits}</p>
        </div>
      </form>

      {draw && (
        <section ref={section} key={draw.requestId} aria-labelledby="oracle-spread-title" className={`${styles.panel} ${styles.reading}`}>
          <div>
            <h2 id="oracle-spread-title" className="text-xl font-semibold">Твой расклад</h2>
            <p className={styles.readingQuestion}>{draw.question}</p>
          </div>
          <ol className={styles.cards} aria-label="Три карты">
            {draw.cards.map((card, index) => (
              <li key={card.id}>
                <div className={styles.slot} aria-hidden="true">
                  <div ref={(node) => { flips.current[index] = node; }}
                    className={`${styles.flip} ${index < revealed ? styles.flipped : ""}`}>
                    <div className={styles.back}>✦</div>
                    <div className={styles.face}>
                      <Image src={card.imageUrl} alt="" fill sizes="(max-width: 480px) 26vw, 132px" loading="eager" />
                    </div>
                  </div>
                </div>
                <span className={styles.position}>{spreadPositions[index]}</span>
                <span className={styles.cardName}>{index < finishedFlips ? card.name.ru : null}</span>
              </li>
            ))}
          </ol>

          <div className={styles.response}>
            <h3 className={styles.responseTitle}>Ответ</h3>
            <span className="sr-only" role="status">
              {phase === "revealing" ? "Открываю карты." : phase === "reading"
                ? (answer ? "Ответ появляется." : "Читаю расклад.")
                : phase === "done" ? "Расклад готов." : ""}
            </span>
            {busy && !answer && (
              <p className={styles.status} aria-hidden="true">
                {phase === "revealing" ? "Открываю карты…" : messages[messageIndex]}
              </p>
            )}
            {lastCardOpen && phase === "reading" && answer && (
              <p className="whitespace-pre-wrap leading-relaxed">
                {answer}<span aria-hidden="true" className={styles.cursor} />
              </p>
            )}
            {error && (
              <div>
                <p role="alert" className="text-red-300">{error}</p>
                <button type="button" className={styles.link} onClick={() => void generate(draw, false)}>Повторить этот расклад</button>
              </div>
            )}
            {completed && (completed.answer ? (
              <div className="prose prose-invert max-w-none prose-p:my-0">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{completed.answer}</ReactMarkdown>
              </div>
            ) : (
              <p className="whitespace-pre-wrap leading-relaxed">{completed.details}</p>
            ))}
            {completed?.answer && completed.details && (
              <details open className={styles.details}>
                <summary>Что говорят карты</summary>
                <div className="prose prose-invert mt-3 max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{completed.details}</ReactMarkdown>
                </div>
              </details>
            )}
          </div>
          {result && (
            <Link className={`${styles.link} justify-self-start`} href={`/readings/${result.id}`}>
              Открыть сохранённый расклад <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          )}
        </section>
      )}
      {showLab && <Link href="/spread-lab" className={`${styles.link} justify-self-start text-sm`}>Сравнение тестовых раскладов</Link>}
    </>
  );
}
