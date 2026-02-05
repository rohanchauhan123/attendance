import { pgTable, text, serial, integer, boolean, timestamp, doublePrecision, date } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(), // Email
  password: text("password").notNull(),
  role: text("role", { enum: ["super_admin", "employer", "employee"] }).notNull().default("employee"),
  name: text("name").notNull(),
  
  // For Employers
  companyName: text("company_name"),
  
  // For Employees (links to Employer)
  employerId: integer("employer_id"), // Self-referential FK to users table
  assignedLocationId: integer("assigned_location_id"), // Optional: specific location override
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  employerId: integer("employer_id").notNull(), // Owner
  name: text("name").notNull(), // e.g. "Main Office"
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  radius: integer("radius").notNull().default(100), // Meters
  address: text("address"),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull(),
  employerId: integer("employer_id").notNull(), // Denormalized for easier querying
  date: text("date").notNull(), // YYYY-MM-DD
  
  punchIn: timestamp("punch_in"),
  punchOut: timestamp("punch_out"),
  
  punchInLat: doublePrecision("punch_in_lat"),
  punchInLng: doublePrecision("punch_in_lng"),
  
  punchOutLat: doublePrecision("punch_out_lat"),
  punchOutLng: doublePrecision("punch_out_lng"),
  
  status: text("status", { enum: ["present", "late", "absent", "rejected"] }).default("present"),
});

// === RELATIONS ===
export const usersRelations = relations(users, ({ one, many }) => ({
  employees: many(users, { relationName: "employer_employees" }),
  employer: one(users, {
    fields: [users.employerId],
    references: [users.id],
    relationName: "employer_employees",
  }),
  locations: many(locations),
  attendance: many(attendance),
}));

export const locationsRelations = relations(locations, ({ one }) => ({
  employer: one(users, {
    fields: [locations.employerId],
    references: [users.id],
  }),
}));

export const attendanceRelations = relations(attendance, ({ one }) => ({
  employee: one(users, {
    fields: [attendance.employeeId],
    references: [users.id],
  }),
}));

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertLocationSchema = createInsertSchema(locations).omit({ id: true });
export const insertAttendanceSchema = createInsertSchema(attendance).omit({ id: true });

// === TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;

export type Attendance = typeof attendance.$inferSelect;
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;

// Request Types
export type LoginRequest = { username: string; password: string };

export type CreateEmployerRequest = InsertUser; // Role forced to 'employer'
export type CreateEmployeeRequest = InsertUser; // Role forced to 'employee'

export type PunchRequest = {
  lat: number;
  lng: number;
};
