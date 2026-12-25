import type { PoolClient } from "pg";
import { pool } from "@/db";
import { language } from "./copy";
import { orderCopy } from "./order-copy";
import { origin, send } from "./server";
export async function ordersReady(db: PoolClient | typeof pool = pool) {
  return Boolean((await db.query("select to_regclass('public.kc_orders') is not null and to_regclass('public.kc_order_events') is not null as ready")).rows[0].ready);
}
export async function managerOrdersReady() {
  return Boolean((await pool.query("select exists(select 1 from pg_attribute where attrelid=to_regclass('public.kc_order_events') and attname='manager_uid' and not attisdropped) as ready")).rows[0].ready);
}
export async function customerOrders(uid:string) {
  if (!(await ordersReady())) throw Error("Order storage unavailable");
  return (await pool.query(`select o.request,o.stage,o.total::text,o.paid::text,o.installation,o.public_note,o.updated,r.specialist,l.product,
  coalesce((select json_agg(json_build_object('id',e.id,'stage',e.stage,'created',e.created,'paid',e.snapshot->>'paid') order by e.id) from kc_order_events e where e.request=o.request),'[]'::json) events
  from kc_orders o join kc_requests r on r.id=o.request left join kc_links l on l.id=r.link
  where r.uid=$1 order by (o.stage in (5,6)),o.updated desc limit 100`,[uid])).rows;
}
export async function notifyOrder(id:number) {
  const h=(await pool.query(`update kc_order_events e set delivery='sending' from kc_requests r,kc_customers c
  where e.id=$1 and e.request=r.id and r.uid=c.uid and e.delivery in ('pending','failed')
  returning e.id,e.request,e.stage,c.uid,c.lang`,[id])).rows[0];
  if(!h) return false;
  const t=orderCopy(language(h.lang));
  const link=origin();
  // An ambiguous transport error remains in 'sending' for staff reconciliation.
  let ok:boolean;
  try {
    ok=await send(String(h.uid),t.notice+" · KD-"+String(h.request).padStart(5,"0")+"\n\n"+t.stages[h.stage],
      link?{inline_keyboard:[[{text:t.follow,web_app:{url:link+"/concierge?tab=requests&view=orders&request="+h.request}}]]}:undefined);
  } catch { return false; }
  await pool.query("update kc_order_events set delivery=$2 where id=$1",[id,ok?"sent":"failed"]);
  return ok;
}
