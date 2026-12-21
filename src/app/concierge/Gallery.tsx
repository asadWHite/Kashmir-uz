import { useRef, useState, type PointerEvent } from "react";
import type { copy } from "@/lib/concierge/copy";
import MediaImage from "../components/MediaImage";
import { Icon } from "./Icon";
import { selectionFeedback } from "./Appearance";

type Point = { x: number; y: number };
type Pose = Point & { scale: number };
const home = { x: 0, y: 0, scale: 1 };
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

export default function Gallery({
  images,
  name,
  t,
  full,
  expand,
  dismiss,
}: {
  images: string[];
  name: string;
  t: ReturnType<typeof copy>;
  full: boolean;
  expand: (v: boolean) => void;
  dismiss: () => void;
}) {
  const [index, go] = useState(0),
    [pose, place] = useState<Pose>(home),
    [drag, shift] = useState<Point>(home),
    [moving, move] = useState(false);
  const points = useRef(new Map<number, Point>()),
    lastTap = useRef(0);
  const gesture = useRef({
    start: home as Point,
    base: home,
    span: 0,
    axis: "",
    scroll: 0,
    clientY: 0,
  });
  function advance(next: number) {
    if (next >= 0 && next < images.length && next !== index) {
      go(next);
      selectionFeedback();
    }
    place(home);
    shift(home);
    move(false);
  }
  function point(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - r.left - r.width / 2,
      y: e.clientY - r.top - r.height / 2,
    };
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || points.current.size >= 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    points.current.set(e.pointerId, point(e));
    move(true);
    const [a, b] = points.current.values();
    gesture.current = {
      start: b ? middle(a, b) : a,
      base: pose,
      span: b ? Math.max(distance(a, b), 1) : 0,
      axis: b || pose.scale > 1 ? "zoom" : "",
      clientY: e.clientY,
      scroll: e.currentTarget.closest(".ca-scroll")!.scrollTop,
    };
    if (b) {
      shift(home);
      lastTap.current = 0;
    }
  }
  function dragPhoto(e: PointerEvent<HTMLDivElement>) {
    if (!points.current.has(e.pointerId)) return;
    points.current.set(e.pointerId, point(e));
    const [a, b] = points.current.values(),
      g = gesture.current,
      box = e.currentTarget;
    const x = a.x - g.start.x,
      y = e.clientY - g.clientY;
    if (g.axis === "zoom") {
      const center = b ? middle(a, b) : a;
      const scale = b
        ? Math.max(1, Math.min(4, (g.base.scale * distance(a, b)) / g.span))
        : g.base.scale;
      const ratio = scale / g.base.scale;
      place({
        scale,
        x: clamp(
          center.x - (g.start.x - g.base.x) * ratio,
          (box.clientWidth * (scale - 1)) / 2,
        ),
        y: clamp(
          center.y - (g.start.y - g.base.y) * ratio,
          (box.clientHeight * (scale - 1)) / 2,
        ),
      });
      return;
    }
    if (!g.axis && Math.hypot(x, y) > 6)
      g.axis = Math.abs(x) > Math.abs(y) ? "slide" : "scroll";
    if (g.axis === "slide") {
      const edge = x > 0 ? index === 0 : index === images.length - 1;
      shift({ x: clamp(x, box.clientWidth) * (edge ? 0.14 : 1), y: 0 });
    } else if (g.axis === "scroll") {
      const scroller = box.closest(".ca-scroll")!;
      scroller.scrollTop = Math.max(0, g.scroll - y);
      shift({ x: 0, y: Math.max(0, y - g.scroll) * 0.58 });
    }
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    if (!points.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (points.current.size) {
      g.start = [...points.current.values()][0];
      g.base = pose;
      g.axis = "zoom";
      return;
    }
    move(false);
    shift(home);
    if (e.type === "pointercancel") return;
    if (
      g.axis === "slide" &&
      Math.abs(drag.x) > Math.min(54, e.currentTarget.clientWidth * 0.2)
    )
      advance(index - Math.sign(drag.x));
    else if (g.axis === "scroll" && drag.y > 48) {
      place(home);
      dismiss();
    } else if (g.axis === "zoom" && pose.scale < 1.06) place(home);
    else if (
      !g.axis ||
      (g.axis === "zoom" &&
        !g.span &&
        distance(point(e), g.start) < 5 &&
        pose.scale === g.base.scale)
    ) {
      if (e.timeStamp - lastTap.current < 300 && lastTap.current)
        place((p) =>
          p.scale > 1 ? home : { x: -g.start.x, y: -g.start.y, scale: 2 },
        );
      lastTap.current = e.timeStamp;
    }
  }
  return (
    <div className="ca-hero" data-moving={moving}>
      <div
        className="ca-stage"
        onPointerDown={down}
        onPointerMove={dragPhoto}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <div
          className="ca-track"
          style={{
            transform:
              "translate3d(calc(" +
              -index * 100 +
              "% + " +
              drag.x +
              "px)," +
              drag.y +
              "px,0)",
          }}
        >
          {images.map((src, i) => (
            <div
              key={src}
              aria-hidden={i !== index}
              style={{
                transform:
                  i === index
                    ? "translate(" +
                      pose.x +
                      "px," +
                      pose.y +
                      "px) scale(" +
                      pose.scale +
                      ")"
                    : "none",
              }}
            >
              {Math.abs(i - index) < 2 && (
                <MediaImage
                  src={src}
                  alt={name + " · " + (i + 1)}
                  sizes={
                    i === index && pose.scale > 1
                      ? "1080px"
                      : "(max-width:540px) 100vw,540px"
                  }
                  eager={i === index}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      <button
        className="ca-round ca-enlarge"
        aria-label={t.zoom}
        aria-pressed={full || pose.scale > 1}
        onClick={() => {
          if (pose.scale === 1) expand(!full);
          place(home);
        }}
      >
        <Icon name="expand" />
      </button>
      {images.length > 1 && (
        <div className="ca-pager">
          <button
            aria-label={t.previousPhoto}
            disabled={!index}
            onClick={() => advance(index - 1)}
          >
            <Icon name="prev" />
          </button>
          <span aria-live="polite">
            {index + 1} / {images.length}
          </span>
          <button
            aria-label={t.nextPhoto}
            disabled={index === images.length - 1}
            onClick={() => advance(index + 1)}
          >
            <Icon name="next" />
          </button>
        </div>
      )}
    </div>
  );
}
