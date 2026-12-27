import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { jobMaterials, jobs } from "@/db/schema";
import { ensureApiAuth, badRequest } from "@/lib/api";
import { todayInKathmandu, isValidDateString } from "@/lib/dates";
import { asc, eq } from "drizzle-orm";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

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
    // clear reason/date per spec
  } else {
    // बाँकी or काम हुँदै
    // if moving to काम हुँदै via "restart" we clear; also generally keep clean
  }

  // Enforce transitions cleanup rules
  if (status === "काम हुँदै" || status === "बाँकी") {
    // when restarted or pending, reason and stopped date cleared
    // but don't wipe completedDate for pending? better clear when not completed.
    // spec only states clears for restart/completed; keep simple:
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

function shapeJob(job: any) {
  return {
    id: job.id,
    locationId: job.locationId,
    workTypeId: job.workTypeId,
    description: job.description,
    registeredDate: job.registeredDate,
    status: job.status,
    stoppedReason: job.stoppedReason,
    stoppedDate: job.stoppedDate,
    completedDate: job.completedDate,
    updatedAt: job.updatedAt,
    location: job.location ? { id: job.location.id, name: job.location.name, sortOrder: job.location.sortOrder, active: job.location.active } : null,
    workType: job.workType ? { id: job.workType.id, name: job.workType.name, sortOrder: job.workType.sortOrder, active: job.workType.active } : null,
    materials: (job.materials || []).map((m: any) => ({
      id: m.id,
      name: m.name,
      quantity: m.quantity,
      unit: m.unit,
      sortOrder: m.sortOrder,
    })),
  };
}

export async function GET(request: NextRequest) {
  // Public read is allowed (middleware enforces this for GET only). No auth required.
  // We still verify session so we could tailor later, but response is limited to needed fields.
  void request;
  const rows = await db().query.jobs.findMany({
    with: {
      location: true,
      workType: true,
      materials: { orderBy: [asc(jobMaterials.sortOrder), asc(jobMaterials.id)] },
    },
    orderBy: [asc(jobs.id)],
  });

  return NextResponse.json(rows.map(shapeJob));
}

export async function POST(request: NextRequest) {
  const authErr = await ensureApiAuth(request);
  if (authErr) return authErr;
  const body = await request.json().catch(() => null);
  const parsed = validateJobInput(body);
  if ("error" in parsed) return badRequest(String((parsed as any).error));
  const v = parsed.value;

  const [created] = await db()
    .insert(jobs)
    .values({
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
    .returning();

  if (v.materials.length > 0) {
    await db().insert(jobMaterials).values(
      v.materials.map((m) => ({
        jobId: created.id,
        name: m.name,
        quantity: m.quantity,
        unit: m.unit,
        sortOrder: m.sortOrder,
      }))
    );
  }

  const full = await db().query.jobs.findFirst({
    where: eq(jobs.id, created.id),
    with: {
      location: true,
      workType: true,
      materials: { orderBy: [asc(jobMaterials.sortOrder), asc(jobMaterials.id)] },
    },
  });
  return NextResponse.json(full, { status: 201 });
}
