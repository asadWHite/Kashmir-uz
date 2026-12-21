import assert from "node:assert/strict";

export async function checkAppearance(browser, base, auth) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://telegram.org/**", (r) =>
    r.fulfill({
      contentType: "application/javascript",
      body: `
   window.Telegram={WebApp:{initData:${JSON.stringify(auth)},colorScheme:'dark',close(){window.closedCount = (window.closedCount || 0) + 1},ready(){},expand(){},isVersionAtLeast(){return true},
   setBackgroundColor(v){window.bg=v},setHeaderColor(v){window.header=v},setBottomBarColor(v){window.bar=v}}};
 `,
    }),
  );
  await page.goto(base + "/concierge?tab=pass");
  const shell = page.locator("#kc-app");
  await page.locator(".kp-front").waitFor();
  assert.equal(await shell.getAttribute("data-kc"), "porcelain");
  const snap = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(340);
    await page.screenshot({ path: "/tmp/" + name + ".png" });
  };
  for (const [theme, bg] of Object.entries({
    porcelain: "#f4f4f6",
    cashmere: "#eee5d9",
    espresso: "#211a16",
    obsidian: "#141517",
  })) {
    await page.locator(".kc header button").click();
    await page.locator(".kc-settings[open] .kc-languages").waitFor();
    const previews = page.locator(".ka-grid .ka-card img");
    assert.equal(await previews.count(), 4);
    // The browser can defer loading while the sheet is opening.
    await page.waitForFunction(() => {
      const marks = document.querySelectorAll(
        ".kc-settings[open] .ka-card img",
      );
      return (
        marks.length === 4 &&
        [...marks].every((img) => img.complete && img.naturalWidth > 0)
      );
    });
    assert.equal(await page.locator(".ka-preview .ka-nav").count(), 4);
    const btn = page.locator('.ka-grid [data-kc="' + theme + '"]');
    await btn.evaluate((el) =>
      el.addEventListener(
        "click",
        () => {
          const start = performance.now();
          requestAnimationFrame(
            () => (window.switchTime = performance.now() - start),
          );
        },
        { once: true },
      ),
    );
    await btn.click();
    await page
      .locator('.ka-grid [aria-pressed=true][data-kc="' + theme + '"]')
      .waitFor();
    assert.equal(await page.locator(".ka-grid .ka-check").count(), 1);
    assert.equal(await btn.locator(".ka-check").count(), 1);
    assert.equal(await shell.getAttribute("data-kc"), theme);
    assert.deepEqual(
      await page.evaluate(() => [window.bg, window.header, window.bar]),
      [bg, bg, bg],
    );
    if (theme === "cashmere") {
      await snap("studio");
      const exit = page.locator(".kc-settings .kc-exit");
      await exit.click();
      await page.locator(".kw-page:not([inert]) .kw-stack").waitFor();
      assert.equal(await page.evaluate(() => window.closedCount), undefined);
      await page.locator(".kw-next").click();
      await page.locator(".kw-page:not([inert]) .kw-palette").waitFor();
      await page.locator(".kc header button").click();
      await exit.click();
      await page.locator(".kw-page:not([inert]) .kw-stack").waitFor();
      await page.locator(".kc header button").click();
      assert.equal(
        await page.evaluate(() => localStorage.getItem("kc:appearance")),
        theme,
      );
    }
    await page.locator("dialog[open] .kc-close").click();
    console.log(
      theme,
      "ms to next frame",
      await page.evaluate(() => window.switchTime),
    );
    await page.reload();
    await page.locator(".kp-logo").evaluate((i) => i.decode());
    assert.equal(await shell.getAttribute("data-kc"), theme);
    assert.equal(
      await page.evaluate(() => localStorage.getItem("kashmir-theme")),
      null,
    );
    const card = await page.locator(".kp-card").boundingBox(),
      logo = await page.locator(".kp-logo").boundingBox();
    assert.ok(Math.abs(card.width / card.height - 1.586) < 0.01);
    for (const [axis, side] of [
      ["x", "width"],
      ["y", "height"],
    ])
      assert.ok(
        Math.abs(card[axis] + card[side] / 2 - logo[axis] - logo[side] / 2) < 1,
      );
    // Resolve color-mix and variables with the actual browser CSS engine.
    const ratios = await shell.evaluate((el) => {
      const canvas = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true });
      const chip = document.createElement("span");
      el.append(chip);
      function luminance(token) {
        chip.style.color = "var(--" + token + ")";
        canvas.fillStyle = getComputedStyle(chip).color;
        canvas.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data]
          .map((n) => n / 255)
          .map((c) =>
            c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
          );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      function ratio(a, b) {
        const l = luminance(a),
          m = luminance(b);
        return (Math.max(l, m) + 0.05) / (Math.min(l, m) + 0.05);
      }
      const bg = ["paper", "c-surface", "elevated", "wash", "input"];
      const fg = ["c-ink", "c-muted", "secondary"];
      const text = Math.min(
        ...bg.flatMap((b) => fg.map((f) => ratio(f, b))),
        ratio("button-bg", "button-text"),
        ratio("hero-label", "hero-button"),
        ...["error", "warning", "success"].map((f) => ratio(f, "wash")),
      );
      const icons = Math.min(
        ...bg.map((b) => ratio("icon", b)),
        ratio("c-line-strong", "input"),
      );
      chip.remove();
      return { text, icons };
    });
    console.log(theme, ratios);
    assert.ok(ratios.text >= 4.5 && ratios.icons >= 3);
    await snap(theme + "-profile");
    await page.locator("nav button").first().click();
    await page
      .locator(".kc-hero img")
      .first()
      .evaluate((i) => i.decode());
    await snap(theme + "-home");
    await page.locator(".kc-priv").click();
    await page.locator(".kp-front").waitFor();
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator(".kc header button").click();
  await page.evaluate(() => {
    delete window.Telegram.WebApp.close;
  });
  await page.locator(".kc-settings .kc-exit").click();
  await page.locator(".kw-page:not([inert]) .kw-stack").waitFor();
  await page.locator(".kw-skip").click();
  await page.locator(".kw-next").click();
  await page.locator(".kc-hero").waitFor();
  await page.locator("nav button").last().click();
  await page.locator(".kp-front").waitFor();
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [language, label] of [
    ["Русский", "Оформление"],
    ["English", "Appearance"],
  ]) {
    await page.locator(".kc header button").click();
    await page.locator(".kc-languages").getByText(language).click();
    await page.locator(".kp-list button").last().click();
    await page.getByRole("group", { name: label }).waitFor();
    assert.ok(
      await page
        .locator(".ka-grid button")
        .evaluateAll((buttons) =>
          buttons.every((el) => el.scrollWidth <= el.clientWidth),
        ),
    );
    await page.locator(".ka-grid").waitFor();
    assert.equal(await page.locator(".ka-grid button").count(), 4);
    assert.equal(
      await shell.evaluate((el) => getComputedStyle(el).transitionDuration),
      "0s",
    );
    await page.locator("dialog[open] .kc-close").click();
    await page.locator(".kp-actions button").first().click();
    await page.locator(".kp-create").click();
    await page.locator(".ki-art").waitFor();
    assert.ok(
      await page
        .locator("dialog[open]")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
    await snap("poster-" + language);
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "PASS four palettes, Telegram chrome adapter, centered mark, persistence and storefront isolation",
  );
}
