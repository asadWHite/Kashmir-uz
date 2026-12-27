import type { Metadata } from "next";
import { portfolioOrder } from "./interiors/featured";
import Image from "next/image";
import { Suspense } from "react";
import {
  getCachedInteriors,
  getCachedFaq,
  getCachedStatistics,
} from "@/lib/data";
import { getRequestLocale } from "@/lib/locale/server";
import { HOME_SEO, pageMetadata } from "@/lib/seo";
import { translate, type Locale } from "@/lib/i18n";
import { copy } from "./components/editorial";
import { Icon } from "./components/Brand";
import { Consult } from "./components/Contact";
import Loader from "./components/Loader";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Link from "./components/StorefrontLink";
import MediaImage from "./components/MediaImage";
import Reveal from "./components/Reveal";
import Process from "./components/Process";
import FaqAccordion from "./components/FaqAccordion";
import Footer from "./components/Footer";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getRequestLocale();
  return pageMetadata("/", locale, HOME_SEO[locale]);
}

function Benefits({
  locale,
  guarantee = false,
}: {
  locale: Locale;
  guarantee?: boolean;
}) {
  const icons = ["calendar", "fabric", "tape", "fit", "shield"] as const;
  return (
    <ul className="q-benefits">
      {copy(locale)
        .benefits.slice(0, guarantee ? 5 : 4)
        .map((text, i) => (
          <li key={text}>
            <Icon name={icons[i]} />
            <span>{text}</span>
          </li>
        ))}
    </ul>
  );
}
async function Services({ locale }: { locale: Locale }) {
  const stats = await getCachedStatistics(locale);
  return (
    <Benefits
      locale={locale}
      guarantee={stats.some((s) =>
        /kafolat|гарантия качества|quality guarantee/i.test(s.label),
      )}
    />
  );
}
async function Portfolio({ locale }: { locale: Locale }) {
  const items = portfolioOrder(await getCachedInteriors(locale))
    .filter((it) => it.imageUrl)
    .slice(0, 2);
  if (!items.length) return null;
  return (
    <section id="interiors" className="q-work">
      <div>
        <h2 className="q-kicker">{translate(locale, "nav.interiors")}</h2>
        <Link href="/interiors">
          {copy(locale).all}
          <Icon />
        </Link>
      </div>
      <div>
        {items.map((item, i) => (
          <Reveal key={item.id} delay={i * 70}>
            <Link
              className="zoom-frame relative"
              href={"/interiors/" + item.slug}
            >
              <MediaImage
                src={item.imageUrl}
                alt={item.title}
                recordType="interior"
                recordId={item.id}
                sizes="(max-width: 700px) 90vw, 44vw"
                className="object-cover"
              />
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
async function Faq({ locale }: { locale: Locale }) {
  return <FaqAccordion items={await getCachedFaq(locale)} />;
}

export default async function HomePage() {
  const locale = await getRequestLocale(),
    c = copy(locale),
    t = (key: string) => translate(locale, key);
  return (
    <>
      <Loader />
      <Navbar home />
      <main>
        <Hero />
        <Suspense fallback={<Benefits locale={locale} />}>
          <Services locale={locale} />
        </Suspense>
        <section
          className="q-categories"
          id="collection"
          aria-label={c.categories}
        >
          {[
            [c.curtains, c.curtainText, "curtains", "/collections"],
            [t("blinds.title"), c.blindText, "blinds", "/blinds"],
          ].map(([name, text, image, url], i) => (
            <Link
              key={image}
              href={url}
              id={image}
              className="zoom-frame relative"
            >
              <Image
                fill
                alt=""
                src={"/assets/quiet/" + image + ".webp"}
                sizes="(min-width: 800px) 47vw, 95vw"
              />
              <span>0{i + 1}</span>
              <h2>{name}</h2>
              <p>{text}</p>
              <i>
                <Icon name="right" />
              </i>
            </Link>
          ))}
        </section>
        <Suspense fallback={<div className="q-work-placeholder" />}>
          <Portfolio locale={locale} />
        </Suspense>
        <section className="q-story" id="about" aria-label={c.salon}>
          <div className="q-panel">
            <Image alt="" src="/assets/quiet/linen.webp" fill sizes="100vw" />
            <Reveal>
              <span className="q-kicker">03</span>
              <h2>{c.materials}</h2>
              <p>{c.fabric}</p>
              <Link href="/collections">
                {c.curtains}
                <Icon />
              </Link>
            </Reveal>
          </div>
          <div className="q-panel q-craft">
            <Image alt="" src="/assets/quiet/sewing.webp" fill sizes="100vw" />
            <Reveal>
              <span className="q-kicker">04</span>
              <h2>
                {c.craft} <em>{c.precision}</em>
              </h2>
              <p>{c.detail}</p>
              <details className="q-process" id="process">
                <summary>
                  {t("process.eyebrow")}
                  <Icon name="right" />
                </summary>
                <Process />
              </details>
            </Reveal>
          </div>
        </section>
        <Suspense fallback={null}>
          <Faq locale={locale} />
        </Suspense>
        <section id="contact" className="q-panel q-consult">
          <Image alt="" src="/assets/quiet/consult.webp" fill sizes="100vw" />
          <Reveal>
            <span className="q-kicker">{c.consultation}</span>
            <h2>
              {c.ask} <em>{c.finish}</em>
            </h2>
            <p>{c.explain}</p>
            <Consult>
              <Icon name="calendar" />
              {c.consult}
              <Icon />
            </Consult>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
