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
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-8 text-white sm:px-8">
        {session?.user?.id ? (
          <AskOracle deck={deck} startingCredits={session.user.credits ?? 0}
            showLab={isSpreadLabOwner(session.user.email)} />
        ) : (
          <>
            <h1 className="text-3xl font-semibold">Задать вопрос</h1>
            <p>Войди, чтобы получить расклад из трёх карт. Один расклад стоит 1 кредит.</p>
            <form action={async () => { "use server"; await signIn("google", { redirectTo: "/ask" }); }}>
              <button className="rounded-lg bg-violet-700 px-4 py-2">Войти с Google</button>
            </form>
          </>
        )}
      </main>
    </>
  );
}
