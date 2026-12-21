"use client";
import { useState, useEffect } from "react";
import { api } from "../_lib/fetch";
import { readPins, pinLimit, type Pin } from "@/lib/concierge/catalog";

type Choice = { key: string; name: string; image: string };
export default function InteriorPins({
  src,
  raw,
  change,
  disabled,
}: {
  src: string;
  raw?: string;
  change: (s: string) => void;
  disabled: boolean;
}) {
  const [models, setModels] = useState<Choice[]>([]),
    [key, pick] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    let active = true;
    api<{ models: Choice[] }>("/api/admin/catalog-models")
      .then((r) => {
        if (active) setModels(r.models);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const pins = readPins(raw),
    selected = models.find((m) => m.key === key);
  function save(next: Pin[]) {
    change(JSON.stringify(next));
  }
  return (
    <fieldset
      disabled={disabled}
      className="mt-6 space-y-3 rounded-xl border border-line p-4"
    >
      <h3 className="font-medium">Модели на фото · Mini App</h3>
      <p className="text-sm text-muted">
        Выберите модель и нажмите на неё на фото. Чтобы переместить метку,
        выберите ту же модель ещё раз.
      </p>
      {error && (
        <p role="alert">
          Не удалось загрузить каталог. Откройте редактор снова.
        </p>
      )}
      <div className="flex gap-3">
        {selected && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            src={selected.image}
            className="size-14 rounded-lg object-cover"
          />
        )}
        <select
          className="field min-w-0"
          value={key}
          aria-label="Модель на фото"
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">Выберите модель</option>
          {models.map((m) => (
            <option key={m.key} value={m.key}>
              {m.key.startsWith("blinds") ? "Жалюзи" : "Шторы"} · {m.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        disabled={!selected}
        className="relative block w-fit max-w-full overflow-hidden rounded-xl enabled:cursor-crosshair"
        aria-label="Поставить метку"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const at = (n: number, size: number) =>
            e.detail === 0
              ? 50
              : Math.max(0, Math.min(100, Math.round((n * 1000) / size) / 10));
          const other = pins.filter((p) => p.key !== key);
          if (other.length >= pinLimit) return;
          save([
            ...other,
            {
              key,
              x: at(e.clientX - r.left, r.width),
              y: at(e.clientY - r.top, r.height),
            },
          ]);
          pick("");
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          draggable={false}
          className="block h-auto max-h-[55vh] max-w-full"
          alt="Интерьер"
        />
        {pins.map((p, i) => (
          <span
            key={i}
            className="pointer-events-none absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black shadow"
            style={{ top: p.y + "%", left: p.x + "%" }}
          >
            {i + 1}
          </span>
        ))}
      </button>
      {pins.length >= pinLimit && <p>Достигнут лимит меток ({pinLimit}).</p>}
      {pins.map((p, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-3 text-sm"
        >
          <span>
            {i + 1}. {models.find((m) => m.key === p.key)?.name ?? p.key}
          </span>
          <button
            type="button"
            onClick={() => save(pins.filter((_, j) => j !== i))}
          >
            Убрать
          </button>
        </div>
      ))}
    </fieldset>
  );
}
