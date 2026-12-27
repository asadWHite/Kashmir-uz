"use client";
import Link from "./StorefrontLink";
import { Brand, Icon } from "./Brand";
import { useSettings, useT } from "./I18nProvider";
import { copy } from "./editorial";
import SocialLinks from "./SocialLinks";
export default function Footer() {
  const s = useSettings(),
    { t, locale } = useT(),
    c = copy(locale);
  return (
    <footer id="location" className="q-footer">
      <div className="q-foot-main">
        <div>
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
        <div>
          <h2>{t("footer.connect")}</h2>
          <a href={s.phoneHref}>
            <Icon name="phone" />
            {s.phone}
          </a>
          <a href={s.mapsHref} target="_blank" rel="noopener noreferrer">
            <Icon name="pin" />
            {s.address}
          </a>
          <p>
            <Icon name="time" />
            {s.workingHours}
          </p>
        </div>
      </div>
      <div className="q-foot-end">
        <span>
          © {new Date().getFullYear()} Kashmir Decor. {t("footer.rights")}
        </span>
        <Link href="/admin/login">{t("footer.login")}</Link>
      </div>
    </footer>
  );
}
