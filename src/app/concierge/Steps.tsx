import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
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
  lang,
  service,
  name,
  phone,
  busy,
  send,
  salon,
}: {
  lang: Lang;
  selected?: { name: string; image?: string };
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
  const [needsName] = useState(!name.trim());
  const [index, go] = useState(() =>
      service === 1 && name.trim() && validPhone(phone) ? 1 : 0,
    ),
    [mode, choose] = useState(""),
    [point, pin] = useState<Point>(),
    [files, attach] = useState<File[]>([]),
    [error, fail] = useState(""),
    [waiting, wait] = useState(false);
  const [editing, edit] = useState(false);
  const generation = useRef(0);
  const villa = tr("Hovli|Частный дом|House"),
    flat = tr("Ko‘p qavatli uy|Многоквартирный дом|Apartment building");
  const keys = [
    ...(needsName ? ["name"] : []),
    "phone",
    ...(service === 1
      ? [
          "address",
          "home",
          "house",
          ...(v.home === "flat" ? ["unit"] : []),
          "day",
          "time",
          "review",
        ]
      : []),
  ];
  const k = keys[index],
    finalStep = index === keys.length - 1;
  const titles: Record<string, string> = {
    name: tr("Ismingiz nima?|Как вас зовут?|What’s your name?"),
    phone: tr(
      "Qaysi raqamga qo‘ng‘iroq qilaylik?|По какому номеру вам позвонить?|Which number can we call?",
    ),
    address: tr("Qayerga boraylik?|Куда приехать?|Where should we visit?"),
    home: tr(
      "Qanday uyda yashaysiz?|В каком доме вы живёте?|What type of home is it?",
    ),
    house: tr("Uy raqamingiz?|Какой номер дома?|What’s the house number?"),
    unit: tr(
      "Xonadon raqamingiz?|Какой номер квартиры?|What’s the apartment number?",
    ),
    day: tr("Qaysi kun qulay?|Какой день удобен?|Which day suits you?"),
    time: tr("Qaysi vaqt qulay?|В какое время приехать?|What time works best?"),
    review: t.review,
  };
  const labels: Record<string, string> = {
    ...Object.fromEntries(
      ["name", "phone", "address", "day", "time", "size", "notes", "photo"].map(
        (key) => [key, t[key as "name"]],
      ),
    ),
    home: tr("Uy turi|Тип дома|Home type"),
    house: tr("Uy|Дом|House"),
    unit: tr("Xonadon|Квартира|Apartment"),
    photos: t.photo,
  };
  const back = tr("Orqaga|Назад|Back"),
    next = tr("Davom etish|Далее|Continue"),
    editLabel = t.back;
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
  function move(i: number) {
    generation.current++;
    wait(false);
    fail("");
    go(i);
    document.querySelector(".kc dialog[open]")?.scrollTo(0, 0);
  }
  function update(value: string) {
    set({ ...v, [k]: value });
    fail("");
  }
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
        choose("");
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
  const values: Record<string, string> = {
    ...v,
    phone: phoneValue,
    address: mode === "manual" ? v.address : coords,
    home: v.home === "flat" ? flat : villa,
    photos: files.map((f) => f.name).join(", "),
  };
  function advance() {
    if (k === "phone" && (!v.name.trim() || !validPhone(phoneValue)))
      return fail(!v.name.trim() ? missing : t.invalid);
    if (k !== "review" && !values[k]?.trim()) return fail(missing);
    if (k === "day" && v.day < today) return fail(t.day);
    if (finalStep) {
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
        body.set("time", v.time);
      }
      if (service === 3 && v.size) body.set("size", v.size.trim());
      if (v.notes) body.set("notes", v.notes.trim());
      files.forEach((f) => body.append("photos", f));
      send(body);
      return;
    }
    move(editing ? keys.length - 1 : index + 1);
    edit(false);
  }
  const addressMenu = k === "address" && !mode;
  return (
    <form
      className="kc-flow"
      onSubmit={(e) => {
        e.preventDefault();
        if (!waiting && !busy && !addressMenu) advance();
      }}
    >
      <div className="kf-meta">
        {index > 0 && (
          <button
            type="button"
            aria-label={back}
            disabled={busy}
            onClick={() => {
              edit(false);
              move(index - 1);
            }}
          >
            <Icon name="arrow" />
          </button>
        )}
        <small id="kc-service">{t.services[service]}</small>
        {keys.length > 1 && (
          <span>
            {index + 1} / {keys.length}
          </span>
        )}
      </div>
      {keys.length > 1 && (
        <div className="kf-track">
          <div style={{ width: ((index + 1) * 100) / keys.length + "%" }} />
        </div>
      )}
      <section key={k} aria-live="polite">
        <h2 id="kf-title">{titles[k]}</h2>
        {selected && (k === "phone" || k === "review") && (
          <div className="kf-product">
            {selected.image && (
              <Image
                width={48}
                height={54}
                unoptimized
                alt=""
                src={selected.image}
              />
            )}
            <span>
              <small>{t.chosen}</small>
              {selected.name}
            </span>
          </div>
        )}
        {service === 4 && k === "phone" && (
          <details className="kf-extra">
            <summary>
              {t.showroom}
              <Icon name="down" />
            </summary>
            {salon}
          </details>
        )}
        {addressMenu &&
          [
            [gps, "pin"],
            [map, "globe"],
            [manual, "edit"],
          ].map(([title, icon]) => (
            <button
              type="button"
              className="kf-option"
              key={icon}
              onClick={() => {
                fail("");
                if (icon === "pin") locate();
                else choose(icon === "globe" ? "map" : "manual");
              }}
            >
              <Icon
                name={
                  icon === "pin"
                    ? "pin"
                    : icon === "globe"
                      ? "globe"
                      : "requests"
                }
              />
              {title}
              <Icon name="next" />
            </button>
          ))}
        {k === "address" && mode && (
          <>
            {mode === "manual" ? null : waiting ? (
              <p>{gps}…</p>
            ) : (
              <>
                <p>
                  {tr(
                    "Xaritani suring yoki kerakli joyga bosing.|Передвиньте карту или нажмите на нужное место.|Move the map or tap the location.",
                  )}
                </p>
                <MapView
                  point={point}
                  change={pin}
                  label={map}
                  warning={tr(
                    "Xarita yuklanmadi. Manzilni yozishingiz mumkin.|Карта недоступна. Введите адрес.|Map unavailable. You can type your address.",
                  )}
                />
                {coords && <small>{coords}</small>}
              </>
            )}
            <button
              type="button"
              className="kf-link"
              onClick={() => {
                move(index);
                choose("");
                pin(undefined);
              }}
            >
              {tr("Boshqa usul|Другой способ|Change method")}
            </button>
          </>
        )}
        {k === "home" &&
          [villa, flat].map((x, i) => (
            <button
              className="kf-option"
              key={x}
              type="button"
              aria-pressed={v.home === (i ? "flat" : "villa")}
              onClick={() => {
                update(i ? "flat" : "villa");
                move(index + 1);
              }}
            >
              <Icon name={i ? "studio" : "home"} />
              {x}
              <Icon name="next" />
            </button>
          ))}
        {["name", "phone", "house", "unit", "day", "time"].includes(k) ||
        (k === "address" && mode === "manual") ? (
          <input
            name={k}
            aria-labelledby="kf-title"
            autoComplete={k === "name" ? "name" : k === "phone" ? "tel" : "off"}
            maxLength={k === "address" ? 350 : 80}
            type={k === "day" ? "date" : k === "phone" ? "tel" : "text"}
            min={k === "day" ? today : undefined}
            value={v[k] || ""}
            placeholder={
              k === "phone"
                ? "+998 90 123 45 67"
                : k === "time"
                  ? "10:00 – 13:00"
                  : k === "address"
                    ? tr(
                        "Shahar, tuman, ko‘cha|Город, район, улица|City, district, street",
                      )
                    : labels[k]
            }
            onChange={(e) => update(e.target.value)}
          />
        ) : null}
        {k === "phone" && (
          <details className="kf-identity">
            <summary>
              <span>
                <Icon name="person" />
                {v.name || t.name}
              </span>
              <span>{editLabel}</span>
            </summary>
            <label>
              {t.name}
              <input
                name="contactName"
                autoComplete="name"
                maxLength={80}
                value={v.name}
                onChange={(e) => {
                  set({ ...v, name: e.target.value });
                  fail("");
                }}
              />
            </label>
          </details>
        )}
        {k === "day" && (
          <div className="kf-times">
            {[tr("Bugun|Сегодня|Today"), tr("Ertaga|Завтра|Tomorrow")].map(
              (label, offset) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    update(dateFormat.format(Date.now() + offset * 86400000));
                    move(editing ? keys.length - 1 : index + 1);
                    edit(false);
                  }}
                >
                  {label}
                </button>
              ),
            )}
          </div>
        )}
        {k === "time" && (
          <div className="kf-times">
            {["09:00 – 12:00", "12:00 – 15:00", "15:00 – 18:00"].map((x) => (
              <button
                key={x}
                type="button"
                aria-pressed={v.time === x}
                onClick={() => {
                  update(x);
                  move(keys.length - 1);
                  edit(false);
                }}
              >
                {x}
              </button>
            ))}
          </div>
        )}
        {(k === "time" ||
          k === "day" ||
          (finalStep && [1, 4].includes(service))) && <p>{t.wait}</p>}
        {finalStep && (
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
        )}
        {k === "review" &&
          keys.slice(0, -1).map((key, i) => (
            <button
              type="button"
              disabled={busy}
              className="kf-review"
              key={key}
              onClick={() => {
                edit(key !== "home");
                move(i);
              }}
            >
              <span>
                <small>{labels[key]}</small>
                {key === "phone"
                  ? [v.name, phoneValue].join(" · ")
                  : values[key] || "—"}
              </span>
              <Icon name="next" />
            </button>
          ))}
      </section>
      {error && <p role="alert">{error}</p>}
      {!addressMenu && k !== "home" && (
        <button
          className="kc-action"
          disabled={
            busy || waiting || (k === "address" && mode !== "manual" && !point)
          }
          type="submit"
        >
          {busy
            ? "…"
            : finalStep
              ? t.send
              : editing || keys[index + 1] === "review"
                ? t.review
                : next}
          <Icon name="arrow" />
        </button>
      )}
    </form>
  );
}
