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
// Visual fixtures live only in the isolated database.
for(const [i,title] of ["Atlas","Voile","Noir","Lino"].entries()){
  const row=await db.query("insert into curtains(name,slug,image_url,sort_order) values ($1,$2,$3,$4) returning id",[title,"test-"+i,"/assets/curtain-0"+(i+1)+".jpg",i]);
  await db.query("insert into content_translations(entity,entity_id,locale,title,description) values('curtain',$1,'uz',$2,'Test')",[row.rows[0].id,title]);
}
await db.query(`update curtains set gallery='["/assets/curtain-01.jpg","/assets/interior-01.jpg"]' where id=1;
 update content_translations set extra='{"room":"Mehmonxona, Yotoqxona","style":"Klassik","color":"Bej","material":"Atlas"}' where entity='curtain' and entity_id=1;
 insert into interiors(title,slug,image_url) values('Salon','salon','/assets/interior-01.jpg');
 insert into content_translations(entity,entity_id,locale,title,description,extra) values('interior',1,'uz','Salon','Test',jsonb_build_object('catalogPins','[{"key":"curtains:1","x":25,"y":40},{"key":"blinds:99999","x":3,"y":50}]'))`);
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
const starts = readFileSync(process.env.PRIVILEGE_TEST_TRACE,"utf8").trim().split("\n")
  .map(line => JSON.parse(line)).filter(x=>x.method==="sendMessage" && Number(x.payload.chat_id)===1);
