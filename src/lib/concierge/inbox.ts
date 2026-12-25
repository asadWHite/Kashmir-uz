import { deliverGift } from "./privilege";
import { pool } from "@/db";
import { copy } from "./copy";
import { transaction, notify, limit, origin } from "./server";
import { after } from "next/server";
import { managerOrdersReady, notifyOrder } from "./orders";
import { orderCopy } from "./order-copy";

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
p.state gift,p.commission,p.revenue_uzs,p.payout_uzs,f.inviter,concat_ws(' + ',k.product->>'name',k.product->'second'->>'name') product from manager_inbox i left join contact_messages c on c.id=i.contact_id
left join leads l on l.id=i.lead_id left join kc_requests r on r.id=i.request_id left join kc_links k on k.id=r.link left join kp_claims p on p.request=r.id left join kp_referrals f on f.uid=p.uid`;
type Row = {
  request_id?: number;
  order?: {stage:number; version:number};
  orderEnabled?: boolean;
  gift?: string;
  commission: boolean;
  revenue_uzs: string | null;
  payout_uzs: string | null;
  inviter?: string;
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
function contactButtons(r: Pick<Row, "phone" | "telegram">) {
  const raw = clean(r.phone).replace(/[\s().-]/g, "");
  const phone = /^\+[1-9]\d{7,14}$/.test(raw)
    ? raw
    : /^998\d{9}$/.test(raw)
      ? "+" + raw
      : /^\d{9}$/.test(raw)
        ? "+998" + raw
        : "";
  const handle = clean(r.telegram).replace(/^(?:@|https:\/\/t\.me\/)/i, "");
  const buttons = [];
  if (phone)
    buttons.push({
      text: "📞 Qo‘ng‘iroq qilish",
      url:
        (origin() || "https://kashmirdecor.uz") +
        "/api/concierge/call#" +
        encodeURIComponent(phone),
      style: "primary",
    });
  if (/^[a-zA-Z][a-zA-Z0-9_]{4,31}$/.test(handle))
    buttons.push({
      text: "💬 Telegram",
      url: "https://t.me/" + handle,
      style: "primary",
    });
  return buttons;
}
const orderLabels = orderCopy("uz").stages;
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
    r.gift
      ? "<b>KASHMIR PRIVILEGE</b> · KASHMIR DECOR"
      : "🔔 <b>KASHMIR DECOR</b>",
    "\n<b>" +
      (r.status === "NEW" ? "Yangi ariza" : "Ariza") +
      (r.request_id ? " #" : " · WEB #") +
      String(r.request_id ?? r.id).padStart(4, "0") +
      "</b>",
    "\n👤 Mijoz: " + esc(r.customer),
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
        (r.details.time ? " · " + esc(r.details.time.slice(0, 80)) : ""),
    r.details?.size && "O‘lcham: " + esc(r.details.size.slice(0, 80)),
    r.product && "Model: " + esc(r.product),
    r.interest && "Uslub: " + esc(r.interest),
    r.room && "Xona: " + esc(r.room),
    r.notes &&
      "Izoh: " +
        esc(clean(r.notes).slice(0, 500)) +
        (r.notes.length > 500 ? "…" : ""),
    "📍 Manba: " + (r.gift ? "Referral · " : "") + source[r.source],
    r.gift && "Taklif qiluvchi: " + esc(r.inviter),
    r.gift &&
      (r.commission ? "3% mukofot: " : "Sovg‘a: ") +
        {
          pending: "Kutilmoqda",
          approved: "Tasdiqlandi",
          given: r.commission ? "To‘langan" : "Topshirildi",
          cancelled: "Bekor qilindi",
        }[r.gift],
    r.commission &&
      r.gift === "pending" &&
      r.status === "COMPLETED" &&
      "To‘langan summani shu xabarga javob qilib kiriting: /revenue SUMMA",
    r.commission &&
      r.revenue_uzs &&
      "Xarid: " + Number(r.revenue_uzs).toLocaleString("ru-RU") + " so‘m",
    r.commission &&
      r.revenue_uzs &&
      "Taklif qiluvchiga 3%: " +
        Number(
          r.payout_uzs ?? Math.round((Number(r.revenue_uzs) * 3) / 100),
        ).toLocaleString("ru-RU") +
        " so‘m",
    "🌐 Til: " +
      (r.lang === "uz" ? "O‘zbekcha" : r.lang === "ru" ? "Русский" : "English"),
    "🕐 Vaqt: " + time(r.created_at),
    "\nAriza holati: " + status[r.status],
    r.order && "KASHMIR ORDER · KD-" + String(r.request_id).padStart(5,"0"),
    r.order && "Buyurtma bosqichi: " + orderLabels[r.order.stage],
    r.manager_name && "Mas’ul: " + esc(r.manager_name),
    r.accepted_at && "Qabul qilindi: " + time(r.accepted_at),
    r.completed_at && "Yopildi: " + time(r.completed_at),
  ]
    .filter(Boolean)
    .join("\n");
  const btn = (text: string, action: string) => ({
    text,
    callback_data: ["ki", r.id, r.version, action].join(":"),
    style:
      action === "cancel" || action === "void"
        ? "danger"
        : action === "contact"
          ? "primary"
          : "success",
  });
  const rows = [];
  const contacts = contactButtons(r);
  if (contacts.length) rows.push(contacts);
  if (r.status === "NEW") {
    const controls = [btn("✅ Qabul qilish", "accept")];
    if (!r.order || r.order.stage === 6)
      controls.push(btn("❌ Bekor qilish", "cancel"));
    rows.push(controls);
  }
  // Keep the order action above the separate request/commission controls.
  if (r.orderEnabled && r.request_id &&
      (r.status === "IN_PROGRESS" || r.status === "COMPLETED")) {
    if (!r.order) rows.push([btn("Buyurtmani tasdiqlash", "ordercreate")]);
    else if (r.order.stage < 5)
      rows.push([btn("✓ " + orderLabels[r.order.stage + 1], "ordernext")]);
  }
  if (r.status === "IN_PROGRESS") {
    if (!r.order || r.order.stage === 6)
      rows.push([
        btn(r.request_id ? "Arizani yopish" : "✔️ Yakunlash", "finish"),
        btn("❌ Bekor qilish", "cancel"),
      ]);
    else if (r.order.stage === 5)
      rows.push([btn("Arizani yopish", "finish")]);
  }
  if (
    r.gift === "pending" &&
    r.status === "COMPLETED" &&
    (!r.commission || r.revenue_uzs)
  )
    rows.push([btn("To‘langan buyurtmani tasdiqlash", "sale")]);
  if (r.gift === "approved")
    rows.push([
      btn(r.commission ? "Mukofot to‘landi" : "Sovg‘a topshirildi", "gift"),
    ]);
  if (r.gift === "pending" || r.gift === "approved")
    rows.push([
      btn(
        r.commission ? "Mukofotni bekor qilish" : "Sovg‘ani bekor qilish",
        "void",
      ),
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
    if (r.request_id && await managerOrdersReady()) {
      r.orderEnabled=true;
      r.order=(await pool.query("select stage,version from kc_orders where request=$1",[r.request_id])).rows[0];
    }
    if (r.chat_id && String(r.chat_id) !== group()) throw Error("Group mismatch");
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
  const m =
    /^ki:(\d{1,9}):(\d{1,9}):(accept|finish|cancel|contact|sale|gift|void|ordercreate|ordernext)$/.exec(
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
  const answer = (text: string, showAlert = true) =>
    telegram("answerCallbackQuery", {
      callback_query_id: q.id,
      text,
      show_alert: showAlert,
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
  // Previously delivered callback keyboards can refresh in place.
  if (action === "contact") {
    if (!contactButtons(row).length) return answer("Aloqa ma’lumoti yo‘q.");
    await pool.query(
      "update manager_inbox set delivery='pending',due=now() where id=$1 and version=$2",
      [key, version],
    );
    dispatch("inbox", Number(key));
    return answer("Yangilandi. Aloqa tugmasini qayta bosing.", false);
  }
  const orderAction = action === "ordercreate" || action === "ordernext";
  const closing = action === "finish" || action === "cancel";
  const checkOrder = row.request_id && (orderAction || closing) && await managerOrdersReady();
  if (orderAction && !checkOrder)
    return answer("Buyurtma tizimi hozircha mavjud emas.");
  const result = await transaction(async (c):Promise<{history:number;orderEvent?:number}|null> => {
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
    if (checkOrder && closing) {
      const order = (await c.query("select stage from kc_orders where request=$1 for update", [id])).rows[0];
      if (order && (order.stage < 5 || (order.stage === 5 && action === "cancel")))
        return null;
    }
    if (orderAction) {
      if (!current || !current.request_id || !["IN_PROGRESS","COMPLETED"].includes(current.status) ||
          (current.manager_id && String(current.manager_id)!==uid)) return null;
      const request=(await c.query("select status from kc_requests where id=$1",[id])).rows[0];
      if(!request||request.status===5)return null;
      const old=(await c.query("select * from kc_orders where request=$1 for update",[id])).rows[0];
      if(action==="ordercreate"?Boolean(old):(!old||old.stage>=5))return null;
      const stage=old?old.stage+1:0;
      if(old)await c.query("update kc_orders set stage=$2,version=version+1,updated=now() where request=$1",[id,stage]);
      else await c.query("insert into kc_orders(request,stage) values($1,0)",[id]);
      const snapshot={stage,total:old?.total==null?null:String(old.total),paid:String(old?.paid??0),installation:old?.installation??"",public_note:old?.public_note??""};
      const event=(await c.query("insert into kc_order_events(request,manager_uid,stage,snapshot) values($1,$2,$3,$4) returning id",[id,uid,stage,snapshot])).rows[0].id;
      await c.query("insert into manager_actions(inbox_id,manager_id,action) values($1,$2,$3)",[key,uid,"order_stage="+stage]);
      await c.query("update manager_inbox set version=version+1,delivery='pending',due=now(),attempts=0 where id=$1",[key]);
      return {history:0,orderEvent:event};
    }
    if (
      current &&
      row.request_id &&
      ["sale", "gift", "void"].includes(action)
    ) {
      await c.query(
        "select uid from kp_referrals where uid=(select uid from kp_claims where request=$1) for update",
        [id],
      );
      const next =
        action === "sale"
          ? "approved"
          : action === "gift"
            ? "given"
            : "cancelled";
      const changed = await c.query(
        `update kp_claims set state=$2, payout_uzs=case when commission and $2='approved' then round(revenue_uzs::numeric*0.03)::bigint else payout_uzs end,
        notice_due=case when $2='approved' then now() end where request=$1 and
        (($2='approved' and $3='COMPLETED' and state='pending' and (not commission or revenue_uzs>0) and (commission or not exists(select 1 from kp_claims x where x.uid=kp_claims.uid and not x.commission and x.state in ('approved','given'))))
        or ($2='given' and state='approved') or ($2='cancelled' and state in ('pending','approved')))`,
        [id, next, current.status],
      );
      if (!changed.rowCount) return null;
      await c.query(
        "insert into kp_history(request,state,actor) values($1,$2,$3)",
        [id, next, uid],
      );
      await c.query(
        "update manager_inbox set version=version+1,delivery='pending',due=now(),attempts=0 where id=$1",
        [key],
      );
      return { history: 0 };
    }
    if (
      !current ||
      !["NEW", "IN_PROGRESS"].includes(current.status) ||
      (current.manager_id && String(current.manager_id) !== uid) ||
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
    if (action === "sale")
      after(async () => {
        await deliverGift().catch(() => console.warn("Gift notice deferred"));
      });
    const event = result.orderEvent;
    if (event)
      after(async () => { await notifyOrder(event).catch(() => false); });
    if (result.history)
      after(async () => {
        await notify(result.history).catch(() => false);
      });
  }
  return answer(
    result
      ? orderAction ? "Buyurtma bosqichi yangilandi." : action === "accept"
        ? "Ariza qabul qilindi."
        : "Ariza yangilandi."
      : "Bu arizani o‘zgartirib bo‘lmaydi.",
    !result,
  );
}

// Reply to the original manager notification so an amount cannot attach to another order.
export async function privilegeAmount(m: {
  chat: { id: number; username?: string };
  from?: { id: number; is_bot?: boolean };
  sender_chat?: unknown;
  text?: string;
  reply_to_message?: { message_id: number };
}) {
  const match = /^\/(giftcost|revenue)(?:@(\w+))? (\d{1,12})$/i.exec(
    m.text?.trim() || "",
  );
  if (!match) return false;
  const uid = m.from?.id;
  if (
    match[2] &&
    match[2].toLowerCase() !==
      process.env.NEXT_PUBLIC_CONCIERGE_BOT?.toLowerCase()
  )
    return true;
  if (
    !uid ||
    m.from?.is_bot ||
    m.sender_chat ||
    m.chat.username ||
    !m.reply_to_message ||
    String(m.chat.id) !== group() ||
    !managers().includes(String(uid)) ||
    !(await limit("kp:amount:" + uid, 30))
  )
    return true;
  await privateGroup();
  const member = await telegram("getChatMember", {
    chat_id: group(),
    user_id: uid,
  });
  if (
    String(member.user?.id) !== String(uid) ||
    !["creator", "administrator", "member"].includes(member.status)
  )
    return true;
  const cost = match[1].toLowerCase() === "giftcost",
    field = cost ? "cost_uzs" : "revenue_uzs";
  const inboxId = await transaction(async (c) => {
    const inbox = (
      await c.query(
        "select id,request_id,status from manager_inbox where chat_id=$1 and message_id=$2 for update",
        [group(), m.reply_to_message!.message_id],
      )
    ).rows[0];
    if (!inbox) return;
    const changed = await c.query(
      `update kp_claims set ${field}=$1 where request=$2 and (
      (commission and $3=false and $4='COMPLETED' and state='pending' and $1::bigint>0 and revenue_uzs is distinct from $1)
      or (not commission and ${field} is null and state=any($5::text[]))) returning commission`,
      [
        match[3],
        inbox.request_id,
        cost,
        inbox.status,
        cost ? ["given"] : ["approved", "given"],
      ],
    );
    if (!changed.rowCount) return;
    if (changed.rows[0].commission) {
      await c.query(
        "insert into manager_actions(inbox_id,manager_id,action) values($1,$2,$3)",
        [inbox.id, uid, "revenue_uzs=" + match[3]],
      );
      await c.query(
        "update manager_inbox set version=version+1,delivery='pending',due=now() where id=$1",
        [inbox.id],
      );
      return inbox.id;
    }
    await c.query(
      "insert into kp_history(request,state,actor) values($1,$2,$3)",
      [inbox.request_id, field, uid],
    );
  });
  if (inboxId) dispatch("inbox", inboxId);
  return true;
}

/** Refresh an older delivered card without creating an order or sending a new group message. */
export async function orderRefresh(m:{
 chat:{id:number;type:string;username?:string};from?:{id:number;is_bot?:boolean};sender_chat?:unknown;text?:string;reply_to_message?:{message_id:number}
}) {
 const match=/^\/order(?:@(\w+))?$/i.exec(m.text?.trim()||"");
 if(!match)return false;
 if(match[1]&&match[1].toLowerCase()!==process.env.NEXT_PUBLIC_CONCIERGE_BOT?.toLowerCase())return true;
 const uid=m.from?.id;
 if(!uid||m.from?.is_bot||m.sender_chat||m.chat.username||String(m.chat.id)!==group()||!m.reply_to_message||!managers().includes(String(uid))||!(await limit("manager-order-refresh"+uid,15)))return true;
 await privateGroup();
 const member=await telegram("getChatMember",{chat_id:group(),user_id:uid});
 if(String(member.user?.id)!==String(uid)||!["member","administrator","creator"].includes(member.status))return true;
 const r=(await pool.query("update manager_inbox set version=version+1,delivery='pending',due=now(),attempts=0 where chat_id=$1 and message_id=$2 and request_id is not null returning id",[group(),m.reply_to_message.message_id])).rows[0];
 if(r)dispatch("inbox",r.id);
 return true;
}
