import assert from "node:assert/strict";
import test from "node:test";
import { indexableLocales } from "../src/lib/content";
import { localePath, storefrontPath } from "../src/lib/locale/routes";
import { alternateUrls, pageMetadata, HOME_SEO, SITE_URL } from "../src/lib/seo";
import robots from "../src/app/robots";

test("localized links keep the page and campaign, Russian retains the original URL", () => {
  assert.equal(localePath("/#contact", "uz"), "/uz#contact");
  assert.equal(localePath("/en/blinds/3?utm_source=ig#main", "uz"), "/uz/blinds/3?utm_source=ig#main");
  assert.equal(localePath("/uz/interiors/room", "ru"), "/interiors/room");
  assert.equal(localePath("/ru", "ru"), "/");
  assert.equal(localePath("/curtains/velvet", "en"), "/en/curtains/velvet");
  for (const path of ["/admin", "/api/admin", "/qr", "/concierge", "//example.org", "/../admin"]) {
    assert.equal(localePath(path, "uz"), path);
    assert.equal(storefrontPath("/en" + path), null);
  }
});

test("each language advertises the same group and its own canonical", () => {
  const links = alternateUrls("/");
  assert.equal(links["x-default"], links.ru);
  for (const locale of ["ru", "en", "uz"] as const) {
    const meta = pageMetadata("/", locale, HOME_SEO[locale]);
    assert.deepEqual(meta.alternates, { canonical: links[locale], languages: links });
    assert.equal(meta.openGraph?.url, links[locale]);
    assert.equal(meta.description, HOME_SEO[locale].description);
    assert.deepEqual(meta.title, { absolute: HOME_SEO[locale].title });
  }
});

test("details never advertise a translation with missing copy", () => {
  const copy = { title: "Velvet | Kashmir Decor", description: "Green curtains" };
  const locales = indexableLocales({ en: copy, uz: { ...copy, description: " — " } });
  const path = "/curtains/velvet";
  assert.deepEqual(alternateUrls(path, locales), { en: SITE_URL + "/en" + path });
  assert.deepEqual(pageMetadata(path, "ru", copy, null, locales).robots, { index: false, follow: true });
  const meta = pageMetadata(path, "en", copy, "/api/media/curtains/2", locales);
  assert.deepEqual(meta.title, { absolute: copy.title });
  assert.deepEqual(meta.openGraph?.images, [{ url: SITE_URL + "/api/media/curtains/2", alt: copy.title }]);
});

test("public image routes are accessible without opening other API paths", () => {
  const policy = robots();
  assert.equal(policy.sitemap, SITE_URL + "/sitemap.xml");
  assert.ok(Array.isArray(policy.rules));
  assert.deepEqual(policy.rules[0].allow, ["/", "/api/media/"]);
  assert.ok(policy.rules[0].disallow?.includes("/api"));
});

test("a captioned interior photo is indexable even when its optional body is punctuation", () => {
  const map = { uz: { title: "Ko‘k pardalar", description: "," }, en: { title: " ", description: "," } };
  assert.deepEqual(indexableLocales(map, { illustratedInterior: true }), ["uz"]);
  assert.deepEqual(indexableLocales(map, { illustratedInterior: false }), []);
  assert.deepEqual(indexableLocales(map), []);
});
