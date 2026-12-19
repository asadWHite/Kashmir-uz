import { useRef, useState } from "react";
import { copy, type Lang } from "@/lib/concierge/copy";
import { Icon } from "./Icon";

export function Welcome({ lang, finish }: { lang: Lang; finish: () => void }) {
  const t = copy(lang);
  const [index, select] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const slides = [
    {
      title: t.introTitle,
      text: t.introBrowse,
      art: "kw-stack",
      icons: ["folds", "blinds", "heart"],
    },
    {
      title: t.introAdvice,
      text: t.introHint,
      art: "kw-palette",
      icons: ["swatches"],
    },
    {
      title: t.introMeasure,
      text: t.introVisit,
      art: "kw-ring",
      icons: ["window"],
    },
  ] as const;
  const current = slides[index];
  const last = index === slides.length - 1;
  return (
    <section className="kw-welcome">
      <div
        className="kw-page"
        aria-live="polite"
        aria-atomic="true"
        onTouchStart={(e) => {
          const point = e.touches[0];
          start.current =
            e.touches.length === 1
              ? { x: point.clientX, y: point.clientY }
              : null;
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
        onTouchEnd={(e) => {
          const from = start.current;
          start.current = null;
          if (!from || e.touches.length) return;
          const dx = e.changedTouches[0].clientX - from.x;
          const dy = e.changedTouches[0].clientY - from.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
            select(
              Math.min(
                slides.length - 1,
                Math.max(0, index + (dx < 0 ? 1 : -1)),
              ),
            );
        }}
      >
        <div key={index} className="kw-art" aria-hidden="true">
          <div className={current.art}>
            {current.icons.map((icon) => (
              <span key={icon}>
                <Icon name={icon} />
              </span>
            ))}
          </div>
        </div>
        <h1>{current.title}</h1>
        <p>{current.text}</p>
      </div>
      <div className="kw-controls">
        <div className="kw-dots">
          {slides.map((slide, i) => (
            <button
              key={i}
              aria-label={slide.title}
              aria-current={i === index ? "step" : undefined}
              onClick={() => select(i)}
            />
          ))}
        </div>
        {!last && (
          <button className="kw-skip" onClick={finish}>
            {t.introSkip}
          </button>
        )}
        <button
          className="kw-next"
          aria-label={last ? t.introStart : t.introNext}
          onClick={() => (last ? finish() : select(index + 1))}
        >
          {last && t.introStart}
          <Icon name="arrow" />
        </button>
      </div>
    </section>
  );
}
