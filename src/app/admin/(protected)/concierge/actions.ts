"use server";
import {
  admin,
  transaction,
  notify,
  limit,
  origin,
} from "@/lib/concierge/server";
import { dispatch } from "@/lib/concierge/inbox";
import { notifyOrder, ordersReady } from "@/lib/concierge/orders";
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
    if ((status === 5 || status === 4) && old.status !== status && await ordersReady(c)) {
      const order = (await c.query("select stage from kc_orders where request=$1", [id])).rows[0];
      if (order && (order.stage < 5 || (order.stage === 5 && status === 5))) return null;
    }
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

export async function updateOrder(f:FormData) {
  const actor=await staff();
  if(!(await ordersReady()))redirect("/admin/concierge?error=order");
  const v=(k:string)=>String(f.get(k)??"").trim();
  const id=Number(v("request")),version=Number(v("orderVersion")),stage=Number(v("stage"));
  const total=v("total")===""?null:Number(v("total")),paid=Number(v("paid")),installation=v("installation"),note=v("publicNote");
  const validMoney=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
  if(!v("orderVersion")||!v("stage")||!v("paid")||!Number.isSafeInteger(id)||id<=0||!Number.isSafeInteger(version)||version< -1||!Number.isInteger(stage)||stage<0||stage>6||
    (total!==null&&!validMoney(total))||!validMoney(paid)||(total===null?paid!==0:paid>total)||note.length>800||
    (installation!==""&&(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(installation)||!Number.isFinite(Date.parse(installation+"+05:00")))))
    redirect("/admin/concierge?error=order");
  const result=await transaction(async c=>{
    const request=(await c.query("select id,status from kc_requests where id=$1 for update",[id])).rows[0];
    if(!request)return null;
    const old=(await c.query("select * from kc_orders where request=$1 for update",[id])).rows[0];
    if(old?old.version!==version:version!==-1)return null;
    if(!old&&(stage!==0||request.status===5))return null;
    if(old&&stage!==old.stage&&(old.stage>=5||(stage!==6&&stage!==old.stage+1)))return null;
    const snapshot={stage,total:total===null?null:String(total),paid:String(paid),installation,public_note:note};
    if(old&&old.stage===stage&&String(old.total)===String(snapshot.total)&&String(old.paid)===snapshot.paid&&old.installation===installation&&old.public_note===note)return 0;
    await c.query(`insert into kc_orders(request,stage,total,paid,installation,public_note) values($1,$2,$3,$4,$5,$6)
      on conflict(request) do update set stage=excluded.stage,total=excluded.total,paid=excluded.paid,installation=excluded.installation,public_note=excluded.public_note,version=kc_orders.version+1,updated=now()`,
      [id,stage,total,paid,installation,note]);
    const h=(await c.query("insert into kc_order_events(request,actor,stage,snapshot,delivery) values($1,$2,$3,$4,$5) returning id",
      [id,actor,stage,snapshot,!old||old.stage!==stage?"pending":"internal"])).rows[0].id;
    await c.query("update manager_inbox set version=version+1,delivery='pending',due=now(),attempts=0 where request_id=$1",[id]);
    return !old||old.stage!==stage?h:0;
  });
  if(result===null)redirect("/admin/concierge?error=order");
  dispatch("request",id);
  if(result)await notifyOrder(result).catch(()=>false);
  revalidatePath("/admin/concierge");
}
export async function retryOrder(f:FormData){
  await staff();
  if(!(await ordersReady()))return;
  const id=Number(f.get("event"));
  if(Number.isSafeInteger(id)&&id>0)await notifyOrder(id);
  revalidatePath("/admin/concierge");
}
