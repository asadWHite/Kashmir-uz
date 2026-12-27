"use client";
import { useRef, useState } from "react";
import { useT } from "./I18nProvider";
import { copy } from "./editorial";
import { Icon } from "./Brand";
import MediaImage from "./MediaImage";

export default function Zoom({
  src,
  alt,
}: {
  src?: string | null;
  alt: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(false),
    [large, setLarge] = useState(false);
  const { locale } = useT(),
    c = copy(locale);
  if (!src) return null;
  return (
    <>
      <button
        type="button"
        className="q-magnify"
        aria-label={c.zoom + " · " + alt}
        onClick={() => {
          setActive(true);
          ref.current?.showModal();
        }}
      >
        <Icon name="zoom" />
      </button>
      <dialog
        className="q-lightbox"
        ref={ref}
        aria-label={alt}
        onClose={() => {
          setActive(false);
          setLarge(false);
        }}
      >
        {active && (
          <button
            type="button"
            className="relative block"
            aria-pressed={large}
            aria-label={c.zoom}
            onClick={() => setLarge(!large)}
          >
            <MediaImage
              original
              src={src}
              alt={alt}
              sizes="100vw"
              className="object-contain"
            />
          </button>
        )}
        <button
          className="q-icon"
          aria-label={c.close}
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </button>
      </dialog>
    </>
  );
}
