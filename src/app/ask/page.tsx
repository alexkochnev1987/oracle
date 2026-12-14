import { PageContainer } from "@/components/page-container";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/navbar";
import { auth, signIn } from "@/lib/auth";
import { isSpreadLabOwner } from "@/lib/spread-lab-access";
import { allTarotCards } from "@/lib/tarot-cards";
import { AskOracle, type AskCard } from "./ask-oracle";

export default async function AskPage() {
  const session = await auth();
  const deck: AskCard[] = session?.user?.id ? allTarotCards.flatMap(({ id, name, imageUrl }) =>
    imageUrl ? [{ id, name, imageUrl }] : []) : [];

  return (
    <div className="min-h-screen mystical-gradient starry-background">
      <Navbar />
      <PageContainer maxWidth="3xl">
      <div className="relative space-y-5 text-white">
        {session?.user?.id ? (
          <AskOracle deck={deck} startingCredits={session.user.credits ?? 0}
            showLab={isSpreadLabOwner(session.user.email)} />
        ) : (
          <>
            <h1 className="text-3xl font-semibold">Задать вопрос</h1>
            <p>Войди, чтобы получить расклад из трёх карт. Один расклад стоит 1 кредит.</p>
            <form action={async () => { "use server"; await signIn("google", { redirectTo: "/ask" }); }}>
              <Button type="submit">Войти с Google</Button>
            </form>
          </>
        )}
      </div>
      </PageContainer>
    </div>
  );
}
