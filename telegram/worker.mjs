const APP_URL = "https://maxshnaider911.github.io/motorsport-calendar/";
const DATA_ROOT = new URL("data/", APP_URL);

const text = {
  start: "🏁 APEX MOTORSPORT CALENDAR\n\nNEVER MISS THE APEX,\nNEVER MISS A RACE.\n\n🏎 Formula 1 · Endurance · GT · Rally\n\nYour racing calendar in one place.\n\nUse /next to discover the next race or open APEX below.",
  help: "🏁 APEX / COMMAND CENTER\n\n/app — Open APEX\n/next — Next race\n/calendar — Season calendar\n/weekend — Weekend Guide\n/help — Command center",
  unavailable: "Calendar data is temporarily unavailable. Open the app to check the latest information.",
  none: "No upcoming race was found in the available calendar."
};

function appKeyboard(label = "🏁 OPEN APEX") {
  return { inline_keyboard: [[{ text: label, web_app: { url: APP_URL } }]] };
}

function reply(chatId, message, keyboard) {
  return { chat_id: chatId, text: message, ...(keyboard ? { reply_markup: keyboard } : {}) };
}

async function nextRace() {
  const now = new Date();
  const years = [now.getUTCFullYear(), now.getUTCFullYear() + 1];
  const races = [];
  let loaded = false;
  for (const year of years) {
    try {
      const response = await fetch(new URL(year + "/events.json", DATA_ROOT), { headers: { Accept: "application/json" } });
      if (!response.ok) continue;
      const data = await response.json();
      if (!Array.isArray(data.events)) continue;
      loaded = true;
      for (const event of data.events) {
        if (event.kind !== "race" || !event.startDate || !event.endDate) continue;
        const end = Date.parse(event.endDate + "T23:59:59Z");
        if (!Number.isFinite(end) || end < now.getTime()) continue;
        races.push(event);
      }
    } catch { /* Continue with the next season. */ }
  }
  if (!loaded) return text.unavailable;
  races.sort((a, b) => a.startDate.localeCompare(b.startDate));
  const race = races[0];
  if (!race) return text.none;
  const dates = race.startDate === race.endDate ? race.startDate : race.startDate + " – " + race.endDate;
  return "🏁 APEX / NEXT RACE\n━━━━━━━━━━━━━━\n\n" + race.name + "\n" + dates + (race.circuit ? "\n" + race.circuit : "") + "\n\nSchedule shown by calendar date, not session start time.";
}

async function send(token, payload) {
  const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) throw new Error("Telegram send failed");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") return Response.json({ ok: true });
    if (url.pathname === "/setup" && request.method === "POST") {
      if (!env.BOT_TOKEN || !/^[A-Za-z0-9_-]{1,256}$/.test(env.WEBHOOK_SECRET || "")) return new Response("Not configured", { status: 503 });
      if (request.headers.get("X-Setup-Secret") !== env.WEBHOOK_SECRET) return new Response("Forbidden", { status: 403 });
      try {
        const base = "https://api.telegram.org/bot" + env.BOT_TOKEN + "/";
        const me = await fetch(base + "getMe").then(r => r.json());
        if (!me.ok) return new Response("Bot token rejected", { status: 502 });
        const hook = await fetch(base + "setWebhook", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: new URL("/webhook", request.url).href, secret_token: env.WEBHOOK_SECRET, allowed_updates: ["message"] }) }).then(r => r.json());
        if (!hook.ok) return new Response("Webhook setup failed", { status: 502 });
        return Response.json({ ok: true, username: me.result.username });
      } catch { return new Response("Setup failed", { status: 502 }); }
    }
    if (url.pathname !== "/webhook" || request.method !== "POST") return new Response("Not found", { status: 404 });
    if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) return new Response("Not configured", { status: 503 });
    if (request.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) return new Response("Forbidden", { status: 403 });
    let update;
    try { update = await request.json(); } catch { return new Response("Bad request", { status: 400 }); }
    const message = update.message;
    if (!message || message.chat?.type !== "private" || typeof message.text !== "string") return Response.json({ ok: true });
    const command = message.text.trim().split(/\s+/)[0].split("@")[0].toLowerCase();
    let payload;
    switch (command) {
      case "/start": payload = reply(message.chat.id, text.start, appKeyboard()); break;
      case "/app":
      case "/calendar":
      case "/weekend": payload = reply(message.chat.id, "🏁 APEX MOTORSPORT\n\nYour racing calendar is ready.", appKeyboard(command === "/calendar" ? "OPEN CALENDAR APP" : "OPEN APP")); break;
      case "/next": payload = reply(message.chat.id, await nextRace(), appKeyboard()); break;
      case "/help": payload = reply(message.chat.id, text.help, appKeyboard()); break;
      default: payload = reply(message.chat.id, "🏁 Unknown command.\nUse /help to explore APEX.", appKeyboard());
    }
    try { await send(env.BOT_TOKEN, payload); } catch { return new Response("Upstream error", { status: 502 }); }
    return Response.json({ ok: true });
  }
};
