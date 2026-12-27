import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { locations } from "@/db/schema";
import { ensureApiAuth, notFound } from "@/lib/api";
import { eq } from "drizzle-orm";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const { id } = await context.params;
  const locId = Number(id);
  if (!Number.isFinite(locId)) return notFound();
  const [row] = await db().select().from(locations).where(eq(locations.id, locId)).limit(1);
  if (!row) return notFound();
  // Soft delete to keep old records intact
  await db().update(locations).set({ active: false }).where(eq(locations.id, locId));
  return NextResponse.json({ ok: true });
}
