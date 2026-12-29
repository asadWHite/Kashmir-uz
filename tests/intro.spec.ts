import { test, expect, type Page } from "@playwright/test";
import { INTRO_DURATION_MS, INTRO_HOLD_MS } from "../src/lib/intro";
import sharp from "sharp";

const intro = (page: Page) => page.locator("[data-intro]");
const openHome = (page: Page) =>
  page.goto("/", { waitUntil: "domcontentloaded" });

async function disableFallback(page: Page) {
  await page.addInitScript((duration) => {
    const original = window.setTimeout;
    window.setTimeout = ((
      handler: TimerHandler,
      timeout?: number,
      ...args: unknown[]
    ) => {
      if (timeout === duration) return 0;
      return original(handler, timeout, ...args);
    }) as typeof window.setTimeout;
  }, INTRO_DURATION_MS);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 }),
  );
});

test("intro completes automatically without errors or a scroll lock", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openHome(page);
  await expect(intro(page)).toBeVisible();
  await expect(intro(page)).toBeHidden({ timeout: INTRO_DURATION_MS + 2000 });
  await expect(page.locator("main h1")).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
  expect(errors).toEqual([]);
});

test("the signature settles in the header after 1200ms, once per session", async ({
  page,
}) => {
  await openHome(page);
  await expect(intro(page)).toBeVisible();
  expect(
    await intro(page).evaluate((el) => {
      const panel = getComputedStyle(el, "::before");
      return [
        panel.animationName,
        panel.animationDelay,
        panel.animationDuration,
        getComputedStyle(el).pointerEvents,
      ];
    }),
  ).toEqual(["q-unveil", "0.7s", "0.5s", "none"]);
  await expect(intro(page).locator(".q-folds i")).toHaveCount(6);
  expect(
    await intro(page).locator("small").evaluate((label) =>
      ["::before", "::after"].map((side) => getComputedStyle(label, side).content),
    ),
  ).toEqual(["none", "none"]);
  expect(INTRO_HOLD_MS).toBe(700);
  expect(INTRO_DURATION_MS).toBe(1200);
  await expect(intro(page)).toBeHidden();
  await expect(page.locator("header .q-brand img")).toBeVisible();
  await expect(page.locator("footer .q-brand img")).toBeVisible();
  const labels = page.locator(".q-brand small");
  for (const label of await labels.all()) {
    expect(
      await label.evaluate((el) =>
        ["::before", "::after"].map((side) => getComputedStyle(el, side).content),
      ),
    ).toEqual(["none", "none"]);
  }
  expect(
    await page.locator("header .q-brand").evaluate((brand) => [
      getComputedStyle(brand, "::before").content,
      getComputedStyle(brand.querySelector(".q-mark")!, "::after").content,
    ]),
  ).toEqual(["none", "none"]);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(intro(page)).toBeHidden();
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-curtain",
    "opening",
  );
});

// Measure the fully assembled mark at a fixed frame. Fonts can finish loading
// after the live intro has already docked and hidden the temporary logo.
async function openPausedIntro(page: Page) {
  await disableFallback(page);
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent =
        "*,*::before,*::after{animation-play-state:paused!important}";
      document.head.append(style);
    });
  });
  await openHome(page);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate((time) => {
    for (const animation of document.getAnimations()) animation.currentTime = time;
  }, INTRO_HOLD_MS - 1);
}

test("only one logo is visible while the animated mark moves into place", async ({
  page,
}) => {
  await openPausedIntro(page);
  const seek = (ms: number) =>
    page.evaluate((time) => {
      document.getAnimations().forEach((a) => {
        a.currentTime = time;
      });
      const logo = document.querySelector("header .q-brand")!;
      const lockup = document.querySelector("[data-intro] .q-brand")!;
      const a = logo.getBoundingClientRect(),
        b = lockup.getBoundingClientRect();
      return {
        opacity: getComputedStyle(logo).opacity,
        centerError: Math.abs(b.left + b.width / 2 - innerWidth / 2),
        offset: Math.hypot(a.left - b.left, a.top - b.top),
      };
    }, ms);
  expect((await seek(INTRO_HOLD_MS - 1)).centerError).toBeLessThan(1);
  expect((await seek(900)).opacity).toBe("0");
  expect((await seek(INTRO_DURATION_MS - 2)).offset).toBeLessThan(2);
  expect((await seek(INTRO_DURATION_MS + 1)).opacity).toBe("1");
});
test("motion never blocks a consultation", async ({ page }) => {
  await openHome(page);
  const call = page.locator(".q-hero .q-cta");
  await expect(call).toHaveAttribute("href", /^tel:\+998\d{9}$/);
  // Check the real hit target during the intro without opening an OS dialer.
  await call.evaluate((a) =>
    a.addEventListener("click", (event) => event.preventDefault(), { once: true }),
  );
  await call.click();
  await expect(intro(page)).toBeHidden();
  await expect(page.locator("#consultation")).toBeHidden();
  await page.locator("#contact .q-cta").click();
  await expect(page.locator("#consultation")).toBeVisible();
});

