import { todayInKathmandu, isValidDateString } from "./dates";

export const JOB_STATUSES = ["बाँकी", "काम हुँदै", "रोकिएको", "सम्पन्न"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export function normalizeStatus(value: unknown): JobStatus | null {
  return typeof value === "string" && (JOB_STATUSES as readonly string[]).includes(value)
    ? (value as JobStatus)
    : null;
}

function cleanText(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeMaterials(value: unknown) {
  if (!Array.isArray(value)) return [] as { name: string; quantity: string; unit: string; sortOrder: number }[];
  return value
    .map((m: any, i: number) => ({
      name: cleanText(m?.name),
      quantity: cleanText(m?.quantity),
      unit: cleanText(m?.unit),
      sortOrder: i,
    }))
    .filter((m) => m.name || m.quantity || m.unit);
}

export function validateJobInput(body: any) {
  const locationId = Number(body?.locationId);
  const workTypeId = Number(body?.workTypeId);
  const description = cleanText(body?.description);
  const registeredDate = cleanText(body?.registeredDate);
  const status = normalizeStatus(body?.status) ?? "बाँकी";
  const stoppedReason = cleanText(body?.stoppedReason);
  let stoppedDate = cleanText(body?.stoppedDate);
  let completedDate = cleanText(body?.completedDate);

  if (!Number.isFinite(locationId) || locationId <= 0) return { error: "स्थान छान्नुहोस्।" } as const;
  if (!Number.isFinite(workTypeId) || workTypeId <= 0) return { error: "कामको प्रकार छान्नुहोस्।" } as const;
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
    // clear reason/stopped date
    stoppedDate = "";
  } else {
    // बाँकी / काम हुँदै: clear stopped/completed
    stoppedDate = "";
    completedDate = "";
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

export type MaterialInput = { name: string; quantity: string; unit: string };
export function mergeMaterials(items: { name: string; quantity: string; unit: string; locationName: string }[]) {
  const map = new Map<string, { name: string; quantity: number | null; unit: string; locations: Set<string>; hasQty: boolean }>();
  for (const item of items) {
    const name = (item.name || "").trim();
    const unit = (item.unit || "").trim();
    const qtyRaw = (item.quantity || "").trim();
    if (!name && !unit && !qtyRaw) continue;
    const key = `${name.toLowerCase()}__${unit.toLowerCase()}`;
    const qtyNum = qtyRaw === "" ? null : Number(qtyRaw);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        name,
        quantity: qtyNum !== null && Number.isFinite(qtyNum) ? qtyNum : null,
        unit,
        locations: new Set(item.locationName ? [item.locationName] : []),
        hasQty: qtyNum !== null && Number.isFinite(qtyNum),
      });
    } else {
      if (item.locationName) existing.locations.add(item.locationName);
      if (qtyNum !== null && Number.isFinite(qtyNum)) {
        existing.quantity = (existing.quantity ?? 0) + qtyNum;
        existing.hasQty = true;
      }
    }
  }
  return Array.from(map.values()).map((v) => ({
    name: v.name,
    quantity: v.hasQty ? String(v.quantity ?? "") : "",
    unit: v.unit,
    locations: Array.from(v.locations),
  }));
}
