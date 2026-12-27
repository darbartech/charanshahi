import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { quotations } from "@/db/schema";
import { ensureApiAuth, notFound } from "@/lib/api";
import { eq } from "drizzle-orm";
import { del } from "@vercel/blob";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const { id } = await context.params;
  const qId = Number(id);
  if (!Number.isFinite(qId)) return notFound();
  const [row] = await db().select().from(quotations).where(eq(quotations.id, qId)).limit(1);
  if (!row) return notFound();

  // Try deleting blob; ignore failure so DB record can still be removed.
  try {
    if (row.blobUrl) await del(row.blobUrl);
  } catch {
    // ignore
  }

  await db().delete(quotations).where(eq(quotations.id, qId));
  return NextResponse.json({ ok: true });
}
