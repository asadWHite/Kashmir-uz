"use client";

import VisionLink from "@/app/components/VisionLink";
import { visionModels, visionLabel } from "@/lib/curtain-vision";
import CatalogIntro from "../components/CatalogIntro";
import { copy } from "../components/editorial";
import MediaImage from "@/app/components/MediaImage";
import { CATALOG_CARD_SIZES } from "@/lib/media";

import { useMemo, useState } from "react";
import Reveal from "@/app/components/Reveal";
import Link from "@/app/components/StorefrontLink";
import { useT } from "@/app/components/I18nProvider";
import FavButton from "@/app/components/FavButton";
import { useCompare, type CompareItem } from "@/app/components/useLocalState";
import type { CurtainView } from "@/lib/types";

export default function CollectionsClient({
  curtains,
}: {
  curtains: CurtainView[];
  categories: { id: number; name: string; slug: string }[];
}) {
  const { t, locale } = useT();
  const { isInCompare, toggle: toggleCompare } = useCompare();

  const tabs = useMemo(() => {
    const used = Array.from(
      new Set(curtains.map((c) => (c.category || "").trim()).filter(Boolean)),
    );
    return ["__all__", ...used];
  }, [curtains]);

  const [active, setActive] = useState("__all__");

  const filtered = useMemo(() => {
    // `curtains` is database-ordered already. Category filtering preserves the
    // same featured/manual/id order instead of re-ranking by visitor likes.
    return active === "__all__"
      ? curtains
      : curtains.filter((c) => c.category === active);
  }, [curtains, active]);

  return (
    <section className="q-catalog container-edge pb-20">
      <CatalogIntro locale={locale} />
      <div id="catalog" />
      {tabs.length > 1 && (
        <div className="q-tabs no-scrollbar mt-5 flex gap-6 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={active === tab}
              onClick={() => setActive(tab)}
              className={`shrink-0 transition-colors ${
                active === tab ? "text-ink" : "text-faint hover:text-muted"
              }`}
            >
              {tab === "__all__" ? t("collection.all") : tab}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="mt-20 text-center font-display text-2xl text-faint">
          {t("collection.empty")}
        </p>
      ) : (
        <div className="q-products mt-4 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 md:gap-y-16 lg:grid-cols-3">
          {filtered.map((c, i) => {
            return (
              <Reveal key={c.id} delay={(i % 3) * 70}>
                <div className="group relative">
                  <Link href={`/curtains/${c.slug}`} className="block">
                    <div className="zoom-frame relative aspect-[4/5] bg-panel">
                      <MediaImage
                        src={c.imageUrl}
                        alt={c.name}
                        recordType="curtain"
                        recordId={c.id}
                        sizes={CATALOG_CARD_SIZES}
                        eager={i < 4}
                        className="object-cover"
                      />
                    </div>
                    <div className="mt-3 md:mt-5">
                      <h2 className="break-words font-display text-base leading-tight text-ink sm:text-xl transition-colors group-hover:text-accent">
                        {c.name}
                      </h2>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleCompare({
                        id: c.id,
                        name: c.name,
                        slug: c.slug,
                        imageUrl: c.imageUrl,
                        category: c.category,
                        style: c.style ?? null,
                        room: c.room ?? null,
                      } as CompareItem);
                    }}
                    className={`absolute left-2 top-2 z-10 grid h-8 w-8 place-items-center border text-xs backdrop-blur transition-colors ${
                      isInCompare(c.id)
                        ? "border-ink bg-ink text-base"
                        : "border-line bg-base/70 text-muted hover:text-ink"
                    }`}
                    aria-label={copy(locale).compare}
                    aria-pressed={isInCompare(c.id)}
                  >
                    ⇄
                  </button>

                  {visionModels.has(c.slug) && (
                    <VisionLink locale={locale} slug={c.slug} className="mt-2 inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm text-ink">{visionLabel[locale]}</VisionLink>
                  )}
                  {c.color && (
                    <p className="mt-1 text-xs text-muted">{c.color}</p>
                  )}
                  <div className="q-fav">
                    <FavButton
                      curtainId={c.id}
                      showCount={false}
                      initialLikes={c.likes}
                      size="sm"
                    />
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
