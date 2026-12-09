// Run only against a disposable, newly migrated loopback database with a mocked Telegram transport.
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
const base = "http://localhost:3011";
assert.equal(
  process.env.DATABASE_URL,
  "postgres://postgres:postgres@127.0.0.1:5545/postgres",
);
assert.equal(process.env.TELEGRAM_BOT_TOKEN, "local-dummy");
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const img = readFileSync("public/assets/hero.jpg");
await db.query(
  "insert into blinds(is_published) values(true);insert into content_translations(entity,entity_id,locale,title,description) values('blind',1,'uz','Linen','Test')",
);
await db.query(
  "insert into blind_images(blind_id,position,data_url,width,height) values(1,0,$1,800,600)",
  ["data:image/jpeg;base64," + img.toString("base64")],
);
function auth(id, offset = 0, firstName = "Asad") {
  const p = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000) + offset),
    user: JSON.stringify({ id, first_name: firstName }),
  });
  p.set(
    "hash",
    createHmac(
      "sha256",
      createHmac("sha256", "WebAppData").update("local-dummy").digest(),
    )
      .update([...p].map((x) => x.join("=")).join("\n"))
      .digest("hex"),
  );
  return p.toString();
}
const api = (a, fields = {}) => {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return fetch(base + "/api/concierge", {
    method: "POST",
    headers: { "x-telegram-init": a },
    body,
  });
};
assert.equal((await api("fake")).status, 401);
assert.equal((await api(auth(1, -4000))).status, 401);
const entry = await fetch(base + "/api/concierge/start", {
  method: "POST",
  headers: { origin: base },
  body: new URLSearchParams({
    kind: "blinds",
    id: "1",
    lang: "uz",
    source: "/blinds/1",
  }),
  redirect: "manual",
});
assert.equal(entry.status, 303);
assert.ok(entry.headers.get("location"));
const link = new URL(entry.headers.get("location")).searchParams.get("start");
const start = (n, secret, command = "/start " + link) =>
  fetch(base + "/api/concierge/bot", {
    method: "POST",
    headers: { "x-telegram-bot-api-secret-token": secret },
    body: JSON.stringify({
      update_id: n,
      message: {
        from: { id: 1 },
        chat: { id: 1, type: "private" },
        text: command,
      },
    }),
  });
assert.equal((await start(1, "bad")).status, 403);
for (const n of [1, 1, 2])
  assert.equal((await start(n, "local-dummy")).status, 200);
assert.equal(
  (await db.query("select * from kc_events where kind='start'")).rowCount,
  2,
);
assert.equal((await start(3, "local-dummy", "/start")).status, 200);
assert.equal((await api(auth(2), { link })).status, 403);
assert.equal(
  (await (await api(auth(1), { link })).json()).context.product.name,
  "Linen",
);
const product = (await (await api(auth(1), { link })).json()).context.product;
assert.equal(
  product.image,
  "/api/media/blinds/" +
    (await db.query("select id from blind_images")).rows[0].id,
);
console.log("PASS entry, signed identity, replayed webhook, bound product");
const req = {
  name: "Asad",
  phone: "+998901234567",
  nonce: randomUUID(),
  service: "1",
  op: "submit",
  link,
};
assert.equal((await api(auth(1), req)).status, 422);
Object.assign(req, {
  day: "2030-01-23",
  time: "11–13",
  address: "Test",
  photos: new Blob(["fake"], { type: "image/jpeg" }),
});
assert.equal((await api(auth(1), req)).status, 422);
req.photos = new Blob([img], { type: "image/jpeg" });
for (let i = 0; i < 2; i++)
  assert.equal((await (await api(auth(1), req)).json()).id, 1);
