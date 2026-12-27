import { NextRequest, NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

function isAllowedBlobUrl(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const ok = await verifySessionToken(token);
  if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = request.nextUrl.searchParams.get("url");
  const download = request.nextUrl.searchParams.get("download") === "1";
  if (!url || !isAllowedBlobUrl(url)) {
    return NextResponse.json({ error: "Invalid file" }, { status: 400 });
  }

  const result = await get(url, { access: "private" });
  if (!result || result.statusCode !== 200 || !result.stream) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const headers = new Headers();
  headers.set("Content-Type", result.blob.contentType || "application/octet-stream");
  headers.set("Cache-Control", "private, max-age=60");
  const filename = url.split("/").pop() || "file";
  headers.set(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(filename)}`
  );

  return new NextResponse(result.stream as any, { status: 200, headers });
}
