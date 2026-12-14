import { readFileSync } from "node:fs";
import { join } from "node:path";

// Permanent URL on sewn labels. Build one static document without the gallery or client JS.
export const dynamic = "force-static";

const arrow = '<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>';

export function GET() {
  // Use the same typeface as the storefront without an extra request on mobile.
  const cyrillic = readFileSync(
    join(process.cwd(), "node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-cyrillic-500-normal.woff2"),
  ).toString("base64");
  const font = readFileSync(
    join(process.cwd(), "node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal.woff2"),
  ).toString("base64");

  return new Response(`<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#efe3d3">
<meta name="robots" content="noindex">
<title>Kashmir Decor · Свяжитесь с нами</title>
<link rel="icon" href="/icon.svg">
<link rel="preload" as="image" href="/assets/invite-room.webp">
<style>
@font-face {
  font-family: "Cormorant Garamond";
  src: url("data:font/woff2;base64,${font}") format("woff2");
  font-display: swap;
  font-weight: 500;
}
@font-face {
  font-family: "Cormorant Garamond";
  src: url("data:font/woff2;base64,${cyrillic}") format("woff2");
  font-display: swap;
  font-weight: 500;
  unicode-range: U+0400-04FF;
}
* { box-sizing: border-box }
:root {
  --paper: #fbf8f2;
  --ink: #35261e;
  --muted: #715f52;
  --line: #ded2c2;
  --ease: cubic-bezier(.2,.74,.23,1);
  --seam: 30px;
}
body,h1,h2 { margin: 0 }
body {
  color: var(--ink);
  background: var(--paper);
  font: 16px/1.3 -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
}
main { min-height: 100vh; min-height: 100svh; display: flex; flex-direction: column }
a { color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; touch-action: manipulation }
a:focus-visible { outline: 3px solid #946422; outline-offset: 4px }
svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; flex: none }
h1,h2 { font-family: "Cormorant Garamond", "Times New Roman", serif; font-weight: 500 }

.scene {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  container-type: size;
  background: #d7bfa4;
  flex: 1 0 235px;
  flex-basis: clamp(225px, min(76vw, 35svh), 510px);
  margin-bottom: calc(-1 * var(--seam));
}
.room {
  position: absolute;
  inset: 0;
  background: url(/assets/invite-room.webp) 50% 47%/cover no-repeat;
}
.wordmark {
  position: absolute;
  left: 28%;
  top: 26%;
  transform: translate(-50%, -50%);
  text-align: center;
  color: #302017;
  font-size: 7vw;
  font-size: min(8.85cqw, 9.8cqh);
  line-height: 1;
  letter-spacing: .08em;
  padding-left: .08em;
  white-space: nowrap;
}
.mark {
  display: block;
  width: 1.6em;
  height: auto;
  margin: 0 auto .42em;
}
.decor {
  display: flex;
  align-items: center;
  gap: 1.35em;
  margin: .95em auto 0;
  width: 88%;
  font: 500 .31em/1 Arial, sans-serif;
  letter-spacing: .47em;
}
.decor::before,.decor::after { content: ""; flex: 1; height: 1px; background: currentColor; opacity: .5 }
.decor::after { margin-left: -.47em }

.sheet {
  position: relative;
  border-radius: var(--seam) var(--seam) 0 0;
  background: var(--paper);
  padding: clamp(22px, 3.6svh, 36px) max(5.5vw, 16px) max(12px,env(safe-area-inset-bottom));
  display: grid;
  place-items: center;
}
.inner { width: min(100%,460px); min-width: 0 }
h2 {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  font-size: clamp(25px,8vw,34px);
  letter-spacing: -.02em;
  line-height: 1.15;
  margin-bottom: clamp(16px, 2.6svh, 26px);
}
h2::before,h2::after { content:""; height:1px; flex:1; background: var(--line) }
nav { display: grid; gap: 10px }
.action {
  display: flex;
  align-items: center;
  position: relative;
  overflow: hidden;
  gap: clamp(10px,3.5vw,14px);
  padding: 11px 18px 11px 13px;
  min-height: clamp(64px,8.7svh,78px);
  border-radius: 19px;
  border: 1px solid #e8dfd3;
  background: #fffdf9;
  box-shadow: 0 3px 9px #54381306;
}
.icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: #735237;
  background: linear-gradient(135deg,#f1e6d7,#f8f2ea);
}
.label { font-weight: 500; letter-spacing: -.018em }
small { display: block; font-weight: 400; font-size: 13px; color: var(--muted); margin-top: 3px; letter-spacing: .005em }
.arrow { margin-left: auto; color: #8a7053; width: 20px; height: 20px }
.primary {
  color: #fffaf2;
  border-color: transparent;
  background: linear-gradient(115deg,#574032,#342319 78%) border-box;
  box-shadow: 0 6px 16px -6px #4a291b59;
}
.primary .icon { color: #ffe7c5; background: #ffedce1f; border: 1px solid #ffe6c523 }
.primary small,.primary .arrow { color: #eddcc6 }
footer { text-align: center; margin-top: 12px }
footer a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--muted);
  font-size: 14px;
  letter-spacing: .015em;
  min-height: 44px;
}
footer svg { width: 17px; height: 17px }

@media (max-height:730px) and (max-width:759px) {
  .sheet { padding-top: 18px; padding-bottom: max(6px,env(safe-area-inset-bottom)) }
  nav { gap: 7px }
  .action { min-height: 57px; padding-block: 8px; border-radius: 16px }
  .icon { width: 38px; height: 38px }
  h2 { margin-bottom: 14px; font-size: 26px }
  footer { margin-top: 4px }
}
@media (min-width:760px), (min-width:600px) and (orientation: landscape) {
  main { flex-direction: row }
  .scene { flex: 1; margin: 0 }
  .sheet { flex: 0 0 max(390px,48%); border-radius: 0; padding: 40px max(5vw,env(safe-area-inset-right)) 40px 5vw }
  .inner { width: min(100%,440px) }
  .wordmark { top: 26.5%; font-size: 4vw; font-size: min(8.85cqw,9.8cqh) }
  h2 { font-size: clamp(28px, 2.8vw, 40px); margin-bottom: 36px }
  nav { gap: 14px }
  .action { min-height: 80px; font-size: 17px; padding-inline: 18px 24px; gap: 18px }
  footer { margin-top: 24px }
}

/* Keep the wordmark on the clear portion of the wall as the photograph crops. */
@container (aspect-ratio > 1/1) {
  .wordmark { top: 23%; font-size: 9.5cqh }
  .room { background-position-y: 43% }
}
@container (aspect-ratio < 1/2) {
  .room { background-position-x: 18% }
}
@media (min-width:600px) and (orientation: landscape) and (max-height:600px) {
  .sheet { flex-basis: max(345px,48%); padding: 14px max(3vw,env(safe-area-inset-right)) 14px 3vw }
  nav { gap: 6px }
  .action { min-height: 54px; padding: 6px 14px; font-size: 15px; border-radius: 15px }
  .icon { width: 36px; height: 36px }
  h2 { font-size: 26px; margin-bottom: 12px }
  footer { margin-top: 4px }
}

@media (prefers-reduced-motion: no-preference) {
  /* Mirror the fabric, then gather both panels away from the center. */
  .wing {
    position: absolute;
    inset: 0 49.8% 0 0;
    background: url(/assets/curtain-01.jpg) left top / 155% 133% no-repeat,
                repeating-linear-gradient(93deg,#4d3728,#bfa58a 8%,#36241a 15%);
    box-shadow: 5px 0 26px #200d045e;
    animation: open 1.4s cubic-bezier(.54,.02,.18,1) both;
    pointer-events: none;
  }
  .wing.right { inset: 0 0 0 49.8%; --mirror: -1 }
  @keyframes open {
    0% { transform: scaleX(var(--mirror,1)) translateX(0) scaleX(1) }
    65% { opacity: 1 }
    100% { transform: scaleX(var(--mirror,1)) translateX(-67%) scaleX(.23); opacity: 0; visibility: hidden }
  }
  .room { animation: settle 2.6s var(--ease) both }
  @keyframes settle { from { transform: scale(1.08) } }
  .wordmark { animation: ink 1s .36s var(--ease) both }
  @keyframes ink { from { opacity: 0; translate: 0 10px } }
  .action { transition: transform .24s var(--ease), box-shadow .24s, border-color .24s }
  .arrow,.icon { transition: transform .32s var(--ease) }
  .primary::after {
    content: "";
    pointer-events: none;
    position: absolute;
    inset: 0;
    background: linear-gradient(110deg, transparent 30%, #ffe7bd22, transparent 70%);
    transform: translateX(-100%);
    animation: glint 1.35s .5s var(--ease);
  }
  @keyframes glint { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
  .action,footer { animation: rise .56s var(--ease) backwards }
  .action:nth-child(2) { animation-delay: .06s }
  .action:nth-child(3) { animation-delay: .12s }
  .action:nth-child(4) { animation-delay: .18s }
  footer { animation-delay: .24s }
  @keyframes rise { from { opacity: .3; transform: translateY(12px) } }
  @media (hover:hover) {
    .action:hover { transform: translateY(-2px); box-shadow: 0 10px 24px -10px #49301d3d; border-color: #c3aa8a }
    .action:hover .arrow { transform: translate(2px,-2px) }
    .action:hover .icon { transform: scale(1.06) }
    footer a:hover { color: var(--ink) }
  }
  .action:active { transform: scale(.978) }
  .action:active .icon { transform: scale(.91) }
}
</style>
</head>
<body>
<main>
  <header class="scene">
    <div class="room"></div>
    <h1 class="wordmark"><img class="mark" src="/assets/intro-curtain-mark-transparent.webp" width="1200" height="564" alt="">KASHMIR <span class="decor">DECOR</span></h1>
    <div class="wing"></div><div class="wing right"></div>
  </header>
  <section class="sheet">
    <div class="inner">
      <h2>Свяжитесь с нами</h2>
      <nav aria-label="Контакты">
        <a class="action primary" href="https://t.me/kashmir_decor">
          <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M2 10.7 20.7 3c1.4-.5 2 .2 1.7 1.7l-3.1 15c-.3 1.4-1.1 1.7-2.3.9l-6.6-4.8c-1-.7-.9-1.2-.1-2l7.4-7c.5-.5.1-.7-.4-.4L8.2 12.6c-.8.5-1.4.6-2.3.3l-3.9-1.1c-.9-.3-.9-.8 0-1.1Z"/></svg></span>
          <span class="label">Написать менеджеру<small>Telegram · @kashmir_decor</small></span>
          ${arrow}
        </a>
        <a class="action" href="tel:+998990790220">
          <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3.2 3.4c1-1 3.5-1.3 4.4.1l2 3.3c.7 1.3-.4 2.4-1.5 3.5a15 15 0 0 0 5.6 5.6c1.1-1.1 2.2-2.2 3.5-1.5l3.3 2c1.4.9 1.1 3.4.1 4.4C17 24.4-.4 7 3.2 3.4Z"/></svg></span>
          <span class="label">Позвонить<small>+998 99 079 02 20</small></span>
          ${arrow}
        </a>
        <a class="action" href="https://www.instagram.com/kashmir_decor/">
          <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2.8" y="2.8" width="18.4" height="18.4" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.6" cy="6.5" r="1.15" stroke="none" fill="currentColor"/></svg></span>
          <span class="label">Instagram<small>@kashmir_decor</small></span>
          ${arrow}
        </a>
        <a class="action" href="https://t.me/KashmirDecor_bot">
          <span class="icon"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="6.5" width="18" height="13.5" rx="5"/><path d="M12 6V3M8.5 12v2m7-2v2M1 12v3m22-3v3M11 17h2"/><circle cx="12" cy="2.5" r=".8"/></svg></span>
          <span class="label">Telegram-бот<small>Оставить заявку</small></span>
          ${arrow}
        </a>
      </nav>
      <footer>
        <a href="/"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M3 12h18"/></svg>kashmirdecor.uz</a>
      </footer>
    </div>
  </section>
</main>
</body>
</html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Language": "ru" },
  });
}