assert.equal((await (await api(auth(2))).json()).requests.length, 0);
const photos = await db.query("select id from kc_photos");
assert.equal(photos.rowCount, 1);
const path = base + "/api/admin/concierge?photo=" + photos.rows[0].id;
assert.equal((await fetch(path)).status, 401);
console.log(
  "PASS measurement, private image, duplicate suppression, owner isolation",
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8000);
  page.on("response", (r) => {
    if (r.url().includes("media/blinds")) console.log("photo", r.status());
  });
  await page.route("https://telegram.org/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body:
        "window.Telegram={WebApp:{initData:" +
        JSON.stringify(auth(1)) +
        ',ready(){},expand(){},colorScheme:"light"}}',
    }),
  );
  await page.goto(base + "/concierge?link=" + link);
  await page.locator(".kc-action").first().waitFor();
  const thumbnail = page.locator(".kc-selection img");
  await thumbnail.evaluate((img) => img.decode());
  const bounds = await thumbnail.boundingBox();
  assert.ok(bounds.width <= 108 && bounds.height <= 132);
  assert.equal(await thumbnail.getAttribute("src"), product.image);
  const site = await browser.newPage({viewport:{width:390,height:844}});
  await site.goto(base);
  const bot = site.locator("footer form[action='/api/concierge/start'] button");
  await bot.locator("svg").waitFor();
  assert.ok(await bot.isVisible());
  await site.locator("footer").screenshot({path:"/tmp/botfooter.png"});
  await site.close();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(950);
  await page.screenshot({ path: "/tmp/home.png" });
  await page.locator(".kc nav button").last().click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByText("Services", { exact: true }).click();
  await page
    .getByText("Personal consultation", { exact: false })
    .first()
    .click();
  assert.ok(await page.locator('.kc-flow [name=phone]').inputValue());
  assert.equal(await page.locator('.kc-flow [name=notes]').isVisible(),false);
  await page.getByText("Submit request", { exact: true }).click();
  await page
    .locator(".kc-confirm")
    .getByText(/Your request has been received/)
    .waitFor();
  await page.waitForTimeout(950);
  await page.screenshot({ path: "/tmp/requests.png" });
  console.log("PASS language, consultation, history");
  await page.goto(base + "/concierge?link=" + link + "&compose=1");
  const quote = page.locator("dialog[open] .kc-flow");
  await quote.locator(".kf-product").getByText("Linen").waitFor();
  assert.equal(await quote.locator("[name=size]").isVisible(), false);
  await quote.locator(".kf-extra summary").click();
  await quote.locator("[name=size]").fill("2 × 3");
  await quote.locator("[name=notes]").fill("TEST optional");
  await quote.locator("input[type=file]").setInputFiles({name:"room.jpeg",mimeType:"image/jpeg",buffer:img});
  await quote.locator(".kc-action").click();
  await page.locator(".kc-confirm").waitFor();
  const result=(await db.query("select id,details from kc_requests where uid=1 and link=$1 and service=3 order by id desc limit 1",[link])).rows[0];
  assert.equal(result.details.size,"2 × 3");
  assert.equal(result.details.notes,"TEST optional");
  assert.equal((await db.query("select id from kc_photos where request=$1",[result.id])).rowCount,1);
  console.log("PASS product button opens quote directly, saved contact, optional details and photo persisted");
  // Signed first visit, with no product and no history.
  let mode = "light";
  await page.route("https://telegram.org/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body:
        "window.Telegram={WebApp:{initData:" +
        JSON.stringify(auth(2)) +
        ",ready(){},expand(){},colorScheme:" +
        JSON.stringify(mode) +
        "}}",
    }),
  );
  await page.goto(base + "/concierge");
  await page.locator(".kc-hero img").evaluate((img) => img.decode());
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.screenshot({ path: "/tmp/welcome.png" });
  await page.locator(".kc-hero header button").click();
  const menu = page.locator(".kc-languages[open]");
  await menu.waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/tmp/lang.png" });
  await page.mouse.click(300, 330);
  await menu.waitFor({ state: "hidden" });
  await page.locator(".kc-hero header button").click();
  await menu.getByText("English").click();
  await page.getByText("Book a consultation").waitFor();
  await page.locator(".kc-hero header button").click();
  await menu.getByText("O‘zbekcha").click();
  await page.getByText("Maslahat olish").waitFor();
  console.log("PASS anchored menu, outside tap and language changes");
  const shortcuts = page.locator(".kc-quick button");
  assert.equal(await shortcuts.count(), 4);
  for (const shortcut of await shortcuts.all()) {
    const title = await shortcut.getAttribute("aria-label");
    await shortcut.click();
    await page.getByRole("dialog", { name: title, exact: true }).waitFor();
    await page.locator("dialog[open] .kc-close").click();
  }
  console.log("PASS four service shortcuts open the matching sheet");
  await page.locator(".kc-hero button.kc-action").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/tmp/form.png" });
  const quick = page.locator(".kc-flow");
  await quick.locator("[name=phone]").fill("1234");
  await quick.locator(".kc-action").click();
  await quick.getByRole("alert").waitFor();
  await quick.locator("[name=phone]").fill("900000007");
  await quick.locator(".kc-action").click();
  await page.locator(".kc-confirm").waitFor();
  assert.equal((await db.query("select phone from kc_requests where uid=2")).rows[0].phone,"+998900000007");
  console.log("PASS first consultation from one screen, validation and local phone normalization");
  await page.locator("nav button").first().click();
  await page.locator(".kc-hero button.kc-action").click();
  await page.locator("dialog[open] .kc-close").click();
  await page.locator(".kc nav button").nth(1).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: "/tmp/services.png" });
  await page.locator(".kc nav button").nth(2).click();
  await page.locator(".kc-card").first().waitFor();
  await page.locator(".kc nav button").last().click();
  await page.getByRole("button", { name: "Русский", exact: true }).click();
  await page.getByText("Профиль", { exact: true }).waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "/tmp/profile.png" });
  mode = "dark";
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(base + "/concierge");
  await page.locator(".kc-hero img").evaluate((img) => img.decode());
  await page.waitForTimeout(550);
  await page.screenshot({ path: "/tmp/dark.png" });
  for (const n of [0, 1, 2, 3]) {
    await page.locator(".kc nav button").nth(n).click();
    await page.waitForTimeout(300);
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
  }
  console.log(
    "PASS request history, Russian, dark appearance, narrow navigation",
  );
  const login = await page.request.post(base + "/api/auth/login", {
    data: {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    },
  });
  assert.equal(login.status(), 200);
  assert.equal((await page.request.get(path)).status(), 200);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + "/admin/concierge");
  await page.locator("summary").filter({ hasText: "#1" }).click();
  const form = page
    .locator("form")
    .filter({ has: page.locator('[name=id][value="1"]') });
  await form.locator("select").selectOption("3");
  await form.locator("[name=appointment]").fill("2030-01-23T12:00");
  await form.locator("[name=note]").fill("PRIVATE");
  await form.locator("[name=reply]").fill("Confirmed");
  await form.locator("button").click();
  await page
    .getByText(/Встреча подтверждена/)
    .filter({ visible: true })
    .first()
    .waitFor();
  await page.waitForTimeout(950);
  await page.screenshot({ path: "/tmp/crm.png" });
  const history = await (await api(auth(1))).text();
  assert.ok(history.includes("Confirmed") && !history.includes("PRIVATE"));
  assert.equal(
    (await db.query("select count(*) from kc_history where request=1 and delivery='sent'"))
      .rows[0].count,
    "2",
  );
  console.log(
    "PASS CRM confirmation, private notes, mocked notification delivery",
  );
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    permissions: ["geolocation"],
    geolocation: { latitude: 41.315, longitude: 69.285 },
  });
  p.setDefaultTimeout(6500);
  await p.route("https://telegram.org/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body:
        "window.Telegram={WebApp:{initData:" +
        JSON.stringify(auth(44)) +
        ",ready(){},expand(){},colorScheme:'light'}}",
    }),
  );
  await p.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  await p.goto(base + "/concierge");
  await p.locator(".kc-quick button").first().click();
  const advance = () => p.locator(".kc-flow .kc-action").click();
  const fill = async (key, value) => {
    await p.locator('.kc-flow [name="' + key + '"]').fill(value);
    await advance();
  };
  const click = (text) =>
    p.getByRole("button", { name: text, exact: true }).click();
  await p.locator(".kf-identity summary").click();
  await p.locator("[name=contactName]").fill("TEST STEPS");
  await fill("phone", "900000003");
  await p.waitForTimeout(350);
  await p.screenshot({ path: "/tmp/address.png" });
  await click("Xaritadan tanlash");
  await p.locator(".leaflet-container").click({ position: { x: 130, y: 100 } });
  await p.locator(".kc-flow button[type=submit]:enabled").waitFor();
  await click("Boshqa usul");
  await click("Manzilni yozish");
  await fill("address", "TEST street");
  await click("Hovli");
  await fill("house", "12A");
  await p.locator("[name=day]").waitFor();
  for (let i = 0; i < 3; i++) await click("Orqaga");
  assert.equal(await p.locator("[name=address]").inputValue(), "TEST street");
  await click("Boshqa usul");
  await click("Hozirgi joylashuvim");
  await p.getByText("41.315000,69.285000").waitFor();
  await advance();
  await click("Ko‘p qavatli uy");
  await advance();
  await fill("unit", "34");
  await fill("day", "2030-12-12");
  await click("09:00 – 12:00");
  await p.waitForTimeout(350);
  await p.screenshot({ path: "/tmp/review.png" });
  await p.locator(".kf-review").filter({ hasText: "12A" }).click();
  await fill("house", "12B");
  await p.locator(".kf-review").filter({ hasText: "12B" }).waitFor();
  await advance();
  await p.locator(".kc-confirm").waitFor();
  const saved = (await db.query("select details from kc_requests where uid=44"))
    .rows[0].details;
  assert.ok(
    saved.address.includes("12B") &&
      saved.address.includes("34") &&
      !saved.address.includes("street"),
  );
  assert.equal(saved.map, "https://www.google.com/maps?q=41.315000,69.285000");
  console.log(
    "PASS wizard, map tap with blocked tiles, manual address, house, back, mock GPS, apartment and review",
  );
  await p.locator(".kc nav button").first().click();
  await p.locator(".kc-quick button").first().click();
  await p.getByRole("button",{name:"Manzilni yozish"}).waitFor();
  console.log("PASS returning measurement starts at address");

  await p.unroute("https://telegram.org/**");
  await p.route("https://telegram.org/**", r=>r.fulfill({
    contentType:"application/javascript",body:"window.Telegram={WebApp:{initData:"+JSON.stringify(auth(45,0,""))+",ready(){},expand(){},colorScheme:'light'}}"
  }));
  await p.goto(base + "/concierge");
  await p.locator(".kc-hero .kc-action").click();
  await fill("name","TEST GUEST");
  await fill("phone","900000008");
  await p.locator(".kc-confirm").waitFor();
  assert.equal((await db.query("select count(*)::int n from kc_requests where uid=45")).rows[0].n,1);
  console.log("PASS missing Telegram name asks once before sending");

} finally {
  await browser.close();
  await db.end();
}
