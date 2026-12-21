import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import type { PassData } from "@/lib/concierge/pass";
import { copy, type Lang } from "@/lib/concierge/copy";
import { inviteCopy } from "@/lib/invite/copy";
import { privilegeCopy } from "@/lib/concierge/privilege-copy";
import { Icon } from "./Icon";

import { mark, selectionFeedback } from "./Appearance";
import dynamic from "next/dynamic";
import { CopyLink } from "./CopyLink";

const Poster = dynamic(() => import("./Poster"), {
  loading: () => <div className="kc-skeleton" aria-busy />,
});
type Common = { lang: Lang; call: (op: string) => Promise<unknown> };
export function Resource<T>({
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

type Panel = "qr" | "poster" | "sendLink" | "rewards" | "invites" | "connect";
type ProfileProps = Common & {
  name: string;
  history: () => void;
  saved: () => void;
  contact: ReactNode;
  openSettings: () => void;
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
  openSettings,
  initialContact,
}: ProfileProps & { data: PassData }) {
  const [flipped, flip] = useState(false);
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
  const qrCode = (
    <svg
      className="kp-qr"
      role="img"
      aria-label={t.qr}
      viewBox={"0 0 " + data.qr.size + " " + data.qr.size}
      shapeRendering="crispEdges"
    >
      <path d={data.qr.path} />
    </svg>
  );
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
    ["settings", t.settings, openSettings],
  ] as const;
  return (
    <>
      <div className="kp-card">
        <button
          className="kp-front"
          aria-label={t.qr + " · " + name + " · " + data.id}
          aria-pressed={flipped}
          onClick={() => {
            flip(!flipped);
            selectionFeedback();
          }}
        >
          <span className="kp-rotor">
            <span className="kp-face" aria-hidden={flipped}>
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
            </span>
            <span className="kp-face kp-back" aria-hidden={!flipped}>
              {qrCode}
            </span>
          </span>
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
            {qrCode}
            <a className="kc-action kp-send" href={share}>
              <Icon name="share" />
              {t.telegram}
            </a>
            <CopyLink link={data.link} lang={lang} />
          </>
        )}
        {panel === "poster" && (
          <Poster locale={lang} initialName={name} personalLink={data.link} />
        )}
        {panel === "connect" && contact}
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
