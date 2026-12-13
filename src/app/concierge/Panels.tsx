import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import MediaImage from "../components/MediaImage";
import type { Model } from "@/lib/concierge/collection";
import type { PassData } from "@/lib/concierge/pass";
import { copy, type Lang } from "@/lib/concierge/copy";
import { inviteCopy } from "@/lib/invite/copy";
import { privilegeCopy } from "@/lib/concierge/privilege-copy";
import { Icon } from "./Icon";

import { mark, ThemeStudio } from "./Appearance";
import dynamic from "next/dynamic";
import { CopyLink } from "./CopyLink";

const Poster = dynamic(() => import("./Poster"), {
  loading: () => <div className="kc-skeleton" aria-busy />,
});
type Common = { lang: Lang; call: (op: string) => Promise<unknown> };
export type Filter = "curtains" | "blinds" | "saved";
export const keyOf = (m: Model) => m.kind + ":" + m.id;

function Resource<T>({
  lang,
  call,
  op,
  children,
}: Common & { op: string; children: (v: T) => ReactNode }) {
  const [retry, refresh] = useState(0),
    [state, set] = useState<{ result?: T; error?: boolean }>({});
  useEffect(() => {
    let cancelled = false;
    call(op)
      .then((result) => {
        if (!cancelled) set({ result: result as T });
      })
      .catch(() => {
        if (!cancelled) set({ error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [op, call, lang, retry]);
  const t = copy(lang);
  return state.error ? (
    <div role="alert" className="kc-empty">
      <p>{t.error}</p>
      <button
        onClick={() => {
          set({});
          refresh(retry + 1);
        }}
      >
        {t.retry}
      </button>
    </div>
  ) : state.result ? (
    children(state.result)
  ) : (
    <div className="kc-skeleton" aria-busy />
  );
}

export function Collection({
  lang,
  call,
  filter,
  change,
  storage,
  consult,
}: Common & {
  filter: Filter;
  change: (f: Filter) => void;
  storage: string;
  consult: (model: Model) => void;
}) {
  const t = copy(lang),
    [failed, fail] = useState(false);
  const [saved, set] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(storage) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  function toggle(key: string) {
    const next = saved.includes(key)
      ? saved.filter((x) => x !== key)
      : [...saved, key];
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      set(next);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <>
      <h1>{t.nav[1]}</h1>
      <div className="kc-tabs">
        {(["curtains", "blinds", "saved"] as const).map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => change(k)}>
            {t[k]}
          </button>
        ))}
      </div>
      {failed && <p role="alert">{t.saveError}</p>}
      <Resource<Model[]> op="collection" call={call} lang={lang}>
        {(items) => {
          const list = items.filter((m) =>
            filter === "saved" ? saved.includes(keyOf(m)) : m.kind === filter,
          );
          return list.length ? (
            <div className="kc-grid">
              {list.map((m) => {
                const key = keyOf(m),
                  fav = saved.includes(key);
                return (
                  <article key={key}>
                    <a
                      href={m.href}
                      target="_blank"
                      rel="noopener"
                      aria-label={t.view + " · " + m.name}
                    >
                      <div className="kc-shot">
                        <MediaImage
                          src={m.image}
                          alt={m.name}
                          recordId={m.id}
                          recordType={m.kind === "blinds" ? "blind" : "curtain"}
                          sizes="(max-width:540px) 45vw,240px"
                        />
                      </div>
                      <h2>
                        {m.name}
                        <Icon name="external" />
                      </h2>
                    </a>
                    <button
                      className="kc-save"
                      aria-label={(fav ? t.remove : t.save) + " · " + m.name}
                      aria-pressed={fav}
                      onClick={() => toggle(key)}
                    >
                      <Icon name="heart" />
                    </button>
                    <button className="kc-model-cta" onClick={() => consult(m)}>
                      {t.consult}
                      <Icon name="arrow" />
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="kc-empty">
              <Icon name={filter === "saved" ? "heart" : "collection"} />
              <p>{filter === "saved" ? t.emptySaved : t.none}</p>
              {filter === "saved" && (
                <button onClick={() => change("curtains")}>{t.all}</button>
              )}
            </div>
          );
        }}
      </Resource>
    </>
  );
}

type Panel =
  | "qr"
  | "appearance"
  | "poster"
  | "sendLink"
  | "rewards"
  | "invites"
  | "connect"
  | "settings";
type ProfileProps = Common & {
  name: string;
  history: () => void;
  saved: () => void;
  contact: ReactNode;
  languages: ReactNode;
  initialContact: boolean;
};
export function Profile(props: ProfileProps) {
  return (
    <>
      <h1>Kashmir Pass</h1>
      <Resource<PassData> op="pass" call={props.call} lang={props.lang}>
        {(data) => <Membership {...props} data={data} />}
      </Resource>
    </>
  );
}

function Membership({
  data,
  name,
  lang,
  history,
  saved,
  contact,
  languages,
  initialContact,
}: ProfileProps & { data: PassData }) {
  const [panel, show] = useState<Panel | null>(
    initialContact ? "connect" : null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const t = copy(lang),
    priv = privilegeCopy[lang],
    post = inviteCopy[lang];
  useEffect(() => {
    if (panel && dialog.current) {
      const sheet = dialog.current;
      if (!sheet.open) sheet.showModal();
      else
        sheet
          .querySelector<HTMLElement>(".kc-close")
          ?.focus({ preventScroll: true });
      sheet.scrollTo(0, 0);
    }
  }, [panel]);
  const share =
    "https://t.me/share/url?" +
    new URLSearchParams({ url: data.link, text: post.endorse });
  const actions = [
    ["share", t.sendLink, () => show("sendLink")],
    ["gift", t.rewards, () => show("rewards")],
    ["qr", t.qr, () => show("qr")],
    ["phone", t.connect, () => show("connect")],
  ] as const;
  const rows = [
    ["requests", t.history, history],
    ["people", t.invites, () => show("invites")],
    ["heart", t.saved, saved],
    ["settings", t.settings, () => show("settings")],
  ] as const;
  return (
    <>
      <div className="kp-card">
        <button
          className="kp-front"
          aria-label={t.qr + " · " + name + " · " + data.id}
          aria-haspopup="dialog"
          onClick={() => show("qr")}
        >
          <span className="kp-top">PRIVILEGE</span>
          <Image
            className="kp-logo"
            width={656}
            height={328}
            src={mark}
            alt="Kashmir Decor"
            loading="eager"
            unoptimized
          />
          <span className="kp-bottom">
            <span>
              <strong dir="auto">{name}</strong>
              <code>{data.id}</code>
            </span>
            <Icon name="qr" />
          </span>
        </button>
        <button
          className="kp-more"
          aria-label={t.settings}
          aria-haspopup="dialog"
          onClick={() => show("settings")}
        >
          <Icon name="more" />
        </button>
      </div>
      <div className="kp-actions">
        {actions.map(([icon, label, click]) => (
          <button key={icon} onClick={click}>
            <span>
              <Icon name={icon} />
            </span>
            {label}
          </button>
        ))}
      </div>
      <div className="kp-list">
        {rows.map(([icon, label, click]) => (
          <button key={icon} onClick={click}>
            <Icon name={icon} />
            {label}
            <Icon name="next" />
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        onClose={() => {
          show(null);
        }}
        aria-labelledby="kp-name"
      >
        <button
          className="kc-close"
          onClick={() => dialog.current?.close()}
          aria-label={t.close}
        >
          <Icon name="close" />
        </button>
        {panel && (
          <h2 id="kp-name">{panel === "poster" ? post.create : t[panel]}</h2>
        )}
        {panel === "qr" && (
          <>
            <svg
              className="kp-qr"
              role="img"
              aria-label={t.qr}
              viewBox={"0 0 " + data.qr.size + " " + data.qr.size}
              shapeRendering="crispEdges"
            >
              <path d={data.qr.path} />
            </svg>
            <a className="kc-action kp-send" href={share}>
              <Icon name="share" />
              {t.telegram}
            </a>
            <CopyLink link={data.link} lang={lang} />
          </>
        )}
        {panel === "appearance" && <ThemeStudio lang={lang} />}
        {panel === "poster" && (
          <Poster locale={lang} initialName={name} personalLink={data.link} />
        )}
        {panel === "connect" && contact}
        {panel === "settings" && (
          <>
            <button
              className="kc-choice ka-open"
              onClick={() => show("appearance")}
            >
              <Icon name="swatches" />
              {t.appearance}
              <Icon name="next" />
            </button>
            <small>{t.language}</small>
            {languages}
          </>
        )}
        {panel === "sendLink" && (
          <>
            <button
              className="kc-action kp-create"
              onClick={() => show("poster")}
            >
              <Icon name="photo" />
              {post.create}
            </button>
            <a className="kc-secondary" href={share}>
              <Icon name="share" />
              {t.telegram}
            </a>
            <CopyLink link={data.link} lang={lang} />
          </>
        )}
        {(panel === "rewards" || panel === "invites") && (
          <>
            <dl>
              {(panel === "invites" ? priv.labels : priv.states).map(
                (label, i) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {panel === "invites"
                        ? [
                            data.friends,
                            data.requests,
                            data.orders,
                            data.available,
                          ][i]
                        : data.states[i]}
                    </dd>
                  </div>
                ),
              )}
              {panel === "rewards" && (
                <>
                  <div>
                    <dt>{priv.available}</dt>
                    <dd>{data.available}</dd>
                  </div>
                  <div>
                    <dt>{priv.paid}</dt>
                    <dd>{data.paid}</dd>
                  </div>
                  {data.legacy > 0 && (
                    <div>
                      <dt>{priv.legacy}</dt>
                      <dd>{data.legacy}</dd>
                    </div>
                  )}
                </>
              )}
            </dl>
            <p>{priv.rules}</p>
            <button className="kc-action" onClick={() => show("sendLink")}>
              {t.friends}
              <Icon name="share" />
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
