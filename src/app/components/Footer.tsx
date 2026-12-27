"use client";
import Image from "next/image";
import { FALLBACK_SETTINGS } from "@/lib/constants";
import Link from "./StorefrontLink";
import { Brand, Icon } from "./Brand";
import { useSettings, useT } from "./I18nProvider";
import { copy } from "./editorial";
import SocialLinks from "./SocialLinks";

const address = {
  uz: "Toshkent, Mirzo Ulug‘bek maydoni, 21",
  ru: "Ташкент, площадь Мирзо Улугбека, 21",
  en: "21 Mirzo Ulugbek Square, Tashkent",
};
const hours = {
  uz: "Har kuni 21:30 gacha",
  ru: "Ежедневно до 21:30",
  en: "Daily until 21:30",
};

export default function Footer() {
  const s = useSettings(),
    { t, locale } = useT(),
    c = copy(locale);
  return (
    <footer id="location" className="q-footer">
      <Image
        src="/assets/quiet/curtains.webp"
        alt=""
        fill
        sizes="(max-width: 799px) 100vw, 65vw"
        className="q-foot-fabric"
      />
      <div className="q-foot-main">
        <div className="q-foot-brand">
          <Link href="/">
            <Brand />
          </Link>
          <p>{t("footer.tagline")}</p>
          <SocialLinks settings={s} />
        </div>
        <nav>
          <h2>{c.categories}</h2>
          <Link href="/collections">{c.curtains}</Link>
          <Link href="/blinds">{t("blinds.title")}</Link>
          <Link href="/interiors">{t("nav.interiors")}</Link>
          <Link href="/gallery">{t("nav.gallery")}</Link>
        </nav>
        <div className="q-foot-contact">
          <h2>{locale === "uz" ? "Bog‘lanish" : t("footer.connect")}</h2>
          <a className="q-foot-call" href={s.phoneHref}>
            {s.phone.replace(/(\d)-(?=\d)/g, "$1 ")}
            <span>
              <Icon name="phone" />
            </span>
          </a>
          <a
            className="q-foot-address"
            href={s.mapsHref}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="pin" />
            <span>
              {s.address === FALLBACK_SETTINGS.address
                ? address[locale]
                : s.address}
            </span>
            <Icon />
          </a>
          <p>
            <Icon name="time" />
            {s.workingHours === FALLBACK_SETTINGS.workingHours
              ? hours[locale]
              : s.workingHours}
          </p>
        </div>
      </div>
      <div className="q-foot-end">
        <span>
          © {new Date().getFullYear()} Kashmir Decor
          <span className="q-foot-rights">. {t("footer.rights")}</span>
        </span>
        <Link href="/admin/login">{t("footer.login")}</Link>
      </div>
    </footer>
  );
}
