import { useState } from "react";
import Tag from "../components/Tag";
import StarRating from "../components/StarRating";

export default function PostView({ blog, userRating, onRate, onBack }) {
  const [myRating, setMyRating] = useState(userRating || 0);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState(userRating ? "already-rated" : "idle");

  const submitRating = async () => {
    if (!myRating || submitting || status !== "idle") return;

    try {
      setSubmitting(true);
      await onRate(myRating);
      setStatus("submitted");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 820, margin: "0 auto", padding: "4px 0 28px" }}>
      <button
        type="button"
        onClick={onBack}
        style={{
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.10)",
          color: "#cbd5e1",
          padding: "8px 14px",
          borderRadius: 999,
          cursor: "pointer",
          fontWeight: 700,
          fontSize: 13,
          marginBottom: 24,
        }}
      >
        ← Back
      </button>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {(blog.tags || []).map((tag) => (
          <Tag key={tag} label={tag} />
        ))}
      </div>
      <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", lineHeight: 1.15, fontWeight: 900, marginBottom: 14 }}>
        {blog.title}
      </h1>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          marginBottom: 30,
          paddingBottom: 20,
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: "50%",
            background: "linear-gradient(135deg,#6366f1,#a78bfa)",
            display: "grid",
            placeItems: "center",
            fontWeight: 900,
          }}
        >
          {(blog.author || "A")[0].toUpperCase()}
        </div>
        <div>
          <p style={{ fontWeight: 800, fontSize: 14 }}>{blog.author}</p>
          <p style={{ color: "#64748b", fontSize: 12 }}>{blog.date} · {blog.readTime} read</p>
        </div>
        <div style={{ marginLeft: "auto", textAlign: "right" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
            <StarRating value={Math.round(blog.rating || 0)} readonly />
            <span style={{ fontWeight: 900, fontSize: 14 }}>{Number(blog.rating || 0).toFixed(1)}</span>
          </div>
          <span style={{ color: "#64748b", fontSize: 11 }}>{blog.ratingCount || 0} ratings</span>
        </div>
      </div>

      <div style={{ fontSize: 16, lineHeight: 1.9, color: "#dbeafe" }}>
        {String(blog.content || "").split("\n\n").map((paragraph, index) => (
          <p key={index} style={{ marginBottom: 18 }}>
            {paragraph}
          </p>
        ))}
      </div>

      <section style={{ marginTop: 42, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 18, padding: 22 }}>
        <h3 style={{ fontSize: 18, fontWeight: 900, marginBottom: 14 }}>Rate this blog</h3>
        {status === "submitted" ? (
          <p style={{ color: "#86efac", fontWeight: 700 }}>Thanks for rating. You gave it {myRating} star{myRating > 1 ? "s" : ""}.</p>
        ) : status === "already-rated" ? (
          <p style={{ color: "#94a3b8" }}>You already rated this post.</p>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <StarRating value={myRating} onChange={setMyRating} />
            <button
              type="button"
              onClick={submitRating}
              disabled={!myRating || submitting}
              style={{
                background: myRating ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "rgba(255,255,255,0.06)",
                border: "none",
                color: myRating ? "#fff" : "#94a3b8",
                padding: "10px 18px",
                borderRadius: 999,
                cursor: myRating ? "pointer" : "default",
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              {submitting ? "Submitting..." : "Submit rating"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
