import { Link, useLocation } from "react-router-dom";
import Tag from "./Tag";

export default function BlogCard({ blog }) {
  const { pathname } = useLocation();
  const rating = Number(blog.rating || 0).toFixed(1);

  return (
    <Link
      to={`/blogs/${blog.id}`}
      state={{ back: pathname }}
      style={{
        textDecoration: "none",
        overflowWrap: "anywhere",
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 18,
        padding: "20px 22px",
        cursor: "pointer",
        display: "flex",
        justifyContent: "space-between",
        gap: 18,
        transition: "transform 0.18s ease, border-color 0.18s ease, background 0.18s ease",
      }}
      onMouseEnter={(event) => {
        event.currentTarget.style.transform = "translateY(-3px)";
        event.currentTarget.style.borderColor = "rgba(99,102,241,0.35)";
        event.currentTarget.style.background = "rgba(255,255,255,0.06)";
      }}
      onMouseLeave={(event) => {
        event.currentTarget.style.transform = "translateY(0)";
        event.currentTarget.style.borderColor = "rgba(255,255,255,0.08)";
        event.currentTarget.style.background = "rgba(255,255,255,0.04)";
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
          {(blog.tags || []).map((tag) => (
            <Tag key={tag} label={tag} />
          ))}
        </div>
        <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6, color: "#f8fafc" }}>{blog.title}</h3>
        <p style={{ fontSize: 13, color: "#94a3b8" }}>
          by {blog.author} · {blog.date} · {blog.readTime} read
        </p>
      </div>
      {blog.status === "draft" ? <span className="draft-label">Draft</span> : <div style={{ textAlign: "right", flexShrink: 0, minWidth: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
          <span style={{ color: "#f59e0b", fontSize: 14 }}>★</span>
          <span style={{ fontWeight: 800, fontSize: 15 }}>{rating}</span>
        </div>
        <span style={{ fontSize: 11, color: "#64748b" }}>{blog.ratingCount || 0} ratings</span>
      </div>}
    </Link>
  );
}
