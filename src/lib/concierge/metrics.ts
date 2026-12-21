import {inviteMetrics} from "../invite/analytics";
import { pool } from "@/db";
import { copy } from "./copy";

export const day = 86400000;
export function manualWindow(command: string, end: Date) {
  // Tashkent is UTC+05 year round. Today/month start at local midnight.
  const local = new Date(end.getTime() + 5 * 3600000);
  if (command === "report" || command === "week")
    return new Date(+end - (command === "week" ? 7 : 3) * day);
  return new Date(
    Date.UTC(
      local.getUTCFullYear(),
      local.getUTCMonth(),
      command === "month" ? 1 : local.getUTCDate(),
      -5,
    ),
  );
}
const stamp = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(d)
    .replaceAll("/", ".")
    .replace(",", "");
const percent = (n: number, d: number) =>
  d ? ((100 * n) / d).toFixed(1) + "%" : "—";
const growth = (n: number, d: number) =>
  d ? (n > d ? "+" : "") + percent(n - d, d) : "—";

// One snapshot. Only grouped totals and bounded catalogue labels leave Postgres.
export async function render(from: Date, until: Date) {
  const previous = new Date(+from - (+until - +from));
  const {
    rows: [r],
  } = await pool.query(
    `
  with cfg as (select started,least(started,(select applied_at from kashmir_migrations
    where id='0007_manager_inbox')) as inbox_since from kc_reporting),
  visits as (
    select e.uid, bool_or(entry='site') site, bool_or(entry='direct') direct,
      min(e.created) first_visit,min(e.created) filter(where entry='site') site_visit
    from kc_events e,cfg where e.uid is not null and e.created>=greatest($1,started)
      and e.created<$2 group by e.uid
  ), tickets as materialized (
    select i.source,i.status,i.created_at,q.uid,q.service,l.product,
      (i.created_at at time zone 'Asia/Tashkent')::date local_day
    from manager_inbox i cross join cfg
    left join kc_requests q on q.id=i.request_id left join kc_links l on l.id=q.link
    where i.created_at>=greatest($1,inbox_since) and i.created_at<$2
  ), people as (
    select v.uid,v.site,v.direct,c.first_seen >= $1 fresh,
      bool_or(t.created_at>=v.first_visit) converted,
      bool_or(t.source='website_app' and t.created_at>=v.site_visit) site_converted
    from visits v join kc_customers c using(uid) left join tickets t using(uid)
    group by v.uid,v.site,v.direct,c.first_seen
  ), categories as (
    select coalesce(service::text,'web') k,count(*) n from tickets group by 1
  ), choices as (
    select product from tickets union all
    select product->'second' from tickets where product->'second' is not null
  ), models as (
    select left(max(product->>'name'),60) title,count(*) n from choices
    where product->>'id' is not null group by product->>'kind',product->>'id'
    order by n desc,title limit 3
  )
  select started,inbox_since,
   (select count(*)::int from manager_inbox where created_at >= $3 and created_at<$1) prior,
   (select count(*)::int from tickets) total,
   (select json_object_agg(k,n) from categories) services,
   (select json_object_agg(k,n) from (select source k,count(*) n from tickets group by 1)s) sources,
   (select json_object_agg(k,n) from (select status k,count(*) n from tickets group by 1)s) states,
   (select json_object_agg(k,n) from (select product->>'kind' k,count(*) n from choices where product->>'kind' is not null group by 1)s) kinds,
   (select json_agg(models order by n desc,title) from models) models,
   (select to_char(local_day,'DD.MM')||' · '||count(*) from tickets group by local_day order by count(*) desc,local_day limit 1) peak,
   (select count(*)::int from people) users,
   (select count(*)::int from people where fresh) fresh,
   (select count(*)::int from people where site) site,
   (select count(*)::int from people where direct and not site) direct,
   (select count(*)::int from people p join kp_referrals f using(uid) where not p.site and not p.direct and f.created<$2) referred,
   (select count(*)::int from people where converted) converted,
   (select count(*)::int from people where site_converted) converted_site
  from cfg`,
    [from, until, previous],
  );
  const { users, fresh, site, direct, total, prior, started } = r;
  const serviceNames = [...copy("uz").services, "Sayt formasi"];
  const counts: number[] = ["0", "1", "2", "3", "4", "web"].map(
    (k) => r.services?.[k] ?? 0,
  );
  const sum = (key: string) => r.states?.[key] ?? 0;
  const src = (key: string) => r.sources?.[key] ?? 0;
  const top = Math.max(...counts.slice(0, 5));
  const titles = (r.models ?? []).map(
    (m: { title: string; n: number }) =>
      String(m.title).replace(
        /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,
        " ",
      ) +
      " · " +
      m.n,
  );
  return [
    "KASHMIR DECOR  ·  HISOBOT",
    stamp(from) + " — " + stamp(until) + " (UZT)",
    "Bot kuzatuvi · " + stamp(started) + (from < started ? " (qisman)" : ""),
    "",
    "👤 BOT MIJOZLARI · " + users,
    "Yangi " + fresh + "  /  Qaytgan " + (users - fresh),
    "Sayt " +
      site +
      "  /  Telegram " +
      direct +
      (r.referred ? "  /  Tavsiya " + r.referred : "") +
      "  /  Noma’lum " +
      (users - site - direct - r.referred),
    "",
    "📋 ARIZALAR · " + total,
    "Arizalar kuzatuvi · " +
      stamp(r.inbox_since) +
      (from < r.inbox_since ? " (qisman)" : ""),
    ...counts.map((n, i) => serviceNames[i] + " · " + n),
    "Sayt " + src("website") + "  /  Bot " + src("bot"),
    "Mini App " + src("app") + "  /  Sayt → Mini App " + src("website_app"),
    "",
    "MAHSULOT BILAN",
    "Parda " +
      (r.kinds?.curtains ?? 0) +
      "  /  Jalyuzi " +
      (r.kinds?.blinds ?? 0) +
      "  /  Interyer " +
      (r.kinds?.interiors ?? 0),
    ...titles,
    "",
    "📊 HOZIRGI HOLAT",
    "🟡 Yangi " + sum("NEW") + "  /  🔵 Jarayonda " + sum("IN_PROGRESS"),
    "🟢 Yakunlangan " + sum("COMPLETED") + "  /  🔴 Bekor " + sum("CANCELLED"),
    "",
    "📈 SAMARADORLIK",
    "Bot → ariza · " + percent(r.converted, users),
    "Sayt → bot → ariza · " + percent(r.converted_site, site),
    "Yakunlash · " + percent(sum("COMPLETED"), total),
    "Oldingi teng davr · " +
      (previous < r.inbox_since
        ? "tarix yetarli emas"
        : prior + " ariza (" + growth(total, prior) + ")"),
    "Eng faol kun · " + (r.peak ?? "—"),
    "Talab yuqori · " +
      (top
        ? serviceNames
            .slice(0, 5)
            .filter((_, i) => counts[i] === top)
            .join(", ")
        : "—"),
    "",
    await privilegeMetrics(from, until),
    "KASHMIR CONCIERGE",
  ].join("\n");
}

