import { pool } from "@/db";
import type { PoolClient } from "pg";
import { copy, language } from "./copy";
import { getSession } from "@/lib/auth";
export async function transaction<T>(f: (c: PoolClient) => Promise<T>) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await f(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
export async function admin() {
  const s = await getSession();
  if (!s?.sessionId || s.role !== "admin") return null;
  return (
    await pool.query(
      "select admin_user_id from admin_sessions where id=$1 and admin_user_id=$2 and logout_at is null and expires_at>now()",
      [s.sessionId, s.sub],
    )
  ).rows[0]?.admin_user_id;
}
export async function limit(key: string, max: number) {
  const r = await pool.query(
    `insert into kc_limits values($1,1,now()+interval '1 minute') on conflict(bucket) do update set hits=case when kc_limits.expires<now() then 1 else kc_limits.hits+1 end,expires=case when kc_limits.expires<now() then excluded.expires else kc_limits.expires end returning hits`,
    [key],
  );
  return r.rows[0].hits <= max;
}
export async function send(
  uid: string,
  message:
    | string
    | {
        text: string;
        entities: { type: string; offset: number; length: number }[];
        link_preview_options: { is_disabled: boolean };
      },
  keyboard?: unknown,
  photo?: string,
) {
  const content = typeof message === "string" ? { text: message } : message;
  // Text fallback keeps the launch button available if Telegram rejects the image.
  if (photo) {
    const image = await fetch(
      "https://api.telegram.org/bot" +
        process.env.TELEGRAM_BOT_TOKEN +
        "/sendPhoto",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: uid,
          photo,
          caption: content.text,
          reply_markup: keyboard,
        }),
        signal: AbortSignal.timeout(6000),
      },
    );
    if (image.ok) return (await image.json()).ok;
    if (image.status !== 400) return false;
  }
  const res = await fetch(
    "https://api.telegram.org/bot" +
      process.env.TELEGRAM_BOT_TOKEN +
      "/sendMessage",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: uid,
        ...content,
        reply_markup: keyboard,
      }),
      signal: AbortSignal.timeout(4500),
    },
  );
  return res.ok && (await res.json()).ok;
}
export async function notify(id: number) {
  const h = (
    await pool.query(
      `update kc_history h set delivery='sending' from kc_requests r,kc_customers c where h.id=$1 and h.request=r.id and r.uid=c.uid and h.delivery in ('pending','failed') returning h.*,c.uid,c.lang,r.service`,
      [id],
    )
  ).rows[0];
  if (!h) return false;
  const t = copy(language(h.lang));
  const ok = await send(
    h.uid,
    [
      t.services[h.service] + "  ·  № " + h.request,
      t.status[h.status],
      h.appointment
        ? t.appointment + " · " + h.appointment.replace("T", " ")
        : "",
      h.reply || (h.status === 0 ? t.follow : ""),
    ]
      .filter(Boolean)
      .join("\n\n"),
    origin()
      ? {
          inline_keyboard: [
            [
              {
                text: t.nav[2],
                web_app: { url: origin() + "/concierge?tab=requests" },
              },
            ],
          ],
        }
      : undefined,
  ).catch(() => false);
  await pool.query("update kc_history set delivery=$2 where id=$1", [
    id,
    ok ? "sent" : "failed",
  ]);
  return ok;
}
export function origin() {
  const host =
    process.env.CONCIERGE_ORIGIN ||
    (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL
      ? "https://" + process.env.VERCEL_BRANCH_URL
      : "");
  return /^https:\/\/[a-zA-Z0-9.-]+$/.test(host) ? host : "";
}
