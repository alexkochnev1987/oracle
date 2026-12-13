import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { completeReading, InsufficientReadingCredits } from "./complete-reading";

const url = process.env.ORACLE_TEST_POSTGRES_URL;

test("completes dashboard readings and debits atomically in PostgreSQL", { skip: !url }, async (t) => {
  const db = new PrismaClient({ datasourceUrl: url });
  const fixtures: string[] = [];
  async function seed(credits: number, draftCount = 1) {
    const { id: userId } = await db.user.create({ data: { credits } });
    fixtures.push(userId);
    const drafts = Array.from({ length: draftCount }, () => `dash_${randomUUID()}`);
    await db.reading.createMany({
      data: drafts.map((id) => ({ id, userId, question: "Test", predictionText: "" })),
    });
    return { userId, drafts };
  }
  try {
    await t.test("two workers completing the same reading consume the last credit exactly once", async () => {
      const { userId, drafts: [id] } = await seed(1);
      const results = await Promise.all(
        ["First answer", "Second answer"].map((text) => completeReading(db, { id, userId, text, free: false })),
      );
      assert.deepEqual(results[0], results[1]);
      assert.equal(results[0].credits, 0);
      assert.equal((await db.reading.findUniqueOrThrow({ where: { id } })).predictionText, results[0].text);
    });

    await t.test("two distinct drafts cannot use the same last credit", async () => {
      const { userId, drafts } = await seed(1, 2);
      const results = await Promise.allSettled(
        drafts.map((id) => completeReading(db, { id, userId, text: "Answer", free: false })),
      );
      assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
      const rejected = results.find((result) => result.status === "rejected");
      assert.ok(rejected?.reason instanceof InsufficientReadingCredits);
      assert.equal(await db.reading.count({ where: { userId, predictionText: "" } }), 1);
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: userId } })).credits, 0);
    });

    await t.test("empty output is not saved or charged and the same draft can retry", async () => {
      const { userId, drafts: [id] } = await seed(1);
      await assert.rejects(completeReading(db, { id, userId, text: " ", free: false }), /empty/);
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: userId } })).credits, 1);
      assert.equal((await db.reading.findUniqueOrThrow({ where: { id } })).predictionText, "");
      assert.deepEqual(await completeReading(db, { id, userId, text: "Retry", free: false }), { text: "Retry", credits: 0 });
    });

    await t.test("allowlisted accounts do not use credits", async () => {
      const { userId, drafts: [id] } = await seed(0);
      assert.deepEqual(await completeReading(db, { id, userId, text: "Free", free: true }), { text: "Free", credits: 0 });
    });
  } finally {
    await db.user.deleteMany({ where: { id: { in: fixtures } } });
    await db.$disconnect();
  }
});
