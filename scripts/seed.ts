import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, sql } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { computeSeedKey, SEED_REGISTERED_DATE } from "../src/lib/seed-key";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");

const client = neon(DATABASE_URL);
const db = drizzle(client, { schema });

const locationNames = [
  "HOTEL ROOM – 2ND FLOOR",
  "GENERAL MAINTENANCE",
  "SPA",
  "GYM",
  "BEV KITCHEN",
  "BEV LOUNGE",
  "LOBBY",
  "SISH",
  "LUMBINI",
  "RANI",
  "KAILASH",
  "RESTAURANT",
  "BANQUET",
];

const workTypeNames = [
  "प्लम्बिङ",
  "काठको काम",
  "बत्ती / बिजुली",
  "एसी",
  "फ्रिज",
  "कोल्ड स्टोर",
  "सोलार हिटर",
  "लिफ्ट",
  "रङरोगन",
  "सिसा / ढोका",
  "टायल / मार्बल",
  "मेसिन / उपकरण",
  "अन्य",
];

const quotationCategoryNames = [
  "सोलार हिटर",
  "फ्रिज",
  "कोल्ड स्टोर",
  "एसी",
  "लिफ्ट",
  "अन्य",
];

type SeedMaterial = { name: string; quantity: string; unit: string };
type SeedJob = { location: string; description: string; workType: string; materials: SeedMaterial[] };

function m(name: string, quantity = "", unit = ""): SeedMaterial {
  return { name, quantity, unit };
}

