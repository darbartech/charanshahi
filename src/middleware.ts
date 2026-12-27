import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

const PUBLIC_PATHS = ["/login", "/api/auth/login"];

function isPublicRead(pathname: string, method: string) {
  if (method !== "GET" && method !== "HEAD") return false;
  if (pathname === "/") return true;
  // Public can read jobs, locations, work-types only (no quotations/files/categories).
  return (
    pathname === "/api/jobs" ||
    pathname === "/api/locations" ||
    pathname === "/api/work-types"
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname === "/bg.jpg" ||
    pathname === "/banner.jpg" ||
    pathname === "/icon.svg"
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.some((p) => pathname === p)) {
    return NextResponse.next();
  }

  // Vercel Blob upload-completed callback hits this route without our session.
  // The route itself enforces auth for token generation and verifies callbacks.
  if (pathname === "/api/quotations/upload") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const ok = await verifySessionToken(token);
  if (ok) return NextResponse.next();

  if (isPublicRead(pathname, method)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
