"use client";
import { Collection, Profile, keyOf, type Filter } from "./Panels";
import type { Model } from "@/lib/concierge/collection";
import { Steps } from "./Steps";
import { Icon } from "./Icon";
import Image from "next/image";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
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
  savedKey: string;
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
    [contact, contactOpen] = useState(false),
    [filter, change] = useState<Filter>("curtains"),
    [model, pick] = useState<Model>(),
    [service, choose] = useState(-1),
    [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [sent, confirm] = useState(0);
  const sending = useRef(false),
    nonce = useRef(""),
    dialog = useRef<HTMLDialogElement>(null),
    languageSheet = useRef<HTMLDialogElement>(null);

  const l = data?.customer.lang || "uz",
    t = copy(l);
  useEffect(() => {
    if (service >= 0 && dialog.current && !dialog.current.open)
      dialog.current.showModal();
  }, [service]);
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
      const target = new URLSearchParams(location.search).get("tab");
      if (launch && (target === "pass" || target === "contact")) {
        contactOpen(target === "contact");
        go(3);
      } else if (
        launch &&
        new URLSearchParams(location.search).get("tab") === "requests"
      )
        go(2);
      else if (
        launch &&
        new URLSearchParams(location.search).get("compose") === "1"
      )
        open(d.context?.service ?? 0);
      document.documentElement.lang = d.customer.lang;
    } catch (e) {
      problem(e);
    } finally {
      lock(false);
    }
  }
  function select(i: number) {
    choose(i);
    const f = new FormData();
    f.set("service", String(i));
    void call("select", f).catch(() => {});
  }
  function open(i: number, m?: Model) {
    fail("");
    confirm(0);
    if (i !== service || m !== model) nonce.current = crypto.randomUUID();
    pick(m);
    select(i);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function browse(f: Filter) {
    change(f);
    navigate(1);
  }
  function history() {
    navigate(2);
    void load();
  }
  async function submit(review: FormData) {
    if (busy || sending.current) return;
    sending.current = true;
    lock(true);
    fail("");
    try {
      review.set("nonce", nonce.current);
      review.set("service", String(service));
      if (model) review.set("model", keyOf(model));
      const result = await call("submit", review);
      confirm(result.id);
      choose(-1);

      dialog.current?.close();
      navigate(2);
      await load();
    } catch (e) {
      problem(e, true);
    } finally {
      sending.current = false;
      lock(false);
    }
  }
  const product = data?.context?.product,
    primary = data?.context?.service ?? 0,
    s = data?.salon;
  const selected = product?.name;
  const active = data?.requests.find((r) => r.status < 4);
  const person = data?.customer.name || data?.first || "";
  const navIcons = ["home", "collection", "requests", "person"] as const;
  function navigate(i: number) {
    if (i !== 2) confirm(0);
    contactOpen(false);
    go(i);
    document.querySelector(".kc-screen")?.scrollTo(0, 0);
  }
  const mark = (
    <div className="kc-mark">
      <Image
        src="/assets/intro-curtain-mark-transparent.webp"
        unoptimized
        width={48}
        height={23}
        alt=""
      />
      <div>
        Kashmir<span>Concierge</span>
      </div>
    </div>
  );
  const brand = (
    <header>
      {mark}
      <button
        aria-haspopup="dialog"
        onClick={(event) => {
          const menu = languageSheet.current;
          if (!menu) return;
          const rect = event.currentTarget.getBoundingClientRect();
          menu.style.left = Math.max(8, rect.right - 183) + "px";
          menu.style.top = Math.max(8, rect.bottom + 6) + "px";
          menu.showModal();
        }}
        aria-label={t.language}
      >
        {l.toUpperCase()}
        <Icon name="down" />
      </button>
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
          {brand}
          {error && service < 0 && (
            <div className="kc-notice">
              {alert}
              <button onClick={() => load()}>{t.retry}</button>
            </div>
          )}
          <div key={tab} className="kc-screen">
            {tab === 0 && (
              <div className="kc-wrap kc-main">
                <section className="kc-hero">
                  <Image
                    src="/assets/hero.jpg"
                    fill
                    alt=""
                    priority
                    sizes="(max-width:540px) 94vw,500px"
                  />
                  <div className="kc-caption">
                    {selected ? (
                      <div className="kc-selection">
                        {product?.image && (
                          <Image
                            width={84}
                            height={100}
                            alt={selected}
                            unoptimized
                            src={product.image}
                          />
                        )}
                        <div>
                          <small>{t.chosen}</small>
                          <h1>{selected}</h1>
                        </div>
                      </div>
                    ) : (
                      <>
                        <small>{t.hello + (person ? ", " + person : "")}</small>
                        <h1>
                          {primary !== 0 ? (
                            t.services[primary]
                          ) : (
                            <>
                              {t.title}
                              <em>{t.emphasis}</em>
                            </>
                          )}
                        </h1>
                      </>
                    )}
                    <button className="kc-action" onClick={() => open(primary)}>
                      {primary === 0
                        ? t.consult
                        : primary === 3
                          ? t.quote
                          : t.services[primary]}
                      <Icon name="arrow" />
                    </button>
                  </div>
                </section>
                <div className="kc-quick">
                  <button onClick={() => browse("curtains")}>
                    <span>
                      <Icon name="folds" />
                    </span>
                    {t.curtains}
                  </button>
                  <button onClick={() => browse("blinds")}>
                    <span>
                      <Icon name="blinds" />
                    </span>
                    {t.blinds}
                  </button>
                  <button onClick={() => open(primary === 0 ? 1 : 0)}>
                    <span>
                      <Icon name={primary === 0 ? "window" : "advice"} />
                    </span>
                    {t.shortcuts[primary === 0 ? 1 : 0]}
                  </button>
                </div>
                {active && (
                  <button className="kc-live" onClick={history}>
                    <Icon name="requests" />№ {active.id} ·{" "}
                    {t.status[active.status]}
                    <Icon name="next" />
                  </button>
                )}
                <button className="kc-priv" onClick={() => navigate(3)}>
                  <span className="kc-mini">
                    <Image
                      src="/assets/intro-curtain-mark-transparent.webp"
                      width={26}
                      height={12}
                      alt=""
                      unoptimized
                    />
                  </span>
                  <span>
                    Kashmir Privilege<small>{t.passHint}</small>
                  </span>
                  <Icon name="next" />
                </button>
                <button className="kc-studio" onClick={() => open(4)}>
                  <Icon name="pin" />
                  {t.showroom}
                  <Icon name="next" />
                </button>
              </div>
            )}
            {tab === 1 && (
              <div className="kc-wrap">
                <Collection
                  key={l}
                  lang={l}
                  call={call}
                  filter={filter}
                  change={change}
                  storage={"kc:fav:" + data.savedKey}
                  consult={(m) => open(0, m)}
                />
              </div>
            )}
            {tab === 2 && (
              <div className="kc-wrap">
                <div className="kc-between">
                  <h1>{t.history}</h1>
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
                      <button onClick={() => confirm(0)}>
                        {t.history} <Icon name="down" />
                      </button>
                      <button onClick={() => navigate(3)}>
                        {t.friends} <Icon name="arrow" />
                      </button>
                    </div>
                  </div>
                )}
                {data.requests.length > 0 && !sent && (
                  <button className="kc-action" onClick={() => open(0)}>
                    {t.newRequest}
                    <Icon name="plus" />
                  </button>
                )}
                {data.requests.length ? (
                  data.requests.map((r) => card(r))
                ) : (
                  <div className="kc-empty">
                    <Icon name="requests" />
                    <h2>{t.empty}</h2>
                    <p>{t.historyHint}</p>
                    <button className="kc-action" onClick={() => open(0)}>
                      {t.newRequest}
                      <Icon name="arrow" />
                    </button>
                  </div>
                )}
              </div>
            )}
            {tab === 3 && (
              <div className="kc-wrap">
                <Profile
                  key={l}
                  name={person}
                  call={call}
                  lang={l}
                  saved={() => browse("saved")}
                  languages={choices}
                  history={history}
                  initialContact={contact}
                  contact={
                    <>
                      {salon}
                      {s?.telegramUrl && (
                        <a className="kc-action" href={s.telegramUrl}>
                          {t.contact}
                          <Icon name="chat" />
                        </a>
                      )}
                    </>
                  }
                />
              </div>
            )}
          </div>
          <nav>
            {t.nav.map((label, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  if (i === 1) browse("curtains");
                  else if (i === 2) {
                    navigate(2);
                    open(0);
                  } else navigate(i);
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
              if (event.target === event.currentTarget)
                event.currentTarget.close();
            }}
          >
            {choices}
          </dialog>
          <dialog
            ref={dialog}
            aria-labelledby="kc-service"
            onClose={() => {
              fail("");
              choose(-1);
            }}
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
              <Steps
                selected={model || product}
                changeService={select}
                key={(model && keyOf(model)) || "main"}
                service={service}
                lang={l}
                name={person}
                phone={data.customer.phone || ""}
                busy={busy}
                send={submit}
                salon={salon}
              />
            )}
            {alert}
          </dialog>
        </>
      )}
    </main>
  );
}
