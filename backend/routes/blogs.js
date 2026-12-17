import express from "express";
import pool from "../db/index.js";
import auth from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { createBlogSchema, listBlogsQuerySchema } from "../validation/schemas.js";

const router = express.Router();

function calculateReadTime(content) {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 200))} min`;
}

function mapBlog(row) {
  return {
    id: row.id,
    title: row.title,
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

router.get("/", validate(listBlogsQuerySchema, "query"), async (req, res) => {
  try {
    const { id } = req.query;
    const params = [];
    let whereClause = "";

    if (id) {
      params.push(id);
      whereClause = "WHERE b.id = $1";
    }

    const result = await pool.query(
      `
      SELECT
        b.id,
        b.title,
        b.content,
        b.created_at,
        b.read_time,
        b.tags,
        b.font_size,
        b.is_bold,
        b.is_italic,
        b.text_align,
        u.name AS author_name,
        COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS rating_avg,
        COALESCE(COUNT(r.id), 0) AS rating_count
      FROM blogs b
      JOIN users u ON u.id = b.author_id
      LEFT JOIN ratings r ON r.blog_id = b.id
      ${whereClause}
      GROUP BY b.id, u.name
      ORDER BY b.created_at DESC
      `,
      params
    );

    const blogs = result.rows.map(mapBlog);
    return res.json(id ? blogs[0] || null : blogs);
  } catch (error) {
    console.error("Error in GET /api/blogs:", error);
    return res.status(500).json({ message: "Failed to fetch blogs" });
  }
});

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
        text_align
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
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
      ]
    );

    const blogResult = await pool.query(
      `
      SELECT
        b.id,
        b.title,
        b.content,
        b.created_at,
        b.read_time,
        b.tags,
        b.font_size,
        b.is_bold,
        b.is_italic,
        b.text_align,
        u.name AS author_name,
        0 AS rating_avg,
        0 AS rating_count
      FROM blogs b
      JOIN users u ON u.id = b.author_id
      WHERE b.id = $1
      `,
      [result.rows[0].id]
    );

    return res.status(201).json(mapBlog(blogResult.rows[0]));
  } catch (error) {
    console.error("Error in POST /api/blogs:", error);
    return res.status(500).json({ message: "Failed to create blog" });
  }
});

export default router;
