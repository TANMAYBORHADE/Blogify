import express from "express";
import pool from "../db/index.js";
import auth from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { rateSchema } from "../validation/schemas.js";

const router = express.Router();

router.post("/", auth, validate(rateSchema), async (req, res) => {
  const { blogId, rating } = req.body;

  try {
    const written = await pool.query(
      `
      INSERT INTO ratings (blog_id, user_id, rating)
      SELECT id, $2, $3 FROM blogs WHERE id = $1 AND status = 'published'
      ON CONFLICT (blog_id, user_id)
      DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()
      `,
      [blogId, req.user.id, rating]
    );

    if (!written.rowCount) return res.status(404).json({ message: "Blog not found" });
    const summary = await pool.query(
      `
      SELECT
        COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS rating_avg,
        COUNT(r.id) AS rating_count
      FROM ratings r
      WHERE r.blog_id = $1
      `,
      [blogId]
    );

    return res.json({
      blogId: Number(blogId),
      rating: Number(summary.rows[0].rating_avg || 0),
      ratingCount: Number(summary.rows[0].rating_count || 0),
    });
  } catch (error) {
    // 23503 = foreign_key_violation: the blog id does not exist.
    if (error.code === "23503") {
      return res.status(404).json({ message: "Blog not found" });
    }
    console.error("Error in POST /api/ratings:", error);
    return res.status(500).json({ message: "Failed to submit rating" });
  }
});

export default router;
