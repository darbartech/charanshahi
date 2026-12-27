import {
  pgTable,
  serial,
  text,
  boolean,
  date,
  timestamp,
  integer,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workTypes = pgTable("work_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quotationCategories = pgTable("quotation_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jobs = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
    locationId: integer("location_id")
      .notNull()
      .references(() => locations.id),
    workTypeId: integer("work_type_id")
      .notNull()
      .references(() => workTypes.id),
    description: text("description").notNull(),
    registeredDate: date("registered_date").notNull(),
    status: text("status").notNull().default("बाँकी"),
    stoppedReason: text("stopped_reason"),
    stoppedDate: date("stopped_date"),
    completedDate: date("completed_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    seedKey: text("seed_key"),
  },
  (t) => [
    index("jobs_location_idx").on(t.locationId),
    index("jobs_work_type_idx").on(t.workTypeId),
    index("jobs_status_idx").on(t.status),
    uniqueIndex("jobs_seed_key_idx").on(t.seedKey),
  ]
);

export const jobMaterials = pgTable(
  "job_materials",
  {
    id: serial("id").primaryKey(),
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    quantity: text("quantity").notNull().default(""),
    unit: text("unit").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("job_materials_job_idx").on(t.jobId)]
);

export const quotations = pgTable(
  "quotations",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => quotationCategories.id),
    fileName: text("file_name").notNull(),
    blobUrl: text("blob_url").notNull(),
    blobPathname: text("blob_pathname").notNull(),
    contentType: text("content_type").notNull().default(""),
    size: integer("size").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("quotations_category_idx").on(t.categoryId),
    uniqueIndex("quotations_blob_pathname_idx").on(t.blobPathname),
  ]
);

export const quotationLocations = pgTable(
  "quotation_locations",
  {
    quotationId: integer("quotation_id")
      .notNull()
      .references(() => quotations.id, { onDelete: "cascade" }),
    locationId: integer("location_id")
      .notNull()
      .references(() => locations.id),
  },
  (t) => [
    primaryKey({ columns: [t.quotationId, t.locationId] }),
    index("quotation_locations_location_idx").on(t.locationId),
  ]
);

// Ledger of seed keys that have ever been inserted. Deleted seed jobs stay deleted
// because a key already recorded here is never inserted again.
export const seedKeys = pgTable("seed_keys", {
  seedKey: text("seed_key").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Postgres-backed login rate limits shared across Vercel instances.
export const loginRateLimits = pgTable("login_rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  location: one(locations, { fields: [jobs.locationId], references: [locations.id] }),
  workType: one(workTypes, { fields: [jobs.workTypeId], references: [workTypes.id] }),
  materials: many(jobMaterials),
}));

export const jobMaterialsRelations = relations(jobMaterials, ({ one }) => ({
  job: one(jobs, { fields: [jobMaterials.jobId], references: [jobs.id] }),
}));

export const quotationsRelations = relations(quotations, ({ one, many }) => ({
  category: one(quotationCategories, {
    fields: [quotations.categoryId],
    references: [quotationCategories.id],
  }),
  quotationLocations: many(quotationLocations),
}));

export const quotationLocationsRelations = relations(quotationLocations, ({ one }) => ({
  quotation: one(quotations, {
    fields: [quotationLocations.quotationId],
    references: [quotations.id],
  }),
  location: one(locations, {
    fields: [quotationLocations.locationId],
    references: [locations.id],
  }),
}));

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type JobMaterial = typeof jobMaterials.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type WorkType = typeof workTypes.$inferSelect;
export type QuotationCategory = typeof quotationCategories.$inferSelect;
export type Quotation = typeof quotations.$inferSelect;
