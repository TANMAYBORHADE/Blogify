import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import env from "../config.js";
import pool from "../db/index.js";
import auth from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { registerSchema, loginSchema } from "../validation/schemas.js";

const router = express.Router();

const authWindow = {
  windowMs: 15 * 60_000,
  standardHeaders: "draft-8",
  legacyHeaders: false,
};

const registrationLimit = rateLimit({
  ...authWindow,
  limit: 20,
  message: { message: "Too many registration attempts. Please try again later." },
});

// Reserve a slot while checking credentials. Keep only invalid credentials (401).
const failedLogin = {
  ...authWindow,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
  message: { message: "Too many failed logins. Please try again later." },
};

const networkLimit = rateLimit({ ...failedLogin, limit: 50 });
const accountLimit = rateLimit({
  ...failedLogin,
  limit: 5,
  // The validator trims and lowercases the email before this middleware runs.
  keyGenerator: (req) => JSON.stringify([ipKeyGenerator(req.ip), req.body.email]),
});

function signUser(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.get("/me", auth, async (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.name, u.email, u.created_at AS "createdAt",
        count(b.id) FILTER (WHERE b.status = 'published')::int AS published,
        count(b.id) FILTER (WHERE b.status = 'draft')::int AS drafts
      FROM users u LEFT JOIN blogs b ON b.author_id = u.id
      WHERE u.id = $1 GROUP BY u.id
    `, [req.user.id]);
    if (!rows.length) return res.status(401).json({ message: "Account unavailable" });
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.post("/register", registrationLimit, validate(registerSchema), async (req, res) => {
  // req.body is already validated and cleaned (trimmed, lowercased email).
  const { name, email, password } = req.body;

  try {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email.toLowerCase()]);
    if (existing.rows.length) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email",
      [name, email.toLowerCase(), passwordHash]
    );

    const user = result.rows[0];
    const token = signUser(user);
    return res.status(201).json({ token, user });
  } catch (error) {
    // Two simultaneous sign-ups can both pass the check above; the UNIQUE
    // constraint on users.email is the real guard. 23505 = unique_violation.
    if (error.code === "23505") {
      return res.status(409).json({ message: "Email already registered" });
    }
    console.error("Error in /api/auth/register:", error);
    return res.status(500).json({ message: "Failed to register user" });
  }
});

router.post("/login", validate(loginSchema), networkLimit, accountLimit, async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT id, name, email, password_hash FROM users WHERE email = $1",
      [email.toLowerCase()]
    );

    if (!result.rows.length) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const user = result.rows[0];
    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signUser(user);
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Error in /api/auth/login:", error);
    return res.status(500).json({ message: "Failed to log in" });
  }
});

export default router;
