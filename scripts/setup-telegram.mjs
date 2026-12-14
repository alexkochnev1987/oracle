const token = process.env.TELEGRAM_BOT_TOKEN;
const command = process.argv[2];
if (!token || !["chat-id", "register"].includes(command)) {
  console.error("Set TELEGRAM_BOT_TOKEN and choose chat-id or register.");
  process.exit(1);
}

async function telegram(method, body) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await response.json();
    if (!response.ok || data.ok !== true) throw new Error();
    return data.result;
  } catch {
    console.error(`Telegram ${method} failed. Check bot credentials and webhook status.`);
    process.exit(1);
  }
}

if (command === "chat-id") {
  const updates = await telegram("getUpdates", { allowed_updates: ["message"] });
  const ids = [...new Set(updates.flatMap(({ message }) =>
    message?.chat?.type === "private" ? [message.chat.id] : [],
  ))];
  if (!ids.length) console.log("No private messages yet. Press Start and try again.");
  else console.log(ids.join(", "));
} else {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const rawUrl = process.env.TELEGRAM_WEBHOOK_URL;
  let url;
  try { url = new URL(rawUrl); } catch { /* checked below */ }
  if (!secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret) || url?.protocol !== "https:" ||
      url.pathname !== "/api/telegram/webhook" || url.username || url.password || url.search || url.hash) {
    console.error("Set TELEGRAM_WEBHOOK_SECRET and a valid HTTPS TELEGRAM_WEBHOOK_URL.");
    process.exit(1);
  }
  await telegram("setWebhook", { url: url.href, secret_token: secret, allowed_updates: ["message"] });
  const info = await telegram("getWebhookInfo", {});
  if (info.url !== url.href) {
    console.error("Telegram did not confirm the expected webhook URL.");
    process.exit(1);
  }
  console.log("Webhook registered and verified.");
}
