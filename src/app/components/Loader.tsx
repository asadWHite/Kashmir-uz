"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { INTRO_DURATION_MS, INTRO_HOLD_MS, INTRO_FADE_MS } from "@/lib/intro";
import { Brand } from "./Brand";

export default function Loader() {
  const overlay = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.curtain) return;
    const finish = () => {
      delete root.dataset.curtain;
    };
    const el = overlay.current;
    const timer = setTimeout(finish, INTRO_DURATION_MS);
    const end = (e: AnimationEvent) => {
      if (e.target === el) finish();
    };
    el?.addEventListener("animationend", end);
    window.addEventListener("keydown", finish);
    window.addEventListener("pointerdown", finish);
    window.addEventListener("scroll", finish);
    return () => {
      finish();
      clearTimeout(timer);
      el?.removeEventListener("animationend", end);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("pointerdown", finish);
      window.removeEventListener("scroll", finish);
    };
  }, []);
  return (
    <div
      data-intro
      ref={overlay}
      className="ks-intro"
      aria-hidden
      style={
        {
          "--hold": INTRO_HOLD_MS + "ms",
          "--open": INTRO_FADE_MS + "ms",
        } as CSSProperties
      }
    >
      <Brand emblem />
    </div>
  );
}
