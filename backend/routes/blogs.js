import express from "express";
import pool from "../db/index.js";
import auth from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import {
  createBlogSchema,
  updateBlogSchema,
  listBlogsQuerySchema,
  myBlogsQuerySchema,
  blogIdParamSchema,
} from "../validation/schemas.js";

const router = express.Router();

function calculateReadTime(content) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 200))} min`;
}

function mapBlog(row) {
  return {
    id: row.id,
    authorId: row.author_id, // lets the UI show Edit/Delete only to the owner
    title: row.title,
    status: row.status,
    content: row.content,
    author: row.author_name,
    date: new Date(row.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    readTime: row.read_time,
    rating: Number(row.rating_avg || 0),
    ratingCount: Number(row.rating_count || 0),
    tags: row.tags || [],
    fontSize: row.font_size,
    isBold: row.is_bold,
    isItalic: row.is_italic,
    align: row.text_align,
  };
}

// One query used by every read route.
//
// The inner SELECT filters, sorts and applies LIMIT/OFFSET first, so ratings
// are only averaged for the posts we actually return (not for the whole
// table). Ordering by (created_at, id) keeps pages stable when two posts share
// the same timestamp.
async function fetchBlogs({ id, authorId, viewerId, limit = 50, offset = 0 }) {
  const conditions = [];
  const params = [];

  if (id) {
    params.push(id);
    conditions.push(`id = $${params.length}`);
  }
  if (authorId) {
    params.push(authorId);
    conditions.push(`author_id = $${params.length}`);
  }
  if (!authorId) {
    if (id && viewerId) {
      params.push(viewerId);
      conditions.push(`(status = 'published' OR author_id = $${params.length})`);
    } else {
      conditions.push("status = 'published'");
    }
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const filterParams = [...params];

  params.push(limit, offset);
  const limitRef = `$${params.length - 1}`;
  const offsetRef = `$${params.length}`;

  const [rows, count] = await Promise.all([
    pool.query(
      `
      SELECT
        b.*,
        u.name AS author_name,
        COALESCE(rs.avg_rating, 0) AS rating_avg,
        COALESCE(rs.rating_count, 0) AS rating_count
      FROM (
        SELECT * FROM blogs
        ${where}
        ORDER BY created_at DESC, id DESC
        LIMIT ${limitRef} OFFSET ${offsetRef}
      ) b
      JOIN users u ON u.id = b.author_id
      LEFT JOIN LATERAL (
        SELECT ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*) AS rating_count
        FROM ratings
        WHERE blog_id = b.id
      ) rs ON TRUE
      ORDER BY b.created_at DESC, b.id DESC
      `,
      params
    ),
    pool.query(`SELECT COUNT(*) FROM blogs ${where}`, filterParams),
  ]);

  return { blogs: rows.rows.map(mapBlog), total: Number(count.rows[0].count) };
}

// Authorization check for edit/delete.
// Returns null when `userId` owns the post, otherwise the error to send.
//   404 = no such post, 403 = post exists but belongs to someone else.
async function checkOwnership(blogId, userId) {
  const result = await pool.query("SELECT author_id FROM blogs WHERE id = $1 AND (status = 'published' OR author_id = $2)", [blogId, userId]);
  if (result.rowCount === 0) {
    return { status: 404, message: "Blog not found" };
  }
  // BIGINT columns come back as strings, so compare as strings.
  if (String(result.rows[0].author_id) !== String(userId)) {
    return { status: 403, message: "You can only change your own posts" };
  }
  return null;
}

function sendPage(res, { blogs, total }) {
  res.set("X-Total-Count", String(total));
  return res.json(blogs);
}

// GET /api/blogs?page=1&limit=50   (public)
router.get("/", validate(listBlogsQuerySchema, "query"), async (req, res) => {
  try {
    const { id, page, limit } = req.query;

    if (id) {
      const { blogs } = await fetchBlogs({ id, limit: 1 });
      return res.json(blogs[0] || null);
    }

    const result = await fetchBlogs({ limit, offset: (page - 1) * limit });
    return sendPage(res, result);
  } catch (error) {
    console.error("Error in GET /api/blogs:", error);
    return res.status(500).json({ message: "Failed to fetch blogs" });
  }
});

// GET /api/blogs/mine   (logged-in user's own posts)
// Must be declared BEFORE "/:id", otherwise Express would treat "mine" as an id.
router.get("/mine", auth, validate(myBlogsQuerySchema, "query"), async (req, res) => {
  try {
    res.set("Cache-Control", "private, no-store");
    const { page, limit } = req.query;
    const result = await fetchBlogs({
      authorId: req.user.id,
      limit,
      offset: (page - 1) * limit,
    });
    return sendPage(res, result);
  } catch (error) {
    console.error("Error in GET /api/blogs/mine:", error);
    return res.status(500).json({ message: "Failed to fetch your blogs" });
  }
});

// GET /api/blogs/:id   (public)
router.get("/:id", (req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  return req.headers.authorization ? auth(req, res, next) : next();
}, validate(blogIdParamSchema, "params"), async (req, res) => {
  try {
    const { blogs } = await fetchBlogs({ id: req.params.id, viewerId: req.user?.id, limit: 1 });
    if (blogs.length === 0) {
      return res.status(404).json({ message: "Blog not found" });
    }
    return res.json(blogs[0]);
  } catch (error) {
    console.error("Error in GET /api/blogs/:id:", error);
    return res.status(500).json({ message: "Failed to fetch blog" });
  }
});

// POST /api/blogs
router.post("/", auth, validate(createBlogSchema), async (req, res) => {
  // Defaults (tags, fontSize, ...) are filled in by the schema.
  const { title, content, tags, fontSize, isBold, isItalic, align } = req.body;

  try {
    const result = await pool.query(
      `
      INSERT INTO blogs (
        title,
        content,
        author_id,
        tags,
        read_time,
        font_size,
        is_bold,
        is_italic,
        text_align, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id
      `,
      [
        title,
        content,
        req.user.id,
        tags,
        calculateReadTime(content),
        fontSize,
        isBold,
        isItalic,
        align,
        req.body.status ?? "published",
      ]
    );

    const { blogs } = await fetchBlogs({ id: result.rows[0].id, authorId: req.user.id, limit: 1 });
    return res.status(201).json(blogs[0]);
  } catch (error) {
    console.error("Error in POST /api/blogs:", error);
    return res.status(500).json({ message: "Failed to create blog" });
  }
});

// PUT /api/blogs/:id   (author only)
router.put(
  "/:id",
  auth,
  validate(blogIdParamSchema, "params"),
  validate(updateBlogSchema),
  async (req, res) => {
    const { id } = req.params;
    const { title, content, tags, fontSize, isBold, isItalic, align } = req.body;

    try {
      const denied = await checkOwnership(id, req.user.id);
      if (denied) {
        return res.status(denied.status).json({ message: denied.message });
      }

      // author_id is checked again inside the UPDATE itself, so the rule still
      // holds even if the post changes hands between the check and the write.
      const result = await pool.query(
        `
        UPDATE blogs
        SET title = $1, content = $2, tags = $3, read_time = $4,
            font_size = $5, is_bold = $6, is_italic = $7, text_align = $8,
            status = COALESCE($11, status), updated_at = NOW()
        WHERE id = $9 AND author_id = $10
        RETURNING id
        `,
        [
          title,
          content,
          tags,
          calculateReadTime(content),
          fontSize,
          isBold,
          isItalic,
          align,
          id,
          req.user.id,
          req.body.status,
        ]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({ message: "Blog not found" });
      }

      const { blogs } = await fetchBlogs({ id, authorId: req.user.id, limit: 1 });
      return res.json(blogs[0]);
    } catch (error) {
      console.error("Error in PUT /api/blogs/:id:", error);
      return res.status(500).json({ message: "Failed to update blog" });
    }
  }
);

// DELETE /api/blogs/:id   (author only). Ratings go with it (ON DELETE CASCADE).
router.delete("/:id", auth, validate(blogIdParamSchema, "params"), async (req, res) => {
  const { id } = req.params;

  try {
    const denied = await checkOwnership(id, req.user.id);
    if (denied) {
      return res.status(denied.status).json({ message: denied.message });
    }

    const result = await pool.query("DELETE FROM blogs WHERE id = $1 AND author_id = $2", [
      id,
      req.user.id,
    ]);

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Blog not found" });
    }

    return res.status(204).send();
  } catch (error) {
    console.error("Error in DELETE /api/blogs/:id:", error);
    return res.status(500).json({ message: "Failed to delete blog" });
  }
});

export default router;
