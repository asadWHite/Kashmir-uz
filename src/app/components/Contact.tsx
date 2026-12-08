"use client";
import ConciergeLink from "@/app/components/ConciergeLink";

import { useRef, useState } from "react";
import SocialLinks from "./SocialLinks";
import Reveal from "./Reveal";
import { useSettings, useT } from "./I18nProvider";

type Status = "idle" | "submitting" | "success" | "error";

export default function Contact() {
  const { t, locale } = useT();
  const key = useRef("");
  const settings = useSettings();
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Capture the element synchronously: React nulls `currentTarget` as soon as
    // the dispatch finishes, so it would be null after the first `await`.
    const formEl = e.currentTarget;
    setStatus("submitting");
    setErrorMsg("");
    const form = new FormData(formEl);
    key.current ||= crypto.randomUUID();
    const payload = {
      nonce: key.current,
      lang: locale,
      name: String(form.get("name") || ""),
      phone: String(form.get("phone") || ""),
      message: String(form.get("message") || ""),
    };

    // Retry up to 3 times to handle Neon cold-start latency.
    let lastError = t("form.error");
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          setStatus("success");
          key.current = "";
          formEl.reset();
          return;
        }
        lastError = res.status === 422 ? t("lead.phone") + " (+998 90 123 45 67)" : t("form.error");
        break; // server responded with error — don't retry
      } catch {
        lastError = t("form.error");
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1200));
      }
    }
    setStatus("error");
    setErrorMsg(lastError);
  }

  return (
    <section id="contact" className="container-edge py-24 pb-40 md:py-32 md:pb-32">
      <div className="grid grid-cols-1 gap-14 md:grid-cols-2 md:gap-24">
        <div>
          <Reveal>
            <p className="eyebrow mb-5">{t("contact.eyebrow")}</p>
          </Reveal>
          <Reveal delay={80}>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.2rem)] leading-[1.08] text-ink">
              {t("contact.title")}
            </h2>
          </Reveal>
          <Reveal delay={150}>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted">
              {t("contact.text")}
            </p>
          </Reveal>

          <Reveal delay={210}>
            <div className="mt-10 space-y-4">
              <p className="eyebrow">{t("contact.with")}</p>
              <SocialLinks settings={settings} />
              <ConciergeLink kind="contact" />
              <a href={settings.phoneHref} className="group flex items-center gap-4 text-ink transition-colors hover:text-accent">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line transition-colors group-hover:border-ink">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M5 4h3l2 5-2 1c1 3 3 5 6 6l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                  </svg>
                </span>
                {settings.phone}
              </a>
            </div>
          </Reveal>
        </div>

        <Reveal delay={120}>
          {status === "success" ? (
            <div className="flex min-h-[18rem] flex-col items-start justify-center border border-line bg-surface p-10">
              <p className="mt-4 font-display text-2xl text-ink">{t("form.successTitle")}</p>
              <p className="mt-3 text-muted">{t("form.successText")}</p>
              <button type="button" onClick={() => setStatus("idle")} className="btn btn-ghost mt-8">
                {t("form.another")}
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-7">
              <div>
                <label htmlFor="name" className="eyebrow">{t("form.name")} *</label>
                <input id="name" name="name" maxLength={160} required className="field" placeholder={t("form.namePh")} />
              </div>
              <div>
                <label htmlFor="phone" className="eyebrow">{t("form.phone")} *</label>
                <input id="phone" name="phone" type="tel" required className="field" placeholder={t("form.phonePh")} />
              </div>
              <div>
                <label htmlFor="message" className="eyebrow">{t("form.message")} *</label>
                <textarea id="message" name="message" maxLength={4000} required rows={4} className="field resize-none" placeholder={t("form.messagePh")} />
              </div>

              {status === "error" && (
                <p className="text-sm text-red-500/90">{errorMsg || t("form.error")}</p>
              )}

              <button type="submit" disabled={status === "submitting"} className="btn btn-solid disabled:opacity-60">
                {status === "submitting" ? t("form.sending") : t("form.send")}
              </button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
