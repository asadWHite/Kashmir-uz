"use client";

import { useEffect, useRef, useState } from "react";
import MediaImage from "@/app/components/MediaImage";
import { useT } from "@/app/components/I18nProvider";
import type { BlindCard } from "@/lib/blind-data";
import { scenes } from "./roller-scenes";
import { FRAME_WIDTH, prepareRollers } from "./roller-layers";
import styles from "./reveal.module.css";

export default function BlindReveal({
  photo,
  name,
  id,
}: {
  photo: BlindCard["main"];
  name: string;
  id: number;
}) {
  const { t } = useT();
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const intro = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panes = scenes[photo.url.split("/").pop() ?? ""];

  useEffect(() => {
    const el = scene.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const resize = () => {
      el.style.transform = `scale(${box.clientWidth / FRAME_WIDTH})`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return () => {
      clearTimeout(intro.current);
      observer.disconnect();
    };
  }, []);

  function start(image: HTMLImageElement) {
    const el = scene.current;
    if (!el || !panes || el.childElementCount) return;
    try {
      el.replaceChildren(...prepareRollers(image, panes));
    } catch {
      return;
    }
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setClosed(reduced);
    setReady(true);
    if (!reduced) intro.current = setTimeout(() => setClosed(true), 160);
  }

  return (
    <div
      className="mx-auto w-full"
      style={{ maxWidth: `min(100%, ${(78 * photo.width) / photo.height}svh)` }}
    >
      <div
        className="relative w-full overflow-hidden bg-panel"
        style={{ aspectRatio: photo.width / photo.height }}
      >
        <MediaImage
          src={photo.url}
          alt={name}
          recordType="blind"
          recordId={id}
          priority
          sizes="(min-width: 1024px) 50vw, 90vw"
          className="object-contain"
          onLoad={(event) => start(event.currentTarget)}
          onError={() => {
            clearTimeout(intro.current);
            scene.current?.replaceChildren();
            setReady(false);
          }}
        />
        {panes && (
          <div
            ref={scene}
            aria-hidden="true"
            data-closed={closed}
            className={styles.scene}
          />
        )}
      </div>
      {ready && (
        <button
          type="button"
          className={styles.control}
          onClick={() => {
            clearTimeout(intro.current);
            setClosed((value) => !value);
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M4 4h16M5 7h14M5 10h14M5 13h14" />
            <path
              d={closed ? "m9 20 3-3 3 3" : "m9 17 3 3 3-3"}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {t(closed ? "blinds.raise" : "blinds.lower")}
        </button>
      )}
    </div>
  );
}