async function privilegeMetrics(from: Date, until: Date) {
  const {
    rows: [r],
  } = await pool.query(
    `with cohort as(select uid from kp_referrals where created >= $1 and created < $2),
 actions as(select h.state,c.commission,c.payout_uzs,c.cost_uzs,c.revenue_uzs from kp_history h join kp_claims c using(request) where h.created >= $1 and h.created < $2)
 select (select applied_at from kashmir_migrations where id='0009_privilege') started,
 (select count(*) from kp_codes where created >= $1 and created < $2) links,
 (select count(*) from kp_activity where kind='inline' and created >= $1 and created < $2) queries,
 (select count(*) from kp_activity where kind='visit' and created >= $1 and created < $2) visits,
 (select count(*) from cohort) friends,
 (select count(*) from kp_claims where created >= $1 and created < $2) requests,
 (select count(*) from cohort f where exists(select 1 from kp_claims c where c.uid=f.uid and c.created < $2)) converted,
 count(*) filter(where state='approved') sales,count(*) filter(where state='given' and not commission) gifts,
 coalesce(sum(payout_uzs) filter(where state='given' and commission),0) paid,
 case when count(*) filter(where state='given' and not commission and cost_uzs is null)=0 then coalesce(sum(cost_uzs) filter(where state='given'),0) end cost,
 case when count(*) filter(where state='approved' and revenue_uzs is null)=0 then coalesce(sum(revenue_uzs) filter(where state='approved'),0) end revenue from actions`,
    [from, until],
  );
  if (!r.started || until <= r.started)
    return "KASHMIR PRIVILEGE ANALYTICS · kuzatuv hali boshlanmagan";
  const amount = (x: string | null) =>
    x === null
      ? "summa to‘liq kiritilmagan"
      : Number(x).toLocaleString("ru-RU") + " so‘m";
  const invite=await inviteMetrics(from,until);
  return [
    "KASHMIR PRIVILEGE ANALYTICS",
    "Kuzatuv · " + stamp(r.started),
    "Havolalar " + r.links + "  /  Ulashish so‘rovlari " + r.queries,
    "Yangi takliflar " + r.friends + "  /  Sayt tashriflari " + r.visits,
    "Arizalar " + r.requests + "  /  To‘lov tasdiqlari " + r.sales,
    "Taklif → ariza · " + percent(Number(r.converted), Number(r.friends)),
    "To‘langan 3% mukofotlar · " + amount(r.paid),
    ...(Number(r.gifts)
      ? ["Avvalgi sovg‘alar · " + r.gifts + " / " + amount(r.cost)]
      : []),
    "Tasdiqlangan tushum · " + amount(r.revenue),
    "Hisoblangan mukofot · "+amount(invite.rewards),
    "KASHMIR INVITE",
    "Posterlar "+invite.posters+"  /  Mualliflar "+invite.creators,
    "Ulashish urinishlari · "+invite.clicks,
  ].join("\n");
}
