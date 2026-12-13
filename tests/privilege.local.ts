import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { pool } from "../src/db";
import { render } from "../src/lib/concierge/metrics";
import { privilegeCopy } from "../src/lib/concierge/privilege-copy";

async function run() {
  assert.equal(process.env.TELEGRAM_BOT_TOKEN, "local-dummy");
  assert.equal(
    process.env.DATABASE_URL,
    "postgres://postgres:postgres@127.0.0.1:5545/postgres",
  );
  const trace = () =>
    readFileSync(process.env.PRIVILEGE_TEST_TRACE!, "utf8")
      .trim()
      .split("\n")
      .map((x) => JSON.parse(x));
  const base = "http://localhost:3011/api/",
    group = -12345;
  let sequence = 90100;
  const bot = async (body: object) => {
    const r = await fetch(base + "concierge/bot", {
      method: "POST",
      headers: { "x-telegram-bot-api-secret-token": "local-dummy" },
      body: JSON.stringify({ update_id: ++sequence, ...body }),
    });
    assert.equal(r.status, 200);
  };
  const msg = (id: number, text: string) =>
    bot({
      message: {
        chat: { id, type: "private" },
        from: { id, first_name: "TEST Privilege" },
        text,
      },
    });
  const article = async (id: number, lang: keyof typeof privilegeCopy) => {
    const key = randomUUID(),
      q = { id: key, query: "privilege", from: { id, language_code: lang } };
    await bot({ inline_query: q });
    await bot({ inline_query: q });
    const { payload } = trace().findLast(
      (x) => x.payload.inline_query_id === key,
    );
    assert.equal(payload.is_personal, true);
    assert.equal(payload.cache_time, 0);
    const result = payload.results[0],
      buttons = result.reply_markup.inline_keyboard.flat();
    assert.equal(buttons[0].text, privilegeCopy[lang].site);
    assert.deepEqual(
      buttons.map((b: { style: string }) => b.style),
      [undefined, undefined, undefined],
    );
    assert.match(result.input_message_content.message_text, /KASHMIR DECOR/);
    assert.equal(
      new URL(buttons[0].url).searchParams.get("utm_content"),
      result.id,
    );
    assert.equal(
      buttons[1].url,
      "https://t.me/local_test_bot?start=p_" + result.id,
    );
    assert.deepEqual(buttons[2].switch_inline_query_chosen_chat, {
      query: "privilege",
      allow_user_chats: true,
      allow_group_chats: true,
    });
    return result.id;
  };
  const a = 71001,
    b = 71002,
    c = 71003;
  const ac = await article(a, "uz");
  await msg(a, "/start p_" + ac);
  await msg(b, "/start p_" + ac);
  await msg(b, "🇷🇺 Русский");
  const bc = await article(b, "ru");
  await msg(c, "/start p_" + bc);
  await msg(c, "🇬🇧 English");
  const cc = await article(c, "en");
  await msg(c, "/start p_" + ac);
  assert.equal(new Set([ac, bc, cc]).size, 3);
  assert.deepEqual(
    (
      await pool.query(
        "select uid::int,inviter::int from kp_referrals order by uid",
      )
    ).rows,
    [
      { uid: b, inviter: a },
      { uid: c, inviter: b },
    ],
  );
  assert.equal(
    (await pool.query("select count(*) from kp_activity where kind='inline'"))
      .rows[0].count,
    "3",
  );
  const sessionId = randomUUID(),
    visitorId = randomUUID();
  for (let i = 0; i < 2; i++) {
    const res = await fetch(base + "analytics/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        events: [
          {
            type: "public_page_view",
            path: "/",
            sessionId,
            visitorId,
            referralCode: ac,
            dedupeKey: randomUUID(),
          },
        ],
      }),
    });
    assert.equal(res.status, 204);
  }
  assert.equal(
    (await pool.query("select count(*) from kp_activity where kind='visit'"))
      .rows[0].count,
    "1",
  );
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    const recorded = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/analytics/track") &&
        r.request().postData()?.includes(ac) === true,
    );
    await page.goto(
      "http://localhost:3011/?utm_source=telegram&utm_medium=referral&utm_campaign=kashmir_privilege&utm_content=" +
        ac,
    );
    assert.equal((await recorded).status(), 204);
    const form = page.locator('form[action="/api/concierge/start"]').first();
    await page.route("**/api/concierge/start", async (route) => {
      const response = await route.fetch({ maxRedirects: 0 });
      await route.fulfill({
        status: 200,
        contentType: "text/plain",
        body: JSON.stringify({
          status: response.status(),
          to: response.headers().location,
        }),
      });
    });
    const target = page.waitForResponse((r) =>
      r.url().endsWith("/api/concierge/start"),
    );
    await form.evaluate((element: HTMLFormElement) => element.requestSubmit());
    const redirect = await (await target).json();
    assert.equal(redirect.status, 303);
    const arg = new URL(redirect.to).searchParams.get("start");
    assert.ok(arg);
    await msg(71004, "/start " + arg);
    assert.equal(
      (
        await pool.query(
          "select inviter::int from kp_referrals where uid=71004",
        )
      ).rows[0].inviter,
      a,
    );
  } finally {
    await browser.close();
  }
  await msg(b, "/request");
  await bot({
    message: {
      chat: { id: b, type: "private" },
      from: { id: b, first_name: "TEST Privilege" },
      contact: { user_id: b, phone_number: "+998900000020" },
    },
  });
  const inbox = async () => {
    for (let i = 0; i < 100; i++) {
      const r = (
        await pool.query(
          "select i.*,p.state from manager_inbox i join kp_claims p on i.request_id=p.request where p.uid=$1 and i.delivery='sent'",
          [b],
        )
      ).rows[0];
      if (r) return r;
      await new Promise((res) => setTimeout(res, 80));
    }
    throw Error("No referral notification");
  };
  const first = await inbox();
  assert.equal(first.state, "pending");
  const act = (r: typeof first, id: number, action: string) =>
    bot({
      callback_query: {
        id: randomUUID(),
        data: ["ki", r.id, r.version, action].join(":"),
        from: { id },
        message: {
          chat: { id: group, type: "supergroup" },
          message_id: Number(r.message_id),
        },
      },
    });
  await act(first, 77, "sale");
  await act(first, 77, "accept");
  await act(await inbox(), 77, "finish");
  const closed = await inbox();
  assert.equal(closed.state, "pending");
  await act(closed, 99, "sale");
  assert.equal((await inbox()).state, "pending");
  const amount = async (text: string, messageId = closed.message_id) =>
    bot({
      message: {
        chat: { id: group, type: "supergroup" },
        from: { id: 77 },
        text,
        reply_to_message: { message_id: Number(messageId) },
      },
    });
  await act(closed, 77, "sale");
  assert.equal((await inbox()).state, "pending");
  await amount("/revenue 10000000");
  const priced = await inbox();
  await Promise.all([act(priced, 77, "sale"), act(priced, 88, "sale")]);
  const approved = await inbox();
  assert.equal(approved.state, "approved");
  await act(approved, 77, "gift");
  await act(approved, 77, "gift");
  const given = await inbox();
  assert.equal(given.state, "given");
  const another = (
    await pool.query(
      "insert into kc_requests(uid,nonce,service,name,phone,details) values($1,gen_random_uuid(),0,'TEST repeat','+998900000020','{}') returning id",
      [b],
    )
  ).rows[0].id;
  await fetch(base + "manager-retry", {
    headers: { authorization: "Bearer local-only" },
  });
  const other = async () =>
    (
      await pool.query("select * from manager_inbox where request_id=$1", [
        another,
      ])
    ).rows[0];
  await act(await other(), 77, "accept");
  await act(await other(), 77, "finish");
  await act(await other(), 77, "sale");
  assert.equal(
    (
      await pool.query("select state from kp_claims where request=$1", [
        another,
      ])
    ).rows[0].state,
    "pending",
  );
  await amount("/revenue 5000000", (await other()).message_id);
  const repeat = await other();
  await Promise.all([act(repeat, 77, "sale"), act(repeat, 88, "sale")]);
  const rewards = await pool.query(
    "select payout_uzs from kp_claims where uid=$1 and state in ('given','approved') order by request",
    [b],
  );
  assert.deepEqual(
    rewards.rows.map((r) => r.payout_uzs),
    ["300000", "150000"],
  );
  await act(await other(), 77, "void");
  assert.equal(
    (
      await pool.query("select state from kp_claims where request=$1", [
        another,
      ])
    ).rows[0].state,
    "cancelled",
  );
  assert.equal(
    (
      await pool.query(
        "select count(*) from kp_history where state in ('approved','given')",
      )
    ).rows[0].count,
    "3",
  );
  const report = await render(new Date(Date.now() - 86400000), new Date());
  assert.match(report, /Ulashish so‘rovlari 3/);
  assert.match(report, /Tasdiqlangan tushum · 15.000.000 so‘m/);
  assert.match(report, /To‘langan 3% mukofotlar · 300.000 so‘m/);
  await msg(a, "/start privilege");
  const menu = trace().findLast(
    (x) =>
      Number(x.payload.chat_id) === a &&
      x.payload.reply_markup?.inline_keyboard?.[0]?.[0]
        ?.switch_inline_query_chosen_chat,
  );
  assert.deepEqual(
    menu.payload.reply_markup.inline_keyboard
      .flat()
      .map((b: { style: string }) => b.style),
    ["success", "primary", undefined, undefined, undefined],
  );
  for (const page of ["stats", "gifts", "terms", "home"]) {
    await bot({
      callback_query: {
        id: randomUUID(),
        data: "kp:" + page,
        from: { id: a },
        message: { chat: { id: a, type: "private" }, message_id: 123 },
      },
    });
  }
  const home = trace().findLast(
    (x) =>
      Number(x.payload.chat_id) === a &&
      x.payload.reply_markup?.inline_keyboard?.[0]?.[0]?.web_app,
  );
  const actions = home.payload.reply_markup.inline_keyboard.flat();
  assert.deepEqual(
    actions
      .slice(0, 4)
      .map((b: { web_app: { url: string } }) => new URL(b.web_app.url).search),
    ["", "?compose=1", "?tab=pass", "?tab=contact"],
  );
  assert.equal(actions[4].callback_data, "kp:menu");
  assert.equal(actions[0].style, "primary");
  assert.equal(actions[1].style, "success");
  assert.match(home.payload.text, /^KASHMIR DECOR/);
  for (const [id, greeting, tagline] of [
    [a, "Xush kelibsiz", "Pardalar"],
    [b, "Добро пожаловать", "Шторы"],
    [c, "Welcome", "Curtains"],
  ] as const) {
    const name = "✨ <A&B> / Тест";
    await bot({
      message: {
        chat: { id, type: "private" },
        from: { id, first_name: name },
        text: "/start",
      },
    });
    const { payload } = trace().findLast(
      (x) => Number(x.payload.chat_id) === id && x.method === "sendMessage",
    );
    assert.ok(payload.text.includes(greeting + ", " + name + "!"));
    assert.equal(payload.parse_mode, undefined);
    assert.equal(payload.link_preview_options.is_disabled, true);
    const parts = payload.entities.map(
      (e: { offset: number; length: number; type: string }) => [
        e.type,
        payload.text.slice(e.offset, e.offset + e.length),
      ],
    );
    assert.deepEqual(parts[0], ["bold", "KASHMIR DECOR"]);
    assert.equal(parts[1][0], "italic");
    assert.ok(parts[1][1].startsWith(tagline));
    assert.deepEqual(parts[2], ["bold", name]);
    const rows = payload.reply_markup.inline_keyboard;
    assert.deepEqual(
      rows.map((r: unknown[]) => r.length),
      [1, 1, 2, 1],
    );
    assert.equal(rows[0][0].style, "primary");
    assert.equal(rows[1][0].style, "success");
    assert.equal(rows[3][0].callback_data, "kp:menu");
  }
  console.log(
    "PASS localized /start, literal Unicode names, Telegram entities, menu colours and return from Privilege",
  );
  assert.ok(
    trace().some(
      (x) =>
        Number(x.payload.chat_id) === a &&
        x.payload.text?.includes(privilegeCopy.uz.notice),
    ),
  );
  console.log(
    "PASS three-language personalised inline results, A→B→C, self/repeat, session visits, authenticated callbacks, recurring commissions, duplicate approval protection, private notice and report",
  );
}
run()
  .finally(() => pool.end())
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
