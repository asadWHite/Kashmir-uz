"use client";
import { useState } from "react";
import { getImageProps } from "next/image";
import { useT } from "./I18nProvider";
import { Icon } from "./Brand";
import { copy } from "./editorial";
import { Consult } from "./Contact";

const photo = (name: string) =>
  getImageProps({
    src: "/assets/quiet/" + name + ".webp",
    alt: "",
    fill: true,
    sizes: "100vw",
    loading: "eager",
    fetchPriority: "high",
  }).props;

export default function Hero() {
  const { locale } = useT(),
    c = copy(locale);
  const [index, setIndex] = useState(0);
  const scenes = [
    ["salon", c.title, c.italic, c.text],
    ["consult", c.curtains, "", c.curtainText],
    ["linen", c.materials, "", c.fabric],
  ];
  const [image, title, italic, text] = scenes[index];
  return (
    <section className="q-hero" data-slide={index}>
      <picture key={image}>
        {index === 0 && (
          <source
            media="(max-width: 700px)"
            srcSet={photo("salon-mobile").srcSet}
            sizes="100vw"
          />
        )}
        {/* Next generates both responsive sets. The browser picks one before downloading. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...photo(image)} alt="" />
      </picture>
      <div className="q-hero-copy">
        <p className="q-kicker">{c.eyebrow}</p>
        <div key={title} aria-live="polite">
          <h1>
            {title}
            {italic && <em>{italic}</em>}
          </h1>
          <p>{text}</p>
        </div>
        <Consult>
          {c.choose}
          <Icon />
        </Consult>
      </div>
      <div className="q-controls">
        <span aria-hidden>
          0{index + 1}
          <i
            style={
              {
                "--progress": (index + 1) / scenes.length,
              } as React.CSSProperties
            }
          />
          0{scenes.length}
        </span>
        <button
          aria-label={c.previous}
          onClick={() => setIndex((index + 2) % 3)}
        >
          <Icon name="left" />
        </button>
        <button aria-label={c.next} onClick={() => setIndex((index + 1) % 3)}>
          <Icon name="right" />
        </button>
      </div>
    </section>
  );
}
