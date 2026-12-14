"use client";

import Image from "next/image";
import { useState } from "react";
import { labQuestions, spreadPositions } from "@/lib/spread-lab-questions";
import type { SpreadReading } from "@/lib/spread-reading";

type Spread = { id: string; name: string; cards: { name: string; imageUrl?: string }[] };
type Result = { question: string; reading?: SpreadReading; error?: string };

export function Lab({ spreads }: { spreads: Spread[] }) {
  const [question, setQuestion] = useState<string>(labQuestions[0]);
  const [busy, setBusy] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const activeQuestion = question.trim();

  async function run(ids: string[]) {
    if (busy || activeQuestion.length < 3) return;
    try {
      for (const id of ids) {
        setBusy(id);
        const key = JSON.stringify([activeQuestion, id]);
        try {
          const response = await fetch("/api/spread-lab", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: activeQuestion, spreadId: id }),
          });
          const payload = await response.json();
          if (!response.ok) throw new Error(payload.error || "Запрос не удался.");
          setResults((old) => ({ ...old, [key]: { question: activeQuestion, reading: payload } }));
        } catch (error) {
          setResults((old) => ({
            ...old,
            [key]: { question: activeQuestion, error: error instanceof Error ? error.message : "Запрос не удался." },
          }));
        }
      }
    } finally { setBusy(null); }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 text-white sm:px-8">
      <section className="max-w-3xl space-y-4">
        <h1 className="text-3xl font-semibold">Чтение расклада</h1>
        <p className="text-slate-300">Один вопрос, пять фиксированных раскладов. Сравни, почему меняется ответ. Генерации не списывают кредиты Oracle, но используют API модели.</p>
        <label className="block">
          <span className="mb-1 block">Готовый вопрос</span>
          <select className="w-full rounded border border-slate-600 bg-slate-900 p-2" value={labQuestions.find((item) => item === question) || ""} onChange={(e) => setQuestion(e.target.value)} disabled={!!busy}>
            <option value="">Свой вопрос</option>
            {labQuestions.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block">Задай свой вопрос</span>
          <textarea className="w-full rounded border border-slate-600 bg-slate-900 p-3" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={500} rows={3} disabled={!!busy} />
        </label>
        <button className="rounded bg-violet-700 px-4 py-2 disabled:opacity-50" onClick={() => run(spreads.map((s) => s.id))} disabled={!!busy || activeQuestion.length < 3}>
          {busy ? "Читаю расклад…" : "Сравнить все пять"}
        </button>
      </section>
      <div className="grid gap-4 lg:grid-cols-2" aria-live="polite">
        {spreads.map(({ id, name, cards }) => {
          const result = results[JSON.stringify([activeQuestion, id])];
          return (
            <article key={id} className="min-w-0 space-y-4 rounded-xl border border-slate-700 bg-slate-900/80 p-4">
              <h2 className="text-xl font-semibold">{name}</h2>
              <ol className="grid grid-cols-3 gap-2 text-sm">{cards.map((card, index) => (
                <li key={card.name}>
                  {card.imageUrl && <Image src={card.imageUrl} alt={card.name} width={66} height={110} className="mb-1 h-auto rounded-sm" />}
                  <span className="block font-medium">{card.name}</span>
                  <span className="text-slate-400">{spreadPositions[index]}</span>
                </li>
              ))}</ol>
              <button className="rounded border border-violet-400 px-3 py-1 disabled:opacity-50" onClick={() => run([id])} disabled={!!busy || activeQuestion.length < 3}>
                {busy === id ? "Читаю расклад…" : result ? "Повторить" : "Получить ответ"}
              </button>
              {result?.error && <p role="alert" className="text-red-300">{result.error}</p>}
              {result?.reading && <div className="space-y-3">
                <p className="font-semibold">{result.reading.answer}</p>
                <ol className="space-y-2">{result.reading.cards.map((detail, index) => <li key={index}><strong>{cards[index].name}:</strong> {detail}</li>)}</ol>
                <p><strong>Почему такой вывод:</strong> {result.reading.synthesis}</p>
              </div>}
            </article>
          );
        })}
      </div>
    </main>
  );
}
