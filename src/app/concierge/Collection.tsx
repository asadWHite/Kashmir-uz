import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { copy, type Lang } from "@/lib/concierge/copy";
import {
  keyOf,
  type Filter,
  type Model,
  type Scene,
} from "@/lib/concierge/catalog";
import { Icon } from "./Icon";
import { Resource } from "./Panels";
import { selectionFeedback } from "./Appearance";
import MediaImage from "../components/MediaImage";
import Gallery from "./Gallery";
import "./collection.css";

type Text = ReturnType<typeof copy>;
type Props = {
  lang: Lang;
  call: (op: string, f?: FormData) => Promise<unknown>;
  filter: Filter;
  change: (f: Filter) => void;
  storage: string;
  consult: (model: Model, second?: Model) => void;
};
const facets = ["room", "style", "color", "category"] as const;
type Facet = (typeof facets)[number];
type Query = Partial<Record<Facet, string[]>> & { text?: string };
function tags(m: Model, k: Facet) {
  if (!m[k] && (k === "style" || k === "room")) return m.mentions?.[k] ?? [];
  return (m[k] || "")
    .split(/[,;/\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
}
function matches(m: Model, q: Query) {
  return (
    facets.every(
      (k) => !q[k]?.length || tags(m, k).some((x) => q[k]?.includes(x)),
    ) &&
    (!q.text?.trim() ||
      [m.name, m.material, m.category, m.color, m.style, m.room, m.description]
        .join(" ")
        .toLocaleLowerCase()
        .includes(q.text.trim().toLocaleLowerCase()))
  );
}
function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function Collection(props: Props) {
  return (
    <Resource<Model[]> lang={props.lang} call={props.call} op="collection">
      {(items) => <Browser {...props} items={items} />}
    </Resource>
  );
}

function Browser({
  lang,
  call,
  filter,
  change,
  storage,
  consult,
  items,
}: Props & { items: Model[] }) {
  const t = copy(lang),
    recentKey = storage + ":recent";
  const [saved, setSaved] = useState(() => read(storage)),
    [recent, record] = useState(() => read(recentKey)),
    [failed, fail] = useState(false),
    [filters, showFilters] = useState(false),
    [query, apply] = useState<Query>({}),
    [view, show] = useState<Model>(),
    [choosing, choose] = useState(false),
    [first, select] = useState<Model>(),
    [pair, compare] = useState<[Model, Model]>();
  const [origin, from] = useState<HTMLElement | null>(null);
  const [albums] = useState(() => new Map<number, string[]>());
  const lookup = new Map(items.map((m) => [keyOf(m), m]));
  const history = recent.flatMap((k) => lookup.get(k) ?? []);
  const source =
    filter === "recent"
      ? history
      : items.filter((m) =>
          filter === "saved" ? saved.includes(keyOf(m)) : m.kind === filter,
        );
  const list = source.filter((m) => matches(m, query));
  const active = facets.reduce(
    (n, k) => n + (query[k]?.length || 0),
    query.text?.trim() ? 1 : 0,
  );
  function save(m: Model) {
    const key = keyOf(m),
      next = saved.includes(key)
        ? saved.filter((k) => k !== key)
        : [...saved, key];
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      setSaved(next);
      fail(false);
      selectionFeedback();
    } catch {
      fail(true);
    }
  }
  function heart(m: Model) {
    const fav = saved.includes(keyOf(m));
    return (
      <button
        className="kc-save"
        aria-label={(fav ? t.remove : t.save) + " · " + m.name}
        aria-pressed={fav}
        onClick={() => save(m)}
      >
        <Icon name="heart" />
      </button>
    );
  }
  function reset() {
    choose(false);
    select(undefined);
    compare(undefined);
  }
  function add(m: Model) {
    selectionFeedback();
    show(undefined);
    if (first === m) {
      select(undefined);
      return;
    }
    choose(true);
    if (first) compare([first, m]);
    else select(m);
  }
  function inspect(m: Model, el?: HTMLElement) {
    if (choosing) {
      add(m);
      return;
    }
    from(el ?? null);
    show(m);
    const k = keyOf(m),
      next = [k, ...recent.filter((x) => x !== k)].slice(0, 12);
    record(next);
    try {
      localStorage.setItem(recentKey, JSON.stringify(next));
    } catch {
      /* Keep history in memory. */
    }
  }
  function top() {
    document.querySelector(".kc-screen")?.scrollTo(0, 0);
  }
  function tab(f: Filter) {
    change(f);
    apply({});
    top();
    selectionFeedback();
  }
  return (
    <div className="catalog">
      <div className="ca-head">
        <h1>{filter === "recent" ? t.recent : t.nav[1]}</h1>
        {history.length > 0 && (
          <button
            className="ca-round"
            aria-label={t.recent}
            aria-pressed={filter === "recent"}
            onClick={() => tab(filter === "recent" ? "curtains" : "recent")}
          >
            <Icon name="clock" />
          </button>
        )}
        {items.length > 1 && (
          <button
            className="ca-round"
            aria-label={t.compare}
            aria-pressed={choosing}
            onClick={() => (choosing ? reset() : choose(true))}
          >
            <Icon name="compare" />
          </button>
        )}
        {filter !== "rooms" && (
          <button
            className="ca-round"
            aria-label={t.filter}
            aria-pressed={!!active}
            onClick={() => showFilters(true)}
          >
            <Icon name="settings" />
            {active > 0 && <b>{active}</b>}
          </button>
        )}
      </div>
      <div className="ca-stick">
        <div className="kc-tabs">
          {(["curtains", "blinds", "rooms", "saved"] as const).map((k) => (
            <button
              key={k}
              aria-pressed={filter === k}
              aria-label={t[k]}
              onClick={() => tab(k)}
            >
              {k === "saved" ? <Icon name="heart" /> : t[k]}
            </button>
          ))}
        </div>
        {choosing && (
          <div className="ca-choose">
            {first && (
              <div>
                <MediaImage src={first.image} sizes="40px" alt={first.name} />
              </div>
            )}
            <span>{first ? t.chooseOne : t.chooseTwo}</span>
            <button className="ca-round" aria-label={t.close} onClick={reset}>
              <Icon name="close" />
            </button>
          </div>
        )}
      </div>
      {failed && <p role="alert">{t.saveError}</p>}
      {filter === "rooms" ? (
        <Resource<Scene[]> lang={lang} call={call} op="interiors">
          {(rooms) => <Scenes {...{ t, rooms, lookup, inspect, items }} />}
        </Resource>
      ) : list.length ? (
        <div className="kc-grid" key={filter}>
          {list.map((m) => (
            <article key={keyOf(m)}>
              <button
                className="ca-model"
                aria-label={(choosing ? t.compare : t.view) + " · " + m.name}
                aria-pressed={choosing ? first === m : undefined}
                onClick={(e) => inspect(m, e.currentTarget)}
              >
                <div className="kc-shot">
                  <MediaImage
                    src={m.image}
                    alt={m.name}
                    recordId={m.id}
                    recordType={m.kind === "blinds" ? "blind" : "curtain"}
                    sizes="(max-width:540px) 47vw,250px"
                  />
                </div>
                <h2>{m.name}</h2>
                {choosing && (
                  <span className="kc-save">
                    {first === m ? <Icon name="check" /> : <Icon name="plus" />}
                  </span>
                )}
              </button>
              {!choosing && heart(m)}
            </article>
          ))}
        </div>
      ) : (
        <div className="kc-empty">
          <Icon name={filter === "saved" ? "heart" : "collection"} />
          <p>
            {active ? t.noMatch : filter === "saved" ? t.emptySaved : t.none}
          </p>
          {active ? (
            <button onClick={() => apply({})}>{t.clearFilters}</button>
          ) : (
            filter === "saved" && (
              <button onClick={() => tab("curtains")}>{t.all}</button>
            )
          )}
        </div>
      )}
      {filters && (
        <Filters
          {...{ t, source, query }}
          onApply={(q) => {
            apply(q);
            top();
            showFilters(false);
          }}
          close={() => showFilters(false)}
        />
      )}
      {view && (
        <Detail
          key={keyOf(view)}
          {...{ t, items, call, inspect, consult, heart, add, albums }}
          origin={origin}
          m={view}
          close={() => show(undefined)}
          failed={failed}
        />
      )}
      {pair && (
        <Comparison
          {...{ pair, t, consult }}
          close={() => compare(undefined)}
        />
      )}
    </div>
  );
}

function Filters({
  t,
  source,
  query,
  onApply,
  close,
}: {
  t: Text;
  source: Model[];
  query: Query;
  onApply: (q: Query) => void;
  close: () => void;
}) {
  const [q, set] = useState(query);
  const count = source.filter((m) => matches(m, q)).length;
  return (
    <Sheet label={t.filter} close={close} variant="ca-filters">
      <div className="ca-bar">
        <h2>{t.filter}</h2>
        <button onClick={() => set({})}>{t.clearFilters}</button>
        <Close {...{ t, close }} />
      </div>
      <div className="ca-scroll">
        <input
          type="search"
          aria-label={t.searchModels}
          placeholder={t.searchModels}
          value={q.text || ""}
          onChange={(e) => set({ ...q, text: e.target.value })}
        />
        {facets.map((k) => {
          const values = [...new Set(source.flatMap((m) => tags(m, k)))],
            checked = q[k] || [];
          return (
            values.length > 0 && (
              <section key={k}>
                <small>{t[k]}</small>
                <div className="ca-chips">
                  {values.map((x) => (
                    <button
                      key={x}
                      aria-pressed={checked.includes(x)}
                      onClick={() =>
                        set({
                          ...q,
                          [k]: checked.includes(x)
                            ? checked.filter((v) => v !== x)
                            : [...checked, x],
                        })
                      }
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </section>
            )
          );
        })}
      </div>
      <div className="ca-cta">
        <button
          className="kc-action"
          disabled={!count}
          onClick={() => onApply(q)}
        >
          {count ? t.results + " · " + count : t.noMatch}
        </button>
      </div>
    </Sheet>
  );
}

function Scenes({
  t,
  rooms,
  lookup,
  inspect,
  items,
}: {
  t: Text;
  rooms: Scene[];
  lookup: Map<string, Model>;
  inspect: (m: Model, el?: HTMLElement) => void;
  items: Model[];
}) {
  const tagged = rooms.map((r) => ({
    ...r,
    pins: r.pins.filter((p) => lookup.has(p.key)),
  }));
  // A catalogue photo always links to its own product. Portfolio shots only use staff-confirmed matches.
  const examples = items.map((m) => ({
    id: keyOf(m),
    title: m.name,
    image: m.image,
    pins: [{ key: keyOf(m), x: m.kind === "blinds" ? 50 : 26, y: 46 }],
  }));
  function frame(r: Scene | (typeof examples)[number]) {
    return (
      <figure key={r.id}>
        <div className="ca-scene">
          {/* Preserve intrinsic geometry for the pin coordinates. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            loading="lazy"
            decoding="async"
            alt={r.title}
            src={
              r.image.startsWith("/api/media/")
                ? r.image + (r.image.includes("?") ? "&" : "?") + "w=1080&q=80"
                : r.image
            }
          />
          {r.pins.map(({ key, x, y }, i) => {
            const m = lookup.get(key)!;
            return (
              <button
                key={i}
                style={{ left: x + "%", top: y + "%" }}
                aria-label={t.view + " · " + m.name}
                onClick={(e) => inspect(m, e.currentTarget.parentElement!)}
              >
                <Icon name="plus" />
              </button>
            );
          })}
        </div>
        <figcaption>{r.title}</figcaption>
      </figure>
    );
  }
  const linked = tagged.filter((r) => r.pins.length),
    plain = tagged.filter((r) => !r.pins.length);
  return (
    <div className="ca-scenes">
      {linked.map(frame)}
      {examples.length > 0 && (
        <>
          <small>{t.installed}</small>
          {examples.map(frame)}
        </>
      )}
      {plain.length > 0 && (
        <>
          <small>{t.rooms}</small>
          {plain.map(frame)}
        </>
      )}
      {!rooms.length && !items.length && <p>{t.none}</p>}
    </div>
  );
}

function Sheet({
  label,
  variant,
  children,
  close,
  open,
}: {
  label: string;
  variant: string;
  children: ReactNode;
  close: () => void;
  open?: (el: HTMLDialogElement) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    open?.(d);
    return () => d.close();
    // A sheet has one entrance per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <dialog
      ref={ref}
      className={"ca-sheet " + variant}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (
          e.target === e.currentTarget &&
          e.clientY < e.currentTarget.getBoundingClientRect().top
        )
          close();
      }}
    >
      {children}
    </dialog>
  );
}
function Close({ t, close }: { t: Text; close: () => void }) {
  return (
    <button className="ca-round" aria-label={t.close} onClick={close}>
      <Icon name="close" />
    </button>
  );
}
const specs = ["category", "room", "style", "color", "material"] as const;
function describe(t: Text, k: (typeof specs)[number]) {
  return k === "material" ? t.fabric : t[k];
}
function Comparison({
  pair,
  t,
  consult,
  close,
}: {
  pair: [Model, Model];
  t: Text;
  consult: Props["consult"];
  close: () => void;
}) {
  return (
    <Sheet label={t.compare} variant="ca-comparison" close={close}>
      <div className="ca-bar">
        <h2>{t.compare}</h2>
        <Close {...{ t, close }} />
      </div>
      <div className="ca-scroll">
        <div className="ca-duo">
          {pair.map((m) => (
            <div key={keyOf(m)}>
              <div className="kc-shot">
                <MediaImage src={m.image} alt={m.name} sizes="46vw" />
              </div>
              <strong>{m.name}</strong>
            </div>
          ))}
        </div>
        {specs.map(
          (k) =>
            pair.some((m) => m[k]) && (
              <section key={k}>
                <small>{describe(t, k)}</small>
                <div className="ca-duo">
                  {pair.map((m) => (
                    <span key={keyOf(m)}>{m[k] || "—"}</span>
                  ))}
                </div>
              </section>
            ),
        )}
        <section className="ca-duo">
          {pair.map((m) => (
            <p key={keyOf(m)}>{m.description}</p>
          ))}
        </section>
      </div>
      <div className="ca-cta">
        <button className="kc-action" onClick={() => consult(...pair)}>
          {t.both}
          <Icon name="arrow" />
        </button>
      </div>
    </Sheet>
  );
}

function motion() {
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function Detail({
  t,
  items,
  m,
  origin,
  albums,
  call,
  inspect,
  consult,
  close,
  heart,
  add,
  failed,
}: {
  t: Text;
  items: Model[];
  m: Model;
  origin: HTMLElement | null;
  albums: Map<number, string[]>;
  call: Props["call"];
  inspect: (m: Model) => void;
  consult: Props["consult"];
  close: () => void;
  heart: (m: Model) => ReactNode;
  add: (m: Model) => void;
  failed: boolean;
}) {
  const [extra, set] = useState(() => m.gallery ?? albums.get(m.id) ?? []),
    [error, fail] = useState(false),
    [retry, again] = useState(0);
  const [full, expand] = useState(false);
  const panel = useRef<HTMLDialogElement | null>(null),
    closing = useRef(false);
  useEffect(() => {
    if (m.kind !== "curtains" || m.gallery || albums.has(m.id)) return;
    let alive = true;
    const f = new FormData();
    f.set("id", String(m.id));
    call("gallery", f)
      .then((data) => {
        if (Array.isArray(data)) {
          albums.set(m.id, data);
          if (alive) set(data);
        }
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
    };
  }, [m, call, retry, albums]);
  function animate(d: HTMLDialogElement, reverse = false) {
    const hero = d.querySelector<HTMLElement>(".ca-hero");
    const start = origin?.querySelector(".kc-shot") ?? origin;
    if (!hero || !start?.isConnected || !motion() || !hero.animate) return;
    const a = start.getBoundingClientRect(),
      b = hero.getBoundingClientRect();
    if (
      !a.width ||
      !b.width ||
      a.bottom < 0 ||
      a.top > innerHeight ||
      b.top < -10
    )
      return;
    const path = [
      {
        transform:
          "translate(" +
          (a.left - b.left) +
          "px," +
          (a.top - b.top) +
          "px) scale(" +
          a.width / b.width +
          "," +
          a.height / b.height +
          ")",
        borderRadius: "20px",
      },
      { transform: "none", borderRadius: "0px" },
    ];
    return hero.animate(reverse ? path.reverse() : path, {
      duration: reverse ? 280 : 420,
      easing: "cubic-bezier(.22,.78,.21,1)",
      fill: "backwards",
    });
  }
  function dismiss() {
    if (full) {
      expand(false);
      return;
    }
    if (closing.current) return;
    closing.current = true;
    const d = panel.current!;
    const a = animate(d, true);
    if (!a) return close();
    d.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 280,
      fill: "forwards",
    });
    a.finished.then(close, close);
  }
  const score = (other: Model) =>
    facets.filter((k) => tags(m, k).some((v) => tags(other, k).includes(v)))
      .length;
  const related = items
    .filter((o) => o.kind === m.kind && o !== m)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
  return (
    <Sheet
      label={m.name}
      variant={"ca-detail" + (full ? " ca-full" : "")}
      close={dismiss}
      open={(d) => {
        panel.current = d;
        animate(d);
      }}
    >
      <div className="ca-float">
        <Close t={t} close={dismiss} />
        {!full && heart(m)}
      </div>
      <div className="ca-scroll">
        <Gallery
          {...{ t, full, expand }}
          name={m.name}
          images={[...new Set([m.image, ...extra])]}
          dismiss={dismiss}
        />
        {!full && (
          <div className="ca-info">
            {error && (
              <button
                onClick={() => {
                  fail(false);
                  again(retry + 1);
                }}
              >
                {t.photoError} · {t.retry}
              </button>
            )}
            {failed && <p role="alert">{t.saveError}</p>}
            {m.category && <small>{m.category}</small>}
            <h2>{m.name}</h2>
            {m.description && <p>{m.description}</p>}
            {specs.slice(1).map(
              (k) =>
                m[k] && (
                  <div className="ca-prop" key={k}>
                    <small>{describe(t, k)}</small>
                    <span>{m[k]}</span>
                  </div>
                ),
            )}
            {related.length > 0 && (
              <section>
                <h3>{t.related}</h3>
                <div className="ca-rail">
                  {related.map((item) => (
                    <button key={keyOf(item)} onClick={() => inspect(item)}>
                      <div className="kc-shot">
                        <MediaImage src={item.image} alt="" sizes="146px" />
                      </div>
                      <span>{item.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      {!full && (
        <div className="ca-cta">
          {items.length > 1 && (
            <button
              className="ca-round"
              aria-label={t.compare}
              onClick={() => add(m)}
            >
              <Icon name="compare" />
            </button>
          )}
          <button className="kc-action kc-model-cta" onClick={() => consult(m)}>
            {t.price}
            <Icon name="arrow" />
          </button>
        </div>
      )}
    </Sheet>
  );
}
