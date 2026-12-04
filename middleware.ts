import { NextResponse, type NextRequest } from "next/server";

function hasValidFirebaseSession(token?: string): boolean {
  if (!token) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    const projectId =
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "rnrfoods-2a7f2";
    const now = Math.floor(Date.now() / 1000);
    return (
      payload.aud === projectId &&
      typeof payload.exp === "number" &&
      payload.exp > now
    );
  } catch {
    return false;
  }
}

const CSRF_PROTECTED_PREFIXES = ["/api/admin", "/api/scanner/session", "/api/auth/session"];
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isCrossSiteRequest(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return true;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const expectedHost = (
        request.headers.get("x-forwarded-host") ||
        request.headers.get("host") ||
        request.nextUrl.host
      )
        .split(",")[0]
        .trim()
        .toLowerCase();
      if (expectedHost && originHost !== expectedHost) return true;
    } catch {
      return true;
    }
  }
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    STATE_CHANGING_METHODS.has(request.method) &&
    CSRF_PROTECTED_PREFIXES.some((p) => pathname.startsWith(p)) &&
    isCrossSiteRequest(request)
  ) {
    return NextResponse.json(
      { error: "Forbidden: cross-origin request rejected" },
      { status: 403 }
    );
  }

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/scanner") ||
    pathname.startsWith("/delivery")
  ) {
    return NextResponse.next({ request });
  }

  const token = request.cookies.get("fb_admin_session")?.value;
  const isLoggedIn = hasValidFirebaseSession(token);

  if (pathname === "/login") {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next({ request });
  }

  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
