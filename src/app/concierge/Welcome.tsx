import { useRef, useState } from "react";
import { copy, type Lang } from "@/lib/concierge/copy";
import { LanguageOptions, selectionFeedback } from "./Appearance";
import { Icon } from "./Icon";

export function Welcome({
  lang,
  busy,
  changeLanguage,
  finish,
}: {
  lang: Lang;
  busy: boolean;
  changeLanguage: (code: Lang) => void;
  finish: () => void;
}) {
  const t = copy(lang);
  const [index, setIndex] = useState(0);
  const [dragged, setDragged] = useState(false);
  const start = useRef<{
    x: number;
    y: number;
    width: number;
    time: number;
  } | null>(null);
  const track = useRef<HTMLDivElement>(null);
  function resetDrag() {
    start.current = null;
    track.current?.removeAttribute("data-drag");
    track.current?.style.removeProperty("--offset");
  }
  function select(next: number, swipe = false) {
    resetDrag();
    if (next === index) return;
    setDragged(swipe);
    setIndex(next);
    selectionFeedback();
  }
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
    {
      title: t.introLanguage,
      text: null,
      art: "kw-globe",
      icons: ["globe"],
    },
  ] as const;
  const last = index === slides.length - 1;
  return (
    <section className="kw-welcome">
      <div
        className="kw-track"
        ref={track}
        style={{
          transform:
            "translate3d(calc(" + -100 * index + "% + var(--offset, 0px)),0,0)",
        }}
        onTouchStart={(e) => {
          resetDrag();
          if (e.touches.length !== 1) return;
          const t = e.touches[0];
          start.current = {
            x: t.clientX,
            y: t.clientY,
            time: e.timeStamp,
            width: e.currentTarget.clientWidth,
          };
        }}
        onTouchMove={(e) => {
          const from = start.current;
          if (!from) return;
          const dx = e.touches[0].clientX - from.x,
            dy = e.touches[0].clientY - from.y;
          if (!e.currentTarget.hasAttribute("data-drag")) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
            if (Math.abs(dx) <= Math.abs(dy)) return resetDrag();
            e.currentTarget.dataset.drag = "";
          }
          const atEdge = (index === 0 && dx > 0) || (last && dx < 0);
          const distance = Math.max(-from.width, Math.min(dx, from.width));
          e.currentTarget.style.setProperty(
            "--offset",
            (atEdge ? distance * 0.14 : distance) + "px",
          );
        }}
        onTouchCancel={resetDrag}
        onTouchEnd={(e) => {
          const from = start.current;
          if (!from || e.touches.length) return resetDrag();
          const dx = e.changedTouches[0].clientX - from.x,
            dy = e.changedTouches[0].clientY - from.y;
          const flick = e.timeStamp - from.time < 250 && Math.abs(dx) > 32;
          if (
            Math.abs(dx) > Math.abs(dy) * 1.3 &&
            (flick || Math.abs(dx) > from.width * 0.22)
          )
            select(
              Math.min(
                slides.length - 1,
                Math.max(0, index + (dx < 0 ? 1 : -1)),
              ),
              true,
            );
          else resetDrag();
        }}
      >
        {slides.map((slide, i) => (
          <div
            key={slide.art}
            className={slide.text ? "kw-page" : "kw-page kw-choose"}
            inert={i !== index}
            aria-hidden={i !== index}
            data-enter={i === index && !dragged}
          >
            <div className="kw-art" aria-hidden="true">
              <div className={slide.art}>
                {slide.icons.map((icon) => (
                  <span key={icon}>
                    <Icon name={icon} />
                  </span>
                ))}
              </div>
            </div>
            <h1>{slide.title}</h1>
            {slide.text ? (
              <p>{slide.text}</p>
            ) : (
              <LanguageOptions
                lang={lang}
                busy={busy}
                onSelect={changeLanguage}
                expanded
              />
            )}
          </div>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {slides[index].title}
      </span>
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
          <button className="kw-skip" onClick={() => select(slides.length - 1)}>
            {t.introSkip}
          </button>
        )}
        <button
          className="kw-next"
          disabled={last && busy}
          aria-label={last ? t.introStart : t.introNext}
          onClick={() => {
            if (last) {
              selectionFeedback();
              finish();
            } else select(index + 1);
          }}
        >
          {last && t.introStart}
          <Icon name="arrow" />
        </button>
      </div>
    </section>
  );
}
