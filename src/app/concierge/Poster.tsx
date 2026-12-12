"use client";
import { useState, useRef } from "react";
import { layout } from "@/lib/invite/layout";
import Script from "next/script";
import { inviteCopy, posterName } from "@/lib/invite/copy";
import { languages, type Lang } from "@/lib/concierge/copy";
type WebApp = {
  ready: () => void;
  expand: () => void;
  close: () => void;
  initData: string;
  initDataUnsafe?: { user?: { first_name?: string } };
};
const app = () =>
  (window as Window & { Telegram?: { WebApp: WebApp } }).Telegram?.WebApp;
export default function Poster({ locale }: { locale: Lang }) {
  const [name, setName] = useState(""),
    [lang, setLang] = useState(locale),
    [status, setStatus] = useState(""),
    [link, setLink] = useState(""),
    [busy, setBusy] = useState(false);
  const touched = useRef(false),
    pending = useRef(false),
    t = inviteCopy[locale];
  async function submit() {
    if (pending.current) return;
    if (!app()?.initData) {
      setStatus(t.open);
      return;
    }
    if (!posterName(name)) {
      setStatus(t.invalid);
      return;
    }
    pending.current = true;
    setBusy(true);
    setStatus("");
    setLink("");
    try {
      const response = await fetch("/api/concierge/poster", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-telegram-init": app()!.initData,
        },
        body: JSON.stringify({ name, lang }),
      });
      const data = await response.json().catch(() => ({}));
      setLink(data.link || "");
      setStatus(response.ok ? t.ok : t.fail);
      if (response.ok) app()?.close();
    } catch {
      setStatus(t.fail);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <main
      lang={locale}
      className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 text-ink"
    >
      <Script
        src="https://telegram.org/js/telegram-web-app.js?61"
        onReady={() => {
          app()?.ready();
          app()?.expand();
          if (!touched.current) {
            const first = app()?.initDataUnsafe?.user?.first_name || "";
            setName(
              posterName(first) ||
                posterName(first.replace(/[^\p{L}\p{M} '’‘ʻʼ.-]/gu, "")) ||
                "",
            );
          }
        }}
      />
      <svg
        viewBox="0 0 1080 1920"
        role="img"
        aria-label={inviteCopy[lang].title.join(" ")}
        lang={lang}
        className="mx-auto h-[clamp(192px,calc(100dvh-318px),500px)] max-w-full rounded-2xl bg-panel shadow-md"
      >
        <image href="/assets/invite-room.webp" width="1080" height="1920" />
        <image
          href="/assets/intro-curtain-mark-transparent.webp"
          x="77"
          y="262"
          width="74"
          height="35"
          style={{ filter: "brightness(0)" }}
        />
        <defs>
          <linearGradient id="shade" x2="0" y2="1">
            <stop stopColor="#1b130d" stopOpacity="0" />
            <stop offset=".42" stopColor="#1b130d" stopOpacity=".42" />
            <stop offset="1" stopColor="#1b130d" stopOpacity=".65" />
          </linearGradient>
        </defs>
        <rect y="1050" width="1080" height="870" fill="url(#shade)" />
        {layout(posterName(name) || inviteCopy[lang].name, lang).map((l, i) => (
          <text
            key={i}
            x={l.x}
            y={l.y}
            fontSize={l.size}
            fontWeight={l.style === "sans" ? 400 : 500}
            fontFamily={
              l.style === "sans" ? "Inter Variable" : "Cormorant Garamond"
            }
            fontStyle={l.style === "italic" ? "italic" : "normal"}
            letterSpacing={l.tracking}
            fill={l.light ? "#fffaf4" : "#211c18"}
            textLength={
              l.text.length * l.size * 0.65 > l.width &&
              l.light &&
              l.style === "serif"
                ? l.width
                : undefined
            }
            lengthAdjust="spacingAndGlyphs"
          >
            {l.text}
          </text>
        ))}
      </svg>
      <form
        className="mt-5 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label className="grid gap-1.5 text-sm">
          {t.name}
          <input
            className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-[16px] text-ink"
            autoComplete="given-name"
            maxLength={120}
            value={name}
            required
            disabled={busy}
            onChange={(e) => {
              touched.current = true;
              setName(e.target.value);
              setStatus("");
            }}
          />
        </label>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm">{t.lang}</span>
          <div
            role="group"
            aria-label={t.lang}
            className="flex rounded-full bg-panel p-1"
          >
            {languages.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                disabled={busy}
                aria-label={
                  { uz: "O‘zbekcha", ru: "Русский", en: "English" }[l]
                }
                onClick={() => setLang(l)}
                className="min-h-10 min-w-12 rounded-full px-3 text-sm font-medium aria-pressed:bg-surface aria-pressed:shadow-sm"
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <button
          disabled={busy}
          className="rounded-full bg-ink p-4 text-[16px] text-surface disabled:opacity-65"
        >
          {busy ? t.busy : t.send}
        </button>
      </form>
      <p className="mt-3 text-center text-[13px] leading-snug text-muted">
        {t.intro}
      </p>
      <p role="status" className="mt-3 text-sm empty:hidden">
        {status}
      </p>
      {link && (
        <a className="break-all underline" href={link}>
          {link}
        </a>
      )}
    </main>
  );
}
