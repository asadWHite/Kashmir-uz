import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
assert.equal(
  process.env.DATABASE_URL,
  "postgres://postgres:postgres@127.0.0.1:5545/postgres",
);
assert.equal(process.env.TELEGRAM_BOT_TOKEN, "local-dummy");
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const base = "http://localhost:3011/api/";
const trace = () =>
  readFileSync(process.env.PRIVILEGE_TEST_TRACE, "utf8")
    .trim().split("\n").map((line) => JSON.parse(line));
const lastKeyboard = (r) =>
  trace().findLast((x) =>
    String(x.payload.chat_id) === "-12345" &&
    x.payload.text?.includes("#" + String(r.request_id ?? r.id).padStart(4, "0")) &&
    x.payload.reply_markup?.inline_keyboard
  ).payload.reply_markup.inline_keyboard.flat();
const post = async (path, body) => {
  const res = await fetch(base + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": "local-dummy",
    },
    body: JSON.stringify(body),
  });
  assert.equal(res.status, 200, path);
};
const query = async (sql) => (await db.query(sql)).rows;
async function wait(where) {
  for (let i = 0; i < 70; i++) {
    const row = (await query("select * from manager_inbox where " + where))[0];
    if (row) return row;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw Error("Missing " + where);
}
const bot = (body) => post("concierge/bot", body);
const cb = (r, id, action) =>
  bot({
    callback_query: {
      id: randomUUID(),
      data: "ki:" + r.id + ":" + r.version + ":" + action,
      from: { id, first_name: "TEST " + id },
      message: {
        chat: { id: -12345, type: "supergroup" },
        message_id: Number(r.message_id),
      },
    },
  });
try {
  await wait("request_id=1 and status='IN_PROGRESS' and delivery='sent'");
  const b = {
    name: "TEST RETRY",
    phone: "+998900000001",
    lang: "ru",
    message: "TEST <unsafe>",
    nonce: randomUUID(),
  };
  await Promise.all([post("contact", b), post("contact", b)]);
  await wait("contact_id is not null and delivery='failed'");
  assert.equal((await query("select id from contact_messages")).length, 1);
  assert.equal((await fetch(base + "manager-retry")).status, 403);
  await query("update manager_inbox set due=now() where delivery='failed'");
  assert.equal(
    (
      await fetch(base + "manager-retry", {
        headers: { authorization: "Bearer local-only" },
      })
    ).status,
    200,
  );
  const row = await wait("contact_id is not null and delivery='sent'");
  assert.equal(row.lang, "ru");
  const callButton = lastKeyboard(row).find((b) => b.text.includes("Qo‘ng‘iroq"));
  assert.equal(callButton.style, "primary");
  assert.equal(callButton.callback_data, undefined);
  const callUrl = new URL(callButton.url);
  assert.equal(callUrl.pathname, "/api/concierge/call");
  assert.equal(callUrl.search, "");
  assert.equal(decodeURIComponent(callUrl.hash.slice(1)), b.phone);
  const callPage = await fetch(base + "concierge/call");
  assert.equal(callPage.status, 200);
  assert.equal(callPage.headers.get("cache-control"), "no-store");
  assert.match(await callPage.text(), /call.href = "tel:" \+ phone/);
  await cb(row, 77, "contact");
  await wait("contact_id is not null and delivery='sent'");
  assert.equal(lastKeyboard(row).find((b) => b.url === callButton.url).style, "primary");
  await cb(row, 99, "accept");
  await cb({ ...row, message_id: 456 }, 77, "accept");
  assert.equal((await query("select * from manager_actions")).length, 0);
  await Promise.all([cb(row, 77, "accept"), cb(row, 88, "accept")]);
  const owned = await wait(
    "contact_id is not null and status='IN_PROGRESS' and delivery='sent'",
  );
  assert.equal((await query("select * from manager_actions")).length, 1);
  assert.ok(owned.accepted_at);
  assert.ok(trace().some((x) =>
    x.method === "answerCallbackQuery" &&
    x.payload.text === "Ariza qabul qilindi." &&
    x.payload.show_alert === false
  ));
  await cb(owned, Number(owned.manager_id), "finish");
  const closed = await wait(
    "contact_id is not null and status='COMPLETED' and delivery='sent'",
  );
  assert.equal(closed.message_id, row.message_id);
  assert.ok(closed.completed_at);
  assert.equal(
    (await query("select status from contact_messages"))[0].status,
    "converted",
  );
  console.log(
    "PASS website duplicate, failure recovery, manager isolation, race, completion and original message",
  );
  await post("leads", {
    name: "TEST LEAD",
    telegram: "@test_test",
    lang: "en",
    nonce: randomUUID(),
  });
  const lead = await wait("lead_id is not null and delivery='sent'");
  assert.ok(lastKeyboard(lead).some((b) => b.url === "https://t.me/test_test"));
  await cb(lead, 77, "cancel");
  await wait("lead_id is not null and status='CANCELLED' and delivery='sent'");
  assert.equal((await query("select status from leads"))[0].status, "closed");
  const msg = {
    from: { id: 333, first_name: "TEST BOT" },
    chat: { id: 333, type: "private" },
  };
  await bot({ message: { ...msg, text: "/request" }, update_id: 301 });
  for (const n of [302, 302, 303])
    await bot({
      message: {
        ...msg,
        contact: { user_id: 333, phone_number: "998900000002" },
      },
      update_id: n,
    });
  const direct = await wait("source='bot' and delivery='sent'");
  assert.equal(
    (await query("select id from kc_requests where uid=333")).length,
    1,
  );
  await cb(direct, 88, "accept");
  const assigned=await wait("source='bot' and status='IN_PROGRESS' and delivery='sent'");
  assert.ok(lastKeyboard(assigned).some(b=>b.callback_data?.endsWith(":ordercreate")));
  const acceptedCard = trace().findLast(x => x.method === "editMessageText" &&
    Number(x.payload.message_id) === Number(assigned.message_id)).payload;
  assert.ok(acceptedCard.text.includes("#" + String(assigned.request_id).padStart(4, "0")));
  assert.doesNotMatch(acceptedCard.text, /\n{3,}|\nfalse\n/);
  await cb(assigned,77,"ordercreate");
  assert.equal((await query("select count(*)::int n from kc_orders where request="+assigned.request_id))[0].n,0);
  await Promise.all([cb(assigned,88,"ordercreate"),cb(assigned,88,"ordercreate")]);
  const created=await wait("id="+assigned.id+" and version>"+assigned.version+" and delivery='sent'");
  assert.equal((await query("select stage from kc_orders where request="+assigned.request_id))[0].stage,0);
  assert.ok(lastKeyboard(created).some(b => b.text.includes("O‘lchov olindi")));
  assert.ok(!lastKeyboard(created).some(b => /:(cancel|finish)$/.test(b.callback_data)));
  await cb(created,88,"cancel");
  await cb(created,88,"finish");
  await cb(assigned,88,"ordernext");
  assert.equal((await query("select stage from kc_orders where request="+assigned.request_id))[0].stage,0);
  await cb(created,88,"ordernext");
  await wait("id="+assigned.id+" and version>"+created.version+" and delivery='sent'");
  assert.equal((await query("select stage from kc_orders where request="+assigned.request_id))[0].stage,1);
  assert.equal((await query("select count(*)::int n from kc_order_events where request="+assigned.request_id+" and manager_uid=88"))[0].n,2);
  await bot({update_id: 304, message: {
    chat: {id: -12345, type:"supergroup"}, from:{id:88},
    text:"/order", reply_to_message:{message_id:Number(created.message_id)}
  }});
  const refreshed=await wait("id="+assigned.id+" and version="+(created.version+2)+" and delivery='sent'");
  assert.equal(refreshed.message_id,assigned.message_id);
  assert.ok(lastKeyboard(refreshed).some(b => b.text.includes("Material tayyor")));
  console.log("PASS group order creation, assigned manager, duplicate/stale callback, refresh and stage progression");
  assert.equal(
    (await query("select status from kc_requests where uid=333"))[0].status,
    1,
  );
  console.log(
    "PASS lead cancellation, bot contact replay and Concierge CRM sync",
  );
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox"],
  });
  try {
    for (const [locale, title, follow] of [
      [
        "uz",
        "Arizangiz qabul qilindi.",
        "Kashmir Decor mutaxassisi tez orada siz bilan bog‘lanadi.",
      ],
      [
        "ru",
        "Ваша заявка принята.",
        "Специалист Kashmir Decor свяжется с вами в ближайшее время.",
      ],
      [
        "en",
        "Your request has been received.",
        "A Kashmir Decor specialist will contact you shortly.",
      ],
    ]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        extraHTTPHeaders: { "x-locale": locale },
      });
      await page
        .context()
        .addCookies([
          {
            name: "kashmir-locale",
            value: locale,
            url: "http://localhost:3011",
          },
        ]);
      page.setDefaultTimeout(9000);
      await page.goto("http://localhost:3011/#contact", {
        waitUntil: "domcontentloaded",
      });
      await page.locator("#contact .q-cta").click();
      const form = page
        .locator("#consultation form")
        .filter({ has: page.locator("textarea") });
      await form.locator("[name=name]").fill("TEST MOBILE " + locale);
      await form.locator("[name=phone]").fill("900000003");
      await form.locator("textarea").fill("TEST MOBILE");
      await form.locator("button[type=submit]").click();
      await page.getByText(title, { exact: true }).waitFor();
      await page.getByText(follow, { exact: true }).waitFor();
      await wait(
        "lang='" +
          locale +
          "' and delivery='sent' and contact_id in (select id from contact_messages where name='TEST MOBILE " +
          locale +
          "')",
      );
      await page.close();
      console.log("PASS mobile website confirmation", locale);
    }
  } finally {
    await browser.close();
  }
} finally {
  await db.end();
}