const seedJobs: SeedJob[] = [
  // HOTEL ROOM – 2ND FLOOR (1)
  { location: "HOTEL ROOM – 2ND FLOOR", description: "AC सञ्चालन बिग्रिएको (2nd Floor)", workType: "एसी", materials: [] },

  // GENERAL MAINTENANCE (4)
  { location: "GENERAL MAINTENANCE", description: "Water Solar Heater बिग्रिएको", workType: "सोलार हिटर", materials: [] },
  { location: "GENERAL MAINTENANCE", description: "Spa र Gym को Wire चेन्ज गर्नुपर्ने (4 core 16mm avobe)", workType: "बत्ती / बिजुली", materials: [] },
  { location: "GENERAL MAINTENANCE", description: "Block 'B' को बत्तीको पोलमा Diyo फेर्नुपर्ने", workType: "बत्ती / बिजुली", materials: [] },
  { location: "GENERAL MAINTENANCE", description: "Generator (125 KVA) को Engine बिग्रिएको", workType: "मेसिन / उपकरण", materials: [] },

  // SPA (6)
  { location: "SPA", description: "Counter को AC बिग्रिएको (१)", workType: "एसी", materials: [] },
  { location: "SPA", description: "(Pancy room) AC को Mother Board नभएको", workType: "एसी", materials: [m("AC Mother Board", "1", "वटा")] },
  { location: "SPA", description: "Rose को AC को Wire परिवर्तन गर्नुपर्ने", workType: "एसी", materials: [] },
  { location: "SPA", description: "Sauna को हिटर रड बदल्नुपर्ने", workType: "मेसिन / उपकरण", materials: [m("Sauna हिटर रड", "1", "वटा")] },
  { location: "SPA", description: "Spa को (Glass Door) मर्मत गर्नुपर्ने", workType: "सिसा / ढोका", materials: [] },
  { location: "SPA", description: "Bathtub को Shampoo राख्ने र्‍याक बनाउनुपर्ने", workType: "अन्य", materials: [] },

  // GYM (2)
  { location: "GYM", description: "Running Machine बिग्रिएको (१)", workType: "मेसिन / उपकरण", materials: [] },
  { location: "GYM", description: "Cycle Machine बिग्रिएको (१)", workType: "मेसिन / उपकरण", materials: [] },

  // BEV KITCHEN (4)
  { location: "BEV KITCHEN", description: "Water Mixer (धारा) को Handle बिग्रिएको", workType: "प्लम्बिङ", materials: [m("Water Mixer Handle", "3", "Pcs")] },
  { location: "BEV KITCHEN", description: "Chimney बिग्रिएको (बाहिर जाने पाइप जडान गर्नुपर्ने)", workType: "मेसिन / उपकरण", materials: [] },
  { location: "BEV KITCHEN", description: "Adjust Fan बिग्रिएको (१)", workType: "बत्ती / बिजुली", materials: [] },
  { location: "BEV KITCHEN", description: "चिज maker Machine को Button बिग्रिएको", workType: "मेसिन / उपकरण", materials: [m("चिज maker Button", "1", "वटा")] },

  // BEV LOUNGE (8)
  { location: "BEV LOUNGE", description: "Bar को Colour Light बिग्रेको, Wire तथा Light परिवर्तन गर्नुपर्ने", workType: "बत्ती / बिजुली", materials: [m("Bar Colour Light", "", "")] },
  { location: "BEV LOUNGE", description: "Orchid को AC बिग्रिएको (१)", workType: "एसी", materials: [] },
  { location: "BEV LOUNGE", description: "Everest को AC बिग्रिएको (२)", workType: "एसी", materials: [] },
  { location: "BEV LOUNGE", description: "Tile फुटेको (Umbrella), परिवर्तन गर्ने", workType: "टायल / मार्बल", materials: [m("Tile (Umbrella)", "1", "वटा")] },
  { location: "BEV LOUNGE", description: "BEV Washroom को Tile परिवर्तन गर्ने", workType: "टायल / मार्बल", materials: [m("Tile (BEV Washroom)", "1", "वटा")] },
  { location: "BEV LOUNGE", description: "Besan को धारा (Umbrella) परिवर्तन गर्नुपर्ने", workType: "प्लम्बिङ", materials: [m("Basin धारा", "1", "वटा")] },
  { location: "BEV LOUNGE", description: "Combod Seat cover नभएको (BEV Lounge)", workType: "प्लम्बिङ", materials: [m("Combod Seat cover", "1", "वटा")] },
  { location: "BEV LOUNGE", description: "सिसा चर्केको (Lotus)", workType: "सिसा / ढोका", materials: [] },

  // LOBBY (8)
  { location: "LOBBY", description: "COB Light (3W)", workType: "बत्ती / बिजुली", materials: [m("COB Light 3W", "2", "Pcs")] },
  { location: "LOBBY", description: "Rope Light", workType: "बत्ती / बिजुली", materials: [m("Rope Light", "2", "Pcs")] },
  { location: "LOBBY", description: "COB Light (18W)", workType: "बत्ती / बिजुली", materials: [m("COB Light 18W", "1", "Pcs")] },
  { location: "LOBBY", description: "Combod बिग्रिएको (ladies washroom)", workType: "प्लम्बिङ", materials: [] },
  { location: "LOBBY", description: "ढोका (सिसा) बिग्रिएको", workType: "सिसा / ढोका", materials: [] },
  { location: "LOBBY", description: "Tile परिवर्तन गर्ने", workType: "टायल / मार्बल", materials: [m("Tile", "1", "वटा")] },
  { location: "LOBBY", description: "AC बिग्रिएको (२)", workType: "एसी", materials: [] },
  { location: "LOBBY", description: "Locker बिग्रिएको (१)", workType: "अन्य", materials: [] },

  // SISH (6)
  { location: "SISH", description: "Switch (6 Gang)", workType: "बत्ती / बिजुली", materials: [m("Switch 6 Gang", "2", "Pcs")] },
  { location: "SISH", description: "COB Light (3W)", workType: "बत्ती / बिजुली", materials: [m("COB Light 3W", "158", "Pcs")] },
  { location: "SISH", description: "काठ निस्केको (मक्केर)", workType: "काठको काम", materials: [] },
  { location: "SISH", description: "Sunmika टाँस्ने (3)", workType: "काठको काम", materials: [] },
  { location: "SISH", description: "Bulb (B22) Warm Light (12W)", workType: "बत्ती / बिजुली", materials: [m("Bulb B22 Warm 12W", "9", "Pcs")] },
  { location: "SISH", description: "AC बिग्रिएको (3)", workType: "एसी", materials: [] },

  // LUMBINI (5)
  { location: "LUMBINI", description: "COB Light (18W)", workType: "बत्ती / बिजुली", materials: [m("COB Light 18W", "4", "Pcs")] },
  { location: "LUMBINI", description: "Power Socket परिवर्तन गर्न आवश्यक", workType: "बत्ती / बिजुली", materials: [m("Power Socket 3×3", "3", "Pcs")] },
  { location: "LUMBINI", description: "सिसा बाङ्गिएको/ बिग्रिएको (Road Side)", workType: "सिसा / ढोका", materials: [] },
  { location: "LUMBINI", description: "Kailash जाने ढोकामा Marble हाल्ने", workType: "टायल / मार्बल", materials: [] },
  { location: "LUMBINI", description: "AC नचलेको (Start नै नहुने)", workType: "एसी", materials: [] },

  // RANI (10)
  { location: "RANI", description: "COB Light परिवर्तन गर्नुपर्ने (18W)", workType: "बत्ती / बिजुली", materials: [m("COB Light 18W", "3", "Pcs")] },
  { location: "RANI", description: "COB Light (12W)", workType: "बत्ती / बिजुली", materials: [m("COB Light 12W", "2", "Pcs")] },
  { location: "RANI", description: "ढोकामा कार्पेट चेन्ज गर्नुपर्ने (Rani to sish)", workType: "अन्य", materials: [] },
  { location: "RANI", description: "काठमा पोलिस गर्नुपर्ने", workType: "काठको काम", materials: [] },
  { location: "RANI", description: "Council लाइट जलेको (Washroom)", workType: "बत्ती / बिजुली", materials: [m("Council Light 12W", "1", "Pcs")] },
  { location: "RANI", description: "Washroom को बेसनको धारा परिवर्तन गर्नुपर्ने", workType: "प्लम्बिङ", materials: [m("Basin धारा", "1", "Pcs")] },
  { location: "RANI", description: "Combod Spray परिवर्तन गर्नुपर्ने (Ladies Washroom)", workType: "प्लम्बिङ", materials: [m("Combod Spray", "1", "Pcs")] },
  { location: "RANI", description: "Urinal को सेन्सर परिवर्तन गर्नुपर्ने", workType: "प्लम्बिङ", materials: [m("Urinal सेन्सर", "2", "Pcs")] },
  { location: "RANI", description: "Tile परिवर्तन गर्ने (washroom)", workType: "टायल / मार्बल", materials: [m("Tile (washroom)", "3", "Pcs")] },
  { location: "RANI", description: "Washroom लेखिएको Light को वायरिङ गर्नुपर्ने (2)", workType: "बत्ती / बिजुली", materials: [] },

  // KAILASH (9)
  { location: "KAILASH", description: "COB Light (Ceiling) 12W", workType: "बत्ती / बिजुली", materials: [m("COB Light Ceiling 12W", "2", "Pcs")] },
  { location: "KAILASH", description: "COB Tikka 7W", workType: "बत्ती / बिजुली", materials: [m("COB Tikka 7W", "20", "Pcs")] },
  { location: "KAILASH", description: "Conceal Light 9W", workType: "बत्ती / बिजुली", materials: [m("Conceal Light 9W", "4", "Pcs")] },
  { location: "KAILASH", description: "Conceal Light 6W", workType: "बत्ती / बिजुली", materials: [m("Conceal Light 6W", "7", "Pcs")] },
  { location: "KAILASH", description: "Bulb (Ceiling) Warm 12W, E27", workType: "बत्ती / बिजुली", materials: [m("Bulb Warm 12W E27", "8", "Pcs")] },
  { location: "KAILASH", description: "COB (Pillar) 3W", workType: "बत्ती / बिजुली", materials: [m("COB Pillar 3W", "14", "Pcs")] },
  { location: "KAILASH", description: "AC (Stage) बिग्रिएको (१)", workType: "एसी", materials: [] },
  { location: "KAILASH", description: "सिसा फुटेको (नझरेको) (१)", workType: "सिसा / ढोका", materials: [] },
  { location: "KAILASH", description: "सिसा फुटेको (झरेको) (१)", workType: "सिसा / ढोका", materials: [] },
];

