import type { Locale } from "@/lib/i18n";

// Only the public storefront has translated URLs. Never rewrite an admin,
// API, auth, QR, or Telegram path through the locale middleware.
const storefront = /^\/(?:collections|gallery|favorites|blinds(?:\/[1-9]\d*)?|interiors(?:\/[\p{L}\p{N}%_-]+)?|curtains\/[\p{L}\p{N}%_-]+)?$/u;

export function storefrontPath(pathname: string) {
  const prefix = /^\/(uz|en|ru)(?=\/|$)/.exec(pathname);
  const path = prefix ? pathname.slice(prefix[0].length) || "/" : pathname;
  if (!storefront.test(path)) return null;
  return { path, prefix: prefix?.[1] as Locale | undefined };
}

export function localePath(href: string, locale: Locale): string {
  const pathname = href.split(/[?#]/, 1)[0];
  const route = storefrontPath(pathname);
  if (!route) return href;
  const { path } = route;
  return (locale === "ru" ? path : "/" + locale + (path === "/" ? "" : path)) + href.slice(pathname.length);
}
