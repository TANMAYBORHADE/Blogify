import { useMemo, useState } from "react";
import BlogCard from "../components/BlogCard";

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  padding: "12px 14px",
  color: "#e2e8f0",
  fontSize: 14,
  outline: "none",
};

const buttonStyle = {
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.10)",
  color: "#e2e8f0",
  padding: "11px 22px",
  borderRadius: 999,
  cursor: "pointer",
  fontWeight: 800,
  fontSize: 13,
};

export default function ReadBlogs({
  list,
  onOpen,
  heading = "Read blogs",
  subheading = "Search by title, author, or tag and open the full post.",
  emptyText = "No blogs found.",
  onEmptyAction,
  emptyActionLabel,
}) {
  const { blogs, total, status, error, loadingMore, hasMore, loadMore, reload } = list;
  const [search, setSearch] = useState("");

  const filteredBlogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return blogs;

    return blogs.filter((blog) => {
      const tags = blog.tags || [];
      return (
        blog.title.toLowerCase().includes(query) ||
        blog.author.toLowerCase().includes(query) ||
        tags.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [blogs, search]);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: "4px 0 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, marginBottom: 6 }}>{heading}</h1>
          <p style={{ color: "#94a3b8" }}>{subheading}</p>
        </div>
        <input
          placeholder="Search blogs..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ ...inputStyle, width: 280 }}
        />
      </div>

      {status === "loading" ? (
        <div style={{ color: "#94a3b8", padding: "56px 0", textAlign: "center" }}>Loading blogs...</div>
      ) : status === "error" ? (
        <div style={{ textAlign: "center", padding: "56px 0" }}>
          <p style={{ color: "#fca5a5", marginBottom: 14 }}>{error}</p>
          <button type="button" onClick={reload} style={buttonStyle}>Try again</button>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {filteredBlogs.length ? (
              filteredBlogs.map((blog) => <BlogCard key={blog.id} blog={blog} onClick={() => onOpen(blog)} />)
            ) : (
              <div style={{ textAlign: "center", color: "#64748b", padding: "56px 0" }}>
                <p style={{ marginBottom: onEmptyAction ? 14 : 0 }}>
                  {search.trim() && blogs.length ? "No loaded blogs match your search." : emptyText}
                </p>
                {onEmptyAction && !blogs.length ? (
                  <button type="button" onClick={onEmptyAction} style={buttonStyle}>{emptyActionLabel}</button>
                ) : null}
              </div>
            )}
          </div>

          {error ? <p style={{ color: "#fca5a5", fontSize: 13, textAlign: "center", marginTop: 16 }}>{error}</p> : null}

          {blogs.length ? (
            <div style={{ textAlign: "center", marginTop: 24 }}>
              <p style={{ color: "#64748b", fontSize: 12, marginBottom: 10 }}>
                Showing {blogs.length} of {total}
              </p>
              {hasMore ? (
                <button type="button" onClick={loadMore} disabled={loadingMore} style={{ ...buttonStyle, opacity: loadingMore ? 0.7 : 1 }}>
                  {loadingMore ? "Loading..." : "Load more"}
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
