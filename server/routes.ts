import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import { insertUserSchema, type User } from "@shared/schema";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import MemoryStore from "memorystore";

declare global {
  namespace Express {
    interface User extends User { }
  }
}

const scryptAsync = promisify(scrypt);
const SessionStore = MemoryStore(session);

// --- HELPER: Haversine Distance (Meters) ---
function getDistanceFromLatLonInMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// --- AUTH HELPER ---
async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// --- MIDDLEWARE ---
function ensureRole(role: "super_admin" | "employer" | "employee") {
  return (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (req.user.role !== role) return res.sendStatus(403);
    next();
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // 1. Setup Session & Passport
  app.use(session({
    store: new SessionStore({ checkPeriod: 86400000 }),
    secret: process.env.SESSION_SECRET || "default_secret",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 1 day
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      if (!user) return done(null, false);
      const isValid = await comparePasswords(password, user.password);
      if (!isValid) return done(null, false);
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // 2. Auth Routes
  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.sendStatus(401);
    }
  });

  // 3. Super Admin Routes
  app.get(api.admin.employers.list.path, ensureRole("super_admin"), async (req, res) => {
    const employers = await storage.getAllEmployers();
    res.json(employers);
  });

  app.post(api.admin.employers.create.path, ensureRole("super_admin"), async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      data.role = "employer"; // Force role
      data.password = await hashPassword(data.password);
      const user = await storage.createUser(data);
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ message: "Invalid data" });
    }
  });

  app.delete(api.admin.employers.delete.path, ensureRole("super_admin"), async (req, res) => {
    await storage.deleteUser(Number(req.params.id));
    res.sendStatus(200);
  });

  // 4. Employer Routes
  app.get(api.employer.employees.list.path, ensureRole("employer"), async (req, res) => {
    const employees = await storage.getEmployeesByEmployer(req.user!.id);
    res.json(employees);
  });

  app.post(api.employer.employees.create.path, ensureRole("employer"), async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      data.role = "employee";
      data.employerId = req.user!.id; // Link to creator
      data.password = await hashPassword(data.password);
      const user = await storage.createUser(data);
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ message: "Invalid data" });
    }
  });

  app.delete(api.employer.employees.delete.path, ensureRole("employer"), async (req, res) => {
    // Only delete if employee belongs to this employer
    const user = await storage.getUser(Number(req.params.id));
    if (user && user.employerId === req.user!.id) {
      await storage.deleteUser(Number(req.params.id));
      res.sendStatus(200);
    } else {
      res.sendStatus(403);
    }
  });

  app.patch("/api/employer/employees/:id/location", ensureRole("employer"), async (req, res) => {
    const { assignedLocationId } = req.body;
    const employeeId = Number(req.params.id);
    const employee = await storage.getUser(employeeId);

    if (employee && employee.employerId === req.user!.id) {
      const updated = await storage.updateUser(employeeId, { assignedLocationId });
      res.json(updated);
    } else {
      res.sendStatus(403);
    }
  });

  app.get(api.employer.locations.list.path, ensureRole("employer"), async (req, res) => {
    const locs = await storage.getLocationsByEmployer(req.user!.id);
    res.json(locs);
  });

  app.post(api.employer.locations.create.path, ensureRole("employer"), async (req, res) => {
    try {
      console.log("[DEBUG] Received Create Location Body:", req.body);
      const data = api.employer.locations.create.input.parse(req.body);
      // Explicitly cast to target type to allow adding missing property
      const locationData = { ...data, employerId: req.user!.id } as any;
      const loc = await storage.createLocation(locationData);
      res.status(201).json(loc);
    } catch (err) {
      console.log("Create Location Data:", req.body);
      console.error("Create Location Error:", err);
      res.status(400).json({ message: (err as any).message || "Invalid data", details: err });
    }
  });

  app.delete(api.employer.locations.delete.path, ensureRole("employer"), async (req, res) => {
    const loc = await storage.getLocation(Number(req.params.id));
    if (loc && loc.employerId === req.user!.id) {
      await storage.deleteLocation(Number(req.params.id));
      res.sendStatus(200);
    } else {
      res.sendStatus(403);
    }
  });

  app.get(api.employer.reports.list.path, ensureRole("employer"), async (req, res) => {
    const reports = await storage.getAttendanceReport(req.user!.id);
    res.json(reports);
  });

  // 5. Employee Routes (The Core Logic)
  app.get(api.attendance.history.path, ensureRole("employee"), async (req, res) => {
    const history = await storage.getAttendanceHistory(req.user!.id);
    res.json(history);
  });

  app.get(api.attendance.status.path, ensureRole("employee"), async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const record = await storage.getAttendanceForEmployee(req.user!.id, today);
    res.json({
      punchedIn: !!record && !record.punchOut,
      lastPunch: record
    });
  });

  app.post(api.attendance.punch.path, ensureRole("employee"), async (req, res) => {
    const { lat, lng } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const user = req.user!;

    // 1. Get Employer Settings
    if (!user.employerId) return res.status(400).json({ message: "No employer assigned" });

    // 2. Get Valid Locations
    let locations = [];
    if (user.assignedLocationId) {
      const assigned = await storage.getLocation(user.assignedLocationId);
      if (assigned) locations.push(assigned);
    }

    if (locations.length === 0) {
      locations = await storage.getLocationsByEmployer(user.employerId);
    }

    if (locations.length === 0) return res.status(400).json({ message: "No allowed locations configured by employer" });

    // 3. Check Distance
    let validLocation = null;
    let minDistance = Infinity;

    for (const loc of locations) {
      const dist = getDistanceFromLatLonInMeters(lat, lng, loc.lat, loc.lng);
      if (dist <= loc.radius) {
        validLocation = loc;
        break; // Found one
      }
      if (dist < minDistance) minDistance = dist;
    }

    if (!validLocation) {
      return res.status(400).json({
        message: `You are too far from office. Distance: ${Math.round(minDistance)}m`
      });
    }

    // 4. Check Existing Punch
    const existing = await storage.getAttendanceForEmployee(user.id, today);

    if (existing) {
      if (existing.punchOut) {
        return res.status(400).json({ message: "Already completed attendance for today" });
      }
      // Punch Out
      const updated = await storage.updateAttendance(existing.id, {
        punchOut: new Date(),
        punchOutLat: lat,
        punchOutLng: lng
      });
      return res.json(updated);
    } else {
      // Punch In
      const created = await storage.createAttendance({
        employeeId: user.id,
        employerId: user.employerId,
        date: today,
        punchIn: new Date(),
        punchInLat: lat,
        punchInLng: lng,
        status: "present"
      });
      return res.status(200).json(created);
    }
  });

  // Seed super admin on first run (any environment)
  const admin = await storage.getUserByUsername("admin");
  if (!admin) {
    const password = await hashPassword("admin123");
    await storage.createUser({
      username: "admin",
      password,
      role: "super_admin",
      name: "System Admin"
    });
    console.log("Seeded Super Admin: admin / admin123");
  }

  return httpServer;
}
