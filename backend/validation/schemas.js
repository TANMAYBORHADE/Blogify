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
  status: z.enum(["draft", "published"]).optional(),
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

// Pagination: ?page=1&limit=50. Defaults keep old clients working, the cap
// stops one request from asking for the whole table.
const pagination = {
  page: z.coerce.number().int("must be a whole number").min(1, "must be at least 1").default(1),
  limit: z.coerce
    .number()
    .int("must be a whole number")
    .min(1, "must be at least 1")
    .max(100, "must be at most 100")
    .default(50),
};

export const listBlogsQuerySchema = z.object({
  id: id.optional(), // legacy: GET /api/blogs?id=5 (still used by older clients)
  ...pagination,
});

export const myBlogsQuerySchema = z.object(pagination);

// For routes like /api/blogs/:id
export const blogIdParamSchema = z.object({ id });

// PUT replaces the editable fields, so it uses the same rules as create.
export const updateBlogSchema = createBlogSchema;

// Ratings -------------------------------------------------------------------

export const rateSchema = z.object({
  blogId: id,
  rating: z.number().int("must be a whole number").min(1, "must be between 1 and 5").max(5, "must be between 1 and 5"),
});

export const commentSchema = z.object({ content: z.string().trim().min(1).max(2000) });
export const commentParams = z.object({ id, commentId: id });
export const commentPage = z.object({ before: id.optional() });
