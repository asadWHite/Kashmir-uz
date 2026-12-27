import ConciergeLink, { BotIcon } from "./ConciergeLink";
import type { SettingsView } from "@/lib/types";

export default function SocialLinks({
  settings,
}: {
  settings: Pick<SettingsView, "instagramUrl" | "telegramUrl">;
}) {
  const links = [
    {
      label: "Instagram",
      href: settings.instagramUrl,
      icon: (
        <>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5.3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="4.2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="17.6" cy="6.6" r="1.15" />
        </>
      ),
    },
    {
      label: "Telegram",
      href: settings.telegramUrl,
      icon: (
        <path d="M20.73 3.62 2.92 10.5c-1.22.48-1.2 1.14-.21 1.44l4.57 1.43 10.6-6.69c.5-.31.96-.14.58.2L9.88 14.6l-.34 4.68c.5 0 .72-.23 1.01-.51l2.23-2.14 4.64 3.43c.86.47 1.47.22 1.68-.8l2.94-14.08c.29-1.26-.46-1.85-1.31-1.56Z" />
      ),
    },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {links.map(({ label, href, icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-2.5 text-sm text-ink transition-colors hover:border-ink hover:bg-ink hover:text-base"
        >
          <svg
            aria-hidden="true"
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            {icon}
          </svg>
          {label}
        </a>
      ))}
      {process.env.NEXT_PUBLIC_CONCIERGE_BOT ? (
        <ConciergeLink kind="contact" compact />
      ) : (
        <a
          className="inline-flex min-h-11 items-center"
          aria-label="@KashmirDecor_bot"
          href="https://t.me/KashmirDecor_bot"
        >
          <BotIcon />
        </a>
      )}
    </div>
  );
}
