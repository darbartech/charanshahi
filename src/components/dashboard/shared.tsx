import React from "react";

export type Location = { id: number; name: string; sortOrder: number; active: boolean };
export type WorkType = { id: number; name: string; sortOrder: number; active: boolean };
export type QuotationCategory = { id: number; name: string; sortOrder: number; active: boolean };
export type Material = { id?: number; name: string; quantity: string; unit: string; sortOrder?: number };
export type Job = {
  id: number;
  locationId: number;
  workTypeId: number;
  description: string;
  registeredDate: string;
  status: "बाँकी" | "काम हुँदै" | "रोकिएको" | "सम्पन्न";
  stoppedReason: string | null;
  stoppedDate: string | null;
  completedDate: string | null;
  updatedAt: string;
  location?: { id: number; name: string; active?: boolean };
  workType?: { id: number; name: string; active?: boolean };
  materials: Material[];
};
export type Quotation = {
  id: number;
  categoryId: number;
  categoryName: string;
  fileName: string;
  blobUrl: string;
  blobPathname: string;
  contentType: string;
  size: number;
  createdAt: string;
  locations: { id: number; name: string }[];
};

export type TabKey = "problems" | "summary" | "materials" | "quotations" | "settings";
export type StatusFilter = "all" | "बाँकी" | "काम हुँदै" | "रोकिएको" | "सम्पन्न";
export type GroupBy = "location" | "workType" | "newest";

export const TABS: { key: TabKey; label: string }[] = [
  { key: "problems", label: "समस्याहरू" },
  { key: "summary", label: "सारांश" },
  { key: "materials", label: "सामान सूची" },
  { key: "quotations", label: "कोटेसन" },
  { key: "settings", label: "स्थान र विभाग" },
];
export const STATUS_OPTIONS = ["बाँकी", "काम हुँदै", "रोकिएको", "सम्पन्न"] as const;
export const STOP_REASONS = ["सामान आइनपुगेको", "बजेट नभएको", "मिस्त्री नआएको", "स्वीकृति बाँकी"];

export function todayKathmandu() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function JOB_FORM_EMPTY() {
  return {
    locationId: "",
    workTypeId: "",
    description: "",
    registeredDate: todayKathmandu(),
    status: "बाँकी" as Job["status"],
    stoppedReason: "",
    stoppedDate: "",
    completedDate: "",
    materials: [] as Material[],
  };
}

export function fmtDate(d?: string | null) {
  return d || "-";
}

export function statusBadge(status: Job["status"]) {
  const cls =
    status === "सम्पन्न" ? "status status-done" :
    status === "काम हुँदै" ? "status status-progress" :
    status === "रोकिएको" ? "status status-stopped" : "status status-pending";
  return <span className={cls}><span className="status-dot" aria-hidden="true"></span>{status}</span>;
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error((data as any).error || "Request failed");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data as T;
}

export function mergeMaterialsForJobs(jobs: Job[]) {
  const map = new Map<string, { name: string; quantity: number | null; unit: string; locations: Set<string>; hasQty: boolean }>();
  for (const job of jobs) {
    const loc = job.location?.name || "";
    for (const m of job.materials || []) {
      const name = (m.name || "").trim();
      const unit = (m.unit || "").trim();
      if (!name && !unit && !(m.quantity || "").trim()) continue;
      const key = `${name.toLowerCase()}__${unit.toLowerCase()}`;
      const qtyRaw = (m.quantity || "").trim();
      const qtyNum = qtyRaw === "" ? null : Number(qtyRaw);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          name,
          quantity: qtyNum !== null && Number.isFinite(qtyNum) ? qtyNum : null,
          unit,
          locations: new Set(loc ? [loc] : []),
          hasQty: qtyNum !== null && Number.isFinite(qtyNum),
        });
      } else {
        if (loc) existing.locations.add(loc);
        if (qtyNum !== null && Number.isFinite(qtyNum)) {
          existing.quantity = (existing.quantity ?? 0) + qtyNum;
          existing.hasQty = true;
        }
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

export function fileIsPdf(q: Quotation) {
  return (q.contentType || "").toLowerCase().includes("pdf") || q.fileName.toLowerCase().endsWith(".pdf");
}
