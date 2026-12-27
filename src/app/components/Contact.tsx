"use client";

import { useRef, useState } from "react";
import { useSettings, useT } from "./I18nProvider";
import { Icon } from "./Brand";
import { copy } from "./editorial";
import ConciergeLink from "./ConciergeLink";

export function Consult({
  children,
  beforeOpen,
}: {
  children: React.ReactNode;
  beforeOpen?: () => void;
}) {
  return (
    <button
      type="button"
      className="q-cta"
      aria-haspopup="dialog"
      onClick={() => {
        beforeOpen?.();
        document.querySelector<HTMLDialogElement>("#consultation")?.showModal();
      }}
    >
      {children}
    </button>
  );
}

type Status = "idle" | "submitting" | "success" | "error";

export default function Contact() {
  const { t, locale } = useT();
  const key = useRef("");
  const dialog = useRef<HTMLDialogElement>(null);
  const c = copy(locale);
  const settings = useSettings();
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Capture the element synchronously: React nulls `currentTarget` as soon as
    // the dispatch finishes, so it would be null after the first `await`.
    const formEl = e.currentTarget;
    if (status === "submitting") return;
    const values = new FormData(formEl);
    const digits = String(values.get("phone") || "")
      .trim()
      .replace(/[ ()-]/g, "");
    const valid = /^(?:\+?998)?\d{9}$/.test(digits);
    if (
      !valid ||
      !String(values.get("message") || "").trim() ||
      !String(values.get("name") || "").trim()
    ) {
      setStatus("error");
      setErrorMsg(valid ? c.required : c.phone);
      if (!valid)
        formEl.querySelector<HTMLInputElement>("input[type=tel]")?.focus();
      return;
    }
    setStatus("submitting");
    setErrorMsg("");
    const form = values;
    key.current ||= crypto.randomUUID();
    const payload = {
      nonce: key.current,
      lang: locale,
      name: String(form.get("name") || ""),
      phone: "+998" + digits.slice(-9),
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
        lastError = res.status === 422 ? c.phone : t("form.error");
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
    <dialog
      id="consultation"
      ref={dialog}
      className="q-dialog"
      aria-labelledby="consult-title"
    >
      <button
        type="button"
        className="q-icon"
        onClick={() => dialog.current?.close()}
        aria-label={c.close}
      >
        <Icon name="close" />
      </button>
      <p className="q-kicker">Kashmir Decor</p>
      <h2 id="consult-title">
        {status === "success" ? t("form.successTitle") : c.consult}
      </h2>
      {status === "success" ? (
        <div role="status">
          <p>{t("form.successText")}</p>
          <button className="q-cta" onClick={() => setStatus("idle")}>
            {t("form.another")}
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} aria-busy={status === "submitting"}>
          <fieldset disabled={status === "submitting"}>
            <label>
              {t("form.name")} *
              <input
                className="field"
                name="name"
                autoComplete="name"
                required
                maxLength={160}
              />
            </label>
            <label>
              {t("form.phone")} *
              <input
                className="field"
                type="tel"
                inputMode="tel"
                name="phone"
                autoComplete="tel"
                required
                maxLength={24}
                placeholder="+998 __ ___ __ __"
                aria-describedby="contact-error"
              />
            </label>
            <label>
              {t("form.message")} *
              <textarea
                className="field"
                name="message"
                maxLength={4000}
                rows={2}
                required
              />
            </label>
            <p role="alert" id="contact-error">
              {status === "error" && errorMsg}
            </p>
            <button className="q-cta" type="submit">
              {t(status === "submitting" ? "form.sending" : "form.send")}
              <Icon />
            </button>
          </fieldset>
        </form>
      )}
      <div className="q-direct">
        <a href={settings.phoneHref}>{settings.phone}</a>
        <ConciergeLink kind="measurement" />
      </div>
    </dialog>
  );
}
