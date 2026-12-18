"use client";

import MediaImage from "./MediaImage";
import { IMAGE_SIZES } from "@/lib/media";

import { useEffect, useRef } from "react";
import Link from "@/app/components/StorefrontLink";
import Reveal from "./Reveal";
import { useT } from "./I18nProvider";
import type { InteriorView } from "@/lib/types";

const LAYOUT = [
  { span: "lg:col-span-7", start: "", mt: "" },
  { span: "lg:col-span-4", start: "lg:col-start-9", mt: "lg:mt-32" },
  { span: "lg:col-span-6", start: "lg:col-start-2", mt: "lg:mt-16" },
  { span: "lg:col-span-5", start: "lg:col-start-8", mt: "" },
];

export default function Interiors({ interiors }: { interiors: InteriorView[] }) {
  const { t } = useT();
  const layersRef = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduce || !fine || interiors.length === 0) return;
    let raf = 0;
    const update = () => {
      const vh = window.innerHeight;
      for (const img of layersRef.current) {
        if (!img) continue;
        const rect = img.getBoundingClientRect();
        const center = rect.top + rect.height / 2 - vh / 2;
        img.style.transform = `translateY(calc(-6% + ${center * -0.03}px))`;
      }
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [interiors.length]);

  return (
    <section id="interiors" className="py-24 md:py-32">
      <div className="container-edge mb-14 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <Reveal>
            <p className="eyebrow mb-4">{t("interiors.eyebrow")}</p>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.05] text-ink">
              {t("interiors.title")}
            </h2>
          </Reveal>
        </div>
        <Reveal delay={140}>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            {t("interiors.subtitle")}
          </p>
        </Reveal>
      </div>

      {interiors.length === 0 ? (
        <div className="container-edge">
          <p className="font-display text-2xl text-faint">{t("interiors.empty")}</p>
        </div>
      ) : (
        <div className="container-edge grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {interiors.map((it, i) => {
            const img = it.imageUrl;
            const layout = LAYOUT[i % LAYOUT.length];
            const ratio =
              it.imageWidth && it.imageHeight ? `${it.imageWidth} / ${it.imageHeight}` : undefined;
            return (
              <Reveal
                key={it.id}
                delay={(i % 2) * 90}
                className={`${layout.span} ${layout.start} ${layout.mt}`}
              >
                <Link href={`/interiors/${it.slug}`} className="group relative block">
                  {/* Image container: image only, framed at the image's own aspect ratio. */}
                  <div
                    className="zoom-frame relative aspect-[4/5] overflow-hidden bg-panel"
                    style={ratio ? { aspectRatio: ratio } : undefined}
                  >
                    <div
                      ref={(el) => {
                        layersRef.current[i] = el;
                      }}
                      className="absolute inset-0 h-[112%] w-full"
                      style={{ top: "-6%" }}
                    >
                      <div className="relative h-full w-full">
                        <MediaImage
                          src={img}
                          alt={it.title}
                          recordType="interior"
                          recordId={it.id}
                          sizes={IMAGE_SIZES.editorial}
                          className="object-cover object-center"
                        />
                      </div>
                    </div>
                  </div>
                  {/* Content container: all text lives below the image, never over it. */}
                  <div className="mt-5">
                    <p className="text-[0.62rem] uppercase tracking-[0.3em] text-faint">
                      {it.location || t("interiors.location")}
                    </p>
                    <h3 className="mt-1 font-display text-2xl text-ink transition-colors group-hover:text-accent md:text-3xl">
                      {it.title}
                    </h3>
                    {it.description && (
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                        {it.description}
                      </p>
                    )}
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
