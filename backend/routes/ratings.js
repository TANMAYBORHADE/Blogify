import express from "express";
import pool from "../db/index.js";
import auth from "../middleware/auth.js";

const router = express.Router();

router.post("/", auth, async (req, res) => {
  const { blogId, rating } = req.body;

  if (!blogId || !rating) {
    return res.status(400).json({ message: "Blog ID and rating are required" });
  }

  const numericRating = Number(rating);
  if (numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ message: "Rating must be between 1 and 5" });
  }

  try {
    await pool.query(
      `
      INSERT INTO ratings (blog_id, user_id, rating)
      VALUES ($1, $2, $3)
      ON CONFLICT (blog_id, user_id)
      DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()
      `,
      [blogId, req.user.id, numericRating]
    );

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
    return res.status(500).json({ message: "Failed to submit rating" });
  }
});

export default router;
