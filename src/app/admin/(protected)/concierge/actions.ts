"use server";
import {
  admin,
  transaction,
  notify,
  limit,
  origin,
} from "@/lib/concierge/server";
import { dispatch } from "@/lib/concierge/inbox";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
async function staff() {
  const actor = await admin();
  if (!actor || !(await limit("staff" + actor, 50)))
    throw Error("Unauthorized");
  return actor;
}
export async function retry(f: FormData) {
  await staff();
  await notify(Number(f.get("history")));
  revalidatePath("/admin/concierge");
}
export async function update(f: FormData) {
  const actor = await staff();
  const v = (k: string) =>
    String(f.get(k) || "")
      .trim()
      .slice(0, 800);
  const id = Number(v("id")),
    status = Number(v("status")),
    specialist = v("specialist"),
    appointment = status === 3 ? v("appointment") : "",
    reply = v("reply"),
    note = v("note");
  if (
    ![0, 1, 2, 3, 4, 5].includes(status) ||
    (status === 3 && !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(appointment))
  )
    redirect("/admin/concierge?error=date");
  const h = await transaction(async (c) => {
    const old = (
      await c.query(
        "select * from kc_requests where id=$1 and version=$2 for update",
        [id, Number(v("version"))],
      )
    ).rows[0];
    if (!old) return null;
    const visible =
      old.status !== status ||
      !!reply ||
      (old.appointment || "") !== appointment;
    await c.query(
      "update kc_requests set version=version+1,status=$2,specialist=$3,appointment=$4,reply=coalesce(nullif($5,''),reply) where id=$1",
      [id, status, specialist, appointment, reply],
    );
    const history = await c.query(
      "insert into kc_history(request,actor,status,specialist,appointment,note,reply,delivery) values($1,$2,$3,$4,$5,$6,$7,$8) returning id",
      [
        id,
        actor,
        status,
        specialist,
        appointment,
        note,
        reply,
        visible ? "pending" : "internal",
      ],
    );
    return visible ? history.rows[0].id : 0;
  });
  if (h === null) redirect("/admin/concierge?error=conflict");
  dispatch("request",id);
  if (h) await notify(h);
  revalidatePath("/admin/concierge");
}
export async function connectBot() {
  await staff();
  const token = process.env.TELEGRAM_BOT_TOKEN,
    secret = process.env.TELEGRAM_WEBHOOK_SECRET,
    base = origin();
  if (!(process.env.VERCEL_ENV === "preview" || (process.env.VERCEL_ENV === "production" && base === "https://kashmirdecor.uz")) || !token || !secret || !base)
    redirect("/admin/concierge?bot=config");
  async function telegram(method: string, body: object = {}) {
    const response = await fetch(
      "https://api.telegram.org/bot" + token + "/" + method,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) throw Error("Bot API");
    return (await response.json()).result;
  }
  let state = "failed";
  try {
    const me = await telegram("getMe");
    const hook = await telegram("getWebhookInfo");
    const url = base + "/api/concierge/bot";
    if (
      !me.username ||
      me.username.toLowerCase() !== process.env.NEXT_PUBLIC_CONCIERGE_BOT?.toLowerCase() ||
      (hook.url && hook.url !== url)
    )
      state = "conflict";
    else if (
      await telegram("setWebhook", {
        url,
        secret_token: secret,
        allowed_updates: ["message","callback_query"],
        drop_pending_updates: false,
      })
    )
      state = (await telegram("getWebhookInfo")).url === url ? "connected" : "failed";
  } catch {}
  redirect("/admin/concierge?bot=" + state);
}
