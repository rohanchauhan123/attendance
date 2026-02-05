import { users, locations, attendance, type User, type InsertUser, type Location, type InsertLocation, type Attendance, type InsertAttendance } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte } from "drizzle-orm";

export interface IStorage {
  // User Management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getEmployeesByEmployer(employerId: number): Promise<User[]>;
  getAllEmployers(): Promise<User[]>;
  deleteUser(id: number): Promise<void>;

  // Location Management
  createLocation(location: InsertLocation): Promise<Location>;
  getLocationsByEmployer(employerId: number): Promise<Location[]>;
  getLocation(id: number): Promise<Location | undefined>;
  deleteLocation(id: number): Promise<void>;

  // Attendance Management
  createAttendance(att: InsertAttendance): Promise<Attendance>;
  updateAttendance(id: number, att: Partial<InsertAttendance>): Promise<Attendance>;
  getAttendanceForEmployee(employeeId: number, date: string): Promise<Attendance | undefined>; // Get today's record
  getAttendanceHistory(employeeId: number): Promise<Attendance[]>; // Last 30 days
  getAttendanceReport(employerId: number): Promise<(Attendance & { employeeName: string })[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getEmployeesByEmployer(employerId: number): Promise<User[]> {
    return db.select().from(users).where(and(eq(users.employerId, employerId), eq(users.role, "employee")));
  }

  async getAllEmployers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, "employer"));
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Locations
  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const [loc] = await db.insert(locations).values(insertLocation).returning();
    return loc;
  }

  async getLocationsByEmployer(employerId: number): Promise<Location[]> {
    return db.select().from(locations).where(eq(locations.employerId, employerId));
  }

  async getLocation(id: number): Promise<Location | undefined> {
    const [loc] = await db.select().from(locations).where(eq(locations.id, id));
    return loc;
  }

  async deleteLocation(id: number): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }

  // Attendance
  async createAttendance(insertAtt: InsertAttendance): Promise<Attendance> {
    const [att] = await db.insert(attendance).values(insertAtt).returning();
    return att;
  }

  async updateAttendance(id: number, updates: Partial<InsertAttendance>): Promise<Attendance> {
    const [att] = await db.update(attendance).set(updates).where(eq(attendance.id, id)).returning();
    return att;
  }

  async getAttendanceForEmployee(employeeId: number, date: string): Promise<Attendance | undefined> {
    const [att] = await db.select()
      .from(attendance)
      .where(and(eq(attendance.employeeId, employeeId), eq(attendance.date, date)));
    return att;
  }

  async getAttendanceHistory(employeeId: number): Promise<Attendance[]> {
    return db.select()
      .from(attendance)
      .where(eq(attendance.employeeId, employeeId))
      .orderBy(desc(attendance.date))
      .limit(30);
  }

  async getAttendanceReport(employerId: number): Promise<(Attendance & { employeeName: string; assignedLocationName?: string })[]> {
    // Join with users and locations to get names and assigned location names
    const results = await db.select({
      attendance: attendance,
      employeeName: users.name,
      assignedLocationId: users.assignedLocationId
    })
    .from(attendance)
    .innerJoin(users, eq(attendance.employeeId, users.id))
    .where(eq(attendance.employerId, employerId))
    .orderBy(desc(attendance.date));

    // Fetch all locations for the employer to map names
    const locs = await this.getLocationsByEmployer(employerId);
    const locMap = new Map(locs.map(l => [l.id, l.name]));

    return results.map(r => ({ 
      ...r.attendance, 
      employeeName: r.employeeName,
      assignedLocationName: r.assignedLocationId ? locMap.get(r.assignedLocationId) : undefined
    }));
  }
}

export const storage = new DatabaseStorage();
