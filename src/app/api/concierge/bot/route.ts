import {posterInline,posterShare} from "@/lib/invite/sharing";
import { campaignReferral } from "@/lib/concierge/privilege-campaign";
import {
  attribute,
  inline,
  invite,
  privateCallback,
  show,
} from "@/lib/concierge/privilege";
import { reportCommand } from "@/lib/concierge/reports";
import { callback, dispatch, privilegeAmount } from "@/lib/concierge/inbox";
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
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object")
    return new Response(null, { status: 400 });
  const { message: m, update_id: update, callback_query: q } = data;
  const ok = () => new Response("ok");
  if (data.inline_query) {
    if(!await posterInline(data.inline_query)) await inline(data.inline_query);
    return ok();
  }
  if (q) {
    try {
      if (!await posterShare(q) && !(await privateCallback(q))) await callback(q);
    } catch {
      console.warn("Manager callback deferred");
      return new Response(null, { status: 503 });
    }
    return ok();
  }
  if (
    ["group", "supergroup"].includes(m?.chat?.type) &&
    Number.isSafeInteger(update)
  ) {
    try {
      if ((await privilegeAmount(m)) || (await reportCommand(m, update)))
        return ok();
    } catch {
      console.warn("Report command deferred");
      return new Response(null, { status: 503 });
    }
  }
  // Only reveal the current chat ID, never IDs of other group members.
  const target = "/id@" + process.env.NEXT_PUBLIC_CONCIERGE_BOT?.toLowerCase();
  if (
    Number.isSafeInteger(m?.chat?.id) &&
    Number.isSafeInteger(update) &&
    !m.from?.is_bot &&
    ((m.chat.type === "private" &&
      m.from?.id === m.chat.id &&
      m.text === "/id") ||
      (["group", "supergroup"].includes(m.chat.type) &&
        !m.chat.username &&
        String(m.text).toLowerCase() === target))
  ) {
    if (await limit("id" + m.chat.id, 5))
      await send(String(m.chat.id), "ID · " + m.chat.id).catch(() => false);
    return ok();
  }
  if (
    m?.chat?.type !== "private" ||
    m.from?.id !== m.chat.id ||
    !Number.isSafeInteger(update) ||
    (!m.text && !m.contact)
  )
    return ok();
  const uid = String(m.chat.id),
    [cmd, arg] = String(m.text).split(" ");
  if (m.contact) {
    if (m.contact.user_id !== m.from.id || !(await limit("submit" + uid, 5)))
      return ok();
    const phone =
      "+" +
      String(m.contact.phone_number)
        .replace(/^\+/, "")
        .replace(/[ ()-]/g, "");
    const name = String(m.from.first_name || "")
      .trim()
      .slice(0, 80);
    if (!name || !/^\+[1-9]\d{7,14}$/.test(phone)) return ok();
    const result = await transaction(async (c) => {
      const once = await c.query(
        "insert into kc_events(kind,update_id,uid,entry) select 'command',$1,uid,'unknown' from kc_customers where uid=$2 on conflict do nothing",
        [update, uid],
      );
      if (!once.rowCount) return;
      const user = (
        await c.query(
          "update kc_customers set request_until=null,name=$2,phone=$3 where uid=$1 and request_until>now() returning lang",
          [uid, name, phone],
        )
      ).rows[0];
      if (!user) return;
      await c.query("select set_config('kashmir.channel','bot',true)");
      const r = (
        await c.query(
          "insert into kc_requests(uid,nonce,service,name,phone,details) values($1,gen_random_uuid(),0,$2,$3,'{}') returning id",
          [uid, name, phone],
        )
      ).rows[0];
      const h = (
        await c.query(
          "insert into kc_history(request,status) values($1,0) returning id",
          [r.id],
        )
      ).rows[0];
      return { id: r.id, history: h.id, lang: language(user.lang) };
    });
    if (result) {
      dispatch("request", result.id);
      const t = copy(result.lang);
      const sent = await send(
        uid,
        t.sent +
          " " +
          t.follow +
          "\n\n" +
          invite(result.lang).text +
          "\nhttps://t.me/" +
          process.env.NEXT_PUBLIC_CONCIERGE_BOT +
          "?start=privilege",
        { remove_keyboard: true },
      ).catch(() => false);
      if (sent)
        await pool.query("update kc_history set delivery='sent' where id=$1", [
          result.history,
        ]);
    }
    return ok();
  }
  const choice = ["🇺🇿 O‘zbekcha", "🇷🇺 Русский", "🇬🇧 English"];
  const lang = languages[choice.indexOf(m.text)];
  if (
    !lang &&
    !["/start", "/request", "/language", "/showroom", "/contact"].includes(cmd)
  )
    return ok();
  if (!(await limit("bot" + uid, 20))) return ok();
  const posterStart = cmd === "/start" && /^invite_[a-f0-9]{32}$/.test(arg || "");
  const state = await transaction(async (c) => {
    const event = await c.query(
      "insert into kc_events(kind,update_id) values($1,$2) on conflict do nothing",
      [cmd === "/start" ? "start" : "command", update],
    );
    if (!event.rowCount) return;
    const fresh = await c.query(
      "insert into kc_customers(uid,lang) values($1,coalesce($2,'uz')) on conflict(uid) do nothing returning lang",
      [uid, lang || null],
    );
    const l =
      fresh.rows[0]?.lang ??
      (
        await c.query(
          "update kc_customers set lang=coalesce($2,lang) where uid=$1 returning lang",
          [uid, lang || null],
        )
      ).rows[0].lang;
    if (cmd === "/request")
      await c.query(
        "update kc_customers set request_until=now()+interval '10 minutes' where uid=$1",
        [uid],
      );
    else
      await c.query(
        "update kc_customers set request_until=null where uid=$1 and request_until is not null",
        [uid],
      );
    const link = uuid(arg || "")
      ? (
          await c.query(
            "update kc_links set uid=$1 where id=$2 and (uid is null or uid=$1) and created>now()-interval '7 days' returning id,product,service,campaign",
            [uid, arg],
          )
        ).rows[0]
      : null;
    if (fresh.rowCount && cmd === "/start" && arg)
      await attribute(
        c,
        uid,
        link ? "p_" + campaignReferral(link.campaign) : posterStart ? "p_" + arg.slice(7) : arg,
      );
    await c.query(
      "update kc_events set link=$1, uid=$2, entry=$3 where update_id=$4",
      [
        link?.id ?? null,
        uid,
        link ? "site" : cmd === "/start" && !arg ? "direct" : "unknown",
        update,
      ],
    );
    return { l: language(l), link };
  });
  if (!state) return ok();
  if (posterStart || (cmd === "/start" && arg === "privilege")) {
    await show(Number(uid), state.l, "menu");
    return ok();
  }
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
    cmd === "/request"
      ? t.sharePrompt
      : cmd === "/language"
        ? t.language
        : cmd === "/showroom"
          ? info
          : cmd === "/contact"
            ? [t.contact, s.phone, specialist ? s.telegramUrl : ""]
                .filter(Boolean)
                .join("\n")
            : welcome;
  const keyboard =
    cmd === "/request"
      ? {
          keyboard: [[{ text: t.share, request_contact: true }]],
          one_time_keyboard: true,
          resize_keyboard: true,
        }
      : cmd === "/language"
        ? { keyboard: [choice], one_time_keyboard: true, resize_keyboard: true }
        : {
            inline_keyboard: [
              [
                {
                  text: state.link
                    ? state.link.service === 3
                      ? t.quote
                      : t.services[state.link.service]
                    : t.open,
                  style: "primary",
                  web_app: {
                    url:
                      base +
                      "/concierge" +
                      (state.link
                        ? "?link=" + state.link.id + "&compose=1"
                        : ""),
                  },
                },
              ],
              ...(specialist
                ? [[{ text: t.contact, url: s.telegramUrl, style: "success" }]]
                : []),
              [invite(state.l)],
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
