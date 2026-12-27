import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, inArray } from "drizzle-orm";
import { put } from "@vercel/blob";
import * as schema from "../src/db/schema";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");
if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.VERCEL_OIDC_TOKEN) {
  throw new Error("Blob credentials are not set (BLOB_READ_WRITE_TOKEN or VERCEL_OIDC_TOKEN). ");
}

const sql = neon(DATABASE_URL);
const db = drizzle(sql, { schema });

type Expected = {
  key: string;
  category: string;
  locations: string[]; // location names
  match: (name: string) => boolean;
};

const expected: Expected[] = [
  { key: "Spa (2083/01/31)", category: "एसी", locations: ["SPA"], match: (n) => /spa/i.test(n) && /2083|083/.test(n) },
  { key: "68 Lumbini-6 (2083/01/31)", category: "एसी", locations: ["LUMBINI"], match: (n) => /lumbini|68/i.test(n) },
  { key: "2nd floor coil sensor, 3 pcs (2083/05/07)", category: "एसी", locations: ["HOTEL ROOM – 2ND FLOOR"], match: (n) => /2nd|second|floor/i.test(n) && /3\s*pc|3pcs|3\s*pcs|coil/i.test(n) && /05\/?07|5\/?7|2083.?0?5.?0?7/.test(n) },
  { key: "2nd floor coil sensor, 1 pc (2083/07/11)", category: "एसी", locations: ["HOTEL ROOM – 2ND FLOOR"], match: (n) => /2nd|second|floor/i.test(n) && /1\s*pc|1pcs|1\s*pcs|coil/i.test(n) && /07\/?11|7\/?11|2083.?0?7.?11/.test(n) },
  { key: "Shish / Kailash hall (2083/06/11)", category: "एसी", locations: ["SISH", "KAILASH"], match: (n) => /(shish|sish)/i.test(n) || /kailash/i.test(n) },
  { key: "Pipe, wire, AC shifting (2083/02/12)", category: "एसी", locations: [], match: (n) => /pipe|wire|shift/i.test(n) },
  { key: "Drain motor (2083/01/22)", category: "एसी", locations: [], match: (n) => /drain/i.test(n) && /motor/i.test(n) },
  { key: "Drain sensor (2083/05/16)", category: "एसी", locations: [], match: (n) => /drain/i.test(n) && /sensor/i.test(n) },
  { key: "Fridge repair (2083/02/07)", category: "फ्रिज", locations: [], match: (n) => /fridge|refrigerator|freeze/i.test(n) },
];

function contentTypeFor(file: string) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "application/octet-stream";
}

async function main() {
  const dir = path.join(process.cwd(), "seed", "quotations");
  if (!fs.existsSync(dir)) {
    throw new Error(`Missing folder: ${dir}`);
  }
  const files = fs.readdirSync(dir).filter((f) => !f.startsWith("."));
  if (files.length === 0) {
    console.error("No files found in seed/quotations/.");
    console.error("Expected 9 quotation files. Place the files in seed/quotations/ and run again.");
    process.exit(1);
  }

  console.log("Files found:", files);

  // Match files to expected rows.
  const assignments = new Map<string, string>(); // expected.key -> filename
  const used = new Set<string>();

  // First pass: unique matches
  for (const exp of expected) {
    const matches = files.filter((f) => exp.match(f));
    if (matches.length === 1) {
      assignments.set(exp.key, matches[0]);
      used.add(matches[0]);
    }
  }
  // Second pass: unresolved
  const unresolved: string[] = [];
  for (const exp of expected) {
    if (assignments.has(exp.key)) continue;
    const matches = files.filter((f) => exp.match(f) && !used.has(f));
    if (matches.length === 1) {
      assignments.set(exp.key, matches[0]);
      used.add(matches[0]);
    } else if (matches.length === 0) {
      unresolved.push(`- ${exp.key}: no matching file`);
    } else {
      unresolved.push(`- ${exp.key}: multiple matching files (${matches.join(", ")})`);
    }
  }

  const unmatchedFiles = files.filter((f) => !used.has(f));

  if (unresolved.length > 0 || unmatchedFiles.length > 0) {
    console.error("Could not confidently match quotation files. Stopping without uploading.");
    if (unresolved.length) {
      console.error("Unresolved quotations:");
      unresolved.forEach((u) => console.error(u));
    }
    if (unmatchedFiles.length) {
      console.error("Unmatched files:");
      unmatchedFiles.forEach((f) => console.error(`- ${f}`));
    }
    console.error("\nPlease rename files to include clear keywords (spa, lumbini, 2nd floor 3pc 2083-05-07, 2nd floor 1pc 2083-07-11, shish/kailash, pipe wire shifting, drain motor, drain sensor, fridge) or tell me which file is which.");
    process.exit(1);
  }

  // Ensure categories/locations exist
  const catRows = await db.select().from(schema.quotationCategories);
  const locRows = await db.select().from(schema.locations);
  const catByName = new Map(catRows.map((c) => [c.name, c]));
  const locByName = new Map(locRows.map((l) => [l.name, l]));

  for (const exp of expected) {
    const fileName = assignments.get(exp.key)!;
    const cat = catByName.get(exp.category);
    if (!cat) throw new Error(`Category not found: ${exp.category}. Run npm run db:seed first.`);

    const locIds: number[] = [];
    for (const ln of exp.locations) {
      const loc = locByName.get(ln);
      if (!loc) throw new Error(`Location not found: ${ln}. Run npm run db:seed first.`);
      locIds.push(loc.id);
    }

    // Idempotency: skip if a quotation already exists for this seed key/file name in same category
    const existing = await db.select().from(schema.quotations).where(eq(schema.quotations.fileName, fileName));
    const existingMatch = existing.find((q) => q.categoryId === cat.id);
    if (existingMatch) {
      console.log(`skip (already exists): ${exp.key} -> ${fileName}`);
      continue;
    }

    const filePath = path.join(dir, fileName);
    const bytes = fs.readFileSync(filePath);
    const pathname = `quotations/${fileName}`;

    console.log(`uploading: ${fileName}`);
    const blob = await put(pathname, bytes, {
      access: "private",
      addRandomSuffix: false,
      contentType: contentTypeFor(fileName),
      allowOverwrite: false,
    });

    const [created] = await db
      .insert(schema.quotations)
      .values({
        categoryId: cat.id,
        fileName,
        blobUrl: blob.url,
        blobPathname: blob.pathname,
        contentType: contentTypeFor(fileName),
        size: bytes.length,
        updatedAt: new Date(),
      })
      .returning();

    if (locIds.length > 0) {
      await db.insert(schema.quotationLocations).values(
        locIds.map((locationId) => ({ quotationId: created.id, locationId }))
      );
    }

    console.log(`+ quotation: ${exp.key}`);
  }

  console.log("Quotation seed complete.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
