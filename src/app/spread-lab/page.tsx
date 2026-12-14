import { auth, signIn } from "@/lib/auth";
import { isSpreadLabOwner } from "@/lib/spread-lab-access";
import { labSpreads, resolveLabCards } from "@/lib/spread-lab-fixtures";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { Lab } from "./lab";

export default async function SpreadLabPage() {
  const session = await auth();
  if (!session) return (
    <main className="mx-auto max-w-xl p-8 text-white">
      <h1 className="text-2xl font-semibold">Чтение расклада</h1>
      <p className="my-4">Войди с Google, чтобы открыть тестовую страницу.</p>
      <form action={async () => { "use server"; await signIn("google", { redirectTo: "/spread-lab" }); }}>
        <button className="rounded bg-violet-700 px-4 py-2">Войти с Google</button>
      </form>
    </main>
  );
  if (!isSpreadLabOwner(session.user?.email)) notFound();
  const spreads = labSpreads.map(({ id, name }) => ({
    id, name,
    cards: resolveLabCards(id)!.map((card) => ({ name: card.name.ru, imageUrl: card.imageUrl })),
  }));
  return (
    <>
      <Navbar />
      <Lab spreads={spreads} />
    </>
  );
}
