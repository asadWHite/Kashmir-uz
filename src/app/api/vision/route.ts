import { createHash } from "node:crypto";
import { pool } from "@/db";
import { visionUrl } from "@/lib/curtain-vision";
import { language } from "@/lib/concierge/copy";
import { group, managers, privateGroup, dispatch } from "@/lib/concierge/inbox";
import { limit, transaction } from "@/lib/concierge/server";
import { visionDetails, visionPhoto, sendVision } from "@/lib/concierge/vision";

export const maxDuration = 40;
const origin = new URL(visionUrl).origin;
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
  "Vary": "Origin",
};
const hash = (s:string) => createHash("sha256").update(s).digest("hex");
const reply = (status:number, id?:number, photos=false) =>
  Response.json({ok:!!id,id,photos},{status,headers});

export function OPTIONS() {
  return new Response(null,{status:204,headers});
}

export async function POST(request:Request) {
  const source = request.headers.get("origin");
  // The original cross-origin studio and the mobile storefront share one inbox.
  if (source !== origin && source !== "https://kashmirdecor.uz") return reply(403);
  const size=Number(request.headers.get("content-length"));
  if(!size || size>3100000 || !request.headers.get("content-type")?.startsWith("multipart/form-data;")) return reply(413);
  if(!/^-\d+$/.test(group()) || !managers().length || !process.env.TELEGRAM_BOT_TOKEN) return reply(503);
  try {
    const ip=request.headers.get("x-vercel-forwarded-for")||request.headers.get("x-real-ip")||"local";
    if(!await limit("vision:"+hash(ip),6)) return reply(429);
    const data=await request.formData().catch(()=>null);
    const d=data&&visionDetails(data);
    if(!data || !d) return reply(422);
    const lang=language(data.get("lang"));
    let preview,original;
    try {
      preview=await visionPhoto(data.get("preview"));
      original=d.room==="photo"?await visionPhoto(data.get("original")):null;
    } catch { return reply(422); }

    // The existing manager trigger creates one actionable card. No image is stored in Neon.
    const key=hash("vision:"+JSON.stringify(d));
    const order=await transaction(async c=>{
      await c.query("select pg_advisory_xact_lock(hashtext($1))",[key]);
      const prior=(await c.query("select id,lead_id from manager_inbox where dedupe=$1",[key])).rows[0];
      if(prior) return prior;
      await c.query("select set_config('kashmir.lang',$1,true),set_config('kashmir.dedupe',$2,true)",[lang,key]);
      const lead=(await c.query("insert into leads(name,phone,interest,message,source) values($1,$2,$3,$4,'vision') returning id",
        [d.name,d.phone,d.interest,d.message])).rows[0];
      const row=(await c.query("select id,lead_id from manager_inbox where lead_id=$1",[lead.id])).rows[0];
      if(!row) throw Error("Inbox unavailable");
      return row;
    });
    dispatch("lead",order.lead_id);
    // Acquire a short lease so a retry cannot duplicate an in-flight album.
    const claim=await pool.query("update leads set source='vision_sending',updated_at=now() where id=$1 and (source='vision' or (source='vision_sending' and updated_at<now()-interval '1 minute')) returning id",[order.lead_id]);
    if(!claim.rowCount) {
      const done=(await pool.query("select source from leads where id=$1",[order.lead_id])).rows[0]?.source==="vision_sent";
      return reply(done?200:202,order.id,done);
    }
    let sent=false;
    try {
      await privateGroup();
      await sendVision(group(),order.id,d.model,preview,original);
      sent=true;
    } catch { console.warn("Vision attachment unavailable",order.id); }
    await pool.query("update leads set source=$1 where id=$2 and source='vision_sending'",[sent?"vision_sent":"vision",order.lead_id]);
    return reply(sent?200:202,order.id,sent);
  } catch {
    console.warn("Vision request unavailable");
    return reply(503);
  }
}
