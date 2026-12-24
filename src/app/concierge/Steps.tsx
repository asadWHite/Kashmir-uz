import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import { selectionFeedback } from "./Appearance";
import dynamic from "next/dynamic";
import { copy, languages, type Lang } from "@/lib/concierge/copy";
import type { Point } from "./LocationMap";
import { Icon } from "./Icon";
const MapView = dynamic(() => import("./LocationMap"), { ssr: false });
const normalizedPhone = (value: string) =>
  value
    .replace(/[ ()-]/g, "")
    .replace(/^(\d{9})$/, "+998$1")
    .replace(/^(998\d{9})$/, "+$1");
const validPhone = (value: string) =>
  /^\+[1-9]\d{7,14}$/.test(normalizedPhone(value));

export function Steps({
  selected,
  second,
  changeService,
  lang,
  service,
  name,
  phone,
  busy,
  send,
  salon,
}: {
  lang: Lang;
  changeService: (i: number) => void;
  selected?: { name: string; image?: string };
  second?: { name: string; image?: string };
  service: number;
  name: string;
  phone: string;
  busy: boolean;
  send: (body: FormData) => void;
  salon: ReactNode;
}) {
  const t = copy(lang),
    tr = (str: string) => str.split("|")[languages.indexOf(lang)];
  const [v, set] = useState<Record<string, string>>({
    name: name.trim().slice(0, 80),
    phone,
  });
  const [mode, choose] = useState("manual"),
    [point, pin] = useState<Point>(),
    [files, attach] = useState<File[]>([]),
    [error, fail] = useState(""),
    [waiting, wait] = useState(false);
  const generation = useRef(0);
  const [picker, setPicker] = useState(false);
  const pickerId = useId();
  const pickerButton = useRef<HTMLButtonElement>(null);
  const serviceIcons = ["advice", "window", "swatches", "estimate", "studio"] as const;
  const villa = tr("Hovli|Частный дом|House"),
    flat = tr("Ko‘p qavatli uy|Многоквартирный дом|Apartment building");
  const labels = {
    home: tr("Uy turi|Тип дома|Home type"),
    house: tr("Uy|Дом|House"),
    unit: tr("Xonadon|Квартира|Apartment"),
  };
  const gps = tr("Hozirgi joylashuvim|Моё местоположение|My current location"),
    map = tr("Xaritadan tanlash|Выбрать на карте|Choose on map"),
    manual = tr("Manzilni yozish|Ввести адрес|Enter address");
  const warning = tr(
    "Joylashuvni aniqlab bo‘lmadi. Xaritadan tanlang yoki manzilni yozing.|Не удалось определить местоположение. Выберите точку или введите адрес.|Location unavailable. Pick a point or type your address.",
  );
  const missing = tr("Javobni kiriting|Укажите ответ|Please enter a value");
  const coords = point?.map((n) => n.toFixed(6)).join(",") || "";
  const dateFormat = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Tashkent",
  });
  const today = dateFormat.format();
  function locate() {
    const n = ++generation.current;
    wait(true);
    fail("");
    choose("gps");
    pin(undefined);
    const reject = () => {
      if (n === generation.current) {
        wait(false);
        fail(warning);
        choose("manual");
      }
    };
    if (!navigator.geolocation) return reject();
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (n === generation.current) {
          wait(false);
          pin([c.latitude, c.longitude]);
        }
      },
      reject,
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }
  const phoneValue = normalizedPhone(v.phone || "");
  const values = {
    photos: files.map((f) => f.name).join(", "),
    home: v.home === "flat" ? flat : villa,
  };
  function setField(key: string, value: string) {
    set({ ...v, [key]: value });
    fail("");
  }
  function field(
    key: string,
    label: string,
    placeholder = label,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          type={type}
          autoComplete={
            key === "phone" ? "tel" : key === "name" ? "name" : "off"
          }
          name={key}
          maxLength={key === "address" ? 350 : 80}
          min={type === "date" ? today : undefined}
          value={v[key] || ""}
          placeholder={placeholder}
          onChange={(e) => setField(key, e.target.value)}
        />
      </label>
    );
  }
  const questions = {
    name: tr(
      "Sizga qanday murojaat qilaylik?|Как к вам обращаться?|What’s your name?",
    ),
    phone: tr(
      "Qaysi raqamga qo‘ng‘iroq qilaylik?|По какому номеру вам позвонить?|What number can we call?",
    ),
    address: tr("Qayerga boraylik?|Куда приехать?|Where should we visit?"),
    home: tr("Qaysi uyga boramiz?|В какой дом приехать?|Which home is yours?"),
    visit: tr("Qachon kelaylik?|Когда вам удобно?|When should we visit?"),
    review: tr("Hammasi to‘g‘rimi?|Всё верно?|Does this look right?"),
  };
  type Step = keyof typeof questions;
  const first = (id: number): Step =>
    !name.trim()
      ? "name"
      : !validPhone(phone)
        ? "phone"
        : id === 1
          ? "address"
          : "review";
  const [step, go] = useState<Step>(() => first(service));
  const [editing, edit] = useState(false);
  const [reverse, backwards] = useState(false);
  const stages: Step[] = [
    "name",
    "phone",
    ...(service === 1 ? (["address", "home", "visit"] as const) : []),
    "review",
  ];
  const pos = stages.indexOf(step);
  const start = Math.min(pos, stages.indexOf(first(service)));
  const count = stages.length - start;
  const dialog = useRef<HTMLFormElement>(null);
  const isReview = step === "review";
  function move(next: Step, fromReview = false) {
    edit(fromReview);
    generation.current++;
    if (waiting) choose("manual");
    wait(false);
    fail("");
    backwards(stages.indexOf(next) < pos);
    go(next);
    dialog.current?.closest("dialog")?.scrollTo(0, 0);
  }
  const house = [
    values.home,
    labels.house + " " + v.house,
    v.home === "flat" ? labels.unit + " " + v.unit : "",
  ]
    .filter(Boolean)
    .join(", ");
  const time = v.time === t.custom ? v.custom : v.time;
  const summary = {
    name: [t.name, v.name],
    phone: [t.phone, phoneValue],
    address: [t.address, mode === "manual" ? v.address : coords],
    home: [labels.home, house],
    visit: [t.day, [v.day?.split("-").reverse().join("."), time].join(" · ")],
    review: [],
  };
  function advance() {
    if (step === "name" && !v.name.trim()) return fail(t.name);
    if (step === "phone" && !validPhone(phoneValue)) return fail(t.invalid);
    if (step === "address" && (mode === "manual" ? !v.address?.trim() : !point))
      return fail(t.address);
    if (
      step === "home" &&
      (!v.home || !v.house?.trim() || (v.home === "flat" && !v.unit?.trim()))
    )
      return fail(missing);
    if (step === "visit" && (!v.day || v.day < today)) return fail(t.day);
    if (
      step === "visit" &&
      (!v.time || (v.time === t.custom && !v.custom?.trim()))
    )
      return fail(t.time);
    if (!isReview) return move(editing ? "review" : stages[pos + 1]);
    if (!v.name.trim()) return move("name");
    if (!validPhone(phoneValue)) return move("phone");
    if (service === 1 && v.day < today) return move("visit");

    const body = new FormData();
    body.set("name", v.name.trim());
    body.set("phone", phoneValue);
    if (service === 1) {
      const address = [
        mode === "manual" ? v.address.trim() : "",
        values.home,
        labels.house + " " + v.house.trim(),
        v.home === "flat" ? labels.unit + " " + v.unit.trim() : "",
      ]
        .filter(Boolean)
        .join(", ");
      body.set("address", address);
      if (mode !== "manual") body.set("coordinates", coords);
      body.set("day", v.day);
      body.set("time", time.trim());
    }
    if (service === 3 && v.size) body.set("size", v.size.trim());
    if (v.notes) body.set("notes", v.notes.trim());
    files.forEach((f) => body.append("photos", f));
    send(body);
  }
  return (
    <form
      ref={dialog}
      className="kc-flow"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && !waiting) advance();
      }}
    >
      <div className="kf-head" onKeyDown={(e) => {
        if (e.key === "Escape" && picker) { e.preventDefault(); e.stopPropagation(); setPicker(false); pickerButton.current?.focus(); }
      }}>
        <button type="button" ref={pickerButton} className="kf-service" disabled={busy}
          aria-label={t.service + " · " + t.services[service]}
          aria-expanded={picker && !busy} aria-controls={pickerId}
          onClick={() => { setPicker(!picker); selectionFeedback(); }}>
          <Icon name={serviceIcons[service]} />
          <span>{t.services[service]}</span><Icon name="down" />
        </button>
        <input type="hidden" name="service" value={service} />
        <div id={pickerId} className="kf-picker" data-open={picker && !busy} aria-hidden={!picker || busy}>
          <div className="kf-picker-inner">
            <div className="kf-picker-options" role="group" aria-label={t.service}>
              {t.services.map((item,i) => <button key={i} type="button" data-service={i}
                aria-pressed={i === service} disabled={!picker || busy}
                onClick={() => {
                  setPicker(false); selectionFeedback(); pickerButton.current?.focus({preventScroll:true});
                  if (i !== service) { move(first(i)); changeService(i); }
                }}>
                <span className="kf-picker-icon"><Icon name={serviceIcons[i]} /></span>
                <span>{item}</span>
                {i === service && <Icon name="check" />}
              </button>)}
            </div>
          </div>
        </div>
      </div>
      {!editing && count > 1 && (
        <div className="kf-progress" aria-hidden>
          {stages.slice(start).map((item, i) => (
            <span key={item} data-filled={i <= pos - start} />
          ))}
        </div>
      )}
      <fieldset disabled={busy} key={step} data-step={step} data-back={reverse}>
        <h2 id="kc-service" aria-live="polite">
          {questions[step]}
        </h2>
        {[selected, second].map(
          (item, i) =>
            item && (
              <div key={i} className="kf-product">
                {item.image && (
                  <Image
                    width={48}
                    height={54}
                    unoptimized
                    alt=""
                    src={item.image}
                  />
                )}
                <div>
                  <small>{t.chosen}</small>
                  {item.name}
                </div>
              </div>
            ),
        )}
        {step === "name" && field("name", t.name)}
        {step === "phone" &&
          field("phone", t.phone, "+998 90 123 45 67", "tel")}
        {step === "address" && (
          <>
            <div className="kc-tabs">
              {(
                [
                  ["manual", manual],
                  ["map", map],
                  ["gps", gps],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-label={label}
                  aria-pressed={mode === key}
                  onClick={() => {
                    generation.current++;
                    wait(false);
                    pin(undefined);
                    fail("");
                    if (key === "gps") locate();
                    else choose(key);
                  }}
                >
                  {key === "manual" ? (
                    t.address
                  ) : key === "map" ? (
                    map
                  ) : (
                    <Icon name="pin" />
                  )}
                </button>
              ))}
            </div>
            {mode === "manual" ? (
              field(
                "address",
                t.address,
                tr("Shahar, ko‘cha|Город, улица|City, street"),
              )
            ) : waiting ? (
              <p>{gps}…</p>
            ) : (
              <>
                <MapView
                  point={point}
                  change={pin}
                  label={map}
                  warning={tr(
                    "Xarita yuklanmadi. Manzilni yozishingiz mumkin.|Карта недоступна. Введите адрес.|Map unavailable. You can type your address.",
                  )}
                />
                <small>{coords || map}</small>
              </>
            )}
          </>
        )}
        {step === "home" && (
          <>
            <div className="kc-tabs" role="group" aria-label={labels.home}>
              {[villa, flat].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={v.home === (i ? "flat" : "villa")}
                  onClick={() => setField("home", i ? "flat" : "villa")}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="kf-pair">
              {field("house", tr("Uy raqami|Номер дома|House number"), "12A")}
              {v.home === "flat" &&
                field(
                  "unit",
                  tr("Xonadon raqami|Номер квартиры|Apartment number"),
                  "24",
                )}
            </div>
          </>
        )}
        {step === "visit" && (
          <>
            {field("day", t.day, t.day, "date")}
            <div className="kf-slots" role="group" aria-label={t.time}>
              {[
                "09:00 – 12:00",
                "12:00 – 15:00",
                "15:00 – 18:00",
                t.custom,
              ].map((x) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={v.time === x}
                  onClick={() => setField("time", x)}
                >
                  {x}
                </button>
              ))}
            </div>
            {v.time === t.custom && field("custom", t.time)}
            <p>{t.wait}</p>
          </>
        )}
        {isReview && (
          <>
            <div className="kf-review">
              {stages.slice(0, -1).map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => move(item, true)}
                >
                  <span>
                    <small>{summary[item][0]}</small>
                    {summary[item][1]}
                  </span>
                  <Icon name="next" />
                </button>
              ))}
            </div>
            {service === 4 && salon}
            <details className="kf-extra">
              <summary>
                <span>{service === 3 ? t.extra : t.optional}</span>
                <Icon name="plus" />
              </summary>
              {service === 3 && (
                <label>
                  {t.size}
                  <input
                    name="size"
                    maxLength={80}
                    value={v.size || ""}
                    onChange={(e) => set({ ...v, size: e.target.value })}
                  />
                </label>
              )}
              <label>
                {t.notes}
                <textarea
                  name="notes"
                  rows={2}
                  maxLength={800}
                  value={v.notes || ""}
                  onChange={(e) => set({ ...v, notes: e.target.value })}
                  placeholder={t.notes}
                />
              </label>
              <label className="kc-file">
                <Icon name="photo" />
                <span>
                  {values.photos || t.photo}
                  <small>JPEG · PNG · WEBP / 2 × 1.5 MB</small>
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const a = Array.from(e.target.files || []);
                    if (
                      a.length > 2 ||
                      a.some(
                        (f) =>
                          f.size > 1500000 ||
                          !["image/jpeg", "image/png", "image/webp"].includes(
                            f.type,
                          ),
                      )
                    ) {
                      e.target.value = "";
                      attach([]);
                      return fail("JPEG · PNG · WEBP / 2 × 1.5 MB");
                    }
                    fail("");
                    attach(a);
                  }}
                />
              </label>
            </details>
          </>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="kf-actions">
        {!editing && pos > start && (
          <button
            type="button"
            disabled={busy}
            className="kf-back"
            aria-label={tr("Orqaga|Назад|Back")}
            onClick={() => move(stages[pos - 1])}
          >
            <Icon name="arrow" />
          </button>
        )}
        <button className="kc-action" disabled={busy || waiting} type="submit">
          {busy ? t.submitting : isReview ? t.send : t.introNext}
          <Icon name="arrow" />
        </button>
      </div>
    </form>
  );
}
