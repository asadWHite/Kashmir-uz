"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Brand";
import ConciergeLink from "./ConciergeLink";
import { copy } from "./editorial";
import { useSettings, useT } from "./I18nProvider";

export function ContactActions({ placement }: { placement: "hero" | "bar" }) {
  const { locale } = useT();
  const { phone, phoneHref } = useSettings();
  const c = copy(locale);
  const number = phone.replace(/(\d)-(?=\d)/g, "$1 ");
  return (
    <div className="q-reach">
      <a className="q-cta" href={phoneHref} aria-label={c.call + " " + number}>
        <Icon name="phone" />
        <span className="q-call-label">{c.call}</span>
        <span className="q-call-number">{number}</span>
      </a>
      <ConciergeLink kind="contact" placement={placement}>
        <Icon name="telegram" />
        <span className="q-telegram-label">{c.telegram}</span>
        <span className="q-telegram-short">Telegram</span>
      </ConciergeLink>
    </div>
  );
}

export function MobileContactBar() {
  const [shown, setShown] = useState(false);
  const { t } = useT();
  useEffect(() => {
    const heroActions = document.querySelector(".q-hero .q-reach");
    const footer = document.getElementById("location");
    if (!heroActions || !footer || !("IntersectionObserver" in window)) return;
    // Don't surface a second set of actions on a short screen before the
    // first pair has scrolled past the compact header.
    let pastHero = false;
    let atFooter = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === heroActions) {
            pastHero =
              entry.boundingClientRect.bottom <= (entry.rootBounds?.top ?? 64);
          } else {
            atFooter = entry.isIntersecting;
          }
        }
        setShown(pastHero && !atFooter);
      },
      { rootMargin: "-64px 0px 0px" },
    );
    observer.observe(heroActions);
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);
  return (
    <nav
      className="q-contact-bar"
      aria-label={t("nav.contact")}
      data-visible={shown}
      inert={!shown}
    >
      <ContactActions placement="bar" />
    </nav>
  );
}
