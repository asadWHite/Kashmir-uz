import { NextResponse, type NextRequest } from "next/server";
import { storefrontPath } from "@/lib/locale/routes";
import { SESSION_COOKIE, verifyToken } from "@/lib/session";

/**
 * Protects the /admin area and admin API routes using a signed JWT session.
 * Runs on the edge runtime. Only edge-safe code is imported here (jose +
 * session.ts); password verification happens exclusively in Node handlers.
 */

async function isAuthenticated(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return false;
  return (await verifyToken(token)) !== null;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const route = storefrontPath(pathname);
  if (route) {
    const url = req.nextUrl.clone();
    url.pathname = route.path;
    if (route.prefix === "ru") return NextResponse.redirect(url, 308);

    // Direct links take precedence over a previous language cookie. Retain
    // explicit x-locale requests from existing clients on legacy paths.
    const headers = new Headers(req.headers);
    const requested = headers.get("x-locale");
    const locale = route.prefix ?? (requested === "en" || requested === "uz" ? requested : "ru");
    headers.set("x-locale", locale);
    const options = { request: { headers } };
    const response = route.prefix ? NextResponse.rewrite(url, options) : NextResponse.next(options);
    response.headers.set("Content-Language", locale);
    return response;
  }

  if (pathname === "/admin/login") return NextResponse.next();
  if (pathname === "/api/auth/login" || pathname === "/api/auth/logout") {
    return NextResponse.next();
  }

  const authed = await isAuthenticated(req);

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!authed) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/admin")) {
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*", "/api/admin/:path*", "/api/auth/:path*",
    "/", "/collections", "/gallery", "/favorites", "/blinds/:path*",
    "/curtains/:path*", "/interiors/:path*", "/uz/:path*", "/en/:path*", "/ru/:path*",
  ],
};
