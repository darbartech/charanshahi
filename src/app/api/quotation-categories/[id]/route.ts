import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { quotationCategories } from "@/db/schema";
import { ensureApiAuth, notFound } from "@/lib/api";
import { eq } from "drizzle-orm";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const { id } = await context.params;
  const n = Number(id);
  if (!Number.isFinite(n)) return notFound();
  const [row] = await db().select().from(quotationCategories).where(eq(quotationCategories.id, n)).limit(1);
  if (!row) return notFound();
  await db().update(quotationCategories).set({ active: false }).where(eq(quotationCategories.id, n));
  return NextResponse.json({ ok: true });
}
