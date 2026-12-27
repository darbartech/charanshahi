import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { quotationCategories, quotationLocations, quotations, locations } from "@/db/schema";
import { ensureApiAuth, badRequest } from "@/lib/api";
import { asc, eq, inArray } from "drizzle-orm";

export async function GET(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;

  const rows = await db().query.quotations.findMany({
    with: {
      category: true,
      quotationLocations: { with: { location: true } },
    },
    orderBy: [asc(quotations.id)],
  });

  const shaped = rows.map((q) => ({
    id: q.id,
    categoryId: q.categoryId,
    categoryName: q.category?.name ?? "",
    fileName: q.fileName,
    blobUrl: q.blobUrl,
    blobPathname: q.blobPathname,
    contentType: q.contentType,
    size: q.size,
    createdAt: q.createdAt,
    updatedAt: q.updatedAt,
    locations: q.quotationLocations
      .map((ql) => ql.location)
      .filter(Boolean)
      .map((l) => ({ id: l!.id, name: l!.name })),
  }));

  return NextResponse.json(shaped);
}

export async function POST(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const body = await request.json().catch(() => null);

  const categoryId = Number(body?.categoryId);
  const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
  const blobUrl = typeof body?.blobUrl === "string" ? body.blobUrl.trim() : "";
  const blobPathname = typeof body?.blobPathname === "string" ? body.blobPathname.trim() : "";
  const contentType = typeof body?.contentType === "string" ? body.contentType : "";
  const size = Number(body?.size) || 0;
  const locationIds: number[] = Array.isArray(body?.locationIds)
    ? Array.from(new Set(body.locationIds.map((n: any) => Number(n)).filter((n: number) => Number.isFinite(n)))) as number[]
    : [];

  if (!Number.isFinite(categoryId)) return badRequest("श्रेणी छान्नुहोस्।");
  if (!fileName || !blobUrl || !blobPathname) return badRequest("फाइल जानकारी अपूर्ण छ।");

  const [cat] = await db().select().from(quotationCategories).where(eq(quotationCategories.id, categoryId)).limit(1);
  if (!cat) return badRequest("श्रेणी भेटिएन।");

  if (locationIds.length > 0) {
    const locRows = await db().select({ id: locations.id }).from(locations).where(inArray(locations.id, locationIds));
    if (locRows.length !== locationIds.length) return badRequest("स्थान मिलेन।");
  }

  // Prevent duplicates by blobPathname
  const [existing] = await db().select().from(quotations).where(eq(quotations.blobPathname, blobPathname)).limit(1);
  if (existing) {
    return NextResponse.json(existing);
  }

  const [created] = await db()
    .insert(quotations)
    .values({ categoryId, fileName, blobUrl, blobPathname, contentType, size, updatedAt: new Date() })
    .returning();

  if (locationIds.length > 0) {
    await db().insert(quotationLocations).values(
      locationIds.map((locationId) => ({ quotationId: created.id, locationId }))
    );
  }

  return NextResponse.json(created, { status: 201 });
}
