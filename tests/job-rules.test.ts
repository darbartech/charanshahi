import { describe, it, expect, vi, beforeEach } from "vitest";
import { validateJobInput, mergeMaterials } from "../src/lib/job-rules";

describe("job status and reason transitions", () => {
  const base = {
    locationId: 1,
    workTypeId: 2,
    description: "Test job",
    registeredDate: "2026-12-25",
    materials: [],
  };

  it("defaults to बाँकी and clears stopped/completed fields", () => {
    const r = validateJobInput({ ...base, status: "बाँकी", stoppedReason: "x", stoppedDate: "2026-12-26", completedDate: "2026-12-27" });
    expect("value" in r).toBe(true);
    if ("value" in r) {
      expect(r.value!.status).toBe("बाँकी");
      expect(r.value!.stoppedReason).toBeNull();
      expect(r.value!.stoppedDate).toBeNull();
      expect(r.value!.completedDate).toBeNull();
    }
  });

  it("sets काम हुँदै and clears reason/date", () => {
    const r = validateJobInput({ ...base, status: "काम हुँदै", stoppedReason: "सामान आइनपुगेको", stoppedDate: "2026-12-26" });
    expect("value" in r).toBe(true);
    if ("value" in r) {
      expect(r.value!.status).toBe("काम हुँदै");
      expect(r.value!.stoppedReason).toBeNull();
      expect(r.value!.stoppedDate).toBeNull();
      expect(r.value!.completedDate).toBeNull();
    }
  });

  it("requires reason for रोकिएको", () => {
    const r = validateJobInput({ ...base, status: "रोकिएको", stoppedReason: "" });
    expect("error" in r).toBe(true);
    if ("error" in r) expect(r.error).toMatch(/कारण/);
  });

  it("sets रोकिएको with reason and stopped date, clears completed date", () => {
    const r = validateJobInput({ ...base, status: "रोकिएको", stoppedReason: "बजेट नभएको", stoppedDate: "2026-12-28", completedDate: "2026-12-29" });
    expect("value" in r).toBe(true);
    if ("value" in r) {
      expect(r.value!.status).toBe("रोकिएको");
      expect(r.value!.stoppedReason).toBe("बजेट नभएको");
      expect(r.value!.stoppedDate).toBe("2026-12-28");
      expect(r.value!.completedDate).toBeNull();
    }
  });

  it("sets सम्पन्न with completed date and clears reason/stopped date", () => {
    const r = validateJobInput({ ...base, status: "सम्पन्न", completedDate: "2026-12-30", stoppedReason: "x", stoppedDate: "2026-12-28" });
    expect("value" in r).toBe(true);
    if ("value" in r) {
      expect(r.value!.status).toBe("सम्पन्न");
      expect(r.value!.completedDate).toBe("2026-12-30");
      expect(r.value!.stoppedReason).toBeNull();
      expect(r.value!.stoppedDate).toBeNull();
    }
  });
});

describe("material totals merge", () => {
  it("merges by name+unit and sums quantities, showing locations", () => {
    const merged = mergeMaterials([
      { name: "COB Light 18W", quantity: "3", unit: "Pcs", locationName: "RANI" },
      { name: "COB Light 18W", quantity: "4", unit: "Pcs", locationName: "LUMBINI" },
      { name: "Tile", quantity: "1", unit: "वटा", locationName: "LOBBY" },
    ]);
    const cob = merged.find(m => m.name === "COB Light 18W");
    expect(cob).toBeTruthy();
    expect(cob?.quantity).toBe("7");
    expect(cob?.unit).toBe("Pcs");
    expect(cob?.locations.sort()).toEqual(["LUMBINI", "RANI"]);
  });

  it("keeps blank quantity as blank when no numeric quantities exist", () => {
    const merged = mergeMaterials([
      { name: "Bar Colour Light", quantity: "", unit: "", locationName: "BEV LOUNGE" },
    ]);
    expect(merged[0].quantity).toBe("");
  });
});
