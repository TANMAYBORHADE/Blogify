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

export default function ReadBlogs({ blogs, onOpen }) {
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
          <h1 style={{ fontSize: 28, fontWeight: 900, marginBottom: 6 }}>Read blogs</h1>
          <p style={{ color: "#94a3b8" }}>Search by title, author, or tag and open the full post.</p>
        </div>
        <input
          placeholder="Search blogs..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{ ...inputStyle, width: 280 }}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {filteredBlogs.length ? (
          filteredBlogs.map((blog) => <BlogCard key={blog.id} blog={blog} onClick={() => onOpen(blog)} />)
        ) : (
          <div style={{ textAlign: "center", color: "#64748b", padding: "56px 0" }}>No blogs found.</div>
        )}
      </div>
    </div>
  );
}
