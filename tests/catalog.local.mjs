import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
export async function checkCatalog({ browser, base, auth, db, api }) {
  const who = auth(7701),
    request = {
      op: "submit",
      service: "3",
      model: "curtains:1",
      name: "Test",
      phone: "+998900000001",
      nonce: randomUUID(),
    };
  for (const second of ["curtains:1", "blinds:99999"])
    assert.equal((await api(who, { ...request, second })).status, 422);
  assert.equal(
    (await api(who, { ...request, model: "", second: "blinds:1" })).status,
    422,
  );
  await db.query(
    "update kc_customers set name='Test',phone='+998900000001' where uid=7701",
  );
  // Exercise the same versioned media endpoint used by admin uploads.
  await db.query("update interiors set image_url=$1, updated_at=now() where id=1", [
    "data:image/jpeg;base64," +
      readFileSync("public/assets/interior-01.jpg").toString("base64"),
  ]);
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(6500);
  await p.route("https://telegram.org/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body:
        "window.Telegram={WebApp:{initData:" +
        JSON.stringify(who) +
        ",ready(){},expand(){}}}",
    }),
  );
  const l = (s) => p.locator(s),
    tap = (s) => l(s).first().tap();
  await p.goto(base + "/concierge?tab=requests");
  await tap(".kc nav button:nth-child(2)");
  await l(".kc-grid").waitFor();
  assert.equal(await l(".kc-grid a").count(), 0);
  await tap('.ca-head button[aria-label="Filtrlar"]');
  for (const name of ["Mehmonxona", "Klassik", "Bej"])
    await l(".ca-chips").getByText(name, { exact: true }).tap();
  await tap(".ca-filters .kc-action");
  assert.equal(await l(".ca-model").count(), 1);
  await tap(".ca-model");
  await l(".ca-pager").waitFor();
  await p.waitForTimeout(540);
  await p.screenshot({ path: "/tmp/catalog-detail.png" });
  assert.equal(await l(".ca-info h2").innerText(), "Atlas");
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, ...points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ id, x, y })),
    });
  const drag = async (x, y, dx, dy) => {
    await touch("touchStart", [x, y]);
    for (let i = 1; i <= 9; i++)
      await touch("touchMove", [x + (i * dx) / 9, y + (i * dy) / 9]);
    await touch("touchEnd");
    await p.waitForTimeout(420);
  };
  await drag(280, 190, -180, 0);
  assert.match(await l(".ca-pager").innerText(), /2\s*\/\s*2/);
  await touch("touchStart", [160, 150], [230, 150]);
  for (let j = 1; j <= 7; j++)
    await touch("touchMove", [160 - j * 10, 150], [230 + j * 10, 150]);
  await touch("touchEnd");
  await p.waitForTimeout(420);
  assert.ok(
    await l(".ca-track>div")
      .last()
      .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a > 1.8),
  );
  await tap(".ca-enlarge");
  await drag(190, 125, 0, 150);
  await l(".ca-detail").waitFor({ state: "detached" });
  await tap(".ca-stick .kc-tabs button:nth-child(3)");
  await l(".ca-scenes").waitFor();
  assert.equal(await l(".ca-scenes figure").count(), 1);
  const scene = l(".ca-scenes figure img");
  await scene.evaluate((img) => img.decode());
  assert.ok(await scene.evaluate((img) => img.naturalWidth > 0));
  assert.equal(
    await scene.evaluate((img) => new URL(img.currentSrc).pathname),
    "/api/media/interiors/1",
  );
  const pins = l(".ca-scenes figure").first().locator("button");
  assert.equal(await pins.count(), 1);
  await pins.first().tap();
  await l(".ca-info h2").getByText("Atlas").waitFor();
  await tap(".ca-rail button");
  await l(".ca-info h2").getByText("Voile").waitFor();
  await tap(".ca-float button");
  await l(".ca-detail").waitFor({ state: "detached" });
  await tap('.ca-head button[aria-label="Oxirgi ko‘rilganlar"]');
  assert.equal(await l(".ca-model h2").first().innerText(), "Voile");
  await tap('.ca-head button[aria-label="Solishtirish"]');
  await tap(".ca-model");
  await tap(".ca-stick .kc-tabs button:nth-child(2)");
  await tap(".ca-model");
  await l(".ca-comparison").waitFor();
  await p.waitForTimeout(450);
  await p.screenshot({ path: "/tmp/catalog-pair.png" });
  await tap(".ca-comparison .kc-action");
  assert.deepEqual(await l(".kf-product").count(), 2);
  await tap(".kc-flow .kc-action");
  await l(".kc-confirm").waitFor();
  const sent = await db.query(
    "select r.service,l.product from kc_requests r join kc_links l on r.link=l.id where r.uid=7701",
  );
  assert.equal(sent.rowCount, 1);
  assert.equal(sent.rows[0].service, 3);
  assert.equal(sent.rows[0].product.name, "Voile");
  assert.equal(sent.rows[0].product.second.name, "Linen");
  assert.deepEqual(errors, []);
  await p.close();
  assert.ok(
    readFileSync(process.env.PRIVILEGE_TEST_TRACE, "utf8").includes(
      "Voile + Linen",
    ),
  );
  console.log(
    "PASS in-app gallery, swipe, pinch, pull down, filtering, valid room pins, recents, two-model quote and forged selection rejection",
  );
}

export async function checkPins({ browser, base, auth, api }) {
  assert.equal(base, "http://localhost:3011");
  const p = await browser.newPage();
  p.setDefaultTimeout(6500);
  assert.equal(
    (await p.request.get(base + "/api/admin/catalog-models")).status(),
    401,
  );
  const login = await p.request.post(base + "/api/auth/login", {
    data: {
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    },
  });
  assert.equal(login.status(), 200);
  const edit = async () => {
    await p.goto(base + "/admin/interiors");
    await p
      .getByRole("button", { name: "Изменить", exact: true })
      .first()
      .click();
  };
  await edit();
  const field = p.locator('select[aria-label="Модель на фото"]');
  await field.selectOption("curtains:2");
  await p.locator('button[aria-label="Поставить метку"]').click();
  await p
    .getByRole("button", { name: "Сохранить интерьер", exact: true })
    .click();
  await p.getByText("Сохранено.", { exact: false }).first().waitFor();
  await edit();
  await field
    .locator('option[value="curtains:2"]')
    .waitFor({ state: "attached" });
  const rooms = await (
    await api(auth(7701), { op: "interiors", lang: "ru" })
  ).json();
  assert.ok(
    rooms[0].pins.some(
      (pin) =>
        pin.key === "curtains:2" &&
        Math.abs(pin.x - 50) < 1 &&
        Math.abs(pin.y - 50) < 1,
    ),
  );
  const data = await (
    await p.request.get(base + "/api/admin/curtains?view=list")
  ).json();
  assert.equal(data.curtains[0].translations.uz.extra.style, "Klassik");
  await p.close();
  console.log(
    "PASS protected catalog list, admin pin editing, cross-language coordinates and translated attributes",
  );
}
