"use client";
import { useState, useRef } from "react";
import { layout } from "@/lib/invite/layout";
import Script from "next/script";
import { inviteCopy, posterName } from "@/lib/invite/copy";
import { CopyLink } from "./CopyLink";
import { Icon } from "./Icon";
import { syncChrome } from "./Appearance";
import { copy, languages, type Lang } from "@/lib/concierge/copy";
type WebApp = {
  ready: () => void;
  expand: () => void;
  close: () => void;
  initData: string;
  initDataUnsafe?: { user?: { first_name?: string } };
};
const app = () =>
  (window as Window & { Telegram?: { WebApp: WebApp } }).Telegram?.WebApp;
function suggested(first: string) {
  return (
    posterName(first) ||
    posterName(first.replace(/[^\p{L}\p{M} '’‘ʻʼ.-]/gu, "")) ||
    ""
  );
}
export default function Poster({
  locale,
  initialName = "",
  personalLink,
}: {
  locale: Lang;
  initialName?: string;
  personalLink?: string;
}) {
  const ui = copy(locale);
  const [name, setName] = useState(() => suggested(initialName)),
    [lang, setLang] = useState(locale),
    [status, setStatus] = useState(""),
    [link, setLink] = useState(personalLink || ""),
    [busy, setBusy] = useState(false);
  const touched = useRef(false),
    pending = useRef(false),
    t = inviteCopy[locale];
  async function submit(download = false) {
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

    try {
      const response = await fetch("/api/concierge/poster", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-telegram-init": app()!.initData,
        },
        body: JSON.stringify({ name, lang, download: download || undefined }),
      });
      if (
        download &&
        response.ok &&
        response.headers.get("content-type") === "image/png"
      ) {
        const url = URL.createObjectURL(await response.blob());
        const a = document.createElement("a");
        a.href = url;
        a.download = "Kashmir-Invite.png";
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        setStatus(ui.downloadHint);
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (data.link) setLink(data.link);
      setStatus(response.ok ? t.ok : t.fail);
      if (response.ok && !download) app()?.close?.();
    } catch {
      setStatus(t.fail);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const Shell = personalLink ? "section" : "main";
  return (
    <Shell lang={locale} className="ki-editor">
      {!personalLink && (
        <Script
          src="https://telegram.org/js/telegram-web-app.js?61"
          onReady={() => {
            syncChrome();
            app()?.ready();
            app()?.expand();
            if (!touched.current)
              setName(suggested(app()?.initDataUnsafe?.user?.first_name || ""));
            const init = app()?.initData;
            if (!init) return;
            const body = new FormData();
            body.set("op", "pass");
            void fetch("/api/concierge", {
              method: "POST",
              headers: { "x-telegram-init": init },
              body,
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((data) => {
                if (data?.link) setLink(data.link);
              })
              .catch(() => {
                /* Rendering still returns the personal link. */
              });
          }}
        />
      )}
      <svg
        viewBox="0 0 1080 1920"
        role="img"
        aria-label={inviteCopy[lang].title.join(" ")}
        lang={lang}
        className="ki-art"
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
        className="mt-3 grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label className="grid gap-1.5 text-sm">
          {t.name}
          <input
            className="w-full rounded-xl border px-4 py-2.5 text-[16px]"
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
            className="ki-langs flex rounded-full p-1"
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
                className="min-h-10 min-w-12 rounded-full px-3 text-sm font-medium"
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="ki-export">
          <button disabled={busy} type="submit">
            <Icon name="chat" />
            {busy ? t.busy : ui.toBot}
          </button>
          <button
            disabled={busy}
            type="button"
            onClick={() => void submit(true)}
          >
            <Icon name="download" />
            {ui.download}
          </button>
        </div>
      </form>
      <p role="status" className="mt-2 empty:hidden">
        {status}
      </p>
      {link && <CopyLink link={link} lang={locale} />}
      <p>{ui.story}</p>
      {!personalLink && <p className="mt-2">{t.intro}</p>}
    </Shell>
  );
}
