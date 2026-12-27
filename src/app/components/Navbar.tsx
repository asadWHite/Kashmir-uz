"use client";
import { useEffect, useRef, useState } from "react";
import Link from "./StorefrontLink";
import { useT } from "./I18nProvider";
import { Brand, Icon } from "./Brand";
import { copy } from "./editorial";
import LanguageSwitcher from "./LanguageSwitcher";
import FavoritesIndicator from "./FavoritesIndicator";
import Contact, { Consult } from "./Contact";

export default function Navbar({ home = false }: { home?: boolean }) {
  const { locale, t } = useT(),
    c = copy(locale);
  const [small, setSmall] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const scroll = () => setSmall(window.scrollY > 32);
    const outside = (e: Event) => {
      if (list.current && !list.current.contains(e.target as Node))
        list.current.open = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && list.current?.open) {
        list.current.open = false;
        list.current.querySelector("summary")?.focus();
      }
    };
    const desktop = matchMedia("(min-width: 1024px)");
    const resize = () => {
      if (desktop.matches) menu.current?.close();
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    desktop.addEventListener("change", resize);
    return () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", resize);
    };
  }, []);
  const close = () => {
    menu.current?.close();
    if (list.current) list.current.open = false;
  };
  const catalog = [
    ["/collections", c.curtains],
    ["/blinds", t("blinds.title")],
  ];
  const nav = [
    ["/interiors", t("nav.interiors")],
    ["/#about", c.salon],
    ["/#location", t("nav.contact")],
  ];
  const links = (entries: string[][]) =>
    entries.map(([href, label]) => (
      <Link key={href} href={href} onClick={close}>
        {label}
      </Link>
    ));
  return (
    <>
      <header
        className="q-header"
        data-overlay={home && !small}
        data-small={small}
      >
        <Link href="/">
          <Brand />
        </Link>
        <nav className="q-nav" aria-label={c.menu}>
          <details ref={list}>
            <summary>
              {c.categories}
              <Icon name="right" />
            </summary>
            <div>{links(catalog)}</div>
          </details>
          {links(nav)}
        </nav>
        <div className="q-actions">
          <FavoritesIndicator />
          <LanguageSwitcher />
          <Consult>
            {c.project}
            <Icon />
          </Consult>
          <button
            className="q-menu-btn"
            type="button"
            onClick={() => menu.current?.showModal()}
            aria-label={c.menu}
            aria-haspopup="dialog"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden
            >
              <path d="M1 5h22M1 12h22M1 19h22" />
            </svg>
          </button>
        </div>
      </header>
      <dialog ref={menu} className="q-menu" aria-label={c.menu}>
        <div>
          <Brand />
          <button className="q-icon" aria-label={c.close} onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <nav>
          {links([
            ...catalog,
            nav[0],
            ["/gallery", t("nav.gallery")],
            ...nav.slice(1),
          ])}
        </nav>
        <Consult beforeOpen={close}>
          {c.consult}
          <Icon />
        </Consult>
      </dialog>
      <Contact />
    </>
  );
}
