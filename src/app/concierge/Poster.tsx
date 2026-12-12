"use client";
import { useState, useRef } from "react";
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
    <main lang={locale} className="mx-auto max-w-md px-7 pb-12 pt-14 text-ink">
      <Script
        src="https://telegram.org/js/telegram-web-app.js?61"
        onReady={() => {
          app()?.ready();
          app()?.expand();
          if (!touched.current)
            setName(app()?.initDataUnsafe?.user?.first_name || "");
        }}
      />
      <p className="text-xs tracking-[.26em]">KASHMIR DECOR</p>
      <h1 className="mt-7 font-display text-4xl">{t.create}</h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">{t.intro}</p>
      <form
        className="mt-8 grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label className="grid gap-2 text-sm">
          {t.name}
          <input
            className="rounded-lg border border-line bg-surface p-3 text-base"
            autoComplete="given-name"
            maxLength={120}
            value={name}
            required
            onChange={(e) => {
              touched.current = true;
              setName(e.target.value);
            }}
          />
        </label>
        <label className="grid gap-2 text-sm">
          {t.lang}
          <select
            className="rounded-lg border border-line bg-surface p-3 text-base"
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {{ uz: "O‘zbekcha", ru: "Русский", en: "English" }[l]}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={busy}
          className="rounded-lg bg-ink p-4 text-base text-surface"
        >
          {busy ? t.busy : t.send}
        </button>
      </form>
      <p role="status" className="mt-4 text-sm">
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
