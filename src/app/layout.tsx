import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/constants";
import { I18nProvider } from "@/app/components/I18nProvider";
import { SITE_URL, HOME_SEO } from "@/lib/seo";
import { getRequestLocale } from "@/lib/locale/server";
import { getSettings } from "@/lib/data";
import ServiceWorkerRegister from "@/app/components/ServiceWorkerRegister";
import { introScript } from "@/lib/intro";
import "@fontsource-variable/manrope";
import "@fontsource-variable/cinzel";
import "@fontsource/prata/400.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import CompareWidget from "@/app/components/CompareWidget";
import PublicTracker from "@/app/components/PublicTracker";

import "./globals.css";
import "./quiet.css";

const siteUrl = SITE_URL;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: BRAND.full, template: `%s · ${BRAND.full}` },
  authors: [{ name: BRAND.full }],
  creator: BRAND.full,
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: BRAND.full,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon-512.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  // The site opens in light mode regardless of the visitor's OS appearance.
  themeColor: "#F5F3EE",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `(function(){var root=document.documentElement;try{var t=localStorage.getItem('kashmir-theme');if(!t){t=localStorage.getItem('kashemir-theme');if(t)localStorage.setItem('kashmir-theme',t);}root.dataset.theme=t==='dark'?'dark':'light';}catch(e){root.dataset.theme='light';}})();`;

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getRequestLocale();
  const settings = await getSettings(locale);
  const phone = settings.phoneHref.slice(4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND.full,
    "@id": `${siteUrl}/#organization`,
    description: HOME_SEO[locale].description,
    url: siteUrl,
    image: `${siteUrl}/assets/hero.jpg`,
    logo: `${siteUrl}/icon-512.png`,
    sameAs: [settings.instagramUrl, settings.telegramUrl].map(
      (url) => url.split(/[?#]/)[0],
    ),
    ...(/^\+998\d{9}$/.test(phone) ? { telephone: phone } : {}),
    areaServed: { "@type": "City", name: "Tashkent" },
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeScript + introScript }}
        />
      </head>
      <body>
        <I18nProvider initialLocale={locale} settings={settings}>
          {children}

          <CompareWidget />
          <ServiceWorkerRegister />
          {/* First-party visitor analytics. Skips /admin and /api routes;
              the ingest endpoint additionally drops admin sessions. */}
          <PublicTracker />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
            }}
          />
          <Analytics />
          <SpeedInsights />
        </I18nProvider>
      </body>
    </html>
  );
}
