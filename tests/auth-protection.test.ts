import { describe, it, expect, vi, beforeAll } from "vitest";
import { NextRequest } from "next/server";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-test-secret-test-secret-123";
  process.env.ADMIN_PASSWORD = "testpass";
});

const mockDb: any = {
  query: {
    jobs: { findMany: vi.fn().mockResolvedValue([]), findFirst: vi.fn().mockResolvedValue(null) },
    quotations: { findMany: vi.fn().mockResolvedValue([]) },
  },
  select: vi.fn(),
  from: vi.fn(),
  where: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
  insert: vi.fn(),
  values: vi.fn(),
  returning: vi.fn(),
  update: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};
mockDb.select.mockReturnValue(mockDb);
mockDb.from.mockReturnValue(mockDb);
mockDb.where.mockReturnValue(mockDb);
mockDb.limit.mockReturnValue(mockDb);
mockDb.orderBy.mockResolvedValue([]);
mockDb.insert.mockReturnValue(mockDb);
mockDb.values.mockReturnValue(mockDb);
mockDb.returning.mockResolvedValue([]);
mockDb.update.mockReturnValue(mockDb);
mockDb.set.mockReturnValue(mockDb);
mockDb.delete.mockReturnValue(mockDb);

vi.mock("@/db", () => ({ db: () => mockDb }));

import { GET as getJobs, POST as postJob } from "@/app/api/jobs/route";
import { PUT as putJob, DELETE as deleteJob } from "@/app/api/jobs/[id]/route";
import { GET as getLocations, POST as postLocation } from "@/app/api/locations/route";
import { DELETE as deleteLocation } from "@/app/api/locations/[id]/route";
import { GET as getWorkTypes, POST as postWorkType } from "@/app/api/work-types/route";
import { DELETE as deleteWorkType } from "@/app/api/work-types/[id]/route";
import { GET as getQuotations, POST as postQuotation } from "@/app/api/quotations/route";
import { DELETE as deleteQuotation } from "@/app/api/quotations/[id]/route";
import { GET as getQuotationCategories, POST as postQuotationCategory } from "@/app/api/quotation-categories/route";
import { DELETE as deleteQuotationCategory } from "@/app/api/quotation-categories/[id]/route";
import { GET as getFile } from "@/app/api/files/route";
import { POST as postUpload } from "@/app/api/quotations/upload/route";

function req(url: string, method = "GET", body?: any) {
  return new NextRequest(url, {
    method,
    body: body ? JSON.stringify(body) : undefined,
    headers: body ? { "content-type": "application/json" } : undefined,
  });
}
const p = { params: Promise.resolve({ id: "1" }) };

describe("Public read access", () => {
  it("allows a visitor to read jobs", async () => {
    mockDb.query.jobs.findMany.mockResolvedValueOnce([
      { id: 1, locationId: 1, workTypeId: 1, description: "x", registeredDate: "2026-12-25", status: "बाँकी", stoppedReason: null, stoppedDate: null, completedDate: null, updatedAt: new Date(), location: { id: 1, name: "LOBBY", sortOrder: 0, active: true }, workType: { id: 1, name: "अन्य", sortOrder: 0, active: true }, materials: [] },
    ]);
    const res = await getJobs(req("http://localhost/api/jobs"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
    expect(data[0].description).toBe("x");
  });

  it("allows a visitor to read locations", async () => {
    mockDb.orderBy.mockResolvedValueOnce([{ id: 1, name: "LOBBY", sortOrder: 0, active: true }]);
    const res = await getLocations(req("http://localhost/api/locations"));
    expect(res.status).toBe(200);
  });

  it("allows a visitor to read work types", async () => {
    mockDb.orderBy.mockResolvedValueOnce([{ id: 1, name: "अन्य", sortOrder: 0, active: true }]);
    const res = await getWorkTypes(req("http://localhost/api/work-types"));
    expect(res.status).toBe(200);
  });
});

describe("Write routes require auth", () => {
  it("rejects unauthenticated POST /api/jobs", async () => {
    expect((await postJob(req("http://localhost/api/jobs", "POST", { description: "x" }))).status).toBe(401);
  });
  it("rejects unauthenticated PUT /api/jobs/1", async () => {
    expect((await putJob(req("http://localhost/api/jobs/1", "PUT", { description: "x" }), p)).status).toBe(401);
  });
  it("rejects unauthenticated DELETE /api/jobs/1", async () => {
    expect((await deleteJob(req("http://localhost/api/jobs/1", "DELETE"), p)).status).toBe(401);
  });
  it("rejects unauthenticated POST /api/locations", async () => {
    expect((await postLocation(req("http://localhost/api/locations", "POST", { name: "X" }))).status).toBe(401);
  });
  it("rejects unauthenticated DELETE /api/locations/1", async () => {
    expect((await deleteLocation(req("http://localhost/api/locations/1", "DELETE"), p)).status).toBe(401);
  });
  it("rejects unauthenticated POST /api/work-types", async () => {
    expect((await postWorkType(req("http://localhost/api/work-types", "POST", { name: "X" }))).status).toBe(401);
  });
  it("rejects unauthenticated DELETE /api/work-types/1", async () => {
    expect((await deleteWorkType(req("http://localhost/api/work-types/1", "DELETE"), p)).status).toBe(401);
  });
});

describe("Quotation/file routes require auth", () => {
  it("rejects unauthenticated GET /api/quotations", async () => {
    expect((await getQuotations(req("http://localhost/api/quotations"))).status).toBe(401);
  });
  it("rejects unauthenticated POST /api/quotations", async () => {
    expect((await postQuotation(req("http://localhost/api/quotations", "POST", {}))).status).toBe(401);
  });
  it("rejects unauthenticated DELETE /api/quotations/1", async () => {
    expect((await deleteQuotation(req("http://localhost/api/quotations/1", "DELETE"), p)).status).toBe(401);
  });
  it("rejects unauthenticated GET /api/quotation-categories", async () => {
    expect((await getQuotationCategories(req("http://localhost/api/quotation-categories"))).status).toBe(401);
  });
  it("rejects unauthenticated POST /api/quotation-categories", async () => {
    expect((await postQuotationCategory(req("http://localhost/api/quotation-categories", "POST", { name: "X" }))).status).toBe(401);
  });
  it("rejects unauthenticated DELETE /api/quotation-categories/1", async () => {
    expect((await deleteQuotationCategory(req("http://localhost/api/quotation-categories/1", "DELETE"), p)).status).toBe(401);
  });
  it("rejects unauthenticated file download", async () => {
    expect((await getFile(req("http://localhost/api/files?url=https://example.private.blob.vercel-storage.com/x.pdf"))).status).toBe(401);
  });
  it("rejects unauthenticated upload token request", async () => {
    expect((await postUpload(req("http://localhost/api/quotations/upload", "POST", { type: "blob.generate-client-token", payload: { pathname: "x.pdf", callbackUrl: "http://localhost/api/quotations/upload", clientPayload: null, multipart: false } }))).status).toBe(401);
  });
});
