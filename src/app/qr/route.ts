// Permanent URL printed on sewn labels. Keep independent of the gallery and database.
export const dynamic = "force-static";

export function GET() {
  return new Response(`<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Kashmir Decor · Aloqa</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#faf9f6;color:#142942;font:16px Arial,sans-serif}
main{max-width:460px;margin:auto;min-height:100svh;display:flex;flex-direction:column;justify-content:center;padding:28px 5%;padding-inline:min(5vw,24px)}
header{text-align:center;padding:40px 0;background:linear-gradient(#10263f70,#10263fc9),url(/assets/hero.jpg) center/cover,#142942;color:white;border-radius:20px;margin-bottom:22px}
h1{margin:0;font:normal clamp(30px,9vw,42px) Georgia,serif;letter-spacing:.14em;padding-left:.14em}
h1 span{display:block;font:12px Arial,sans-serif;letter-spacing:.64em;padding-left:.64em;margin-top:7px}
nav{display:grid;gap:10px}
a{color:inherit;text-decoration:none}
nav a{display:flex;align-items:center;gap:16px;padding:16px 19px;background:white;border:1px solid #dfdfda;border-radius:15px;min-height:74px}
nav a:first-child{background:#142942;color:white;border-color:#142942}
nav a:after{content:"↗";margin-left:auto;font-size:19px}
nav a:hover,nav a:focus-visible{outline:2px solid #b59b71;outline-offset:1px}
svg{width:24px;flex:none;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
small{display:block;font-size:13px;margin-top:4px;opacity:.78}
footer{text-align:center;margin-top:26px;font-size:14px;letter-spacing:.04em}
footer a{padding:12px}
</style>
</head>
<body>
<main>
<header><h1>KASHMIR <span>DECOR</span></h1></header>
<nav aria-label="Biz bilan bog‘lanish">
<a href="https://t.me/kashmir_decor">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 11 22 3l-4 18-7-5-4 3v-5zM7 14 17 8l-6 8"/></svg>
<span>Telegram’da yozish<small>Menejer bilan bog‘lanish</small></span></a>
<a href="tel:+998990790220">
<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4Q3 2 5 2h3l2 6-2 2q2 4 6 6l2-2 6 2v3q0 2-2 2C11 21 3 13 3 4Z"/></svg>
<span>Qo‘ng‘iroq qilish<small>+998 99 079 02 20</small></span></a>
<a href="https://www.instagram.com/kashmir_decor/">
<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.5" cy="6.5" r=".6"/></svg>
<span>Instagram<small>@kashmir_decor</small></span></a>
<a href="https://t.me/KashmirDecor_bot">
<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="14" rx="4"/><path d="M12 7V3h-2M8 12v2m8-2v2m-6 3h4"/></svg>
<span>Telegram bot<small>Ariza qoldirish</small></span></a>
</nav>
<footer><a href="/">kashmirdecor.uz ↗</a></footer>
</main>
</body>
</html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
