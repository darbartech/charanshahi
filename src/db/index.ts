import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = neon(url);
  return drizzle(sql, { schema });
}

type DB = ReturnType<typeof getDb>;

let cached: DB | null = null;

export function db(): DB {
  if (!cached) cached = getDb();
  return cached;
}
