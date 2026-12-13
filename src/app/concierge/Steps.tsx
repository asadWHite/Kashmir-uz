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
  function advance() {
    if (!v.name.trim()) return fail(t.name);
    if (!validPhone(phoneValue)) return fail(t.invalid);
    if (service === 1) {
      if (mode === "manual" ? !v.address?.trim() : !point)
        return fail(t.address);
      if (!v.home || !v.house?.trim() || (v.home === "flat" && !v.unit?.trim()))
        return fail(missing);
      if (!v.day || v.day < today) return fail(t.day);
      if (!v.time?.trim() || (v.time === t.custom && !v.custom?.trim()))
        return fail(t.time);
    }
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
      body.set("time", v.time === t.custom ? v.custom.trim() : v.time);
    }
    if (service === 3 && v.size) body.set("size", v.size.trim());
    if (v.notes) body.set("notes", v.notes.trim());
    files.forEach((f) => body.append("photos", f));
    send(body);
  }
  return (
    <form
      className="kc-flow"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && !waiting) advance();
      }}
    >
      <h2 id="kc-service">{t.newRequest}</h2>
      {selected && (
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
          <div>
            <small>{t.chosen}</small>
            {selected.name}
          </div>
        </div>
      )}
      <fieldset disabled={busy}>
        <label>
          {t.service}
          <select
            name="service"
            value={service}
            onChange={(e) => {
              generation.current++;
              wait(false);
              fail("");
              changeService(Number(e.target.value));
            }}
          >
            {t.services.map((service, i) => (
              <option key={service} value={i}>
                {service}
              </option>
            ))}
          </select>
        </label>
        {service === 4 && salon}
        {field("name", t.name)}
        {field("phone", t.phone, "+998 90 123 45 67", "tel")}
        {service === 1 && (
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
              {field("house", labels.house)}
              {v.home === "flat" && field("unit", labels.unit)}
            </div>
            <div className="kf-pair">
              {field("day", t.day, t.day, "date")}
              <label>
                {t.time}
                <select
                  name="time"
                  value={v.time || ""}
                  onChange={(e) => setField("time", e.target.value)}
                >
                  <option value="">—</option>
                  {[
                    "09:00 – 12:00",
                    "12:00 – 15:00",
                    "15:00 – 18:00",
                    t.custom,
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            {v.time === t.custom && field("custom", t.time)}
            <p>{t.wait}</p>
          </>
        )}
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
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <button className="kc-action" disabled={busy || waiting} type="submit">
        {busy ? t.submitting : t.send}
        <Icon name="arrow" />
      </button>
    </form>
  );
}
