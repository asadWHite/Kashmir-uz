import { useEffect, useState, useId } from "react";
import type { Lang } from "@/lib/concierge/copy";
import { orderCopy, type Order } from "@/lib/concierge/order-copy";
import { Icon } from "./Icon";
import { selectionFeedback } from "./Appearance";
const uzMonths = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avgust",
  "sentabr",
  "oktabr",
  "noyabr",
  "dekabr",
];

function orderDate(value: string, lang: Lang, compact = false) {
  const date = new Date(value);
  const timeZone = "Asia/Tashkent";
  const year = new Intl.DateTimeFormat("en", { timeZone, year: "numeric" });
  const showYear = !compact || year.format(date) !== year.format(new Date());
  const parts = new Intl.DateTimeFormat(lang === "ru" ? "ru-RU" : "en-GB", {
    timeZone,
    day: "numeric",
    month: lang === "uz" ? "numeric" : compact ? "long" : "short",
    ...(showYear ? { year: "numeric" as const } : {}),
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (key: string) => parts.find((p) => p.type === key)?.value ?? "";
  const month = get("month");
  const day =
    lang === "uz"
      ? get("day") + "-" + uzMonths[Number(month) - 1]
      : get("day") + " " + month;
  return (
    day +
    (showYear ? " " + get("year") : "") +
    ", " +
    get("hour") +
    ":" +
    get("minute")
  );
}

export function Orders({
  lang,
  call,
  contact,
  showRequests,
  focusOrder,
}: {
  focusOrder: number;
  lang: Lang;
  call: (op: string) => Promise<unknown>;
  contact: () => void;
  showRequests: () => void;
}) {
  const [orders, setOrders] = useState<Order[]>();
  const [error, setError] = useState(false);
  const t = orderCopy(lang);
  useEffect(() => {
    let gone = false,
      loading = false;
    async function refresh() {
      if (gone || loading || document.visibilityState === "hidden") return;
      loading = true;
      try {
        const data = (await call("orders")) as Order[];
        if (!gone) {
          setOrders(
            focusOrder
              ? [...data].sort(
                  (a, b) =>
                    Number(b.request === focusOrder) -
                    Number(a.request === focusOrder),
                )
              : data,
          );
          setError(false);
        }
      } catch {
        if (!gone) setError(true);
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      gone = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [call, lang, focusOrder]);
  return (
    <section className="ko-orders" aria-label={t.title}>
      {error && <p role="status">{t.stale}</p>}
      {!orders && !error && (
        <div
          className="kc-skeleton"
          aria-busy="true"
          role="status"
          aria-label={t.loading}
        />
      )}
      {orders?.length === 0 && !error && (
        <div className="ko-empty">
          <span className="ko-empty-icon">
            <Icon name="folds" />
          </span>
          <small>KASHMIR / ORDER</small>
          <h2>{t.emptyTitle}</h2>
          <p>{t.emptyText}</p>
          <button type="button" className="kc-action" onClick={showRequests}>
            {t.requestsTab}
            <Icon name="arrow" />
          </button>
        </div>
      )}
      {orders?.map((order) => (
        <OrderCard
          key={order.request}
          order={order}
          lang={lang}
          contact={contact}
        />
      ))}
    </section>
  );
}
function OrderCard({
  order,
  lang,
  contact,
}: {
  order: Order;
  lang: Lang;
  contact: () => void;
}) {
  const [detail, setDetail] = useState(false),
    t = orderCopy(lang);
  const locale =
    lang === "uz" ? "uz-Latn-UZ" : lang === "ru" ? "ru-RU" : "en-GB";
  const money = (n: string | number) =>
    Number(n).toLocaleString(locale) + " UZS";
  const date = (s: string) => orderDate(s, lang);
  const cancelled = order.stage === 6;
  const changes = order.events
    .filter((e, i) => i === 0 || e.paid !== order.events[i - 1].paid)
    .filter((e) => Number(e.paid) > 0 || e !== order.events[0]);
  const detailsId = useId();
  const stageDate =
    order.events.find((event) => event.stage === order.stage)?.created ??
    order.updated;
  const timestamp = orderDate(stageDate, lang, true);
  const milestones = t.steps.flatMap((name, i) => {
    const event = order.events.find((e) => e.stage === i);
    if (cancelled ? !event && i !== 6 : i === 6) return [];
    return [{ name, i, event }];
  });
  return (
    <article className="ko-card" aria-labelledby={detailsId + "-title"}>
      <div className="ko-hero" id={detailsId + "-title"}>
        <span>
          {t.order} KD-{String(order.request).padStart(5, "0")}
        </span>
        <h2 aria-live="polite" aria-atomic="true">
          {t.headlines[order.stage]}
        </h2>
        <time dateTime={stageDate}>{timestamp}</time>
      </div>
      <ol className="ko-timeline" aria-label={t.tracking}>
        {milestones.map(({ name, i }) => {
          const next = !cancelled && i === order.stage + 1;
          const state =
            i === 6
              ? "cancelled"
              : i <= order.stage
                ? "done"
                : next
                  ? "next"
                  : "pending";
          return (
            <li
              key={i}
              data-state={state}
              aria-current={i === order.stage ? "step" : undefined}
            >
              <span className="ko-dot" aria-hidden="true">
                {state === "done" ? (
                  <Icon name="check" />
                ) : i === 6 ? (
                  <Icon name="close" />
                ) : null}
              </span>
              <span>{name}</span>
              {next && <span className="ko-next">{t.next}</span>}
            </li>
          );
        })}
      </ol>
      {order.public_note && <p className="ko-note">{order.public_note}</p>}
      <button
        className="ko-toggle"
        type="button"
        aria-controls={detailsId}
        aria-expanded={detail}
        onClick={() => {
          setDetail(!detail);
          selectionFeedback();
        }}
      >
        {t.details}
        <Icon name="next" />
      </button>
      <div id={detailsId} hidden={!detail} className="ko-details">
        {order.product?.name && (
          <h3>
            {[order.product.name, order.product.second?.name]
              .filter(Boolean)
              .join(" + ")}
          </h3>
        )}
        <dl>
          <div>
            <dt>{t.total}</dt>
            <dd>{order.total === null ? t.unconfirmed : money(order.total)}</dd>
          </div>
          <div>
            <dt>{t.paid}</dt>
            <dd>{money(order.paid)}</dd>
          </div>
          <div>
            <dt>{t.remaining}</dt>
            <dd>
              {order.total === null
                ? t.unconfirmed
                : money(Number(order.total) - Number(order.paid))}
            </dd>
          </div>
          <div>
            <dt>{t.installation}</dt>
            <dd>
              {order.installation
                ? date(order.installation + "+05:00")
                : t.unconfirmed}
            </dd>
          </div>
        </dl>
        {changes.map((e) => (
          <p className="ko-payment" key={e.id}>
            {date(e.created)} · {t.paid}: {money(e.paid)}
          </p>
        ))}
        <dl>
          {milestones.map(
            ({ i, event }) =>
              event && (
                <div key={i}>
                  <dt>{t.stages[i]}</dt>
                  <dd>{date(event.created)}</dd>
                </div>
              ),
          )}
        </dl>
        <button type="button" className="ko-contact" onClick={contact}>
          <Icon name="chat" />
          <span>
            {order.specialist
              ? order.specialist + " · " + t.manager
              : t.manager}
          </span>
          <Icon name="next" />
        </button>
      </div>
    </article>
  );
}
