import { createHash } from "node:crypto";

export const SEED_REGISTERED_DATE = "2026-12-25";

/** Stable, unique key for each seed job; matches the md5() expression in migration 0001. */
export function computeSeedKey(locationName: string, workTypeName: string, description: string, registeredDate = SEED_REGISTERED_DATE) {
  const raw = `${locationName}|${workTypeName}|${description}|${registeredDate}`;
  return `seed:${createHash("md5").update(raw, "utf8").digest("hex")}`;
}
