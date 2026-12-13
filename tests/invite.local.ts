import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { chromium } from "@playwright/test";
import { layout } from "../src/lib/invite/layout";
import sharp from "sharp";
import { pool } from "../src/db";
import { renderPoster } from "../src/lib/invite/render";
import { posterName } from "../src/lib/invite/copy";
import { inviteMetrics } from "../src/lib/invite/analytics";
import { readFileSync } from "node:fs";

async function run() {
  assert.equal(process.env.TELEGRAM_BOT_TOKEN, "local-dummy");
  assert.equal(
    process.env.DATABASE_URL,
    "postgres://postgres:postgres@127.0.0.1:5545/postgres",
  );
  for (const v of ["", "<script>", "A\u202eB", "A".repeat(61)])
    assert.equal(posterName(v), null);
  for (const [lang, name] of [
    ["uz", "O‘"],
    ["ru", "Александра".repeat(6)],
    ["en", "Amelia"],
  ] as const) {
    const start = Date.now(),
      a = await renderPoster(name, lang);
    assert.deepEqual(await renderPoster(name, lang), a);
    const m = await sharp(a).metadata();
    assert.deepEqual([m.width, m.height, m.format], [1080, 1920, "png"]);
    console.log(
      "PASS deterministic poster",
      lang,
      Date.now() - start,
      "ms for two renders",
    );
  }
  const uid = 71002,
    base = "http://localhost:3011/api/concierge/",
    p = new URLSearchParams({
      auth_date: String(Math.floor(Date.now() / 1000)),
      user: JSON.stringify({ id: uid, first_name: "TEST" }),
    });
  p.sort();
  p.set(
    "hash",
    createHmac(
      "sha256",
      createHmac("sha256", "WebAppData").update("local-dummy").digest(),
    )
      .update([...p].map((x) => x.join("=")).join("\n"))
      .digest("hex"),
  );
  const post = (name: string, auth = p.toString()) =>
    fetch(base + "poster", {
      method: "POST",
      headers: { "x-telegram-init": auth },
      body: JSON.stringify({ lang: "ru", name }),
    });
  assert.equal((await post("Anna", "invalid")).status, 401);
  assert.equal((await post("<svg>")).status, 422);
  const expected = (
    await pool.query(
      "select replace(code::text,'-','') code from kp_codes where uid=$1",
      [uid],
    )
  ).rows[0].code;
  for (let i = 0; i < 2; i++) {
    const r = await post("Анна");
    assert.equal(r.status, 200);
    assert.equal(
      (await r.json()).link,
      "https://t.me/local_test_bot?start=p_" + expected,
    );
  }
  const {
    rows: [row],
  } = await pool.query("select id,file_id from ki_posters where uid=$1", [uid]);
  assert.equal(row.file_id, "local-poster-document");
  const bot = async (data: object) =>
    assert.equal(
      (
        await fetch(base + "bot", {
          method: "POST",
          headers: { "x-telegram-bot-api-secret-token": "local-dummy" },
          body: JSON.stringify(data),
        })
      ).status,
      200,
    );
  const click = randomUUID();
  for (let i = 0; i < 2; i++)
    await bot({
      callback_query: {
        id: click,
        data: "ki_share:" + row.id,
        from: { id: uid },
        message: { chat: { type: "private", id: uid } },
      },
    });
  for (const from of [uid, uid + 1]) {
    const id = randomUUID();
    await bot({
      inline_query: { id, query: "poster " + row.id, from: { id: from } },
    });
    const trace = readFileSync(process.env.PRIVILEGE_TEST_TRACE!, "utf8")
      .trim()
      .split("\n")
      .map((x) => JSON.parse(x));
    const answer = trace.findLast(
      (x) => x.payload.inline_query_id === id,
    ).payload;
    assert.equal(answer.results.length, from === uid ? 1 : 0);
    if (from === uid) assert.ok(answer.results[0].caption.endsWith(expected));
  }
  const trace = () =>
    readFileSync(process.env.PRIVILEGE_TEST_TRACE!, "utf8")
      .trim()
      .split("\n")
      .map((x) => JSON.parse(x));
  const menu = trace().findLast((x) => x.method === "sendDocument").payload
    .reply_markup.inline_keyboard;
  const picker = menu[0][0].switch_inline_query_chosen_chat;
  assert.equal(picker.query, "story " + row.id);
  assert.ok(picker.allow_user_chats && picker.allow_group_chats);
  for (const from of [uid, uid + 1]) {
    const id = randomUUID(),
      update = {
        inline_query: { id, query: picker.query, from: { id: from } },
      };
    await bot(update);
    await bot(update);
    const answer = trace().findLast(
      (x) => x.payload.inline_query_id === id,
    ).payload;
    assert.equal(answer.results.length, from === uid ? 1 : 0);
    if (from !== uid) continue;
    assert.equal(answer.cache_time, 0);
    assert.equal(answer.is_personal, true);
    const buttons = answer.results[0].reply_markup.inline_keyboard.flat();
    assert.equal(
      buttons[0].url,
      "https://t.me/local_test_bot?start=p_" + expected,
    );
    const arg = new URL(buttons[1].url).searchParams.get("start");
    assert.equal(arg, "invite_" + expected);
    const recipient = 72011;
    await bot({
      update_id: 991011,
      message: {
        chat: { id: recipient, type: "private" },
        from: { id: recipient },
        text: "/start " + arg,
      },
    });
    assert.equal(
      (
        await pool.query("select inviter::int from kp_referrals where uid=$1", [
          recipient,
        ])
      ).rows[0].inviter,
      uid,
    );
  }
  assert.deepEqual(
    layout("Александра Мирославовна", "ru")
      .filter((l) => l.style === "serif" && l.light)
      .map((l) => l.text),
    ["Александра", "Мирославовна"],
  );
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.setDefaultTimeout(8000);
    await page.route("https://telegram.org/**", (r) =>
      r.fulfill({
        contentType: "application/javascript",
        body: 'window.Telegram={WebApp:{initData:"test",initDataUnsafe:{user:{first_name:"Asadbek ✨"}},ready(){},expand(){},close(){}}}',
      }),
    );
    await page.route("**/api/concierge", (r) =>
      r.fulfill({
        json: { link: "https://t.me/local_test_bot?start=p_" + expected },
      }),
    );
    let submitted;
    await page.route("**/api/concierge/poster", (r) => {
      submitted = r.request().postDataJSON();
      return r.fulfill({ json: {} });
    });
    await page.goto("http://localhost:3011/concierge?poster=1&lang=uz");
    await page.getByText("Asadbek", { exact: true }).waitFor();
    const submit = page.getByRole("button", { name: "Botga yuborish" });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(
      await page
        .getByRole("textbox")
        .evaluate((el) => getComputedStyle(el).color),
      await page.locator("main").evaluate((el) => getComputedStyle(el).color),
    );
    await page.screenshot({ path: "/tmp/invite-ui.png" });
    await submit.click();
    await page.getByText("Poster botga yuborildi.").waitFor();
    assert.deepEqual(submitted, { name: "Asadbek", lang: "uz" });
    await page.unroute("**/api/concierge/poster");
    await page.route("**/api/concierge/poster", (r) => {
      submitted = r.request().postDataJSON();
      if (submitted.download)
        return r.continue({
          headers: {
            ...r.request().headers(),
            "x-telegram-init": p.toString(),
          },
        });
      return r.fulfill({ json: {} });
    });
    await page.getByRole("textbox").fill("Анна");
    await page.getByRole("button", { name: "Русский" }).click();
    const downloaded = page.waitForEvent("download");
    await page.getByRole("button", { name: "Yuklab olish" }).click();
    const file = await downloaded;
    assert.equal(file.suggestedFilename(), "Kashmir-Invite.png");
    assert.deepEqual(
      readFileSync(await file.path()),
      await renderPoster("Анна", "ru"),
    );
    assert.equal(
      (await pool.query("select file_id from ki_posters where uid=$1", [uid]))
        .rows[0].file_id,
      row.file_id,
    );
    console.log(
      "PASS browser download matches the original PNG and preserves the Telegram document",
    );
    await page.setViewportSize({ width: 320, height: 568 });
    await page.getByRole("textbox").fill("Александра Мирославовна");
    await page.getByRole("button", { name: "Русский" }).click();
    await page.getByText("Шторы,", { exact: true }).waitFor();
    const bounds = await submit.boundingBox();
    assert.ok(bounds && bounds.y + bounds.height <= 568);
    await page.screenshot({ path: "/tmp/invite-small.png" });
    await submit.click();
    await page.getByText("Poster botga yuborildi.").waitFor();
    assert.deepEqual(submitted, {
      name: "Александра Мирославовна",
      lang: "ru",
    });
    console.log(
      "PASS mobile preview, one-click submit, localization, direct chat picker and both attribution paths",
    );
  } finally {
    await browser.close();
  }
  const metrics = await inviteMetrics(
    new Date(Date.now() - 86400000),
    new Date(Date.now() + 1000),
  );
  assert.deepEqual(
    [metrics.posters, metrics.creators, metrics.clicks],
    [1, 1, 2],
  );
  console.log(
    "PASS private PNG delivery, cache, existing attribution, owner-only sharing and deduplicated analytics",
  );
}
run()
  .finally(() => pool.end())
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
