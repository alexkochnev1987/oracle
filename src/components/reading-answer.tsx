import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Locale } from "@/lib/i18n";
import { splitReadingAnswer } from "@/lib/reading-answer";

const labels = {
  ru: { answer: "Короткий ответ", details: "Что говорят карты" },
  en: { answer: "Short answer", details: "What the cards say" },
  by: { answer: "Кароткі адказ", details: "Што кажуць карты" },
} satisfies Record<Locale, { answer: string; details: string }>;

export function ReadingAnswer({
  text,
  locale,
  streaming = false,
  expandDetails = false,
}: {
  text: string;
  locale: Locale;
  streaming?: boolean;
  expandDetails?: boolean;
}) {
  const { answer, details } = splitReadingAnswer(text);
  const title = labels[locale];
  const markdown = (body: string) => (
    <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
  );

  return (
    <div className="space-y-4">
      {answer && (
        <section className="rounded-xl border border-cyan-300/30 bg-cyan-300/10 p-4 sm:p-5">
          <h3 className="mb-2 text-sm font-semibold text-cyan-200">
            {title.answer}
          </h3>
          <div className="prose prose-invert max-w-none text-lg text-white">
            {markdown(answer)}
          </div>
        </section>
      )}
      {answer && details ? (
        <details open={expandDetails || undefined} className="rounded-lg border border-white/15 p-4 text-white">
          <summary className="cursor-pointer font-medium">{title.details}</summary>
          <div className="prose prose-invert mt-3 max-w-none text-[#e5e7eb]">
            {markdown(details)}
          </div>
        </details>
      ) : !answer ? (
        <div className="prose prose-invert max-w-none text-[#e5e7eb]">
          {markdown(details)}
        </div>
      ) : null}
      {streaming && (
        <span aria-hidden="true" className="inline-block h-5 w-2 animate-pulse bg-cyan-300/80" />
      )}
    </div>
  );
}
