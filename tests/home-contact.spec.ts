import { expect, test } from "@playwright/test";

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const path of ["/uz", "/", "/en"]) {
  test(`Direct contact follows the visitor without covering the footer on ${path}`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(path);
    const bar = page.locator(".q-contact-bar");
    const hero = page.locator(".q-hero .q-reach");
    const phone = await page.locator(".q-foot-call").getAttribute("href");
    expect(phone).toBeTruthy();
    for (const area of [hero, bar]) {
      await expect(area.locator(".q-cta")).toHaveAttribute("href", phone!);
      const telegram = area.locator(".q-telegram");
      if (await telegram.getAttribute("href")) {
        await expect(telegram).toHaveAttribute(
          "href",
          "https://t.me/KashmirDecor_bot",
        );
      } else {
        await expect(area.locator("form")).toHaveAttribute(
          "action",
          "/api/concierge/start",
        );
        await expect(area.locator('[name="kind"]')).toHaveValue("contact");
        await expect(area.locator('[name="lang"]')).toHaveValue(
          path.slice(1) || "ru",
        );
      }
    }
    await expect(bar).toBeHidden();
    await page.locator("#collection").evaluate((el) => el.scrollIntoView());
    if (isMobile) {
      await expect(bar).toBeVisible();
      await page.locator(".q-menu-btn").click();
      await expect(bar).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(bar).toBeVisible();
    } else {
      await expect(bar).toBeHidden();
    }
    await page.locator("#location").evaluate((el) => el.scrollIntoView());
    await expect(bar).toBeHidden();
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(hero).toBeInViewport();
    await expect(bar).toBeHidden();
  });
}
