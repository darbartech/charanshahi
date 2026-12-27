import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { jobMaterials, jobs } from "@/db/schema";
import { ensureApiAuth, badRequest, conflict, notFound } from "@/lib/api";
import { todayInKathmandu, isValidDateString } from "@/lib/dates";
import { and, asc, eq, exists, sql } from "drizzle-orm";

const STATUSES = ["बाँकी", "काम हुँदै", "रोकिएको", "सम्पन्न"] as const;
type Status = (typeof STATUSES)[number];

function normalizeStatus(value: unknown): Status | null {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value)
    ? (value as Status)
    : null;
}
function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
function normalizeMaterials(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((m: any, i: number) => ({
      name: cleanText(m?.name),
      quantity: cleanText(m?.quantity),
      unit: cleanText(m?.unit),
      sortOrder: i,
    }))
    .filter((m) => m.name || m.quantity || m.unit);
}
function validateJobInput(body: any) {
  const locationId = Number(body?.locationId);
  const workTypeId = Number(body?.workTypeId);
  const description = cleanText(body?.description);
  const registeredDate = cleanText(body?.registeredDate);
  const status = normalizeStatus(body?.status) ?? "बाँकी";
  const stoppedReason = cleanText(body?.stoppedReason);
  let stoppedDate = cleanText(body?.stoppedDate);
  let completedDate = cleanText(body?.completedDate);

  if (!Number.isFinite(locationId)) return { error: "स्थान छान्नुहोस्।" } as const;
  if (!Number.isFinite(workTypeId)) return { error: "कामको प्रकार छान्नुहोस्।" } as const;
  if (!description) return { error: "विवरण आवश्यक छ।" } as const;
  if (!isValidDateString(registeredDate)) return { error: "दर्ता मिति मिलेन।" } as const;
  if (stoppedDate && !isValidDateString(stoppedDate)) return { error: "रोकिएको मिति मिलेन।" } as const;
  if (completedDate && !isValidDateString(completedDate)) return { error: "सम्पन्न मिति मिलेन।" } as const;

  if (status === "रोकिएको") {
    if (!stoppedReason) return { error: "रोकिएको कामको कारण आवश्यक छ।" } as const;
    if (!stoppedDate) stoppedDate = todayInKathmandu();
    completedDate = "";
  } else if (status === "सम्पन्न") {
    if (!completedDate) completedDate = todayInKathmandu();
  }

  return {
    value: {
      locationId,
      workTypeId,
      description,
      registeredDate,
      status,
      stoppedReason: status === "रोकिएको" ? stoppedReason : null,
      stoppedDate: status === "रोकिएको" ? stoppedDate : null,
      completedDate: status === "सम्पन्न" ? completedDate : null,
      materials: normalizeMaterials(body?.materials),
    },
  } as const;
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const { id } = await context.params;
  const jobId = Number(id);
  if (!Number.isFinite(jobId)) return notFound();

  const body = await request.json().catch(() => null);
  const parsed = validateJobInput(body);
  if ("error" in parsed) return badRequest(String((parsed as any).error));
  const v = parsed.value;

  const [existing] = await db().select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
  if (!existing) return notFound();

  const expected = typeof body?.expectedUpdatedAt === "string" ? body.expectedUpdatedAt : null;
  if (expected) {
    const expectedTime = new Date(expected).getTime();
    const actualTime = new Date(existing.updatedAt).getTime();
    if (Number.isFinite(expectedTime) && expectedTime !== actualTime) {
      return conflict("यो रेकर्ड अरूले परिवर्तन गरेको छ। कृपया नयाँ डाटा हेरेर फेरि प्रयास गर्नुहोस्।");
    }
  }

  await db()
    .update(jobs)
    .set({
      locationId: v.locationId,
      workTypeId: v.workTypeId,
      description: v.description,
      registeredDate: v.registeredDate,
      status: v.status,
      stoppedReason: v.stoppedReason,
      stoppedDate: v.stoppedDate,
      completedDate: v.completedDate,
      updatedAt: new Date(),
    })
    .where(eq(jobs.id, jobId));

  await db().delete(jobMaterials).where(eq(jobMaterials.jobId, jobId));
  if (v.materials.length > 0) {
    await db().insert(jobMaterials).values(
      v.materials.map((m) => ({
        jobId,
        name: m.name,
        quantity: m.quantity,
        unit: m.unit,
        sortOrder: m.sortOrder,
      }))
    );
  }

  const full = await db().query.jobs.findFirst({
    where: eq(jobs.id, jobId),
    with: {
      location: true,
      workType: true,
      materials: { orderBy: [asc(jobMaterials.sortOrder), asc(jobMaterials.id)] },
    },
  });
  return NextResponse.json(full);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const { id } = await context.params;
  const jobId = Number(id);
  if (!Number.isFinite(jobId)) return notFound();
  const [existing] = await db().select().from(jobs).where(eq(jobs.id, jobId)).limit(1);
  if (!existing) return notFound();
  await db().delete(jobs).where(eq(jobs.id, jobId));
  return NextResponse.json({ ok: true });
}
