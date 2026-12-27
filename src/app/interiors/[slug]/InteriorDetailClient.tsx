"use client";
import { Consult } from "@/app/components/Contact";
import ConciergeLink from "@/app/components/ConciergeLink";

import Zoom from "@/app/components/Zoom";
import MediaImage from "@/app/components/MediaImage";
import { IMAGE_SIZES } from "@/lib/media";

import Link from "@/app/components/StorefrontLink";
import { useSettings, useT } from "@/app/components/I18nProvider";

type Props = {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  /** Kept for callers that deep-link; the title is already localized. */
  slug?: string;
  imageUrl: string | null;
  gallery: string[] | null;
};

export default function InteriorDetailClient({
  id,
  title,
  description,
  location,
  imageUrl,
  gallery,
}: Props) {
  const { t } = useT();
  const settings = useSettings();
  const galleryImages = gallery ?? [];
  // Localized on the server; this component only renders.
  const tTitle = title;
  const tLoc = location || t("interiors.location");
  const tDesc = description || "";

  return (
    <article>
      {/* Hero image */}
      <div className="relative h-[60vh] min-h-[420px] w-full overflow-hidden bg-panel md:h-[80vh]">
        {imageUrl ? (
          <a
            href={imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${tTitle} — open original image`}
            className="absolute inset-0 block"
          >
            <MediaImage
              src={imageUrl}
              alt={tTitle}
              recordType="interior"
              recordId={id}
              sizes={IMAGE_SIZES.hero}
              priority
              className="object-cover object-center"
            />
          </a>
        ) : (
          <div className="absolute inset-0">
            <MediaImage
              src={null}
              alt={tTitle}
              recordType="interior"
              recordId={id}
              sizes={IMAGE_SIZES.hero}
              priority
              className="object-cover object-center"
            />
          </div>
        )}
        <Zoom src={imageUrl} alt={tTitle} />
      </div>
      <div className="container-edge pt-8">
        <p className="eyebrow">{tLoc}</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,4vw,4rem)] leading-none">
          {title}
        </h1>
      </div>
      {/* Body */}
      <section className="container-edge py-8 md:py-12">
        <Link
          href="/interiors"
          className="eyebrow mb-8 inline-block hover:text-ink"
        >
          ← {t("interiors.eyebrow")}
        </Link>

        <div
          className={
            tDesc ? "grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-16" : ""
          }
        >
          <div className="md:col-span-2">
            {tDesc && (
              <p className="text-lg leading-relaxed text-muted md:text-xl">
                {tDesc}
              </p>
            )}
          </div>
          <div>
            <dl
              className={
                location ? "divide-y divide-line border-y border-line" : ""
              }
            >
              {location && (
                <div className="flex justify-between py-3 text-sm">
                  <dt className="text-faint">{t("location.eyebrow")}</dt>
                  <dd className="text-ink">{tLoc}</dd>
                </div>
              )}
            </dl>
            <div className="q-buy flex flex-wrap gap-3">
              <ConciergeLink kind="interiors" id={id} />
              <Consult>{t("detail.contact")}</Consult>
              <a
                href={settings.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
              >
                Telegram
              </a>
              <a href={settings.phoneHref} className="btn btn-ghost">
                {settings.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      {galleryImages.length > 0 && (
        <section className="container-edge pb-16 md:pb-24">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* `relative` establishes the containing block for the absolutely
                positioned `fill` image (see CurtainDetailClient). */}
            {galleryImages.map((g, i) => (
              <a
                className="zoom-frame relative aspect-[4/5] block overflow-hidden bg-panel"
                key={i}
                href={g}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${tTitle} image ${i + 2} — open original image`}
              >
                <MediaImage
                  src={g}
                  alt={`${tTitle} ${i + 2}`}
                  recordType="interior"
                  recordId={id}
                  galleryIndex={i}
                  sizes={IMAGE_SIZES.editorial}
                  className="object-cover object-center"
                />
              </a>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
