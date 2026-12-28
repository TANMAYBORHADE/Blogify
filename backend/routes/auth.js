import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import env from "../config.js";
import pool from "../db/index.js";
import validate from "../middleware/validate.js";
import { registerSchema, loginSchema } from "../validation/schemas.js";

const router = express.Router();

function signUser(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", validate(registerSchema), async (req, res) => {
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

router.post("/login", validate(loginSchema), async (req, res) => {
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
