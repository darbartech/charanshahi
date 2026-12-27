import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { safeEqual } from "@/lib/password";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  let rl;
  try {
    rl = await rateLimit(`login:${ip}`, 10, 10 * 60 * 1000); // 10 attempts per 10 minutes
  } catch {
    return NextResponse.json({ error: "Server is not configured" }, { status: 500 });
  }
  if (!rl.ok) {
    return NextResponse.json(
      { error: "धेरै प्रयास भयो। केही बेर पछि फेरि प्रयास गर्नुहोस्।" },
      { status: 429 }
    );
  }

  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return NextResponse.json(
      { error: "Server is not configured" },
      { status: 500 }
    );
  }

  if (!password || !safeEqual(password, adminPassword)) {
    return NextResponse.json({ error: "पासवर्ड मिलेन।" }, { status: 401 });
  }

  const token = await createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
