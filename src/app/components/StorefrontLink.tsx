"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { localePath } from "@/lib/locale/routes";
import { useT } from "./I18nProvider";

export default function StorefrontLink({ href, ...props }: ComponentProps<typeof Link>) {
  const { locale } = useT();
  return <Link {...props} href={typeof href === "string" ? localePath(href, locale) : href} />;
}
