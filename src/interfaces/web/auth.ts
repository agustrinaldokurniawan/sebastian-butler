import express from "express";
import session from "express-session";
import bcrypt from "bcrypt";
import { config } from "../../config/index.js";

const SALT_ROUNDS = 10;
let hashedPassword: string | null = null;

async function ensureHash(): Promise<string> {
  if (!hashedPassword) {
    hashedPassword = await bcrypt.hash(config.dashboardPassword, SALT_ROUNDS);
  }
  return hashedPassword;
}

// Extend session type
declare module "express-session" {
  interface SessionData {
    authenticated?: boolean;
  }
}

export function setupAuth(app: express.Application): void {
  app.use(session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, secure: false, maxAge: 24 * 60 * 60 * 1000 },
  }));

  // Login endpoint
  app.post("/api/auth/login", express.json(), async (req, res) => {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: "Password required" });
    }
    const hash = await ensureHash();
    const match = await bcrypt.compare(password, hash);
    if (!match) {
      return res.status(401).json({ error: "Invalid password" });
    }
    req.session.authenticated = true;
    res.json({ success: true });
  });

  // Logout endpoint
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  // Logout via GET (for direct links)
  app.get("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.redirect("/login");
    });
  });

  // Auth check endpoint
  app.get("/api/auth/check", (req, res) => {
    res.json({ authenticated: !!req.session.authenticated });
  });
}

// Middleware to require auth
export function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (req.session.authenticated) {
    next();
  } else {
    res.status(401).json({ error: "Unauthorized" });
  }
}
