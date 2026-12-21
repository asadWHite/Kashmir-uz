"use client";

import Image from "next/image";
import { useState } from "react";
import { copy, languages, type Lang } from "@/lib/concierge/copy";
import { Icon } from "./Icon";

const themes = ["porcelain", "cashmere", "espresso", "obsidian"] as const;
const storageKey = "kc:appearance";
export const mark = "/assets/pass-mark.webp";

// Runs before the first Mini App element paints. Never modify the storefront theme.
export function Appearance({ children }: { children: React.ReactNode }) {
  const boot = `try{var kcMode=localStorage.getItem("${storageKey}");if(${JSON.stringify(themes)}.includes(kcMode))document.currentScript.parentElement.dataset.kc=kcMode}catch{}`;
  return (
    <div id="kc-app" data-kc="porcelain" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
      {children}
    </div>
  );
}

type WebView = {
  HapticFeedback?: { selectionChanged: () => void };
  isVersionAtLeast?: (version: string) => boolean;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
};

function webApp() {
  return (window as Window & { Telegram?: { WebApp?: WebView } }).Telegram
    ?.WebApp;
}
export function selectionFeedback() {
  const app = webApp();
  try {
    if (
      app?.isVersionAtLeast?.("6.1") &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      app.HapticFeedback?.selectionChanged();
  } catch {
    // Embedded clients may not have a native haptic bridge.
  }
}
export function syncChrome() {
  const app = webApp();
  const shell = document.getElementById("kc-app");
  if (!shell || !app) return;
  const color = getComputedStyle(shell).getPropertyValue("--c-base").trim();
  for (const [method, version] of [
    ["setBackgroundColor", "6.1"],
    ["setHeaderColor", "6.9"],
    ["setBottomBarColor", "7.10"],
  ] as const) {
    try {
      if (app.isVersionAtLeast?.(version)) app[method]?.(color);
    } catch {
      /* Older embedded clients may expose an unsupported method. */
    }
  }
}

export function LanguageOptions({
  lang,
  busy,
  onSelect,
  expanded = false,
}: {
  lang: Lang;
  busy: boolean;
  onSelect: (code: Lang) => void;
  expanded?: boolean;
}) {
  return (
    <div
      className={expanded ? "kw-languages" : "kc-languages"}
      role="group"
      aria-label={copy(lang).language}
      aria-busy={busy}
    >
      {languages.map((code, i) => (
        <button
          key={code}
          lang={code}
          disabled={busy}
          aria-pressed={code === lang}
          onClick={() => onSelect(code)}
        >
          {expanded && <span aria-hidden="true">{code.toUpperCase()}</span>}
          {["O‘zbekcha", "Русский", "English"][i]}
          {expanded && code === lang && <Icon name="check" />}
        </button>
      ))}
    </div>
  );
}

export function ThemeStudio({ lang }: { lang: Lang }) {
  const t = copy(lang);
  const [active, setActive] = useState(
    () => document.getElementById("kc-app")?.dataset.kc,
  );
  const [error, setError] = useState(false);
  return (
    <>
      <div className="ka-grid" role="group" aria-label={t.appearance}>
        {themes.map((theme, i) => (
          <button
            key={theme}
            data-kc={theme}
            aria-pressed={active === theme}
            onClick={() => {
              const shell = document.getElementById("kc-app")!;
              shell.dataset.interactive = "";
              shell.dataset.kc = theme;
              setActive(theme);
              syncChrome();
              try {
                localStorage.setItem(storageKey, theme);
                setError(false);
              } catch {
                setError(true);
              }
            }}
          >
            <span className="ka-preview" aria-hidden>
              <span className="ka-card">
                <Image src={mark} alt="" width={42} height={21} unoptimized />
              </span>
              <span className="ka-nav">
                <Icon name="home" />
                <Icon name="collection" />
                <Icon name="requests" />
                <Icon name="person" />
              </span>
            </span>
            <span className="ka-caption">
              {t.themes[i]}
              <span>{i < 2 ? t.light : t.dark}</span>
            </span>
            {active === theme && (
              <span className="ka-check">
                <Icon name="check" />
              </span>
            )}
          </button>
        ))}
      </div>
      {error && <p role="alert">{t.saveError}</p>}
    </>
  );
}