async function ensureLocations() {
  for (let i = 0; i < locationNames.length; i++) {
    const name = locationNames[i];
    const existing = await db.select().from(schema.locations).where(eq(schema.locations.name, name)).limit(1);
    if (!existing[0]) {
      await db.insert(schema.locations).values({ name, sortOrder: i, active: true });
      console.log(`+ location: ${name}`);
    }
  }
}

async function ensureWorkTypes() {
  for (let i = 0; i < workTypeNames.length; i++) {
    const name = workTypeNames[i];
    const existing = await db.select().from(schema.workTypes).where(eq(schema.workTypes.name, name)).limit(1);
    if (!existing[0]) {
      await db.insert(schema.workTypes).values({ name, sortOrder: i, active: true });
      console.log(`+ work type: ${name}`);
    }
  }
}

async function ensureQuotationCategories() {
  for (let i = 0; i < quotationCategoryNames.length; i++) {
    const name = quotationCategoryNames[i];
    const existing = await db.select().from(schema.quotationCategories).where(eq(schema.quotationCategories.name, name)).limit(1);
    if (!existing[0]) {
      await db.insert(schema.quotationCategories).values({ name, sortOrder: i, active: true });
      console.log(`+ category: ${name}`);
    }
  }
}

async function ensureJobs() {
  const locRows = await db.select().from(schema.locations);
  const wtRows = await db.select().from(schema.workTypes);
  const locByName = new Map(locRows.map((r) => [r.name, r]));
  const wtByName = new Map(wtRows.map((r) => [r.name, r]));

  let inserted = 0;
  for (const job of seedJobs) {
    const loc = locByName.get(job.location);
    const wt = wtByName.get(job.workType);
    if (!loc) throw new Error(`Location not found: ${job.location}`);
    if (!wt) throw new Error(`Work type not found: ${job.workType}`);

    const seedKey = computeSeedKey(loc.name, wt.name, job.description, SEED_REGISTERED_DATE);

    const existing = await db
      .select({ id: schema.jobs.id })
      .from(schema.jobs)
      .where(eq(schema.jobs.seedKey, seedKey))
      .limit(1);
    const recorded = await db
      .select({ seedKey: schema.seedKeys.seedKey })
      .from(schema.seedKeys)
      .where(eq(schema.seedKeys.seedKey, seedKey))
      .limit(1);

    if (existing[0] || recorded[0]) {
      // never overwrite edited records; deleted seed jobs stay deleted
      continue;
    }

    const batch: any[] = [
      db
        .insert(schema.jobs)
        .values({
          locationId: loc.id,
          workTypeId: wt.id,
          description: job.description,
          registeredDate: SEED_REGISTERED_DATE,
          status: "बाँकी",
          stoppedReason: null,
          stoppedDate: null,
          completedDate: null,
          updatedAt: new Date(),
          seedKey,
        })
        .onConflictDoNothing()
        .returning({ id: schema.jobs.id }),
      db
        .insert(schema.seedKeys)
        .values({ seedKey })
        .onConflictDoNothing(),
    ];

    if (job.materials.length > 0) {
      batch.push(
        db.insert(schema.jobMaterials).values(
          job.materials.map((mat, idx) => ({
            jobId: sql`currval(pg_get_serial_sequence('jobs', 'id'))::integer`,
            name: mat.name,
            quantity: mat.quantity,
            unit: mat.unit,
            sortOrder: idx,
          }))
        )
      );
    }

    const [created] = await db.batch(batch as any);
    if (created.length === 0) continue; // concurrent seed already inserted this key

    inserted++;
    console.log(`+ job: [${job.location}] ${job.description}`);
  }
  console.log(`Jobs inserted: ${inserted}`);
}

async function main() {
  await ensureLocations();
  await ensureWorkTypes();
  await ensureQuotationCategories();
  await ensureJobs();
  console.log("Seed complete.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
