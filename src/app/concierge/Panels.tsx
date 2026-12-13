import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import MediaImage from "../components/MediaImage";
import type { Model } from "@/lib/concierge/collection";
import type { PassData } from "@/lib/concierge/pass";
import { copy, type Lang } from "@/lib/concierge/copy";
import { inviteCopy } from "@/lib/invite/copy";
import { privilegeCopy } from "@/lib/concierge/privilege-copy";
import { Icon } from "./Icon";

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

type Panel = "sendLink" | "rewards" | "invites" | "connect" | "settings";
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
  const [reverse, flip] = useState(false),
    [panel, show] = useState<Panel | null>(initialContact ? "connect" : null),
    [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const t = copy(lang),
    priv = privilegeCopy[lang],
    post = inviteCopy[lang];
  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);
  const share =
    "https://t.me/share/url?" +
    new URLSearchParams({ url: data.link, text: post.endorse });
  const actions = [
    ["share", t.sendLink, () => show("sendLink")],
    ["gift", t.rewards, () => show("rewards")],
    ["qr", t.qr, () => flip(!reverse)],
    ["phone", t.connect, () => show("connect")],
  ] as const;
  const rows = [
    ["requests", t.history, history],
    ["people", t.invites, () => show("invites")],
    ["heart", t.saved, saved],
    ["settings", t.settings, () => show("settings")],
  ] as const;
  const link = (
    <div className="kp-link">
      <input
        aria-label={post.copy}
        readOnly
        value={data.link}
        onFocus={(e) => e.target.select()}
      />
      <button
        aria-label={copied ? t.copied : post.copy}
        onClick={async (e) => {
          const input = e.currentTarget
            .previousElementSibling as HTMLInputElement;
          try {
            await navigator.clipboard.writeText(data.link);
            setCopied(true);
          } catch {
            input.focus();
            input.select();
          }
        }}
      >
        <Icon name={copied ? "check" : "copy"} />
      </button>
    </div>
  );
  return (
    <>
      <div className="kp-card">
        {!reverse ? (
          <button
            key="front"
            className="kp-front"
            aria-label={t.qr + " · " + name}
            onClick={() => flip(true)}
          >
            <span className="kp-top">
              <Image
                width={57}
                height={27}
                unoptimized
                src="/assets/intro-curtain-mark-transparent.webp"
                alt="Kashmir Decor"
              />
              KASHMIR PRIVILEGE
            </span>
            <span className="kp-bottom">
              <span>
                <strong>{name}</strong>
                <code>{data.id}</code>
              </span>
              <Icon name="qr" />
            </span>
          </button>
        ) : (
          <section key="reverse" className="kp-back">
            <svg
              className="kp-qr"
              role="img"
              aria-label={t.qr}
              viewBox={"0 0 " + data.qr.size + " " + data.qr.size}
              shapeRendering="crispEdges"
            >
              <path d={data.qr.path} />
            </svg>
            <div>
              <button
                className="kp-return"
                onClick={() => flip(false)}
                aria-label={t.front}
              >
                <Icon name="card" />
                Kashmir Pass
              </button>
              <code>{data.id}</code>
              {link}
              <a className="kp-send" href={share}>
                <Icon name="share" />
                {t.sendLink}
              </a>
            </div>
          </section>
        )}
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
          setCopied(false);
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
        {panel && <h2 id="kp-name">{t[panel]}</h2>}
        {panel === "connect" && contact}
        {panel === "settings" && (
          <>
            <small>{t.language}</small>
            {languages}
          </>
        )}
        {panel === "sendLink" && (
          <>
            <p>{priv.intro}</p>
            {link}
            <a className="kc-action" href={share}>
              {t.telegram}
              <Icon name="share" />
            </a>
            <a
              className="kc-secondary"
              href={"/concierge?poster=1&lang=" + lang}
            >
              {post.create}
              <Icon name="photo" />
            </a>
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
