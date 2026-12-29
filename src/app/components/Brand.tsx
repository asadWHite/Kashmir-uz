import Image from "next/image";
import { BRAND } from "@/lib/constants";

export function Brand({ animated = false }: { animated?: boolean }) {
  return (
    <span className="q-brand" aria-label={BRAND.full} role="img">
      <span className="q-mark">
        <Image
          width={1200}
          height={564}
          src="/assets/intro-curtain-mark-transparent.webp"
          alt=""
          unoptimized
          loading="eager"
        />
        {animated && (
          <span className="q-folds" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <i key={index} />
            ))}
          </span>
        )}
      </span>
      <span className="q-name">{BRAND.name}</span> <small>DECOR</small>
    </span>
  );
}
const paths = {
  arrow: "M5 19 19 5M6 5h13v13",
  right: "m9 5 7 7-7 7",
  left: "m15 5-7 7 7 7",
  calendar:
    "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h1m3 0h1m3 0h1M7 17h1m3 0h1",
  fabric:
    "M2 11 13 3l9 2-11 8zM6 12l-4 3 9 2 11-8-3-.5M6 16l-4 3 9 2 11-8-3-.5",
  tape: "M2 9a10 5 0 1 0 20 0 10 5 0 1 0-20 0M9 9a3 1.5 0 1 0 6 0 3 1.5 0 1 0-6 0M2 9v6a10 5 0 0 0 20 0V9M6 13v3m4-2v4m4-4v2m4-3v4",
  fit: "M3 3h18v2H3zM5 5v16h14V5M9 5l-1 16m7-16 1 16M12 5v16",
  shield: "M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6",
  pin: "M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  time: "M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2",
  telegram: "M2 10.5 22 3l-4 18-7-5.5L8 18v-5zM8 13l9-6M8 13l3 2.5",
  phone: "M5 3h3l2 5-3 2q2 5 7 7l2-3 5 2v3q0 2-3 2A16 16 0 0 1 3 6q0-3 2-3Z",
  close: "M5 5l14 14M5 19 19 5",
  zoom: "M4 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0m11 5 6 6M7 10h6m-3-3v6",
};
export function Icon({ name = "arrow" }: { name?: keyof typeof paths }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      stroke="currentColor"
      fill="none"
      strokeWidth="1.35"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      <path d={paths[name]} />
    </svg>
  );
}
