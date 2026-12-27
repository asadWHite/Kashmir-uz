import Image from "next/image";
import { Icon } from "./Brand";
import { copy } from "./editorial";
import { translate, type Locale } from "@/lib/i18n";

export default function CatalogIntro({
  locale,
  blinds = false,
}: {
  locale: Locale;
  blinds?: boolean;
}) {
  const c = copy(locale);
  return (
    <div className="q-catalog-intro">
      <Image
        alt=""
        src={"/assets/quiet/" + (blinds ? "blinds" : "curtains") + ".webp"}
        sizes="100vw"
        fill
        priority
      />
      <p className="q-kicker">
        {blinds ? "02" : "01"}　/　{c.categories}
      </p>
      <h1 id={blinds ? "blinds-title" : undefined}>
        {blinds ? translate(locale, "blinds.title") : c.curtains}
      </h1>
      <p>{blinds ? c.blindText : c.curtainText}</p>
      <a href="#catalog" aria-label={c.categories}>
        <Icon name="right" />
      </a>
    </div>
  );
}
