import { PageContainer } from "@/components/page-container";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/navbar";
import { auth, signIn } from "@/lib/auth";
import { isSpreadLabOwner } from "@/lib/spread-lab-access";
import { allTarotCards } from "@/lib/tarot-cards";
import { AskOracle, type AskCard } from "./ask-oracle";
import styles from "./ask-oracle.module.css";

export default async function AskPage() {
  const session = await auth();
  const deck: AskCard[] = session?.user?.id ? allTarotCards.flatMap(({ id, name, imageUrl }) =>
    imageUrl ? [{ id, name, imageUrl }] : []) : [];

  return (
    <div className={styles.page}>
      <Navbar />
      <PageContainer maxWidth="3xl">
        <div className={styles.content}>
          {session?.user?.id ? (
            <AskOracle deck={deck} startingCredits={session.user.credits ?? 0}
              showLab={isSpreadLabOwner(session.user.email)} />
          ) : (
            <>
              <header className={styles.hero}>
                <h1 className="text-3xl font-semibold sm:text-4xl">Задать вопрос</h1>
                <p>Три карты, три позиции и один ответ на твой вопрос.</p>
              </header>
              <form className={`${styles.panel} ${styles.form}`} action={async () => { "use server"; await signIn("google", { redirectTo: "/ask" }); }}>
                <p>Войди, чтобы получить расклад. Один готовый расклад стоит 1 кредит.</p>
                <div className={styles.formFooter}>
                  <Button type="submit" variant="secondary">Войти с Google</Button>
                </div>
              </form>
            </>
          )}
        </div>
      </PageContainer>
    </div>
  );
}
