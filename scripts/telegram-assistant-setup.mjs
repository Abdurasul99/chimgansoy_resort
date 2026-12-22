/**
 * Вебхук и профиль бота @ChimganDarbazaChatBot — консьержа курорта, который
 * отвечает гостям в своём чате и передаёт их в официальный аккаунт
 * @chimgandarbaza (src/lib/assistant-bot.ts).
 *
 * Берёт TELEGRAM_ASSISTANT_BOT_TOKEN и TELEGRAM_ASSISTANT_WEBHOOK_SECRET из
 * окружения или из .env.local. Секрет должен совпадать с тем, что лежит на
 * сервере в /etc/chimgandarbaza.env, иначе маршрут ответит 403.
 *
 *   node scripts/telegram-assistant-setup.mjs set      # https://chimgandarbaza.uz/api/telegram/assistant
 *   node scripts/telegram-assistant-setup.mjs info     # состояние вебхука, ошибки, очередь
 *   node scripts/telegram-assistant-setup.mjs me       # getMe — проверить токен
 *   node scripts/telegram-assistant-setup.mjs meta     # описание и команда /start
 *   node scripts/telegram-assistant-setup.mjs delete   # ⚠️ бот перестанет отвечать гостям
 *
 * На Mac удобно так: node --env-file=<файл с двумя переменными> scripts/telegram-assistant-setup.mjs info
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_URL = "https://chimgandarbaza.uz/api/telegram/assistant";

function env(name) {
  if (process.env[name]) return process.env[name].trim();
  try {
    const txt = readFileSync(join(root, ".env.local"), "utf8");
    const m = txt.match(new RegExp(`^${name}=(.*)$`, "m"));
    return m ? m[1].trim().replace(/^"(.*)"$/, "$1") : "";
  } catch {
    return "";
  }
}

const TOKEN = env("TELEGRAM_ASSISTANT_BOT_TOKEN");
const SECRET = env("TELEGRAM_ASSISTANT_WEBHOOK_SECRET");
if (!TOKEN) {
  console.error("✗ TELEGRAM_ASSISTANT_BOT_TOKEN не задан");
  process.exit(1);
}

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  }).then((r) => r.json());

const [cmd, arg] = process.argv.slice(2);

switch (cmd) {
  case "set": {
    if (!SECRET) {
      console.error("✗ TELEGRAM_ASSISTANT_WEBHOOK_SECRET не задан — без него маршрут отвечает 503");
      process.exit(1);
    }
    const url = arg || DEFAULT_URL;
    const res = await api("setWebhook", {
      url,
      secret_token: SECRET,
      // Бот работает только в своём чате: бизнес-обновления не нужны.
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: true,
    });
    console.log(res.ok ? `✓ Вебхук → ${url}` : `✗ ${res.description}`);
    break;
  }
  case "info": {
    const res = await api("getWebhookInfo");
    const r = res.result ?? {};
    console.log(
      JSON.stringify(
        {
          url: r.url,
          pending_update_count: r.pending_update_count,
          allowed_updates: r.allowed_updates,
          last_error_date: r.last_error_date ? new Date(r.last_error_date * 1000).toISOString() : undefined,
          last_error_message: r.last_error_message,
        },
        null,
        2,
      ),
    );
    break;
  }
  case "me": {
    const res = await api("getMe");
    const r = res.result ?? res;
    console.log(JSON.stringify({ id: r.id, username: r.username, first_name: r.first_name }, null, 2));
    break;
  }
  case "meta": {
    const r1 = await api("setMyCommands", { commands: [{ command: "start", description: "Начать / Boşlaş / Start" }] });
    const r2 = await api("setMyShortDescription", {
      // Без «ИИ-помощника» — владелец, 08.12.2026: гостю бот — консьерж курорта.
      short_description: "Горный курорт CHIMGAN DARBAZA: домики, цены и свободные даты, фото, локация, бронирование 🏔",
    });
    const r3 = await api("setMyDescription", {
      description:
        "CHIMGAN DARBAZA — горный курорт в Чимгане, 1700 м, около 1,5 часа от центра Ташкента 🏔\n\nОтвечаем сразу, на русском, узбекском и английском: домики и свободные даты по шахматке, цены, фото, локация, тюбинг, бронирование и отмена.\n\nНужен администратор — напишите «позовите администратора» или сразу t.me/chimgandarbaza",
    });
    console.log([r1, r2, r3].every((r) => r.ok) ? "✓ Описание и /start заданы" : JSON.stringify([r1, r2, r3]));
    break;
  }
  case "delete": {
    const res = await api("deleteWebhook", { drop_pending_updates: false });
    console.log(res.ok ? "✓ Вебхук снят — бот НЕ отвечает гостям. Вернуть: … set" : `✗ ${res.description}`);
    break;
  }
  default:
    console.log("Команды: set [url] | info | me | meta | delete");
}
