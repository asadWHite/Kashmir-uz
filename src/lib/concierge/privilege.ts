import { pool } from "@/db";
import { copy, language, type Lang } from "./copy";
import { telegram } from "./inbox";
import { limit, origin, transaction } from "./server";
import { privilegeCopy } from "./privilege-copy";
import type { PoolClient } from "pg";

type Actor = { id: number; is_bot?: boolean; language_code?: string };
const heading = "KASHMIR PRIVILEGE";
export const states = ["pending", "approved", "given", "cancelled"] as const;
const share = (lang: Lang) => ({
  text: privilegeCopy[lang].share,
  style: "success",
  switch_inline_query_chosen_chat: {
    query: "privilege",
    allow_user_chats: true,
    allow_group_chats: true,
  },
});
const button = (text: string, page: string, style = "primary") => ({
  text,
  callback_data: "kp:" + page,
  style,
});
export const invite = (lang: Lang) =>
  button(privilegeCopy[lang].invite, "menu", "success");
const username = () => {
  const value = process.env.NEXT_PUBLIC_CONCIERGE_BOT;
  if (!value || !/^[a-z0-9_]+bot$/i.test(value))
    throw Error("Missing Concierge username");
  return value;
};
export async function attribute(c: PoolClient, uid: string, arg: string) {
  if (!/^p_[a-f0-9]{32}$/.test(arg)) return;
  await c.query(
    `insert into kp_referrals(uid,inviter)
 select $1,k.uid from kp_codes k where code=$2::uuid and uid<>$1
 and not exists(select 1 from kp_codes where uid=$1)
 on conflict(uid) do nothing`,
    [uid, arg.slice(2)],
  );
}
export async function inline(query: {
  id: string;
  from: Actor;
  query: string;
  offset?: string;
}) {
  const uid = query.from?.id;
  if (!Number.isSafeInteger(uid) || query.from.is_bot) return;
  const results = [];
  if (
    query.query.trim() === "privilege" &&
    !query.offset &&
    (await limit("kp:inline:" + uid, 40))
  ) {
    const row = await transaction(async (c) => {
      const {
        rows: [owner],
      } = await c.query(
        `insert into kp_codes(uid,lang) values($1,coalesce((select lang from kc_customers where uid=$1),$2))
    on conflict(uid) do update set lang=excluded.lang returning code,lang`,
        [uid, language(query.from.language_code?.split("-")[0])],
      );
      await c.query(
        "insert into kp_activity(kind,event_key,owner_id) values('inline',$1,$2) on conflict do nothing",
        [query.id, uid],
      );
      return owner;
    });
    const lang = language(row.lang),
      t = privilegeCopy[lang],
      code = row.code.replaceAll("-", "");
    const consult = "https://t.me/" + username() + "?start=p_" + code;
    const website = new URL("https://kashmirdecor.uz");
    website.search = new URLSearchParams({
      utm_source: "telegram",
      utm_medium: "referral",
      utm_campaign: "kashmir_privilege",
      utm_content: code,
    }).toString();
    results.push({
      type: "article",
      id: code,
      title: "Kashmir Decor",
      description: t.ad.split("\n")[0],
      input_message_content: {
        message_text: [
          "KASHMIR DECOR",
          t.ad,
          t.website +
            ':\n<a href="' +
            website.href.replaceAll("&", "&amp;") +
            '">https://kashmirdecor.uz</a>',
          t.online + ":\n" + consult,
          t.end,
        ].join("\n\n"),
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
      },
      reply_markup: {
        inline_keyboard: [
          [{ text: t.site, url: website.href, style: "primary" }],
          [{ text: t.consult, url: consult, style: "success" }],
          [share(lang)],
        ],
      },
    });
  }
  await telegram("answerInlineQuery", {
    inline_query_id: query.id,
    results,
    is_personal: true,
    cache_time: 0,
  });
}
export async function show(
  uid: number,
  lang: Lang,
  page: string,
  messageId?: number,
) {
  const t = privilegeCopy[lang],
    base = origin();
  const method = messageId ? "editMessageText" : "sendMessage";
  const destination = {
    chat_id: uid,
    ...(messageId ? { message_id: messageId } : {}),
  };
  const menu = [
    [share(lang)],
    [button(t.stats, "stats")],
    [button(t.terms, "terms")],
    [button(t.home, "home")],
  ];
  let body = t.intro,
    rows = menu;
  if (page === "terms") {
    body = t.rules;
    rows = [[button(t.back, "menu")]];
  }
  if (page === "stats" || page === "gifts") {
    const {
      rows: [s],
    } = await pool.query(
      `select count(distinct r.uid) friends,count(c.request) requests,
 count(*) filter(where c.state='pending') pending,count(*) filter(where c.state='approved') approved,
 count(*) filter(where c.state='given') given,count(*) filter(where c.state='cancelled') cancelled
 from kp_referrals r left join kp_claims c using(uid) where inviter=$1`,
      [uid],
    );
    const counts =
      page === "stats"
        ? [
            s.friends,
            s.requests,
            Number(s.approved) + Number(s.given),
            s.approved,
          ]
        : states.map((k) => s[k]);
    body = (page === "stats" ? t.labels : t.states)
      .map((label, i) => label + " · " + counts[i])
      .join("\n");
    rows = [
      [share(lang)],
      ...(page === "stats" ? [[button(t.gifts, "gifts")]] : []),
      [button(t.back, page === "stats" ? "menu" : "stats")],
    ];
  }
  if (page === "home") {
    const main = copy(lang);
    await telegram(method, {
      ...destination,
      text: main.welcome,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: main.open,
              web_app: { url: base + "/concierge" },
              style: "primary",
            },
          ],
          [invite(lang)],
        ],
      },
    });
    return;
  }
  await telegram(method, {
    ...destination,
    text: heading + "\n\n" + body,
    reply_markup: { inline_keyboard: rows },
  });
}
export async function privateCallback(q: {
  id: string;
  data: string;
  from: Actor;
  message?: {
    message_id?: number;
    photo?: unknown;
    chat: { id: number; type: string };
  };
}) {
  if (!q.data?.startsWith("kp:")) return false;
  const page = q.data.slice(3);
  if (
    q.message?.chat.type === "private" &&
    q.message.chat.id === q.from.id &&
    !q.from.is_bot &&
    ["home", "terms", "menu", "stats", "gifts"].includes(page) &&
    (await limit("kp:menu:" + q.from.id, 30))
  ) {
    const {
      rows: [c],
    } = await pool.query("select lang from kc_customers where uid=$1", [
      q.from.id,
    ]);
    await show(
      q.from.id,
      language(c?.lang),
      page,
      q.message.photo ? undefined : q.message.message_id,
    );
  }
  await telegram("answerCallbackQuery", { callback_query_id: q.id }).catch(
    () => false,
  );
  return true;
}
export async function deliverGift() {
  const {
    rows: [r],
  } =
    await pool.query(`update kp_claims c set notice_due=now()+interval '1 hour'
 from kp_referrals f join kp_codes k on k.uid=f.inviter left join kc_customers u on u.uid=k.uid
 where c.uid=f.uid and c.request=(select request from kp_claims where notice_due<=now() and state='approved' order by notice_due limit 1 for update skip locked)
 returning c.request,k.uid,coalesce(u.lang,k.lang) lang`);
  if (!r) return false;
  await telegram("sendMessage", {
    chat_id: r.uid,
    text: heading + "\n\n" + privilegeCopy[language(r.lang)].notice,
  });
  await pool.query("update kp_claims set notice_due=null where request=$1", [
    r.request,
  ]);
  return true;
}
