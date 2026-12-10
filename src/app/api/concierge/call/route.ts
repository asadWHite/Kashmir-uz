// The number stays in the URL fragment; this endpoint never receives or stores it.
export function GET() {
  return new Response(
    `<!doctype html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Kashmir Decor · Qo‘ng‘iroq</title>
<style>body{font:16px system-ui,sans-serif;background:#fff;color:#172233;min-height:90vh;display:grid;place-items:center;margin:0}main{text-align:center;padding:24px}h1{font-size:22px}a{display:inline-block;background:#19304d;color:#fff;padding:14px 24px;border-radius:10px;text-decoration:none;font-weight:600}p{color:#58616b}a[hidden]{display:none}</style></head>
<body><main><h1>KASHMIR DECOR</h1><p id="number">Telefon raqami mavjud emas.</p><a id="call" hidden>Qo‘ng‘iroq qilish</a></main>
<script>
(() => {
  let phone;
  try { phone = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  if (!/^\\+[1-9]\\d{7,14}$/.test(phone)) return;
  const call = document.getElementById("call");
  call.href = "tel:" + phone;
  call.hidden = false;
  document.getElementById("number").textContent = phone;
  // Some in-app browsers block automatic external navigation; keep the manual link.
  try { location.href = call.href; } catch {}
})();
</script></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
        "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      },
    },
  );
}
