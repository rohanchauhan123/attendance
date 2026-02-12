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
  updateUser(id: number, user: Partial<InsertUser>): Promise<User>;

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
  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User> {
    const [user] = await db!.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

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

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private locations: Map<number, Location>;
  private attendance: Map<number, Attendance>;
  private userId: number;
  private locationId: number;
  private attendanceId: number;

  constructor() {
    this.users = new Map();
    this.locations = new Map();
    this.attendance = new Map();
    this.userId = 1;
    this.locationId = 1;
    this.attendanceId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userId++;
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
      role: insertUser.role ?? "employee",
      companyName: insertUser.companyName ?? null,
      employerId: insertUser.employerId ?? null,
      assignedLocationId: insertUser.assignedLocationId ?? null
    };
    this.users.set(id, user);
    return user;
  }

  async getEmployeesByEmployer(employerId: number): Promise<User[]> {
    return Array.from(this.users.values()).filter(
      (user) => user.employerId === employerId && user.role === "employee",
    );
  }

  async getAllEmployers(): Promise<User[]> {
    return Array.from(this.users.values()).filter(
      (user) => user.role === "employer",
    );
  }

  async deleteUser(id: number): Promise<void> {
    this.users.delete(id);
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    const updatedUser = { ...user, ...updates } as User;
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const id = this.locationId++;
    const location: Location = {
      ...insertLocation,
      id,
      radius: insertLocation.radius ?? 100,
      address: insertLocation.address ?? null
    };
    this.locations.set(id, location);
    return location;
  }

  async getLocationsByEmployer(employerId: number): Promise<Location[]> {
    return Array.from(this.locations.values()).filter(
      (loc) => loc.employerId === employerId,
    );
  }

  async getLocation(id: number): Promise<Location | undefined> {
    return this.locations.get(id);
  }

  async deleteLocation(id: number): Promise<void> {
    this.locations.delete(id);
  }

  async createAttendance(insertAtt: InsertAttendance): Promise<Attendance> {
    const id = this.attendanceId++;
    const att: Attendance = {
      ...insertAtt,
      id,
      status: insertAtt.status ?? "present",
      punchIn: insertAtt.punchIn ?? null,
      punchOut: insertAtt.punchOut ?? null,
      punchInLat: insertAtt.punchInLat ?? null,
      punchInLng: insertAtt.punchInLng ?? null,
      punchOutLat: insertAtt.punchOutLat ?? null,
      punchOutLng: insertAtt.punchOutLng ?? null
    };
    this.attendance.set(id, att);
    return att;
  }

  async updateAttendance(
    id: number,
    updates: Partial<InsertAttendance>,
  ): Promise<Attendance> {
    const att = this.attendance.get(id);
    if (!att) throw new Error("Attendance record not found");
    const updatedAtt = { ...att, ...updates };
    this.attendance.set(id, updatedAtt);
    return updatedAtt;
  }

  async getAttendanceForEmployee(
    employeeId: number,
    date: string,
  ): Promise<Attendance | undefined> {
    return Array.from(this.attendance.values()).find(
      (att) => att.employeeId === employeeId && att.date === date,
    );
  }

  async getAttendanceHistory(employeeId: number): Promise<Attendance[]> {
    return Array.from(this.attendance.values())
      .filter((att) => att.employeeId === employeeId)
      .sort((a, b) => b.id - a.id) // Sort by ID as proxy for date desc in mem
      .slice(0, 30);
  }

  async getAttendanceReport(
    employerId: number,
  ): Promise<(Attendance & { employeeName: string; assignedLocationName?: string })[]> {
    const results = Array.from(this.attendance.values())
      .filter((att) => att.employerId === employerId)
      .sort((a, b) => b.id - a.id);

    return results.map((att) => {
      const employee = this.users.get(att.employeeId);
      const assignedLocationId = employee?.assignedLocationId;
      const assignedLocationName = assignedLocationId ? this.locations.get(assignedLocationId)?.name : undefined;
      return {
        ...att,
        employeeName: employee?.name || "Unknown",
        assignedLocationName
      };
    });
  }
}

export const storage = process.env.DATABASE_URL
  ? new DatabaseStorage()
  : new MemStorage();
