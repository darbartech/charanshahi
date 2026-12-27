import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { quotationCategories } from "@/db/schema";
import { ensureApiAuth, badRequest } from "@/lib/api";
import { asc, eq } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const rows = await db().select().from(quotationCategories).orderBy(asc(quotationCategories.sortOrder), asc(quotationCategories.id));
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return badRequest("नाम आवश्यक छ।");
  const existing = await db().select().from(quotationCategories).where(eq(quotationCategories.name, name)).limit(1);
  if (existing[0]) {
    if (!existing[0].active) {
      const [updated] = await db().update(quotationCategories).set({ active: true }).where(eq(quotationCategories.id, existing[0].id)).returning();
      return NextResponse.json(updated);
    }
    return badRequest("यो श्रेणी पहिले नै छ।");
  }
  const all = await db().select().from(quotationCategories);
  const [row] = await db().insert(quotationCategories).values({ name, sortOrder: all.length, active: true }).returning();
  return NextResponse.json(row, { status: 201 });
}
