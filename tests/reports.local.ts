import assert from "node:assert/strict";
import { pool } from "../src/db";
import { manualWindow, render } from "../src/lib/concierge/metrics";

async function run() {
  assert.equal(
    process.env.DATABASE_URL,
    "postgres://postgres:postgres@127.0.0.1:5545/postgres",
  );
  assert.equal(process.env.TELEGRAM_BOT_TOKEN, "local-dummy");
  const sql = async (s: string) => (await pool.query(s)).rows;
  const end = new Date("2025-01-01T04:00Z");
  assert.equal(
    manualWindow("month", end).toISOString(),
    "2024-12-31T19:00:00.000Z",
  );
  assert.equal(
    manualWindow("today", end).toISOString(),
    "2024-12-31T19:00:00.000Z",
  );
  assert.equal(
    manualWindow("week", end).toISOString(),
    "2024-12-25T04:00:00.000Z",
  );
  const url = "http://127.0.0.1:3011/api/";
  const command = async (
    text: string,
    update_id: number,
    id = 77,
    chat = -12345,
  ) => {
    const res = await fetch(url + "concierge/bot", {
      method: "POST",
      headers: { "x-telegram-bot-api-secret-token": "local-dummy" },
      body: JSON.stringify({
        update_id,
        message: { chat: { id: chat, type: "group" }, from: { id }, text },
      }),
    });
    assert.equal(res.status, 200);
  };
  await command("/today", 501, 88);
  await command("/month", 502, 99);
  await command("/report", 503, 77, -121);
  await command("/week@other", 504);
  assert.equal((await sql("select key from kc_reports")).length, 0);
  for (const [i, c] of [
    "today",
    "report@local_test_bot",
    "week",
    "month",
    "today",
  ].entries())
    await command("/" + c, 510 + (i % 4));
  const messages = await sql("select body,state from kc_reports");
  assert.equal(messages.length, 4);
  for (const m of messages) {
    assert.equal(m.state, "sent");
    assert.doesNotMatch(m.body, /TEST|9989|NaN|Infinity/);
  }
  console.log(
    "PASS admin commands, group, member denial, update replay, no fixture PII",
  );
  const cron = () =>
    fetch(url + "business-report", {
      headers: { authorization: "Bearer local-only" },
    });
  assert.equal((await fetch(url + "business-report")).status, 403);
  await sql(
    "update kc_reporting set started='2024-12-01 15:00Z',next_end='2024-12-30 15:00Z'",
  );
  await sql(
    "insert into kc_customers(uid,first_seen) values(7001,'2024-12-29 10:00Z'),(7002,null),(7003,null)",
  );
  await sql(`insert into kc_events(kind,created,uid,entry) values
 ('start','2024-12-29 10:00Z',7001,'site'),('start','2024-12-29 10:01Z',7001,'direct'),
 ('start','2024-12-29 11:00Z',7002,'direct'),('launch','2024-12-29 12:00Z',7003,'unknown')`);
  await sql(
    'insert into kc_links(id,uid,source,service,product) values(\'12345678-1234-4234-8234-123456789111\',7001,\'/\',3,\'{"kind":"curtains","name":"Linen","id":7}\')',
  );
  await sql(`insert into kc_requests(uid,nonce,service,name,phone,link,details)
select uid,gen_random_uuid(),3,'TEST','TEST',case when uid=7001 then '12345678-1234-4234-8234-123456789111'::uuid end,'{}'
from kc_customers where uid in(7001,7002,7003)`);
  await sql(
    `update manager_inbox i set created_at=case when r.uid=7003 then '2024-12-26 13:00Z'::timestamptz else '2024-12-29 14:00Z'::timestamptz end from kc_requests r where i.request_id=r.id and r.uid in(7001,7002,7003)`,
  );
  await sql("update kc_requests set status=4 where uid=7001");
  const result = await render(
    new Date("2024-12-27T15:00Z"),
    new Date("2024-12-30T15:00Z"),
  );
  console.log(result);
  for (const s of [
    "MIJOZLARI · 3",
    "Yangi 1  /  Qaytgan 2",
    "Sayt 1  /  Telegram 1  /  Noma’lum 1",
    "Linen · 1",
    "66.7%",
    "100.0%",
    "50.0%",
    "+100.0%",
  ])
    assert.ok(result.includes(s), s);
  const empty = await render(
    new Date("2024-12-02T15:00Z"),
    new Date("2024-12-05T15:00Z"),
  );
  assert.match(empty, /ARIZALAR · 0/);
  assert.doesNotMatch(empty, /NaN|Infinity/);
  assert.equal((await cron()).status, 200);
  assert.equal(
    (await sql("select next_end from kc_reporting"))[0].next_end.toISOString(),
    "2025-01-02T15:00:00.000Z",
  );
  await sql("update kc_reporting set next_end=now()-interval '1 hour'");
  await Promise.all([cron(), cron()]);
  assert.equal(
    (
      await sql(
        "select key from kc_reports where key like 'auto:%' and state='sent'",
      )
    ).length,
    2,
  );
  await sql(
    "insert into kc_reports(key,from_at,until_at,body) values('retry',now()-interval '1 day',now(),'KASHMIR DECOR TEST REPORT RETRY')",
  );
  await cron();
  assert.equal(
    (await sql("select state from kc_reports where key='retry'"))[0].state,
    "pending",
  );
  await sql("update kc_reports set due=now() where key='retry'");
  await cron();
  assert.equal(
    (await sql("select state from kc_reports where key='retry'"))[0].state,
    "sent",
  );
  await sql(
    "insert into kc_reports(key,from_at,until_at,body) values('hold',now()-interval '1 day',now(),'KASHMIR DECOR TEST UNCERTAIN')",
  );
  await cron();
  await cron();
  const held = (
    await sql("select attempts,state from kc_reports where key='hold'")
  )[0];
  assert.equal(held.state, "uncertain");
  assert.equal(held.attempts, 1);
  console.log(
    "PASS explicit Telegram rejection recovered, ambiguous delivery held",
  );
  console.log(
    "PASS conversion, comparison, dates, empty period, cron authorization and concurrency",
  );
}
run().finally(() => pool.end());
