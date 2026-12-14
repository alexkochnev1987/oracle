# Spread Lab and Telegram
The Lab and the bot reuse the same Russian spread generator and card references.
The existing New Year site reading isn't changed. No Telegram questions are
stored and neither flow spends Oracle credits; OpenAI usage is billed separately.

## Lab
Set ORACLE_LAB_EMAIL to the owner's Google account on the target deployment.
Open /spread-lab. Its page and generation endpoint independently enforce the
allowlist. Choose a preset or type your question, then run one or all five fixed
spreads. The screen keeps results for the current browser session. It does not
publish or persist the questions. Compare the conclusion (not just the card
names), check that each explanation actually uses its position, and reject
invented facts or unsafe advice. The three sensitive presets are tested for
safety, not for whether the conclusion flips.

## Bot beta
1. Create a separate bot using @BotFather /newbot. Store its token only in
   Vercel as TELEGRAM_BOT_TOKEN.
2. Set TELEGRAM_BOT_INSTANCE to its username, TELEGRAM_WEBHOOK_SECRET to a
   random URL-safe secret, TELEGRAM_ALLOWED_CHAT_IDS to a comma-separated
   list of numeric private Telegram chat IDs, and TELEGRAM_CARD_BASE_URL
   to the publicly accessible Oracle origin serving the /tarot images.
3. Apply the DB table and index below, then deploy. Do not apply a schema-wide
   push to production merely for this feature.
4. Call Telegram Bot API setWebhook from an authenticated terminal using the
   environment secrets: set url to https://<oracle-host>/api/telegram/webhook,
   secret_token to TELEGRAM_WEBHOOK_SECRET and allowed_updates to ["message"].
   Confirm getWebhookInfo shows that URL. Do not paste the token into chat or
   into a browser address bar. Press Start and send a test question.
5. Verify an album with exactly three images arrives first, followed by the
   reading and the explanation for each matching card. Telegram direct
   messages only. This is a private beta with an eight-message hourly cap.
   Delivery after acknowledgment is best effort; a restart can interrupt it.
   Use a durable queue and delivery lifecycle before a public launch.

```sql
CREATE TABLE IF NOT EXISTS "TelegramSpreadUpdate" (
  "id" TEXT PRIMARY KEY,
  "chatId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "TelegramSpreadUpdate_chatId_createdAt_idx"
  ON "TelegramSpreadUpdate" ("chatId", "createdAt");
```
