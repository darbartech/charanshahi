import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { locations } from "@/db/schema";
import { ensureApiAuth, badRequest } from "@/lib/api";
import { asc, eq } from "drizzle-orm";

export async function GET(_request: NextRequest) {
  // Public read allowed; response limited to fields the screen needs.
  const rows = await db()
    .select({ id: locations.id, name: locations.name, sortOrder: locations.sortOrder, active: locations.active })
    .from(locations)
    .orderBy(asc(locations.sortOrder), asc(locations.id));
  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return badRequest("नाम आवश्यक छ।");
  const existing = await db().select().from(locations).where(eq(locations.name, name)).limit(1);
  if (existing[0]) {
    if (!existing[0].active) {
      const [updated] = await db().update(locations).set({ active: true }).where(eq(locations.id, existing[0].id)).returning();
      return NextResponse.json(updated);
    }
    return badRequest("यो स्थान पहिले नै छ।");
  }
  const max = await db().select().from(locations);
  const sortOrder = max.length;
  const [row] = await db().insert(locations).values({ name, sortOrder, active: true }).returning();
  return NextResponse.json(row, { status: 201 });
}
