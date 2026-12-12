import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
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
  const metrics = await inviteMetrics(
    new Date(Date.now() - 86400000),
    new Date(Date.now() + 1000),
  );
  assert.deepEqual(
    [metrics.posters, metrics.creators, metrics.clicks],
    [1, 1, 1],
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
