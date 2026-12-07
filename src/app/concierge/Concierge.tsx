"use client";
import Image from "next/image";
import Script from "next/script";
import { useRef, useState } from "react";
import { copy, languages, type Lang } from "@/lib/concierge/copy";
import "./concierge.css";
type Product = { name: string; image: string };
type Item = {
  id: number;
  service: number;
  status: number;
  created: string;
  product?: Product;
  appointment?: string;
  reply?: string;
};
type Data = {
  first: string;
  customer: { lang: Lang; name: string; phone: string };
  context?: { product?: Product; service: number };
  requests: Item[];
  salon: {
    address: string;
    workingHours: string;
    phone: string;
    phoneHref: string;
    telegramUrl: string;
    mapsHref: string;
  };
};
type App = {
  initData: string;
  ready: () => void;
  expand: () => void;
  colorScheme: string;
};
function telegram() {
  return (window as Window & { Telegram?: { WebApp: App } }).Telegram?.WebApp;
}
async function call(op: string, f = new FormData()) {
  f.set("op", op);
  f.set("link", new URLSearchParams(location.search).get("link") || "");
  const r = await fetch("/api/concierge", {
    method: "POST",
    headers: { "x-telegram-init": telegram()?.initData || "" },
    body: f,
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
export default function Concierge() {
  const [data, set] = useState<Data>(),
    [tab, go] = useState(0),
    [service, choose] = useState(-1),
    [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [review, preview] = useState<FormData>(),
    [sent, confirm] = useState(0);
  const nonce = useRef(""),
    dialog = useRef<HTMLDialogElement>(null),
    form = useRef<HTMLFormElement>(null);
  const l = data?.customer.lang || "uz",
    t = copy(l);
  function problem(e: unknown) {
    fail(String(e).match(/401|403/) ? t.login : t.error);
  }
  async function load(lang?: Lang, launch = false) {
    fail("");
    lock(true);
    try {
      const app = telegram();
      if (!app?.initData) {
        fail(t.login);
        return;
      }
      app.ready();
      app.expand();
      document.documentElement.dataset.theme = app.colorScheme;
      const f = new FormData();
      if (lang) f.set("lang", lang);
      const d: Data = await call(launch ? "launch" : "read", f);
      set(d);
      document.documentElement.lang = d.customer.lang;
    } catch (e) {
      problem(e);
    } finally {
      lock(false);
    }
  }
  function open(i: number) {
    fail("");
    preview(undefined);
    confirm(0);
    if (i !== service) {
      nonce.current = crypto.randomUUID();
      choose(i);
    }
    dialog.current?.showModal();
    const f = new FormData();
    f.set("service", String(i));
    void call("select", f).catch(() => {});
  }
  async function submit() {
    if (!review || busy) return;
    lock(true);
    fail("");
    try {
      review.set("nonce", nonce.current);
      review.set("service", String(service));
      const result = await call("submit", review);
      confirm(result.id);
      choose(-1);
      preview(undefined);
      dialog.current?.close();
      go(2);
      await load();
    } catch (e) {
      problem(e);
    } finally {
      lock(false);
    }
  }
  const product = data?.context?.product,
    primary = data?.context?.service ?? 0,
    s = data?.salon;
  const rows = t.services.map((label, i) => (
    <button key={label} className="kc-row" onClick={() => open(i)}>
      <small>0{i + 1}</small>
      {label}
      <span>↗</span>
    </button>
  ));
  const salon = s && (
    <section>
      <h2>{t.services[4]}</h2>
      <p>
        {s.address}
        <br />
        {s.workingHours}
      </p>
      <a href={s.phoneHref}>{s.phone}</a> · <a href={s.mapsHref}>{t.map} ↗</a>
      <p>
        <a href={s.telegramUrl}>{t.contact} ↗</a>
      </p>
    </section>
  );
  function card(r: Item) {
    return (
      <section key={r.id}>
        <small>
          #{r.id} · {new Date(r.created).toLocaleDateString(l)}
        </small>
        <h2>{t.services[r.service]}</h2>
        <p>{r.product?.name}</p>
        <b>{t.status[r.status]}</b>
        <p>{r.appointment}</p>
        <p>{r.reply}</p>
      </section>
    );
  }
  const active = data?.requests.find((r) => r.status < 4);
  const fields = [
    "name",
    "phone",
    ...(service === 1 ? (["address", "day", "time"] as const) : []),
  ] as const;
  const alert = error && <p role="alert">{error}</p>;
  return (
    <main className="kc" lang={l}>
      <Script
        src="https://telegram.org/js/telegram-web-app.js?61"
        onReady={() => void load(undefined, true)}
        onError={() => fail(t.error)}
      />
      <header>
        KASHMIR <small>CONCIERGE</small>
        <button onClick={() => go(3)}>{l.toUpperCase()}　⌄</button>
      </header>
      {service < 0 && alert}
      {error && <button onClick={() => load()}>{t.retry}</button>}
      {!data && !error && <div className="kc-loading" aria-busy />}
      {data && (
        <>
          <div key={tab} className="kc-screen">
            {tab === 0 && (
              <>
                <p>
                  {t.hello}, {data.customer.name || data.first}
                </p>
                <h1>{t.title}</h1>
                <div className="kc-hero">
                  <Image
                    fill
                    priority
                    unoptimized
                    alt={product?.name || ""}
                    style={{ objectFit: "cover" }}
                    src={product?.image || "/assets/hero.jpg"}
                  />
                </div>
                {product && <h2>{product.name}</h2>}
                <button className="kc-action" onClick={() => open(primary)}>
                  {t.services[primary]} <span>→</span>
                </button>
                {active && card(active)}
                <h2>{t.nav[1]}</h2>
                {rows.filter((_, i) => i !== primary)}
                {salon}
              </>
            )}
            {tab === 1 && (
              <>
                <h1>{t.nav[1]}</h1>
                {rows}
                {salon}
              </>
            )}
            {tab === 2 && (
              <>
                <h1>{t.nav[2]}</h1>
                {sent > 0 && (
                  <p role="status">
                    ✓ {t.sent} #{sent}
                  </p>
                )}
                <button disabled={busy} onClick={() => load()}>
                  {t.refresh} ↻
                </button>
                {data.requests.length ? (
                  data.requests.map(card)
                ) : (
                  <p>{t.empty}</p>
                )}
              </>
            )}
            {tab === 3 && (
              <>
                <h1>{data.customer.name || data.first}</h1>
                <p>{data.customer.phone}</p>
                <h2>{t.language}</h2>
                {languages.map((v, i) => (
                  <button
                    className="kc-row"
                    key={v}
                    disabled={busy}
                    onClick={() => load(v)}
                  >
                    {["O‘zbekcha", "Русский", "English"][i]}
                    <span>{l === v ? "✓" : ""}</span>
                  </button>
                ))}
                {salon}
              </>
            )}
          </div>
          <nav>
            {t.nav.map((label, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  go(i);
                  window.scrollTo(0, 0);
                  if (i === 2) void load();
                }}
              >
                <svg viewBox="0 0 24 24">
                  <path
                    d={
                      [
                        "M3 10L12 3L21 10V21H15V14H9V21H3Z",
                        "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
                        "M5 3H19V21H5ZM8 8H16M8 12H16M8 16H13",
                        "M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21Q4 14 12 14Q20 14 20 21",
                      ][i]
                    }
                  />
                </svg>
                {label}
              </button>
            ))}
          </nav>
          <dialog
            ref={dialog}
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <button
              className="kc-close"
              disabled={busy}
              aria-label={t.back}
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
            <h2>{t.services[service]}</h2>
            {product && <p>{product.name}</p>}
            {(service === 1 || service === 4) && <p>{t.wait}</p>}
            {service === 4 && salon}
            <form
              key={service}
              ref={form}
              hidden={!!review}
              onSubmit={(e) => {
                e.preventDefault();
                fail("");
                const f = new FormData(e.currentTarget);
                if (
                  !/^\+[1-9]\d{7,14}$/.test(
                    String(f.get("phone")).replace(/[ ()-]/g, ""),
                  )
                )
                  return fail(t.invalid);
                const photos = f.getAll("photos") as File[];
                if (photos.length > 2 || photos.some((p) => p.size > 1500000))
                  return fail(t.photo + " · 2 × 1.5 MB");
                preview(f);
              }}
            >
              {fields.map((k) => (
                <label key={k}>
                  {t[k]}
                  <input
                    required
                    name={k}
                    type={k === "day" ? "date" : k === "phone" ? "tel" : "text"}
                    maxLength={80}
                    placeholder={
                      k === "phone"
                        ? "+998 90 123 45 67"
                        : k === "time"
                          ? "10:00 – 13:00"
                          : ""
                    }
                    defaultValue={
                      k === "name"
                        ? data.customer.name || data.first
                        : k === "phone"
                          ? data.customer.phone || ""
                          : ""
                    }
                  />
                </label>
              ))}
              <details>
                <summary>{t.optional}</summary>
                {service === 3 && (
                  <label>
                    {t.size}
                    <input name="size" maxLength={80} />
                  </label>
                )}
                <label>
                  {t.notes}
                  <textarea name="notes" maxLength={800} />
                </label>
                <label>
                  {t.photo} · 2 × 1.5 MB
                  <input
                    type="file"
                    multiple
                    name="photos"
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
              </details>
              <button className="kc-action">{t.review} →</button>
            </form>
            {review && (
              <section>
                {[...review].map(([k, v], i) => {
                  const val = typeof v === "string" ? v : v.name;
                  return val ? (
                    <p key={i}>
                      <small>
                        {k === "photos"
                          ? t.photo
                          : t[k as (typeof fields)[number]]}
                      </small>
                      <br />
                      {val}
                    </p>
                  ) : null;
                })}
                <button disabled={busy} onClick={() => preview(undefined)}>
                  ← {t.back}
                </button>
                <button className="kc-action" disabled={busy} onClick={submit}>
                  {busy ? "…" : t.send}
                </button>
              </section>
            )}
            {alert}
          </dialog>
        </>
      )}
    </main>
  );
}
