import { pool } from "@/db";
import { copy } from "./copy";
import { transaction, notify, limit } from "./server";
import { after } from "next/server";

export const group = () => process.env.TELEGRAM_MANAGER_CHAT_ID || "";
export const managers = () =>
  (process.env.TELEGRAM_MANAGER_IDS || "")
    .split(",")
    .map((x) => x.trim())
    .filter((x) => /^\d+$/.test(x));
const clean = (x: unknown) =>
  String(x ?? "")
    .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, " ")
    .trim();
const esc = (x: unknown) =>
  clean(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const time = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(date)
    .replaceAll("/", ".")
    .replace(", ", " | ");
export class TelegramRejected extends Error {}
export async function telegram(method: string, body: object) {
  const res = await fetch(
    "https://api.telegram.org/bot" +
      process.env.TELEGRAM_BOT_TOKEN +
      "/" +
      method,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    },
  );
  const data = await res.json();
  if (!data.ok) {
    if (
      method === "editMessageText" &&
      data.error_code === 400 &&
      data.description?.includes("message is not modified")
    )
      return true;
    if (data.ok === false)
      throw new TelegramRejected("Telegram rejected request");
    throw new Error("Telegram unavailable");
  }
  return data.result;
}
export async function privateGroup() {
  const chat = await telegram("getChat", { chat_id: group() });
  if (
    String(chat.id) !== group() ||
    !["group", "supergroup"].includes(chat.type) ||
    chat.username ||
    chat.active_usernames?.length
  )
    throw Error("Invalid destination");
}
const select = `select i.*,coalesce(c.name,l.name,r.name) customer,coalesce(c.phone,l.phone,r.phone) phone,
l.telegram,l.room,l.interest,r.service,r.details,coalesce(c.message,l.message,r.details->>'notes') notes,
k.product->>'name' product from manager_inbox i left join contact_messages c on c.id=i.contact_id
left join leads l on l.id=i.lead_id left join kc_requests r on r.id=i.request_id left join kc_links k on k.id=r.link`;
type Row = {
  id: number;
  version: number;
  customer: string;
  phone: string;
  telegram: string;
  room: string;
  interest: string;
  service: number;
  details?: {
    map?: string;
    address?: string;
    day?: string;
    time?: string;
    size?: string;
  };
  notes: string;
  product: string;
  lang: string;
  source: string;
  status: string;
  manager_name: string;
  created_at: Date;
  accepted_at: Date;
  completed_at: Date;
  message_id: number;
  chat_id: string;
  lease: string;
};
function payload(r: Row) {
  const status: Record<string, string> = {
    NEW: "🟡 Yangi",
    IN_PROGRESS: "🔵 Jarayonda",
    COMPLETED: "✅ Yakunlangan",
    CANCELLED: "❌ Bekor qilingan",
  };
  const source: Record<string, string> = {
    website: "Veb-sayt",
    bot: "Telegram bot",
    app: "Telegram Mini App",
    website_app: "Veb-sayt → Telegram Mini App",
  };
  const text = [
    "🔔 <b>KASHMIR DECOR</b>",
    "",
    "<b>" +
      (r.status === "NEW" ? "Yangi ariza" : "Ariza") +
      " #" +
      String(r.id).padStart(4, "0") +
      "</b>",
    "",
    "👤 Mijoz: " + esc(r.customer),
    r.phone && "📞 Telefon: " + esc(r.phone),
    r.telegram && "Telegram: " + esc(r.telegram),
    "🪟 Xizmat: " + (copy("uz").services[r.service] || "Maslahat"),
    r.details?.address && "Manzil: " + esc(r.details.address.slice(0, 550)),
    r.details?.map &&
    /^https:\/\/www\.google\.com\/maps\?q=[0-9.,-]+$/.test(r.details.map)
      ? '<a href="' + r.details.map + '">📍 Xaritada ochish</a>'
      : null,
    r.details?.day &&
      "Qulay vaqt: " +
        esc(r.details.day) +
        " · " +
        esc(r.details.time?.slice(0, 80)),
    r.details?.size && "O‘lcham: " + esc(r.details.size.slice(0, 80)),
    r.product && "Model: " + esc(r.product),
    r.interest && "Uslub: " + esc(r.interest),
    r.room && "Xona: " + esc(r.room),
    r.notes &&
      "Izoh: " +
        esc(clean(r.notes).slice(0, 500)) +
        (r.notes.length > 500 ? "…" : ""),
    "📍 Manba: " + source[r.source],
    "🌐 Til: " +
      (r.lang === "uz" ? "O‘zbekcha" : r.lang === "ru" ? "Русский" : "English"),
    "🕐 Vaqt: " + time(r.created_at),
    "",
    "Holati: " + status[r.status],
    r.manager_name && "Mas’ul: " + esc(r.manager_name),
    r.accepted_at && "Qabul qilindi: " + time(r.accepted_at),
    r.completed_at && "Yopildi: " + time(r.completed_at),
  ]
    .filter((x) => x != null)
    .join("\n");
  const btn = (text: string, action: string) => ({
    text,
    callback_data: ["ki", r.id, r.version, action].join(":"),
    style:
      action === "cancel"
        ? "danger"
        : action === "contact"
          ? "primary"
          : "success",
  });
  const rows = [];
  if (r.phone || r.telegram) rows.push([btn("📞 Bog‘lanish", "contact")]);
  if (r.status === "NEW")
    rows.push([
      btn("✅ Qabul qilish", "accept"),
      btn("❌ Bekor qilish", "cancel"),
    ]);
  if (r.status === "IN_PROGRESS")
    rows.push([
      btn("✔️ Yakunlash", "finish"),
      btn("❌ Bekor qilish", "cancel"),
    ]);
  return {
    chat_id: group(),
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: rows },
    ...(r.message_id
      ? { message_id: Number(r.message_id) }
      : { protect_content: true }),
  };
}
const fields = {
  contact: "contact_id",
  lead: "lead_id",
  request: "request_id",
  inbox: "id",
};
type Kind = keyof typeof fields;
export async function deliver(kind: Kind = "inbox", id?: number) {
  if (
    !/^-\d+$/.test(group()) ||
    !managers().length ||
    !process.env.TELEGRAM_BOT_TOKEN
  )
    return false;
  const job = (
    await pool.query(
      `update manager_inbox set lease=gen_random_uuid(),lease_until=now()+interval '45 seconds',delivery='sending',attempts=attempts+1
 where id=(select id from manager_inbox where ($1::int is null or ${fields[kind]}=$1) and delivery<>'sent' and due<=now() and (lease_until is null or lease_until<now()) order by due,id limit 1 for update skip locked) returning id,lease`,
      [id ?? null],
    )
  ).rows[0];
  if (!job) return false;
  try {
    const r: Row = (await pool.query(select + " where i.id=$1", [job.id]))
      .rows[0];
    if (r.chat_id && r.chat_id !== group()) throw Error("Group mismatch");
    await privateGroup();
    const result = await telegram(
      r.message_id ? "editMessageText" : "sendMessage",
      payload(r),
    );
    const mid = r.message_id || result.message_id;
    if (!Number.isSafeInteger(Number(mid)) || +mid <= 0)
      throw Error("Missing message");
    const saved = await pool.query(
      `update manager_inbox set message_id=$3,chat_id=$4,lease=null,lease_until=null,attempts=0,delivery=case when version=$5 then 'sent' else 'pending' end,due=now() where id=$1 and lease=$2 returning delivery`,
      [job.id, job.lease, mid, group(), r.version],
    );
    if (!saved.rowCount) console.warn("Manager delivery lease expired", job.id);
  } catch {
    console.warn("Manager delivery deferred", job.id);
    await pool.query(
      "update manager_inbox set lease=null,lease_until=null,delivery='failed',due=now()+make_interval(secs=>least(3600,30*power(2,least(attempts,7)))::int) where id=$1 and lease=$2",
      [job.id, job.lease],
    );
  }
  return true;
}
export function dispatch(kind: Kind, id: number) {
  after(async () => {
    try {
      await deliver(kind, id);
      await deliver();
    } catch {
      console.warn("Inbox temporarily unavailable");
    }
  });
}
type Callback = {
  id: string;
  data: string;
  from: { id: number; first_name?: string; last_name?: string };
  message?: { chat: { id: number; type: string }; message_id: number };
};
export async function callback(q: Callback) {
  const m = /^ki:(\d{1,9}):(\d{1,9}):(accept|finish|cancel|contact)$/.exec(
    q.data || "",
  );
  const uid = String(q.from?.id),
    msg = q.message;
  if (
    !m ||
    !msg ||
    String(msg.chat.id) !== group() ||
    !["group", "supergroup"].includes(msg.chat.type) ||
    !managers().includes(uid) ||
    !(await limit("manager" + uid, 40))
  )
    return;
  const [, key, version, action] = m;
  const answer = (text: string) =>
    telegram("answerCallbackQuery", {
      callback_query_id: q.id,
      text,
      show_alert: true,
    }).catch(() => false);
  await privateGroup();
  const member = await telegram("getChatMember", {
    chat_id: group(),
    user_id: q.from.id,
  });
  if (
    !["member", "administrator", "creator"].includes(member.status) ||
    String(member.user?.id) !== uid
  )
    return;
  const manager =
    clean(
      [q.from.first_name, q.from.last_name].filter(Boolean).join(" "),
    ).slice(0, 100) || uid;
  const row = (
    await pool.query(
      select +
        " where i.id=$1 and i.version=$2 and i.chat_id=$3 and i.message_id=$4",
      [key, version, group(), msg.message_id],
    )
  ).rows[0];
  if (!row) return answer("Ariza allaqachon yangilangan.");
  if (action === "contact")
    return answer(
      [row.phone, row.telegram].filter(Boolean).join("\n") ||
        "Aloqa ma’lumoti yo‘q",
    );
  const result = await transaction(async (c) => {
    const table = row.request_id
      ? "kc_requests"
      : row.lead_id
        ? "leads"
        : "contact_messages";
    const id = row.request_id || row.lead_id || row.contact_id;
    await c.query("select id from " + table + " where id=$1 for update", [id]);
    const current = (
      await c.query(
        "select * from manager_inbox where id=$1 and version=$2 and message_id=$3 and chat_id=$4 for update",
        [key, version, msg.message_id, group()],
      )
    ).rows[0];
    if (
      !current ||
      !["NEW", "IN_PROGRESS"].includes(current.status) ||
      (current.manager_id && current.manager_id !== uid) ||
      (action === "accept" && current.status !== "NEW") ||
      (action === "finish" && current.status !== "IN_PROGRESS")
    )
      return null;
    const code = action === "accept" ? 1 : action === "finish" ? 4 : 5;
    let history = 0;
    if (row.request_id) {
      await c.query(
        "update kc_requests set status=$1,version=version+1,specialist=case when $1=1 then $2 else specialist end where id=$3",
        [code, manager, id],
      );
      history = (
        await c.query(
          "insert into kc_history(request,status,specialist) values($1,$2,$3) returning id",
          [id, code, manager],
        )
      ).rows[0].id;
    } else
      await c.query(
        "update " +
          table +
          " set status=$1" +
          (row.lead_id ? ",updated_at=now()" : "") +
          " where id=$2",
        [code === 1 ? "in_progress" : code === 4 ? "converted" : "closed", id],
      );
    await c.query(
      "update manager_inbox set manager_id=$1,manager_name=$2 where id=$3",
      [uid, manager, key],
    );
    await c.query(
      "insert into manager_actions(inbox_id,manager_id,action) values($1,$2,$3)",
      [key, uid, action],
    );
    return { history };
  });
  if (result) {
    dispatch("inbox", Number(key));
    if (result.history)
      after(async () => {
        await notify(result.history).catch(() => false);
      });
  }
  return answer(
    result ? "Ariza yangilandi." : "Bu arizani o‘zgartirib bo‘lmaydi.",
  );
}
