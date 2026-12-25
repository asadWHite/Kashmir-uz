"use client";
import { Profile } from "./Panels";
import dynamic from "next/dynamic";
import { keyOf, type Model, type Filter } from "@/lib/concierge/catalog";
import { Welcome } from "./Welcome";
import { Steps } from "./Steps";
import { Orders } from "./Orders";
import { orderCopy } from "@/lib/concierge/order-copy";
import { Icon } from "./Icon";
import Image from "next/image";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { copy, type Lang } from "@/lib/concierge/copy";
import {
  mark as passMark,
  syncChrome,
  ThemeStudio,
  LanguageOptions,
} from "./Appearance";
const Collection = dynamic(() => import("./Collection"), {
  loading: () => <div className="kc-skeleton" aria-busy />,
});
type Product = {
  name: string;
  image: string;
  second?: { name: string; image: string };
};
type Item = {
  id: number;
  service: number;
  status: number;
  order_stage: number | null;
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
    signal:
      ["launch", "orders", "requests"].includes(op) && typeof AbortSignal.timeout === "function"
        ? AbortSignal.timeout(15000)
        : undefined,
  });
  if (!r.ok) throw Error(String(r.status));
  return r.json();
}
export default function Concierge() {
  const [data, set] = useState<Data>(),
    [introRun, restart] = useState(0),
    [intro, showIntro] = useState(false),
    [tab, go] = useState(0),
    [orderView, setOrderView] = useState(false),
    [focusOrder, setFocusOrder] = useState(0),
    [orderRefresh, refreshOrders] = useState(0),
    [contact, contactOpen] = useState(false),
    [filter, change] = useState<Filter>("curtains"),
    [model, pick] = useState<Model>(),
    [second, compareWith] = useState<Model>(),
    [service, choose] = useState(-1),
    [busy, lock] = useState(false),
    [error, fail] = useState(""),
    [sent, confirm] = useState(0);
  const sending = useRef(false),
    nonce = useRef(""),
    requestedLang = useRef<Lang | undefined>(undefined),
    dialog = useRef<HTMLDialogElement>(null),
    settingsSheet = useRef<HTMLDialogElement>(null);

  const l = data?.customer.lang || "uz",
    t = copy(l), ot = orderCopy(l);
  useEffect(() => {
    if (service >= 0 && dialog.current && !dialog.current.open)
      dialog.current.showModal();
  }, [service]);
  const watching = !!data && tab === 2 && !orderView && !busy && service < 0;
  useEffect(() => {
    if (!watching) return;
    let gone = false, pending = false;
    async function refresh() {
      if (gone || pending || document.hidden) return;
      pending = true;
      try {
        const requests: Item[] = await call("requests");
        if (!gone) set(prev => prev ? { ...prev, requests } : prev);
      } catch {
        // Keep the last successful list until a retry or manual refresh.
      } finally {
        pending = false;
      }
    }
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      gone = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [watching]);
  function problem(e: unknown, sending = false) {
    fail(
      String(e).match(/401|403/) ? t.login : sending ? t.sendError : t.error,
    );
  }
  async function load(lang?: Lang, launch = false) {
    requestedLang.current = lang;
    fail("");
    lock(true);
    try {
      const app = telegram();
      if (!app?.initData) {
        fail(t.login);
        return;
      }
      syncChrome();
      app.ready();
      app.expand();
      const f = new FormData();
      if (lang) f.set("lang", lang);
      const d: Data = await call(launch ? "launch" : "read", f);
      set(d);
      if (launch) {
        const params = new URLSearchParams(location.search);
        const target = params.get("tab");
        if (target === "pass" || target === "contact") {
          contactOpen(target === "contact");
          go(3);
        } else if (target === "requests") {
          setOrderView(params.get("view") === "orders");
          setFocusOrder(Number(params.get("request")) || 0);
          go(2);
        }
        else if (params.get("compose") === "1") open(d.context?.service ?? 0);
        else if (!d.context && !d.requests.length && !params.has("link")) {
          // Only a direct home visit counts. Never interrupt a deep link.
          const key = "kc:intro:" + d.savedKey;
          try {
            if (!localStorage.getItem(key)) {
              localStorage.setItem(key, "1");
              showIntro(true);
            }
          } catch {
            // Storage may be disabled in a WebView. Keep the home screen usable.
          }
        }
      }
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
  function open(i: number, m?: Model, other?: Model) {
    fail("");
    confirm(0);
    if (i !== service || m !== model || second !== other)
      nonce.current = crypto.randomUUID();
    pick(m);
    compareWith(other);
    select(i);
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function browse(f: Filter) {
    change(f);
    navigate(1);
  }
  function viewOrders(id = 0) {
    setFocusOrder(id);
    setOrderView(true);
    document.querySelector(".kc-screen")?.scrollTo(0, 0);
  }
  function history() {
    setOrderView(false);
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
      if (second) review.set("second", keyOf(second));
      const result = await call("submit", review);
      confirm(result.id);
      choose(-1);

      dialog.current?.close();
      setOrderView(false);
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
  const justSent = sent > 0 && data?.requests.some(r => r.id === sent && r.status === 0 && r.order_stage == null);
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
      <Image src={passMark} unoptimized width={48} height={24} alt="" />
      <div>
        Kashmir<span>Concierge</span>
      </div>
    </div>
  );
  function changeLanguage(code: Lang) {
    settingsSheet.current?.close();
    if (code !== l) void load(code);
  }
  function replayIntro() {
    settingsSheet.current?.close();
    navigate(0);
    restart((n) => n + 1);
    showIntro(true);
  }
  function openSettings() {
    settingsSheet.current?.showModal();
    settingsSheet.current?.scrollTo(0, 0);
  }
  const brand = (
    <header>
      {mark}
      <button
        aria-haspopup="dialog"
        onClick={openSettings}
        aria-label={t.settings + " · " + t.language + " " + l.toUpperCase()}
      >
        {l.toUpperCase()}
        <Icon name="settings" />
      </button>
    </header>
  );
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
        {r.product?.name && (
          <p>
            {[r.product.name, r.product.second?.name]
              .filter(Boolean)
              .join(" + ")}
          </p>
        )}
        {r.order_stage != null ? (
          <button type="button" className="ko-link" onClick={() => viewOrders(r.id)}>
            <Icon name="folds" />
            <span>{ot.stages[r.order_stage]} · KD-{String(r.id).padStart(5, "0")}</span>
            <Icon name="next" />
          </button>
        ) : !(justSent && sent === r.id) && (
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
                <button
                  className="kc-action"
                  onClick={() => load(undefined, true)}
                >
                  {t.retry}
                </button>
              )}
            </div>
          ) : (
            <div aria-busy className="kc-loading" />
          )}
        </div>
      ) : (
        <>
          {brand}
          {error && service < 0 && (
            <div className="kc-notice">
              {alert}
              <button onClick={() => load(requestedLang.current)}>
                {t.retry}
              </button>
            </div>
          )}
          <div key={intro ? "intro" + introRun : tab} className="kc-screen">
            {intro && (
              <Welcome
                lang={l}
                busy={busy}
                changeLanguage={changeLanguage}
                finish={() => showIntro(false)}
              />
            )}
            {!intro && tab === 0 && (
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
                        <small className="kc-greeting">
                          {t.hello}
                          {person && (
                            <>
                              , <bdi>{person}</bdi>
                            </>
                          )}
                        </small>
                        <h1>
                          {primary !== 0 ? (
                            t.services[primary]
                          ) : (
                            <>
                              {t.title} <em>{t.emphasis}</em>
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
                    {active.order_stage == null ? t.status[active.status] : ot.stages[active.order_stage]}
                    <Icon name="next" />
                  </button>
                )}
                <button className="kc-priv" onClick={() => navigate(3)}>
                  <span className="kc-mini">
                    <Image
                      src={passMark}
                      width={26}
                      height={13}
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
                  consult={(m, other) => open(3, m, other)}
                />
              </div>
            )}
            {tab === 2 && (
              <div className={orderView ? "kc-wrap ko-view" : "kc-wrap"}>
                <div className="kc-between">
                  <h1>{orderView ? ot.title : t.history}</h1>
                  <button
                    disabled={busy}
                    aria-label={t.refresh}
                    onClick={() => orderView ? refreshOrders(n=>n+1) : load()}
                  >
                    <Icon name="refresh" />
                  </button>
                </div>
                <div className="ko-switch" role="group" aria-label={ot.sections}>
                  <button type="button" aria-pressed={!orderView} onClick={() => { if (orderView) history(); }}><Icon name="requests"/>{ot.requestsTab}</button>
                  <button type="button" aria-pressed={orderView} onClick={() => { if (!orderView) viewOrders(); }}><Icon name="folds"/>{ot.ordersTab}</button>
                </div>
                {orderView ? <Orders key={orderRefresh} focusOrder={focusOrder} lang={l} call={call} contact={()=>{navigate(3);contactOpen(true);}} showRequests={history} /> : <>
                {justSent && (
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
                {data.requests.length > 0 && !justSent && (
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
                </>}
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
                  openSettings={openSettings}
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
          {!intro && (
            <nav>
              {t.nav.map((label, i) => (
                <button
                  key={i}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => {
                    if (i === 1) browse("curtains");
                    else if (i === 2) {
                      if (tab === 2 && orderView) refreshOrders(n => n + 1);
                      else if (data.requests.length || tab === 2) history();
                      else {
                        navigate(2);
                        open(0);
                      }
                    } else navigate(i);
                  }}
                >
                  <Icon name={navIcons[i]} />
                  {i === 2 && (data.requests.length || tab === 2)
                    ? (tab === 2 && orderView ? ot.ordersTab : ot.requestsTab)
                    : label}
                </button>
              ))}
            </nav>
          )}
          <dialog
            className="kc-settings"
            ref={settingsSheet}
            aria-labelledby="kc-settings-title"
            onClick={(event) => {
              if (event.target !== event.currentTarget) return;
              const rect = event.currentTarget.getBoundingClientRect();
              if (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
              )
                event.currentTarget.close();
            }}
          >
            <button
              className="kc-close"
              aria-label={t.close}
              onClick={() => settingsSheet.current?.close()}
            >
              <Icon name="close" />
            </button>
            <h2 id="kc-settings-title">{t.settings}</h2>
            <small>{t.language}</small>
            <LanguageOptions lang={l} busy={busy} onSelect={changeLanguage} />
            <small>{t.appearance}</small>
            <ThemeStudio lang={l} />
            <button className="kc-exit" onClick={replayIntro}>
              <Icon name="exit" />
              {t.exit}
            </button>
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
                second={second}
                changeService={select}
                key={
                  model ? keyOf(model) + (second ? keyOf(second) : "") : "main"
                }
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
