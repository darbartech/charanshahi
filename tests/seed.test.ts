import { describe, it, expect } from "vitest";
import fs from "node:fs";

describe("seed data", () => {
  const seed = fs.readFileSync("scripts/seed.ts", "utf8");

  it("contains exactly 63 jobs", () => {
    const matches = seed.match(/location: \"/g);
    expect(matches?.length).toBe(63);
  });

  it("has the expected per-location counts in order", () => {
    const counts: Record<string, number> = {};
    const re = /location: \"([^\"]+)\"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(seed))) counts[m[1]] = (counts[m[1]] || 0) + 1;
    expect(counts["HOTEL ROOM – 2ND FLOOR"]).toBe(1);
    expect(counts["GENERAL MAINTENANCE"]).toBe(4);
    expect(counts["SPA"]).toBe(6);
    expect(counts["GYM"]).toBe(2);
    expect(counts["BEV KITCHEN"]).toBe(4);
    expect(counts["BEV LOUNGE"]).toBe(8);
    expect(counts["LOBBY"]).toBe(8);
    expect(counts["SISH"]).toBe(6);
    expect(counts["LUMBINI"]).toBe(5);
    expect(counts["RANI"]).toBe(10);
    expect(counts["KAILASH"]).toBe(9);
  });

  it("is idempotent by checking for existing job before insert (no overwrite)", () => {
    expect(seed).toContain("never overwrite edited records");
    expect(seed).toContain("if (existing[0])");
    expect(seed).toContain("continue;");
    // ensure it does not update existing jobs
    expect(seed).not.toMatch(/update\(schema\.jobs\)/);
  });
});
