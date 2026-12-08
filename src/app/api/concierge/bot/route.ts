import { pool } from "@/db";
import { equal, uuid } from "@/lib/concierge/security";
import { copy, language, languages } from "@/lib/concierge/copy";
import { limit, send, transaction, origin } from "@/lib/concierge/server";
import { getSettings } from "@/lib/data";
export async function POST(req: Request) {
  if (
    !equal(
      req.headers.get("x-telegram-bot-api-secret-token") || "",
      process.env.TELEGRAM_WEBHOOK_SECRET || "",
    )
  )
    return new Response(null, { status: 403 });
  const { message: m, update_id: update } = await req.json();
  const ok = () => new Response("ok");
  if (
    m?.chat?.type !== "private" ||
    m.from?.id !== m.chat.id ||
    !Number.isSafeInteger(update) ||
    !m.text
  )
    return ok();
  const uid = String(m.chat.id),
    [cmd, arg] = String(m.text).split(" ");
  const choice = ["🇺🇿 O‘zbekcha", "🇷🇺 Русский", "🇬🇧 English"];
  const lang = languages[choice.indexOf(m.text)];
  if (!lang && !["/start", "/language", "/showroom", "/contact"].includes(cmd))
    return ok();
  if (!(await limit("bot" + uid, 20))) return ok();
  const state = await transaction(async (c) => {
    const event = await c.query(
      "insert into kc_events(kind,update_id) values($1,$2) on conflict do nothing",
      [cmd === "/start" ? "start" : "command", update],
    );
    if (!event.rowCount) return;
    const l = (
      await c.query(
        "insert into kc_customers(uid,lang) values($1,coalesce($2,'uz')) on conflict(uid) do update set lang=coalesce($2,kc_customers.lang) returning lang",
        [uid, lang || null],
      )
    ).rows[0].lang;
    const link = uuid(arg || "")
      ? (
          await c.query(
            "update kc_links set uid=$1 where id=$2 and (uid is null or uid=$1) and created>now()-interval '7 days' returning id,product,service",
            [uid, arg],
          )
        ).rows[0]
      : null;
    if (link)
      await c.query("update kc_events set link=$1 where update_id=$2", [
        link.id,
        update,
      ]);
    return { l: language(l), link };
  });
  if (!state) return ok();
  const t = copy(state.l),
    s = await getSettings(state.l);
  const base = origin();
  const info = [s.address, s.workingHours, s.phone, s.mapsHref]
    .filter(Boolean)
    .join("\n");
  const name = String(m.from.first_name || "")
    .replace(/[\r\n]/g, " ")
    .slice(0, 48);
  const model = state.link?.product?.name;
  const welcome = [
    t.greeting + (name ? ", " + name : "") + "!",
    model ? t.chosen + " — " + model : "",
    model ? t.descriptions[state.link.service] : t.welcome,
  ]
    .filter(Boolean)
    .join("\n\n");
  const contact = s.telegramUrl
    .split(/[?#]/)[0]
    .replace(/\/$/, "")
    .toLowerCase();
  const specialist =
    /^https:\/\/t\.me\//.test(contact) &&
    contact !==
      "https://t.me/" + process.env.NEXT_PUBLIC_CONCIERGE_BOT?.toLowerCase();
  const text =
    cmd === "/language"
      ? t.language
      : cmd === "/showroom"
        ? info
        : cmd === "/contact"
          ? [t.contact, s.phone, specialist ? s.telegramUrl : ""]
              .filter(Boolean)
              .join("\n")
          : welcome;
  const keyboard =
    cmd === "/language"
      ? { keyboard: [choice], one_time_keyboard: true, resize_keyboard: true }
      : {
          inline_keyboard: [
            [
              {
                text: model
                  ? state.link.service === 3
                    ? t.quote
                    : t.services[state.link.service]
                  : t.open,
                web_app: {
                  url:
                    base +
                    "/concierge" +
                    (state.link ? "?link=" + state.link.id : ""),
                },
              },
            ],
            ...(specialist ? [[{ text: t.contact, url: s.telegramUrl }]] : []),
          ],
        };
  if (
    !base?.startsWith("https://") ||
    !(await send(
      uid,
      text,
      keyboard,
      cmd === "/start" && !model ? base + "/assets/interior-03.jpg" : undefined,
    ).catch(() => false))
  ) {
    await pool.query("delete from kc_events where update_id=$1", [update]);
    return new Response(null, { status: 503 });
  }
  return ok();
}
