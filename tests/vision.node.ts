import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {PGlite} from "@electric-sql/pglite";
import sharp from "sharp";
import {visionUrl} from "../src/lib/curtain-vision";
import {visionDetails,visionPhoto} from "../src/lib/concierge/vision";

function order() {
  const f=new FormData();
  for(const [k,v] of Object.entries({model:"emerald",room:"photo",fabric:"1",color:"2",voile:"1",rail:"0",lighting:"2",name:"Test",phone:"900000000",opening:"67",lang:"ru",nonce:"e".repeat(32),consent:"yes"}))f.set(k,v);
  return f;
}
test("vision validates the entire design and never trusts arbitrary labels",async()=>{
  assert.match(visionDetails(order())!.message,/Baxmal.*Kapuchino.*67%.*Tun/);
  const dawn=order();dawn.set("lighting","3");assert.match(visionDetails(dawn)!.message,/Tong/);
  dawn.set("lighting","4");assert.equal(visionDetails(dawn),null);
  for(const [key,val] of Object.entries({model:"constructor",fabric:"55",width:"20",phone:"90",consent:"",color:"7",rail:"3",opening:"101"})){
    const f=order(); f.set(key,val); assert.equal(visionDetails(f),null);
  }
  await assert.rejects(()=>visionPhoto(new File(["broken"],"image.jpg",{type:"image/jpeg"})));
});
test("one manager card per submission and a private, retryable album",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await db.exec('create table admin_users (id serial primary key); create table contact_messages (id serial primary key,status text);');
  const baseline=readFileSync("migrations/0000_production_baseline.sql","utf8");
  await db.exec(baseline.match(/CREATE TABLE "leads"[^;]+;/)![0]);
  for(const f of ["0006_concierge","0007_manager_inbox"])await db.exec(readFileSync("migrations/"+f+".sql","utf8"));
  const query=async (sql:string,args:unknown[]=[])=>{
    const r=await db.query(sql,args);
    return {...r,rowCount:r.affectedRows || r.rows.length};
  };
  const {pool}=await import("../src/db");
  t.mock.method(pool,"query",query);
  t.mock.method(pool,"connect",async()=>({query,release(){}}));
  const next=require("next/server");
  const jobs:unknown[]=[];
  t.mock.method(next,"after",(fn:unknown)=>jobs.push(fn));
  const {POST}=await import("../src/app/api/vision/route");
  process.env.TELEGRAM_MANAGER_CHAT_ID="-1234";
  process.env.TELEGRAM_MANAGER_IDS="7";
  process.env.TELEGRAM_BOT_TOKEN="test";
  let published=0,privacy=true;
  t.mock.method(globalThis,"fetch",async (url:string,options:RequestInit)=>{
    if(url.endsWith("/getChat"))return Response.json({ok:true,result:{id:-1234,type:"group",username:privacy?null:"public"}});
    assert.ok(url.endsWith("/sendMediaGroup") || url.endsWith("/sendPhoto"));
    const body=options.body as FormData;
    assert.equal(body.get("protect_content"),"true");
    assert.equal(body.has("room"),url.endsWith("/sendMediaGroup"));
    const file=body.get("result")||body.get("photo");
    assert.ok(file instanceof Blob);
    assert.equal((await sharp(await file.arrayBuffer()).metadata()).exif,undefined);
    published++;
    return Response.json({ok:true});
  });
  const data=order();
  const image=await sharp({create:{width:126,height:120,channels:3,background:"white"}}).withMetadata().jpeg().toBuffer();
  for(const key of ["preview","original"])data.append(key,new Blob([new Uint8Array(image)],{type:"image/jpeg"}),"room.jpg");
  const submit=async (origin=new URL(visionUrl).origin)=>{
    const req=new Request("https://kashmirdecor.uz/api/vision",{method:"POST",headers:{origin},body:data});
    req.headers.set("content-length",String((await req.clone().arrayBuffer()).byteLength));
    return POST(req);
  };
  assert.equal((await submit("https://other.test")).status,403);
  privacy=false;
  assert.equal((await submit()).status,202);
  assert.equal(published,0);
  privacy=true;
  assert.deepEqual(await (await submit()).json(),{ok:true,id:1,photos:true});
  assert.equal((await submit()).status,200);
  assert.equal(published,1);
  assert.equal((await query("select * from manager_inbox")).rows.length,1);
  data.set("room","demo");data.delete("original");
  assert.equal((await submit("https://kashmirdecor.uz")).status,200);
  assert.equal(published,2);
  assert.ok(jobs.length>0);
});
