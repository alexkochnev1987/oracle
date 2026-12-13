"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ReadingAnswer } from "@/components/reading-answer";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { LoadingPhrases } from "@/components/loading-phrases";
import type { TarotReaderId } from "@/lib/tarot-readers";
import type { TarotCard } from "@/lib/tarot-cards";
import { Share2, Plus } from "lucide-react";
import { getTranslations, type Locale } from "@/lib/i18n";
import { readReadingStream, type ReadingFailure } from "@/lib/reading-stream";
import { createReading } from "@/app/actions/reading";

interface StreamingReadingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userImage: string;
  selectedCards: TarotCard[];
  birthDate: string;
  question: string;
  tarotReaderId: TarotReaderId;
  cardSelectionMode: "random" | "manual";
  skipDate: boolean;
  skipPhoto: boolean;
  locale: Locale;
  free: boolean;
  onComplete: (credits: number) => void;
  onResetForm: () => void;
}

type Outcome =
  | { type: "complete"; text: string; credits: number }
  | { type: "error"; code: ReadingFailure };

export function StreamingReadingModal({
  open,
  onOpenChange,
  userImage,
  selectedCards,
  birthDate,
  question,
  tarotReaderId,
  cardSelectionMode,
  skipDate,
  skipPhoto,
  locale,
  free,
  onComplete,
  onResetForm,
}: StreamingReadingModalProps) {
  const t = getTranslations(locale);
  const [id, setId] = useState<string>();
  const [stage, setStage] = useState<"preparing" | "streaming" | "done">("preparing");
  const [text, setText] = useState("");
  const [outcome, setOutcome] = useState<Outcome>();
  const draft = useRef<{ id: string; analysis?: string | null } | null>(null);
  const busy = useRef(false);

  const hasPhoto = Boolean(userImage && !skipPhoto);
  const run = async () => {
    if (busy.current) return;
    busy.current = true;
    setOutcome(undefined);
    setText("");
    try {
      draft.current ??= { id: `dash_${crypto.randomUUID()}` };
      const current = draft.current;
      setId(current.id);

      if (current.analysis === undefined) {
        setStage("preparing");
        const formData = new FormData();
        formData.set("id", current.id);
        if (hasPhoto) formData.set("userImage", userImage);
        formData.set("selectedCards", JSON.stringify(selectedCards.map((card) => card.id)));
        formData.set("cardSelectionMode", cardSelectionMode);
        formData.set("birthDate", skipDate ? "" : birthDate);
        formData.set("question", question);
        formData.set("tarotReaderId", tarotReaderId);
        formData.set("locale", locale);

        const result = await createReading(formData);
        if (!result.success) {
          setOutcome({ type: "error", code: result.code });
          return;
        }
        current.analysis = result.imageAnalysisResult ?? null;
      }

      setStage("streaming");
      const response = await fetch(`/api/readings/${current.id}/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageAnalysisResult: current.analysis, locale }),
      });

      if (!response.ok || !response.body) throw new Error("Reading stream unavailable");
      const result = await readReadingStream(response.body, (delta) => {
        setText((previous) => previous + delta);
      });
      setOutcome(result);
      if (result.type === "complete") onComplete(result.credits);
    } catch (error) {
      console.error("Could not confirm Oracle reading:", error);
      setOutcome({ type: "error", code: "generation_failed" });
    } finally {
      busy.current = false;
      setStage("done");
    }
  };

  useEffect(() => {
    if (open && !draft.current) void run();
    // Start once per spread. Retry uses the existing draft id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const startNew = () => {
    draft.current = null;
    setOutcome(undefined);
    setStage("preparing");
    setText("");
    onOpenChange(false);
    onResetForm();
  };

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (!next && stage === "done") startNew();
    }}>
      <SheetContent
        side="bottom"
        hideCloseButton
        className="h-dvh max-h-dvh w-screen max-w-screen rounded-none border-0 p-0 overflow-y-auto bg-[rgba(26,26,58,0.95)] backdrop-blur-md"
      >
        <div className="container mx-auto px-4 py-6 sm:py-8 max-w-4xl">
          <SheetHeader className="mb-6">
            <SheetTitle className="text-white text-center text-2xl sm:text-3xl">
              {t.dashboard.generationTitle}
            </SheetTitle>
          </SheetHeader>

          {stage !== "done" && (
            <div className="space-y-4">
              <p role="status" className="text-center text-slate-300">{t.dashboard.loading}</p>
              {text ? (
                <ReadingAnswer text={text} locale={locale} streaming />
              ) : (
                <LoadingPhrases tarotReaderId={tarotReaderId} locale={locale} hasPhoto={stage === "preparing" && hasPhoto} />
              )}
            </div>
          )}

          {stage === "done" && outcome?.type === "error" && (
            <div className="space-y-4">
              <p role="alert" className="text-center text-red-300">
                {outcome.code === "insufficient_credits"
                  ? t.dashboard.errors.insufficientCredits
                  : t.dashboard.errors.generationFailed}
              </p>
              <SheetFooter className="gap-3">
                {outcome.code === "insufficient_credits" && (
                  <Link href="/billing" className={buttonVariants({ variant: "secondary" })}>{t.billing.title}</Link>
                )}
                <Button onClick={() => void run()}>{t.dashboard.retryReading}</Button>
                <Button variant="secondary" onClick={startNew}>{t.dashboard.newReading}</Button>
              </SheetFooter>
            </div>
          )}

          {stage === "done" && outcome?.type === "complete" && (
            <div className="space-y-6">
              <ReadingAnswer text={outcome.text} locale={locale} />
              {!free && (
                <p className="text-sm text-slate-300">{t.nav.credits}: {outcome.credits}</p>
              )}
              <SheetFooter className="mt-6 gap-3">
                {id && (
                  <Link href={`/readings/${id}`} className={buttonVariants({ variant: "primary" })}>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    {t.common.share}
                  </Link>
                )}
                <Button onClick={startNew} variant="secondary" icon={<Plus className="h-4 w-4" />}>
                  {t.dashboard.newReading}
                </Button>
              </SheetFooter>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