assert.equal(starts.length,3);
const launchProduct=starts[0].payload;
assert.ok(launchProduct.text.includes("Xush kelibsiz!") && !launchProduct.text.includes("undefined"));
const title=launchProduct.entities.at(-1);
assert.equal(launchProduct.text.slice(title.offset,title.offset+title.length),"Linen");
const productRows=launchProduct.reply_markup.inline_keyboard;
assert.equal(productRows[0][0].style,"primary");
assert.equal(productRows[1][1].style,"success");
assert.equal(new URL(productRows[0][0].web_app.url).searchParams.get("link"),link);
console.log("PASS entry, signed identity, replayed webhook, bound product, no-name greeting and colour actions");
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
  assert.equal(await page.locator(".kw-welcome").count(), 0);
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
  await page.locator(".kc header button").click();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.locator(".kc nav button").nth(2).click();
  await page.locator(".kc-wrap > .kc-action").click();
  assert.equal(await page.locator(".kc-flow input[name=service]").inputValue(),"0");
  assert.ok((await page.locator('.kf-review').innerText()).includes('+998'));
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
  await page.locator(".kw-welcome").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.getByRole("heading", { name: "Parda yoki jalyuzi?" }).waitFor();
  const slide = page.locator(".kw-track");
  await slide.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: 260, clientY: 150 }],
  });
  await slide.dispatchEvent("touchmove", {
    touches: [{ identifier: 1, clientX: 150, clientY: 152 }],
  });
  assert.equal(await slide.evaluate(el=>getComputedStyle(el).getPropertyValue("--offset")), "-110px");
  await slide.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: 80, clientY: 155 }],
  });
  await page.locator(".kw-page:not([inert])").filter({ hasText: /suratini/ }).waitFor();
  await page.screenshot({ path: "/tmp/welcome.png" });
  await page.locator(".kc header button").click();
  const menu = page.locator(".kc-settings[open]");
  await menu.locator(".ka-grid").waitFor();
  await menu.waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/tmp/lang.png" });
  await page.mouse.click(8, 60);
  await menu.waitFor({ state: "hidden" });
  await page.locator(".kc header button").click();
  await menu.getByText("English").click();
  await page.locator(".kw-page:not([inert])").filter({ hasText: /room photo/ }).waitFor();
  await page.locator(".kc header button").click();
  await menu.getByText("O‘zbekcha").click();
  await page.getByRole("button", {name:"Keyingi"}).click();
  await page.getByRole("heading", { name: "O‘lchovni bizga topshiring." }).waitFor();
  await page.getByRole("button", {name:"Keyingi"}).click();
  await page.getByRole("heading", {name:"Tilni tanlang"}).waitFor();
  const choice = page.locator(".kw-languages");
  assert.equal(await choice.locator("button").count(), 3);
  await choice.getByText("English").click();
  await page.getByRole("heading", {name:"Choose your language"}).waitFor();
  await page.getByRole("button", {name:"Get started"}).click();
  await page.getByText("Book a consultation").waitFor();
  await page.reload();
  await page.getByText("Book a consultation").waitFor();
  assert.equal(await page.locator(".kw-welcome").count(), 0);
  await page.locator(".kc header button").click();
  await menu.getByText("O‘zbekcha").click();
  await page.getByText("Maslahat olish").waitFor();
  await page.reload();
  await page.locator(".kc-hero").waitFor();
  assert.equal(await page.locator(".kw-welcome").count(), 0);
  console.log("PASS first visit, settings, outside tap and language changes");
  const shortcuts = page.locator(".kc-quick button");
  assert.equal(await shortcuts.count(), 3);
  await shortcuts.last().click();
  const service=page.locator(".kc-flow input[name=service]");
  assert.equal(await service.inputValue(),"1");
  for(const key of ["0","1","2","3","4"]){
    await page.locator(".kf-service").click();
    await page.locator(`.kf-picker button[data-service="${key}"]`).click();
    assert.equal(await service.inputValue(),key);
    assert.equal(await page.locator(".kc-flow [name=phone]").isVisible(),true);
  }
  await page.locator("dialog[open] .kc-close").click();
  console.log("PASS all five services, conditional address");
  await page.locator(".kc-hero button.kc-action").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: "/tmp/form.png" });
  const quick = page.locator(".kc-flow");
  await quick.locator("[name=phone]").fill("1234");
  await quick.locator(".kc-action").click();
  await quick.getByRole("alert").waitFor();
  await quick.locator("[name=phone]").fill("900000007");
  await quick.locator(".kc-action").click();
  await quick.locator(".kf-review").waitFor();
  await quick.locator(".kc-action").click();
  await page.locator(".kc-confirm").waitFor();
  assert.equal((await db.query("select phone from kc_requests where uid=2")).rows[0].phone,"+998900000007");
  console.log("PASS guided first consultation, validation and local phone normalization");
  await page.locator("nav button").first().click();
  await page.locator(".kc-hero button.kc-action").click();
  await page.locator("dialog[open] .kc-close").click();
  await shortcuts.first().click();
  await page.locator(".kc-shot img").first().waitFor();
  await page.locator(".kc-shot img").evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
  await page.waitForTimeout(350);
  await page.screenshot({path:"/tmp/curtains.png"});
  assert.equal(await page.locator(".kc-grid article").count(),4);
  await page.locator(".kc-tabs button").nth(1).click();
  // Wait for lazy srcset selection before decoding the new tab's image.
  const blind = page.locator(".kc-grid article").filter({ hasText: "Linen" }).locator(".kc-shot img");
  await blind.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => {
    const img = document.querySelector('.kc-shot img[alt="Linen"]');
    return img?.complete && img.naturalWidth > 0;
  });
  await blind.evaluate((img) => img.decode());
  await page.locator(".kc-save").click();
  await page.waitForTimeout(300);
  await page.screenshot({path:"/tmp/services.png"});
  await blind.click();
  await page.locator(".ca-detail").waitFor();
  await page.locator(".kc-model-cta").click();
  assert.equal(await page.locator(".kc-flow input[name=service]").inputValue(),"3");
  await page.locator(".kf-product").getByText("Linen").waitFor();
  await page.locator(".kc-flow .kc-action").click();
  await page.locator(".kc-confirm").waitFor();
  const model=(await db.query("select i.source,l.product->>'name' model from kc_requests r join kc_links l on l.id=r.link join manager_inbox i on i.request_id=r.id where r.uid=2")).rows[0];
  assert.deepEqual(model,{source:"app",model:"Linen"});
  const passLink=async id=>await (await api(auth(id),{op:"pass",uid:"1"})).json();
  const first=await passLink(2);
  const stored=(await db.query("select code from kp_codes where uid=2")).rows[0];
  assert.equal(first.link.split("p_").pop(),stored.code.replaceAll("-",""));
  const own=await api(auth(2),{op:"pass",uid:"1"});
  assert.match(own.headers.get("cache-control"),/no-store/);
  assert.equal((await own.json()).id,first.id);
  assert.notEqual((await passLink(1)).id,first.id);
  assert.equal((await passLink(2)).link,first.link);
  assert.match(first.link,/^https:\/\/t.me\/local_test_bot\?start=p_[0-9a-f]{32}$/);
  assert.equal((await api("bad",{op:"pass"})).status,401);
  assert.equal((await api(auth(44),{...req,link:"",model:"blinds:99999",photos:""})).status,422);
  const profile=async()=>{await page.locator(".kc nav button").last().click();await page.locator(".kp-front").waitFor();await page.waitForTimeout(350)};
  await profile();
  await page.screenshot({path:"/tmp/pass-uz.png"});
  await page.locator(".kp-front").click();
  const card = page.locator(".kp-front");
  const qr = card.locator(".kp-back .kp-qr");
  assert.equal(await card.getAttribute("aria-pressed"),"true");
  assert.equal(await card.locator(".kp-back").innerText(),"");
  assert.equal(await page.locator("dialog[open]").count(),0);
  await card.locator(".kp-rotor").evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
  await qr.waitFor();await page.waitForTimeout(350);
  await page.screenshot({path:"/tmp/qr.png"});
  await qr.screenshot({path:"/tmp/pass-code.png"});
  if(process.env.QR_TEST_DECODER){
    const {default:decode}=await import(process.env.QR_TEST_DECODER);
    const {default:sharp}=await import("sharp");
    const {data,info}=await sharp("/tmp/pass-code.png").ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const value=decode(new Uint8ClampedArray(data),info.width,info.height);
    assert.equal(value.data,first.link);
    console.log("PASS PNG screenshot QR decoded to the owner's canonical referral URL");
  }
  await card.click();
  assert.equal(await card.getAttribute("aria-pressed"),"false");
  await page.locator(".kp-actions button").nth(2).click();
  await page.locator("dialog[open] .kp-qr").waitFor();
  assert.equal(new URL(await page.locator(".kp-send").getAttribute("href")).searchParams.get("url"),first.link);
  await page.locator("dialog[open] .kc-close").click();
  await page.locator(".kp-actions button").first().click();
  assert.equal(new URL(await page.locator("dialog[open] .kc-secondary").getAttribute("href")).searchParams.get("url"),first.link);
  await page.waitForTimeout(300);
  await page.screenshot({path:"/tmp/share.png"});
  await page.locator(".kp-create").click();
  await page.locator(".ki-art").waitFor();
  assert.equal(await page.locator(".ki-editor input").inputValue(),"Asad");
  await page.waitForTimeout(400);
  await page.screenshot({path:"/tmp/poster.png"});
  await page.locator(".ki-editor input").fill("Kamola");
  await page.locator(".ki-art").getByText("Kamola",{exact:true}).waitFor();
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async v=>window.copiedLink=v}}));
  await page.locator(".kp-copy").click();
  assert.equal(await page.evaluate(()=>window.copiedLink),first.link);
  await page.keyboard.press("Escape");
  await page.locator(".kp-actions button").nth(1).click();
  await page.locator("dialog[open] dl").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".kp-actions button").last().click();
  assert.match(await page.locator("dialog[open] a[href^='tel:']").getAttribute("href"),/^tel:/);
  await page.keyboard.press("Escape");
  await page.locator(".kp-list button").nth(2).click();
  await page.locator('.kc-save[aria-pressed=true]').waitFor();
  await profile();
  await page.locator(".kp-list button").first().click();
  await page.locator(".kc-card").first().waitFor();
  await profile();
  await page.locator(".kp-list button").last().click();
  await page.getByRole("button", { name: "Русский", exact: true }).click();
  await page.getByText("Профиль", { exact: true }).waitFor();
  await page.locator(".kp-front").waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "/tmp/profile.png" });
  console.log("PASS Pass identity isolation, reward and share panels, collection attribution, saved model, telephone");
  const { checkAppearance } = await import("./appearance.local.mjs");
  await checkAppearance(browser,base,auth(3620,0,"Asadbek"));
  await page.evaluate(()=>localStorage.setItem("kc:appearance","espresso"));
  mode = "dark";
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(base + "/concierge");
  await page.locator(".kc-hero img").first().evaluate((img) => img.decode());
  await page.waitForTimeout(550);
  await page.screenshot({ path: "/tmp/dark.png" });
  for (const n of [0, 1, 2, 3]) {
    await page.locator(".kc nav button").nth(n).click();
    await page.waitForTimeout(300);
    if(n===2){
      await page.locator(".ko-switch").waitFor();
      assert.equal(await page.locator("dialog[open]").count(),0);
    }
    if(n===3){await page.locator(".kp-front").click();await page.waitForTimeout(350);await page.screenshot({path:"/tmp/small.png"})}
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
  }
  console.log(
    "PASS request history, Russian, dark appearance, narrow navigation",
  );
  await page.setViewportSize({width:1024,height:768});
  await page.goto(base+"/concierge?tab=pass");
  await page.locator(".kp-front").waitFor();
  await page.evaluate(()=>{document.documentElement.style.setProperty("--tg-safe-area-inset-bottom","32px");document.documentElement.style.setProperty("--tg-content-safe-area-inset-top","24px")});
  const safe=await page.locator(".kc nav").boundingBox();
  assert.ok(safe.y+safe.height<=768-32 && safe.width<=500);
  await page.locator(".kp-actions button").nth(2).click();
  await page.locator("dialog[open] .kp-qr").waitFor();
  await page.setViewportSize({width:360,height:390});
  await page.goto(base+"/concierge?compose=1");
  await page.locator(".kf-review button").nth(1).click();
  await page.locator(".kc-flow [name=phone]").focus();
  await page.locator(".kc-flow button[type=submit]").scrollIntoViewIfNeeded();
  const submitBox=await page.locator(".kc-flow button[type=submit]").boundingBox();
  assert.ok(submitBox.y+submitBox.height<=391);
  console.log("PASS desktop, simulated safe area and keyboard-height viewport, Pass and consultation entry points");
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
  await form.locator(".kf-service").click();
  await form.locator('.kf-picker button[data-service="3"]').click();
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
  await p.locator(".kw-skip").click();
  await p.locator(".kw-page:not([inert]) .kw-languages").waitFor();
  await p.locator(".kw-next").click();
  await p.locator(".kc-quick button").last().click();
  const advance=()=>p.locator(".kc-flow .kc-action").click();
  const fill=(key,value)=>p.locator('.kc-flow [name="'+key+'"]').fill(value);
  const click=text=>p.getByRole("button",{name:text,exact:true}).click();
  await p.locator("[name=phone]").waitFor();
  await fill("phone","900000003");
  await advance();
  await p.locator(".kf-back").click();
  assert.equal(await p.locator("[name=phone]").inputValue(),"900000003");
  await fill("phone","900000003");
  await advance();
  await fill("address","TEST street");
  await click("Xaritadan tanlash");
  await p.locator(".leaflet-container").click({position:{x:130,y:100}});
  await p.locator(".kc-flow small").filter({hasText:/41\./}).waitFor();
  await p.screenshot({path:"/tmp/address.png"});
  await click("Manzilni yozish");
  assert.equal(await p.locator("[name=address]").inputValue(),"TEST street");
  await click("Hozirgi joylashuvim");
  await p.getByText("41.315000,69.285000").waitFor();
  await advance();
  await click("Hovli");
  await fill("house","12A");
  await click("Ko‘p qavatli uy");
  await fill("unit","34");
  await fill("house","12B");
  await advance();
  await fill("day","2030-12-12");
  await click("09:00 – 12:00");
  await advance();
  await p.locator(".kf-review").waitFor();
  await p.locator(".kf-review button").nth(1).click();
  await fill("phone","900000003");
  await advance();
  await p.locator(".kf-review").waitFor();
  await p.screenshot({path:"/tmp/review.png"});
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
    "PASS compact form, map tap with blocked tiles, manual address, house, back, mock GPS, apartment and edits",
  );
  await p.locator(".kc nav button").first().click();
  await p.locator(".kc-quick button").last().click();
  await p.getByRole("button",{name:"Manzilni yozish"}).waitFor();
  assert.equal(await p.locator("[name=phone]").count(),0);
  console.log("PASS returning measurement restores contact");

  await p.unroute("https://telegram.org/**");
  await p.route("https://telegram.org/**", r=>r.fulfill({
    contentType:"application/javascript",body:"window.Telegram={WebApp:{initData:"+JSON.stringify(auth(45,0,""))+",ready(){},expand(){},colorScheme:'light'}}"
  }));
  await p.goto(base + "/concierge");
  await p.locator(".kw-skip").click();
  await p.locator(".kw-page:not([inert]) .kw-languages").waitFor();
  await p.locator(".kw-next").click();
  await p.locator(".kc-hero .kc-action").click();
  await fill("name","TEST GUEST");
  await advance();
  await fill("phone","900000008");
  await advance();
  await advance();
  await p.locator(".kc-confirm").waitFor();
  assert.equal((await db.query("select count(*)::int n from kc_requests where uid=45")).rows[0].n,1);
  console.log("PASS missing Telegram name asks once before sending");
  const {checkCatalog,checkPins}=await import("./catalog.local.mjs");
  await checkCatalog({browser,base,auth,db,api});
  await checkPins({browser,base,auth,api});
  // Signed order reads never expose another customer's order.
  const orderRequest=(await db.query("select id from kc_requests where uid=44 order by id desc limit 1")).rows[0].id;
  const actor=(await db.query("select id from admin_users order by id limit 1")).rows[0].id;
  await db.query("insert into kc_orders(request,stage,total,paid) values($1,0,8500000,4250000)",[orderRequest]);
  await db.query("insert into kc_order_events(request,actor,stage,snapshot,delivery) values($1,$2,0,$3,'internal')",[orderRequest,actor,{paid:"4250000"}]);
  const list=await api(auth(44),{op:"requests"});
  assert.match(list.headers.get("cache-control"),/no-store/);
  assert.equal((await list.json()).find(r=>r.id===orderRequest).order_stage,0);
  assert.ok(!(await (await api(auth(45),{op:"requests"})).json()).some(r=>r.id===orderRequest));
  const ownOrderResponse=await api(auth(44),{op:"orders"});
  assert.equal(ownOrderResponse.status,200);
  assert.match(ownOrderResponse.headers.get("cache-control"),/no-store/);
  const ownOrders=await ownOrderResponse.json();
  assert.equal(ownOrders.length,1);
  assert.equal(ownOrders[0].request,orderRequest);
  assert.equal(ownOrders[0].paid,"4250000");
  assert.equal(ownOrders[0].events[0].paid,"4250000");
  assert.deepEqual(await (await api(auth(45),{op:"orders"})).json(),[]);
  assert.equal((await api("fake",{op:"orders"})).status,401);
  console.log("PASS signed customer order ownership and payment snapshot");
  await p.goto(base + "/concierge?tab=requests&view=orders");
  await p.locator(".ko-empty").waitFor();
  assert.equal(await p.locator(".ko-switch button").nth(1).getAttribute("aria-pressed"),"true");
  await p.locator(".ko-empty button").click();
  await p.locator(".kc-card").first().waitFor();
  await p.locator(".ko-switch button").nth(1).click();
  await p.locator(".ko-empty").waitFor();
  console.log("PASS persistent orders switch and empty state");

  await p.unroute("https://telegram.org/**");
  await p.route("https://telegram.org/**", r => r.fulfill({
    contentType:"application/javascript",
    body:"window.Telegram={WebApp:{initData:"+JSON.stringify(auth(44))+",ready(){},expand(){}}}"
  }));
  await p.setViewportSize({width:390,height:716});
  await p.goto(base + "/concierge?tab=requests&view=orders");
  await p.locator(".ko-card").waitFor();
  assert.equal(await p.locator(".ko-timeline li").count(),6);
  assert.equal(await p.locator(".ko-next").count(),1);
  const swatches = new Set();
  for (const theme of ["porcelain","cashmere","espresso","obsidian"]) {
    await p.locator(".kc header button").click();
    await p.locator('.ka-grid [data-kc="'+theme+'"]').click();
    await p.locator(".kc-settings .kc-close").click();
    swatches.add(await p.locator(".ko-hero").evaluate(el=>getComputedStyle(el,"::before").backgroundPosition));
  }
  assert.equal(swatches.size,4);
  await p.locator(".ko-toggle").click();
  assert.match(await p.locator(".ko-details").innerText(),/UZS/);
  console.log("PASS themed order summary, next step and payment details");


} finally {
  await browser.close();
  await db.end();
}