test("site navigation works after the intro completes", async ({
  page,
  isMobile,
}) => {
  await openHome(page);
  await expect(intro(page)).toBeHidden({ timeout: INTRO_DURATION_MS + 2000 });
  if (isMobile) {
    await page.locator(".q-menu-btn").tap();
    await page.locator('.q-menu a[href="/interiors"]').tap();
  } else {
    await page.locator('header a[href="/interiors"]').click();
  }
  await expect(page).toHaveURL(/\/interiors/);
  await expect(page.locator("main")).toBeVisible();
});

test("reduced motion bypasses the intro", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page);
  await expect(intro(page)).toBeHidden();
  await expect(page.locator("main h1")).toBeVisible();
});

test("changing to reduced motion dismisses an active intro", async ({
  page,
}) => {
  await openHome(page);
  await expect(intro(page)).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(intro(page)).toBeHidden();
});

test("CSS cutoff releases input when the actual fallback timer never fires", async ({
  page,
}) => {
  await disableFallback(page);
  await openHome(page);
  await expect(intro(page)).toBeVisible();
  // Also suppress animationend so this genuinely exercises the CSS-only path.
  await intro(page).evaluate((element) => {
    element.addEventListener("animationend", (event) =>
      event.stopImmediatePropagation(),
    );
  });
  await expect(intro(page)).toBeHidden({ timeout: INTRO_DURATION_MS + 2000 });
  const blocksInput = await page.evaluate(() =>
    Boolean(
      document
        .elementFromPoint(innerWidth / 2, innerHeight / 2)
        ?.closest("[data-intro]"),
    ),
  );
  expect(blocksInput).toBe(false);
});

test("disabled animations cannot keep the intro open", async ({ page }) => {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent =
        "*, *::before, *::after { animation: none !important; transition: none !important; }";
      document.head.append(style);
    });
  });
  await openHome(page);
  await expect(intro(page)).toBeHidden({ timeout: INTRO_DURATION_MS + 2000 });
});

test("an early skip cancels the intro before hydration", async ({
  page,
}) => {
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await openHome(page);
  await expect(intro(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveAttribute("data-curtain", "opening");
  await expect(intro(page)).toBeHidden();
});

test("failed JavaScript bundles leave only a bounded, CSS-dismissed intro", async ({
  page,
}) => {
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await openHome(page);
  await expect(intro(page)).toBeHidden({ timeout: INTRO_DURATION_MS + 2000 });
  await expect(page.locator("main h1")).toBeVisible();
});

test("failed logo loading never prevents entry", async ({ page }) => {
  await page.route("**/assets/intro-curtain-mark-transparent.webp", (route) =>
    route.abort(),
  );
  await openHome(page);
  await expect(page.locator("[data-intro] .q-brand")).toHaveText(
    "KASHMIR DECOR",
  );
  await expect(intro(page)).toBeHidden({ timeout: INTRO_DURATION_MS + 2000 });
});

test("emblem has genuine transparency instead of a baked-in background", async () => {
  const image = sharp("public/assets/intro-curtain-mark-transparent.webp");
  expect((await image.metadata()).hasAlpha).toBe(true);
  const { data, info } = await image
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (const [x, y] of [
    [0, 0],
    [info.width - 1, 0],
    [0, info.height - 1],
    [info.width - 1, info.height - 1],
  ]) {
    expect(data[(y * info.width + x) * 4 + 3]).toBe(0);
  }
});

test("dark page theme retains the milk-white intro without download or progress UI", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("kashmir-theme", "dark"));
  await openHome(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(245, 243, 238)",
  );
  await expect(intro(page)).toHaveCSS("color", "rgb(23, 23, 23)");
  await expect(
    intro(page).locator(
      'progress, [role="progressbar"], .ks-intro__rule, a[download]',
    ),
  ).toHaveCount(0);
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
]) {
  test(`logo and original serif wordmark fit ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await openPausedIntro(page);
    const mark = page.locator("[data-intro] .q-brand img");
    await expect(mark).toBeVisible();
    await expect
      .poll(() =>
        mark.evaluate(
          (element) =>
            (element as HTMLImageElement).complete &&
            (element as HTMLImageElement).naturalWidth > 0,
        ),
      )
      .toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(245, 243, 238)",
    );
    await expect(page.locator("[data-intro] .q-brand")).toHaveCSS(
      "font-family",
      /Cinzel Variable/,
    );
    const markWidth = (await mark.boundingBox())!.width;
    expect(markWidth).toBeGreaterThanOrEqual(
      viewport.width >= 1024 ? 260 : 158,
    );
    for (const selector of [
      "[data-intro] .q-brand img",
      "[data-intro] .q-brand",
    ]) {
      const box = await page.locator(selector).boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);
    }
  });
}

test("direct navigation to an internal page bypasses the intro", async ({
  page,
}) => {
  await page.goto("/gallery");
  await expect(intro(page)).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the intro does not obscure the homepage", async ({ page }) => {
    await openHome(page);
    await expect(intro(page)).toBeHidden();
    await expect(page.locator("main h1")).toBeVisible();
  });
});
