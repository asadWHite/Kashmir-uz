"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { visionUrl } from "@/lib/curtain-vision";

const mobile = "(max-width: 767px), (pointer: coarse) and (max-height: 540px)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(mobile);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

export default function VisionLink({ slug, locale, className, children }: {
  slug: string; locale: string; className: string; children: ReactNode;
}) {
  const phone = useSyncExternalStore(subscribe, () => window.matchMedia(mobile).matches, () => false);
  const base = phone ? "/vision-v1/index.html" : visionUrl;
  return <a className={className} href={base + "?lang=" + encodeURIComponent(locale) + "#try/" + encodeURIComponent(slug)}>{children}</a>;
}
