import { pool } from "@/db";
import { admin } from "@/lib/concierge/server";
import { copy } from "@/lib/concierge/copy";
import { retry, update, connectBot, updateOrder, retryOrder } from "./actions";
import { ordersReady } from "@/lib/concierge/orders";
import { orderCopy } from "@/lib/concierge/order-copy";
const t = copy("ru");
function options(list: string[]) {
  return list.map((v, i) => (
    <option key={i} value={i}>
      {v}
    </option>
  ));
}
export default async function CRM({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  if (!(await admin())) return <p>Войдите повторно</p>;
  if (
    !(await pool.query("select to_regclass('public.kc_requests') as ready"))
      .rows[0].ready
  )
    return <p>Concierge · Требуется миграция 0006</p>;
  const p = await searchParams;
  const page = Math.max(0, Math.min(10000, parseInt(p.page) || 0));
  const rows = (
    await pool.query(
      `select r.*,l.product,l.source,l.campaign,c.lang,
array(select id from kc_photos where request=r.id) photos,
(select json_agg(h order by id desc) from kc_history h where request=r.id) history
from kc_requests r join kc_customers c on c.uid=r.uid left join kc_links l on l.id=r.link
where ($1='' or r.status::text=$1) and ($2='' or r.service::text=$2)
and ($3='' or position(lower($3) in lower(r.name))>0 or position($3 in r.phone)>0)
order by r.id desc limit 31 offset $4`,
      [
        p.status || "",
        p.service || "",
        String(p.q || "").slice(0, 100),
        30 * page,
      ],
    )
  ).rows;
  const orderReady = await ordersReady();
  const orderRows = orderReady && rows.length ? (await pool.query("select o.*, coalesce((select json_agg(e order by e.id desc) from kc_order_events e where e.request=o.request), '[]'::json) events from kc_orders o where o.request=any($1::int[])",[rows.map(r=>r.id)])).rows : [];
  const orderByRequest = new Map(orderRows.map(o=>[o.request,o]));
  const ot = orderCopy("ru");
  const m = (
    await pool.query(`select (select count(*) from kc_events where kind='click') clicks,
(select count(*) from kc_events where kind='start') starts,
(select count(*) from kc_events where kind='launch') launches,
(select count(*) from kc_events where kind='select') selections,
count(*) leads,count(*) filter(where status=4) done,count(distinct link) converted,
round(avg(extract(epoch from (first_response-created))/60)) minutes
from (select r.*, (select min(h.created) from kc_history h where request=r.id and actor is not null and (h.reply<>'' or h.status in(2,3))) first_response from kc_requests r) q`)
  ).rows[0];
  const sources = (
    await pool.query(
      `select l.source,l.campaign,concat_ws(' + ',l.product->>'name',l.product->'second'->>'name') product,count(*) leads,count(*) filter(where r.status=4) done from kc_requests r left join kc_links l on l.id=r.link group by 1,2,3 order by 4 desc limit 25`,
    )
  ).rows;
  return (
    <main className="space-y-5 [&_input]:border [&_select]:border [&_textarea]:border [&_input]:p-2 [&_select]:p-2 [&_textarea]:p-2 [&_button]:underline [&_button]:p-2 [&_option]:bg-surface">
      <h1 className="font-display text-4xl">Concierge CRM</h1>
      {(process.env.VERCEL_ENV === "preview" || process.env.VERCEL_ENV === "production") && (
        <form action={connectBot}>
          <button>Подключить бота Telegram</button>
          {p.bot && (
            <p>
              {p.bot === "connected"
                ? "Webhook зарегистрирован"
                : p.bot === "conflict"
                  ? "Проверьте имя бота и существующий webhook"
                  : "Проверьте настройки бота"}
            </p>
          )}
        </form>
      )}
      {p.error && (
        <p role="alert">
          {p.error === "order" ? "Проверьте сумму, этап и актуальную версию заказа" : p.error === "date"
            ? "Укажите дату и время встречи"
            : "Заявка изменена. Проверьте последнюю версию."}
        </p>
      )}
      <details>
        <summary>
          Аналитика · {m.leads} заявок · {m.done} завершено
        </summary>
        <p>
          Переходы {m.clicks} · Запуски бота {m.starts} · Открытия приложения{" "}
          {m.launches} · Выбор услуги {m.selections}
        </p>
        <p>
          Доля переходов с заявкой{" "}
          {+m.clicks ? ((100 * m.converted) / m.clicks).toFixed(1) + "%" : "—"}{" "}
          · До первого ответа в среднем (мин) {m.minutes ?? "—"}
        </p>
        {sources.map((a, i) => (
          <p key={i}>
            {a.source || "Telegram"} {a.campaign} {a.product} · {a.leads} /{" "}
            {a.done} завершено
          </p>
        ))}
      </details>
      <form className="flex flex-wrap gap-2">
        <input name="q" placeholder="Имя или телефон" defaultValue={p.q} />
        <select name="service" aria-label="Услуга" defaultValue={p.service}>
          <option value="">Все услуги</option>
          {options(t.services)}
        </select>
        <select name="status" aria-label="Статус" defaultValue={p.status}>
          <option value="">Все статусы</option>
          {options(t.status)}
        </select>
        <button>Найти</button>
        {page > 0 && (
          <button name="page" value={page - 1}>
            ←
          </button>
        )}
        {rows.length > 30 && (
          <button name="page" value={page + 1}>
            →
          </button>
        )}
      </form>
      {!rows.length && <p>Нет заявок</p>}
      {rows.slice(0, 30).map((r) => (
        <details
          key={r.id + "-" + r.version}
          className="rounded-xl bg-surface p-5 break-words"
        >
          <summary>
            #{r.id} · {r.name} · {t.services[r.service]} · {t.status[r.status]}{" "}
            · {r.specialist}
          </summary>
          <p>
            {r.phone} · {r.lang} · {[r.product?.name, r.product?.second?.name].filter(Boolean).join(" + ")} · {r.source} {r.campaign}
          </p>
          <p>{Object.values(r.details).filter(Boolean).join(" · ")}</p>
          {r.photos.map((id: string, i: number) => (
            <a
              className="underline mr-4"
              key={id}
              target="_blank"
              rel="noreferrer"
              href={"/api/admin/concierge?photo=" + id}
            >
              Фото {i + 1}
            </a>
          ))}
          <form action={update} className="my-5 grid gap-3">
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="version" value={r.version} />
            <select aria-label="Статус" name="status" defaultValue={r.status}>
              {options(t.status)}
            </select>
            <input
              name="specialist"
              placeholder="Ответственный специалист"
              defaultValue={r.specialist || ""}
            />
            <label>
              Встреча (Ташкент){" "}
              <input
                name="appointment"
                type="datetime-local"
                defaultValue={r.appointment || ""}
              />
            </label>
            <textarea
              maxLength={800}
              name="note"
              placeholder="Внутренняя заметка · только для сотрудников"
            />
            <textarea
              maxLength={800}
              name="reply"
              placeholder="Ответ клиенту в Telegram"
            />
            <button>Сохранить и уведомить о публичных изменениях</button>
          </form>
          {orderReady && (r.status !== 5 || orderByRequest.has(r.id)) && <OrderEditor request={r.id} order={orderByRequest.get(r.id)} stages={ot.stages}/>}
          {r.history.map(
            (h: {
              id: number;
              created: string;
              actor: number;
              status: number;
              note: string;
              reply: string;
              specialist: string;
              appointment: string;
              delivery: string;
            }) => (
              <section className="border-t py-3" key={h.id}>
                {new Date(h.created).toLocaleString("ru", {
                  timeZone: "Asia/Tashkent",
                })}{" "}
                · {t.status[h.status]} · {h.specialist} {h.appointment} ·{" "}
                {h.actor ? "Админ #" + h.actor : "Клиент"}
                {h.note && <p>Внутреннее · {h.note}</p>}
                {h.reply && <p>Клиенту · {h.reply}</p>}
                {h.delivery === "sent" && <p>Отправлено</p>}
                {["failed", "pending"].includes(h.delivery) && (
                  <form action={retry}>
                    <button name="history" value={h.id}>
                      Повторить отправку
                    </button>
                  </form>
                )}
              </section>
            ),
          )}
        </details>
      ))}
    </main>
  );
}

function OrderEditor({request,order,stages}:{request:number;order?:{version:number;stage:number;total:string|null;paid:string;installation:string;public_note:string;events:{id:number;stage:number;created:string;delivery:string}[]};stages:string[]}) {
  const allowed=order?(order.stage<5?[order.stage,order.stage+1,6]:[order.stage]):[0];
  return <section className="my-5 rounded-xl border p-4">
    <h2 className="text-xl font-display">Kashmir Order · KD-{String(request).padStart(5,"0")}</h2>
    <form action={updateOrder} className="grid gap-3 mt-3">
      <input type="hidden" name="request" value={request}/><input type="hidden" name="orderVersion" value={order?.version??-1}/>
      <label>Этап <select name="stage" defaultValue={order?.stage??0}>{allowed.map(i=><option key={i} value={i}>{stages[i]}</option>)}</select></label>
      <label>Стоимость UZS <input name="total" type="number" min="0" max="1000000000000" step="1" defaultValue={order?.total??""}/></label>
      <label>Всего оплачено UZS <input name="paid" type="number" required min="0" max="1000000000000" step="1" defaultValue={order?.paid??"0"}/></label>
      <label>Монтаж (Ташкент) <input name="installation" type="datetime-local" defaultValue={order?.installation??""}/></label>
      <label>Комментарий клиенту <textarea name="publicNote" maxLength={800} defaultValue={order?.public_note??""}/></label>
      <button>{order?"Сохранить заказ":"Подтвердить и создать заказ"}</button>
      <p className="text-sm">Не меняет статус заявки и не подтверждает выплату комиссии.</p>
    </form>
    {order?.events.map(e=><div key={e.id} className="border-t py-2 text-sm">
      {stages[e.stage]} · {new Date(e.created).toLocaleString("ru",{timeZone:"Asia/Tashkent"})} · {e.delivery}
      {["pending","failed"].includes(e.delivery)&&<form action={retryOrder}><button name="event" value={e.id}>Повторить уведомление</button></form>}
    </div>)}
  </section>;
}
