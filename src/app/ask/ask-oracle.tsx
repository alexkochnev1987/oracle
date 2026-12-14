"use client";

import Image from "next/image";
import Link from "next/link";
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

const animationMs = 1040;

export function AskOracle({ deck, startingCredits, showLab }: {
  deck: AskCard[]; startingCredits: number; showLab: boolean;
}) {
  const { update } = useSession();
  const [question, setQuestion] = useState("");
  const [draw, setDraw] = useState<Draw>();
  const [flipped, setFlipped] = useState(false);
  const [phase, setPhase] = useState<"idle" | "revealing" | "reading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result>();
  const [credits, setCredits] = useState(startingCredits);
  const [printed, setPrinted] = useState<number | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  const busy = phase === "revealing" || phase === "reading";

  useEffect(() => {
    if (!result || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setPrinted((previous) => {
        const next = (previous ?? 0) + 32;
        if (next >= result.text.length) {
          window.clearInterval(id);
          return null;
        }
        return next;
      });
    }, 28);
    return () => window.clearInterval(id);
  }, [result]);

  async function generate(current: Draw, animate: boolean) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError("");
    setResult(undefined);
    setPrinted(null);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      if (animate) {
        setDraw(current);
        setFlipped(false);
        setPhase("revealing");
        await new Promise<void>((resolve) => window.setTimeout(resolve, reduced ? 0 : 80));
        if (controller.signal.aborted) return;
        setFlipped(true);
        await new Promise<void>((resolve) => window.setTimeout(resolve, reduced ? 0 : animationMs));
      }
      if (controller.signal.aborted) return;
      setPhase("reading");
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ requestId: current.requestId, question: current.question, cardIds: current.cards.map(({id}) => id) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Запрос не удался.");
      setCredits(payload.credits);
      setPrinted(reduced ? null : 0);
      setResult(payload);
      setPhase("done");
      void update().catch(() => undefined);
    } catch (reason) {
      if (controller.signal.aborted) return;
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
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Задать вопрос</h1>
        <p className="text-slate-300">Откроются три карты. Оракул ответит на вопрос и объяснит, что каждая из них меняет в раскладе.</p>
        <p className="text-sm text-slate-300">1 кредит за готовый расклад · Осталось: {credits}</p>
      </header>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block">
          <span className="mb-1 block">Твой вопрос</span>
          <textarea className="w-full rounded-lg border border-slate-600 bg-slate-900 p-3" rows={3}
            value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={500}
            placeholder="Например: чему стоит уделить внимание на этой неделе?" disabled={busy} required />
        </label>
        {credits > 0 ? (
          <button type="submit" className="rounded-lg bg-violet-700 px-4 py-2 disabled:opacity-50" disabled={busy || question.trim().length < 3}>
            Отправить вопрос
          </button>
        ) : <Link className="text-violet-300 underline" href="/billing">Пополнить кредиты</Link>}
      </form>
      {draw && (
        <section key={draw.requestId} aria-label="Три карты" className="space-y-4">
          <ol className="grid grid-cols-3 gap-3 text-center sm:gap-6">
            {draw.cards.map((card, index) => (
              <li key={card.id} className="min-w-0">
                <div className={styles.slot}>
                  <div className={`${styles.flip} ${flipped ? styles.flipped : ""}`} style={{ "--flip-delay": `${index * 190}ms` } as React.CSSProperties}>
                    <div className={styles.back} aria-hidden="true">✦</div>
                    <div className={styles.face} aria-hidden={!flipped}>
                      <Image src={card.imageUrl} alt={card.name.ru} fill sizes="(max-width: 640px) 28vw, 150px" loading="eager" />
                    </div>
                  </div>
                </div>
                <span className="mt-2 block text-xs text-slate-300 sm:text-sm">{spreadPositions[index]}</span>
                {flipped && <span className="block text-xs font-medium sm:text-base">{card.name.ru}</span>}
              </li>
            ))}
          </ol>
          {busy && <p role="status">{phase === "revealing" ? "Открываю карты…" : "Оракул читает расклад…"}</p>}
          {error && <div>
            <p role="alert" className="text-red-300">{error}</p>
            <button type="button" className="mt-2 text-violet-300 underline" onClick={() => void generate(draw, false)}>Повторить этот расклад</button>
          </div>}
          {result && <article className="space-y-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4 sm:p-6">
            {printed === null ? <ReadingAnswer text={result.text} locale="ru" expandDetails /> :
              <p aria-hidden="true" className="whitespace-pre-wrap">{result.text.slice(0, printed).replace(/<!-- oracle:details -->|\*\*/g, "")}</p>}
            {printed === null && <Link className="text-violet-300 underline" href={`/readings/${result.id}`}>Открыть сохранённый расклад</Link>}
            <span className="sr-only" role="status">Расклад готов.</span>
          </article>}
        </section>
      )}
      {showLab && <Link href="/spread-lab" className="inline-block text-sm text-violet-300 underline">Сравнение тестовых раскладов</Link>}
    </>
  );
}
