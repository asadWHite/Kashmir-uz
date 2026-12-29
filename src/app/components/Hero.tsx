"use client";
import { useState } from "react";
import { getImageProps } from "next/image";
import { useT } from "./I18nProvider";
import { Icon } from "./Brand";
import { copy } from "./editorial";
import { Consult } from "./Contact";

const photo = (src: string, sizes: string) =>
  getImageProps({
    src,
    alt: "",
    fill: true,
    sizes,
    loading: "eager",
    fetchPriority: "high",
  }).props;

export default function Hero() {
  const { locale } = useT(),
    c = copy(locale);
  const [index, setIndex] = useState(0);
  const scenes = [
    ["drape", c.title, c.italic, c.text],
    ["salon", c.curtains, "", c.curtainText],
    ["linen", c.materials, "", c.fabric],
  ];
  const [image, title, italic, text] = scenes[index];
  const base = "/assets/quiet/" + image;
  const mobile =
    image === "linen" ? null : photo(base + "-mobile.webp", "100vw");
  return (
    <section className="q-hero" data-slide={index}>
      <picture key={image}>
        {mobile && (
          <source
            media="(max-width: 520px)"
            srcSet={mobile.srcSet}
            sizes={mobile.sizes}
          />
        )}
        {/* Next generates both responsive sets. The browser picks one before downloading. */}
        <img
          {...photo(
            base + ".webp",
            "(max-width: 520px) 310vw, (max-width: 700px) 980px, (max-width: 1023px) 145vw, 100vw",
          )}
          alt=""
        />
      </picture>
      <div className="q-hero-copy">
        <div key={title} aria-live="polite">
          <h1>
            {title} {italic && <em>{italic}</em>}
          </h1>
          <p>{text}</p>
        </div>
        <Consult>
          {c.choose}
          <Icon />
        </Consult>
      </div>
      <div className="q-controls">
        <button
          aria-label={c.previous}
          onClick={() => setIndex((index + scenes.length - 1) % scenes.length)}
        >
          <Icon name="left" />
        </button>
        <button
          aria-label={c.next}
          onClick={() => setIndex((index + 1) % scenes.length)}
        >
          <Icon name="right" />
        </button>
      </div>
    </section>
  );
}
