import { NextRequest, NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as HandleUploadBody;

  // Only the token-generation request comes from our authenticated browser.
  // The upload-completed callback comes from Vercel.
  if (body.type === "blob.generate-client-token") {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const ok = await verifySessionToken(token);
    if (!ok) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        return {
          allowedContentTypes: [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif",
          ],
          addRandomSuffix: true,
          maximumSizeInBytes: 32 * 1024 * 1024,
        };
      },
      onUploadCompleted: async () => {
        // Metadata is saved by the client via POST /api/quotations after upload.
      },
    });
    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload token error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
