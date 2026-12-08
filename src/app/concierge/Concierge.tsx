"use client";
import { Icon } from "./Icon";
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
    languageSheet = useRef<HTMLDialogElement>(null);
  const [files, setFiles] = useState<string[]>([]);
  const l = data?.customer.lang || "uz",
    t = copy(l);
  function problem(e: unknown, sending = false) {
    fail(
      String(e).match(/401|403/) ? t.login : sending ? t.sendError : t.error,
    );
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
      if (
        launch &&
        new URLSearchParams(location.search).get("tab") === "requests"
      )
        go(2);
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
      setFiles([]);
    }
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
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
      navigate(2);
      await load();
    } catch (e) {
      problem(e, true);
    } finally {
      lock(false);
    }
  }
  const product = data?.context?.product,
    primary = data?.context?.service ?? 0,
    s = data?.salon;
  const selected = product?.name;
  const active = data?.requests.find((r) => r.status < 4);
  const person = data?.customer.name || data?.first || "";
  const fields = [
    "name",
    "phone",
    ...(service === 1 ? (["address", "day", "time"] as const) : []),
  ] as const;
  const images = [
    "curtain-01",
    "interior-01",
    "curtain-04",
    "curtain-02",
    "about",
  ];
  const navIcons = ["home", "folds", "requests", "person"] as const;
  const serviceIcons = [
    "advice",
    "window",
    "swatches",
    "estimate",
    "studio",
  ] as const;
  function navigate(i: number) {
    if (i !== 2) confirm(0);
    go(i);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const mark = (
    <div className="kc-mark">
      Kashmir<span>Concierge</span>
    </div>
  );
  const brand = (
    <header>
      <button
        aria-haspopup="dialog"
        onClick={(event) => {
          const menu = languageSheet.current;
          if (!menu) return;
          const rect = event.currentTarget.getBoundingClientRect();
          menu.style.left = Math.max(8, rect.left) + "px";
          menu.style.top = Math.max(8, rect.bottom + 6) + "px";
          menu.showModal();
        }}
        aria-label={t.language}
      >
        {l.toUpperCase()}
        <Icon name="down" />
      </button>
      {mark}
      {s ? (
        <a href={s.telegramUrl} aria-label={t.contact}>
          <Icon name="chat" />
        </a>
      ) : (
        <span />
      )}
    </header>
  );
  const choices = languages.map((code, i) => (
    <button
      key={code}
      disabled={busy}
      aria-pressed={code === l}
      className="kc-choice"
      onClick={() => {
        languageSheet.current?.close();
        void load(code);
      }}
    >
      {["O‘zbekcha", "Русский", "English"][i]}
      {l === code && <Icon name="check" />}
    </button>
  ));
  const salon = s && (
    <section className="kc-salon">
      <div>
        <Icon name="pin" />
        <h2>{t.showroom}</h2>
      </div>
      <p>{s.address}</p>
      <p>{s.workingHours}</p>
      <div>
        <a href={s.mapsHref}>
          {t.map}
          <Icon name="external" />
        </a>
        <a href={s.phoneHref}>{s.phone}</a>
      </div>
    </section>
  );
  const alert = error && (
    <p className="kc-alert" role="alert">
      {error}
    </p>
  );
  function picture(i: number) {
    return (
      <Image
        src={"/assets/" + images[i] + ".jpg"}
        fill
        alt=""
        sizes="(max-width: 540px) 45vw, 232px"
      />
    );
  }
  function card(r: Item) {
    const details = (
      <>
        <div className="kc-between">
          <small>
            № {r.id}　/　
            {new Date(r.created).toLocaleDateString(l === "uz" ? "en-GB" : l, {
              day: "numeric",
              month: l === "uz" ? "2-digit" : "short",
              year: "numeric",
              timeZone: "Asia/Tashkent",
            })}
          </small>
        </div>
        <h2>{t.services[r.service]}</h2>
        {r.product?.name && <p>{r.product.name}</p>}
        {!(sent && String(sent) === String(r.id) && r.status === 0) && (
          <span className="kc-status">{t.status[r.status]}</span>
        )}
        {r.appointment && (
          <p className="kc-message">
            <small>{t.appointment}</small>
            {new Date(r.appointment + "+05:00").toLocaleString(
              l === "uz" ? "en-GB" : l,
              {
                day: "numeric",
                month: l === "uz" ? "2-digit" : "long",
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Asia/Tashkent",
                hour12: false,
              },
            )}{" "}
            · {l === "uz" ? "Toshkent" : l === "ru" ? "Ташкент" : "Tashkent"}
          </p>
        )}
        {r.reply && (
          <p className="kc-message">
            <small>{t.reply}</small>
            {r.reply}
          </p>
        )}
      </>
    );
    return (
      <article className="kc-card" key={r.id}>
        {details}
      </article>
    );
  }
  const launch = process.env.NEXT_PUBLIC_CONCIERGE_BOT;
  return (
    <main className="kc" lang={l}>
      <Script
        src="https://telegram.org/js/telegram-web-app.js?61"
        onReady={() => void load(undefined, true)}
        onError={() => fail(t.error)}
      />
      {!data ? (
        <div className="kc-intro">
          <Image
            src="/assets/interior-03.jpg"
            fill
            alt=""
            priority
            unoptimized
          />
          {mark}
          {error ? (
            <div>
              {alert}
              {error === t.login && launch ? (
                <a
                  className="kc-action"
                  href={"https://t.me/" + launch + "?start=concierge"}
                >
                  Telegram <Icon name="external" />
                </a>
              ) : (
                <button className="kc-action" onClick={() => load()}>
                  {t.retry}
                </button>
              )}
            </div>
          ) : (
            <div aria-busy className="kc-skeleton" />
          )}
        </div>
      ) : (
        <>
          {tab !== 0 && brand}
          {error && (
            <div className="kc-notice">
              {alert}
              <button onClick={() => load()}>{t.retry}</button>
            </div>
          )}
          <div key={tab} className="kc-screen">
            {tab === 0 && (
              <>
                <div
                  className="kc-hero"
                  data-product={selected ? "true" : undefined}
                >
                  <Image
                    fill
                    priority
                    unoptimized
                    alt={selected || ""}
                    src={product?.image || "/assets/interior-03.jpg"}
                  />
                  {brand}
                  <div className="kc-caption">
                    {active && (
                      <button
                        className="kc-live"
                        onClick={() => {
                          navigate(2);
                          void load();
                        }}
                      >
                        № {active.id} · {t.status[active.status]}{" "}
                        <Icon name="next" />
                      </button>
                    )}
                    <div className="kc-kicker">
                      {selected
                        ? t.chosen
                        : t.hello + (person ? ", " + person : "")}
                    </div>
                    <h1>
                      {selected ||
                        (primary !== 0 ? (
                          t.services[primary]
                        ) : (
                          <>
                            {t.title}
                            <em>{t.emphasis}</em>
                          </>
                        ))}
                    </h1>
                    <button className="kc-action" onClick={() => open(primary)}>
                      {primary === 0
                        ? t.consult
                        : primary === 3
                          ? t.quote
                          : t.services[primary]}
                      <Icon name="arrow" />
                    </button>
                    <div
                      className="kc-quick"
                      role="group"
                      aria-label={t.nav[1]}
                    >
                      {t.services.map(
                        (label, i) =>
                          i !== primary && (
                            <button
                              key={i}
                              aria-label={label}
                              onClick={() => open(i)}
                            >
                              <Icon name={serviceIcons[i]} />
                              <span>{t.shortcuts[i]}</span>
                            </button>
                          ),
                      )}
                    </div>
                  </div>
                </div>
                <div className="kc-wrap">{salon}</div>
              </>
            )}
            {tab === 1 && (
              <div className="kc-wrap">
                <h1>{t.nav[1]}</h1>
                {t.services.map((label, i) => (
                  <button key={i} className="kc-row" onClick={() => open(i)}>
                    <div className="kc-thumb">{picture(i)}</div>
                    <div>
                      <h2>{label}</h2>
                      <p>{t.descriptions[i]}</p>
                    </div>
                    <Icon name="external" />
                  </button>
                ))}
                {salon}
              </div>
            )}
            {tab === 2 && (
              <div className="kc-wrap">
                <div className="kc-between">
                  <h1>{t.nav[2]}</h1>
                  <button
                    disabled={busy}
                    aria-label={t.refresh}
                    onClick={() => load()}
                  >
                    <Icon name="refresh" />
                  </button>
                </div>
                {sent > 0 && (
                  <div role="status" className="kc-confirm">
                    <Icon name="check" />
                    <div>
                      {t.sent} № {sent}
                      <p>{t.follow}</p>
                    </div>
                  </div>
                )}
                {data.requests.length ? (
                  data.requests.map((r) => card(r))
                ) : (
                  <div className="kc-empty">
                    <Icon name="requests" />
                    <h2>{t.empty}</h2>
                    <p>{t.historyHint}</p>
                    <button className="kc-action" onClick={() => navigate(1)}>
                      {t.newRequest}
                      <Icon name="arrow" />
                    </button>
                  </div>
                )}
              </div>
            )}
            {tab === 3 && (
              <div className="kc-wrap">
                <div className="kc-profile">
                  <span>{Array.from(person)[0] || "K"}</span>
                  <div>
                    <h1>{person}</h1>
                    <p>{data.customer.phone}</p>
                  </div>
                </div>
                <small>{t.language}</small>
                {choices}
                {salon}
                <a className="kc-action" href={s?.telegramUrl}>
                  {t.contact}
                  <Icon name="chat" />
                </a>
              </div>
            )}
          </div>
          <nav className={tab === 0 ? "kc-overlay" : undefined}>
            {t.nav.map((label, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  navigate(i);
                  if (i === 2) void load();
                }}
              >
                <Icon name={navIcons[i]} />
                {label}
              </button>
            ))}
          </nav>
          <dialog
            className="kc-languages"
            ref={languageSheet}
            aria-label={t.language}
            onClick={(event) => {
              if (event.target === event.currentTarget) event.currentTarget.close();
            }}
          >
            {choices}
          </dialog>
          <dialog
            ref={dialog}
            aria-labelledby="kc-service"
            onClose={() => fail("")}
            onCancel={(e) => {
              if (busy) e.preventDefault();
            }}
          >
            <button
              className="kc-close"
              disabled={busy}
              aria-label={t.close}
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
            {service >= 0 && (
              <div className="kc-sheet-label">
                <Icon name={serviceIcons[service]} />
                <small>Kashmir Concierge</small>
              </div>
            )}
            <h2 id="kc-service">{t.services[service]}</h2>
            {selected && (
              <div className="kc-model">
                {product?.image && (
                  <Image
                    width={54}
                    height={50}
                    unoptimized
                    src={product.image}
                    alt=""
                  />
                )}
                {selected}
              </div>
            )}
            {!review && <p>{t.descriptions[service]}</p>}
            {service === 4 && !review && salon}
            <form
              key={service}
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
                dialog.current?.scrollTo(0, 0);
              }}
            >
              {fields.map((k) => (
                <label key={k}>
                  {t[k]}
                  <input
                    required
                    name={k}
                    type={k === "day" ? "date" : k === "phone" ? "tel" : "text"}
                    autoComplete={
                      k === "name" ? "name" : k === "phone" ? "tel" : undefined
                    }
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
                <summary>
                  <Icon name="plus" />
                  {service === 3 ? t.extra : t.optional}
                </summary>
                {service === 3 && (
                  <label>
                    {t.size}
                    <input name="size" maxLength={80} />
                  </label>
                )}
                <label>
                  {t.notes}
                  <textarea name="notes" maxLength={800} rows={3} />
                </label>
                <label className="kc-file">
                  <Icon name="photo" />
                  <span>
                    {files.length ? files.join(", ") : t.photo}
                    <small>JPEG · PNG · WEBP　/　2 × 1.5 MB</small>
                  </span>
                  <input
                    type="file"
                    multiple
                    name="photos"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setFiles(Array.from(e.target.files || [], (f) => f.name))
                    }
                  />
                </label>
              </details>
              {(service === 1 || service === 4) && <p>{t.wait}</p>}
              <button className="kc-action">
                {t.review}
                <Icon name="arrow" />
              </button>
            </form>
            {review && (
              <section className="kc-review">
                {[...review].map(([k, v], i) => {
                  const val = typeof v === "string" ? v : v.name;
                  return val ? (
                    <p key={i}>
                      <small>
                        {k === "photos"
                          ? t.photo
                          : t[k as (typeof fields)[number]]}
                      </small>
                      {val}
                    </p>
                  ) : null;
                })}
                {(service === 1 || service === 4) && <p>{t.wait}</p>}
                <button
                  className="kc-edit"
                  disabled={busy}
                  onClick={() => preview(undefined)}
                >
                  {t.back}
                </button>
                <button className="kc-action" disabled={busy} onClick={submit}>
                  {busy ? "…" : t.send}
                  <Icon name="arrow" />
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
