import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";

const hasDb = !!process.env.DATABASE_URL;

describe.skipIf(!hasDb)("seed twice (integration)", () => {
  it("runs seed twice without errors", () => {
    execSync("npx tsx scripts/seed.ts", { stdio: "inherit", env: process.env });
    execSync("npx tsx scripts/seed.ts", { stdio: "inherit", env: process.env });
    // if we got here without throwing, seeding twice is safe
    expect(true).toBe(true);
  }, 120000);
});
