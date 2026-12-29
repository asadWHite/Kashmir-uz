"use client";
import { Icon } from "./Brand";
import { websiteCampaign } from "@/lib/concierge/privilege-campaign";
import { useT } from "./I18nProvider";
export default function ConciergeLink({
  kind,
  id,
  compact = false,
  placement,
  children,
}: {
  kind: string;
  id?: number;
  compact?: boolean;
  placement?: "hero" | "bar";
  children?: React.ReactNode;
}) {
  const { locale } = useT();
  if (!process.env.NEXT_PUBLIC_CONCIERGE_BOT) {
    return children ? (
      <a className="q-telegram" href="https://t.me/KashmirDecor_bot">
        {children}
      </a>
    ) : null;
  }
  return (
    <form
      method="post"
      action="/api/concierge/start"
      onSubmit={(e) => {
        const q = new URLSearchParams(location.search);
        e.currentTarget
          .querySelector("[name=source]")
          ?.setAttribute(
            "value",
            location.pathname + "#" + kind + (placement ? "-" + placement : ""),
          );
        e.currentTarget
          .querySelector("[name=campaign]")
          ?.setAttribute("value", websiteCampaign(q));
      }}
    >
      <input type="hidden" name="source" />
      <input type="hidden" name="campaign" />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="lang" value={locale} />
      {children ? (
        <button type="submit" className="q-telegram">
          {children}
        </button>
      ) : compact ? (
        <button
          type="submit"
          aria-label={
            locale === "ru" ? "Бот @KashmirDecor_bot" : "Bot @KashmirDecor_bot"
          }
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-3 text-sm text-ink transition-colors hover:border-ink hover:bg-ink hover:text-base"
        >
          <BotIcon />
          {locale === "ru" ? "Бот" : "Bot"}
        </button>
      ) : (
        <button className="btn btn-ghost my-3">
          {
            {
              uz: "Telegram orqali maslahat",
              ru: "Консультация в Telegram",
              en: "Consult via Telegram",
            }[locale]
          }{" "}
          <Icon />
        </button>
      )}
    </form>
  );
}

export function BotIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="3.5" y="6.5" width="17" height="14" rx="5" />
      <path d="M12 6V3m-1.5 0h3M1 12v3m22-3v3M9 12v1.5m6-1.5v1.5M10 17h4" />
    </svg>
  );
}
