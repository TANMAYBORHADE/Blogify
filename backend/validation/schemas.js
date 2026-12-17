import { z } from "zod";

// Shared building blocks ----------------------------------------------------

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "is required")
  .max(254, "must be at most 254 characters")
  .email("must be a valid email address");

// bcrypt only uses the first 72 BYTES of a password, so longer ones are
// silently truncated. Reject them instead of pretending they are all used.
const newPassword = z
  .string()
  .min(8, "must be at least 8 characters")
  .refine((value) => Buffer.byteLength(value) <= 72, "must be at most 72 bytes");

// Database ids are BIGSERIAL: the API returns them as strings ("12").
// Accept a number or a numeric string, always hand the route a string.
const id = z.coerce
  .string()
  .regex(/^[1-9]\d{0,17}$/, "must be a positive whole number");

// Auth ----------------------------------------------------------------------

export const registerSchema = z.object({
  name: z.string().trim().min(1, "is required").max(100, "must be at most 100 characters"),
  email,
  password: newPassword,
});

export const loginSchema = z.object({
  email,
  // Do not enforce the 8-char rule on login: existing users must still get in.
  password: z.string().min(1, "is required").max(128, "must be at most 128 characters"),
});

// Blogs ---------------------------------------------------------------------

// Limits mirror what the UI offers (font size slider 12-24, three alignments).
export const createBlogSchema = z.object({
  title: z.string().trim().min(1, "is required").max(200, "must be at most 200 characters"),
  content: z
    .string()
    .refine((value) => value.trim().length > 0, "is required")
    .refine((value) => value.length <= 50000, "must be at most 50000 characters"),
  tags: z
    .array(z.string().trim().min(1, "must not be empty").max(30, "must be at most 30 characters"))
    .max(10, "must have at most 10 tags")
    .default([]),
  fontSize: z.number().int("must be a whole number").min(12, "must be at least 12").max(24, "must be at most 24").default(16),
  isBold: z.boolean().default(false),
  isItalic: z.boolean().default(false),
  align: z.enum(["left", "center", "right"]).default("left"),
});

export const listBlogsQuerySchema = z.object({
  id: id.optional(),
});

// Ratings -------------------------------------------------------------------

export const rateSchema = z.object({
  blogId: id,
  rating: z.number().int("must be a whole number").min(1, "must be between 1 and 5").max(5, "must be between 1 and 5"),
});
