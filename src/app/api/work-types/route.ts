import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { workTypes } from "@/db/schema";
import { ensureApiAuth, badRequest } from "@/lib/api";
import { asc, eq } from "drizzle-orm";

export async function GET(_request: NextRequest) {
  // Public read allowed; response limited to fields the screen needs.
  const rows = await db()
    .select({ id: workTypes.id, name: workTypes.name, sortOrder: workTypes.sortOrder, active: workTypes.active })
    .from(workTypes)
    .orderBy(asc(workTypes.sortOrder), asc(workTypes.id));
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return badRequest("नाम आवश्यक छ।");
  const existing = await db().select().from(workTypes).where(eq(workTypes.name, name)).limit(1);
  if (existing[0]) {
    if (!existing[0].active) {
      const [updated] = await db().update(workTypes).set({ active: true }).where(eq(workTypes.id, existing[0].id)).returning();
      return NextResponse.json(updated);
    }
    return badRequest("यो कामको प्रकार पहिले नै छ।");
  }
  const all = await db().select().from(workTypes);
  const [row] = await db().insert(workTypes).values({ name, sortOrder: all.length, active: true }).returning();
  return NextResponse.json(row, { status: 201 });
}
