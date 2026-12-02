import { NextResponse, type NextRequest } from "next/server";

function hasValidFirebaseSession(token?: string): boolean {
  if (!token) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const rawB64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = rawB64.padEnd(
      rawB64.length + ((4 - (rawB64.length % 4)) % 4),
      "="
    );
    const payload = JSON.parse(atob(padded));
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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/scanner") ||
    pathname.startsWith("/box/")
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
