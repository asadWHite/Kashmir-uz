"use client";

import { useState } from "react";
import { copy, type Lang } from "@/lib/concierge/copy";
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
  isVersionAtLeast?: (version: string) => boolean;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
};

export function syncChrome() {
  const app = (window as Window & { Telegram?: { WebApp?: WebView } }).Telegram
    ?.WebApp;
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
            <span className="ka-swatch" aria-hidden />
            {t.themes[i]}
            {active === theme && <Icon name="check" />}
          </button>
        ))}
      </div>
      {error && <p role="alert">{t.saveError}</p>}
    </>
  );
}
