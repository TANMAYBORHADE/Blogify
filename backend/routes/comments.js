import express from "express";
import pool from "../db/index.js";
import auth from "../middleware/auth.js";
import validate from "../middleware/validate.js";
import { blogIdParamSchema, commentSchema, commentParams, commentPage } from "../validation/schemas.js";

const router = express.Router({ mergeParams: true });
const pageSize = 20;
const missing = (res) => res.status(404).json({ message: "Post or comment not found" });
const handle = (fn) => (req, res, next) => fn(req, res).catch(next);

router.use(validate(blogIdParamSchema, "params"));
router.get("/", validate(commentPage, "query"), handle(async (req, res) => {
  // Keep the published blog row even when this page has no comments.
  const { rows } = await pool.query(`
    SELECT c.id, c.content, c.author_id AS "authorId", u.name AS author,
           c.created_at AS "createdAt", c.updated_at > c.created_at AS edited
    FROM blogs b
    LEFT JOIN comments c ON c.blog_id = b.id AND ($2::bigint IS NULL OR c.id < $2)
    LEFT JOIN users u ON u.id = c.author_id
    WHERE b.id = $1 AND b.status = 'published'
    ORDER BY c.id DESC LIMIT $3
  `, [req.params.id, req.query.before, pageSize + 1]);
  if (!rows.length) return missing(res);
  const comments = rows.filter((row) => row.id).slice(0, pageSize);
  res.json({ comments, next: rows.length > pageSize ? comments.at(-1).id : null });
}));

router.post("/", auth, validate(commentSchema), handle(async (req, res) => {
  const { rows } = await pool.query(`
    INSERT INTO comments (blog_id, author_id, content)
    SELECT id, $2, $3 FROM blogs WHERE id = $1 AND status = 'published'
    RETURNING id
  `, [req.params.id, req.user.id, req.body.content]);
  if (!rows.length) return missing(res);
  res.status(201).json(rows[0]);
}));

router.put("/:commentId", auth, validate(commentParams, "params"), validate(commentSchema), handle(async (req, res) => {
  const result = await pool.query(`
    UPDATE comments c SET content = $4, updated_at = now()
    FROM blogs b WHERE b.id = $1 AND b.status = 'published'
      AND c.blog_id = b.id AND c.id = $2 AND c.author_id = $3
  `, [req.params.id, req.params.commentId, req.user.id, req.body.content]);
  if (!result.rowCount) return missing(res);
  res.sendStatus(204);
}));

router.delete("/:commentId", auth, validate(commentParams, "params"), handle(async (req, res) => {
  const result = await pool.query(`
    DELETE FROM comments c USING blogs b
    WHERE b.id = $1 AND b.status = 'published' AND c.blog_id = b.id AND c.id = $2
      AND (c.author_id = $3 OR b.author_id = $3)
  `, [req.params.id, req.params.commentId, req.user.id]);
  if (!result.rowCount) return missing(res);
  res.sendStatus(204);
}));

export default router;
