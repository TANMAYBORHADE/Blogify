import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import BlogCard from "../components/BlogCard";
import { blogsApi, ratingsApi } from "../api/axios";
import { mockBlogs } from "../data/mockBlogs";
import CreateBlog from "./CreateBlog";
import ReadBlogs from "./ReadBlogs";
import PostView from "./PostView";

function HomeView({ blogs, onOpen, onWrite, onRead }) {
  const featured = useMemo(() => blogs.slice(0, 3), [blogs]);

  return (
    <div style={{ maxWidth: 980, margin: "0 auto", padding: "4px 0 28px" }}>
      <section
        style={{
          background: "linear-gradient(135deg, rgba(99,102,241,0.16), rgba(139,92,246,0.12))",
          border: "1px solid rgba(99,102,241,0.22)",
          borderRadius: 22,
          padding: 28,
          marginBottom: 30,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 18,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ fontSize: 30, fontWeight: 900, marginBottom: 8 }}>Welcome back</h1>
          <p style={{ color: "#94a3b8" }}>Choose whether you want to write a new post or read existing blogs.</p>
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={onWrite}
            style={{
              background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
              border: "none",
              color: "#fff",
              padding: "12px 18px",
              borderRadius: 999,
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            Create Blog
          </button>
          <button
            type="button"
            onClick={onRead}
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.10)",
              color: "#e2e8f0",
              padding: "12px 18px",
              borderRadius: 999,
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            Read Blogs
          </button>
        </div>
      </section>

      <h2 style={{ fontSize: 18, marginBottom: 14, color: "#cbd5e1", fontWeight: 900 }}>Trending posts</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {featured.map((blog) => (
          <BlogCard key={blog.id} blog={blog} onClick={() => onOpen(blog)} />
        ))}
      </div>
    </div>
  );
}

export default function Dashboard({ user, onLogout }) {
  const [view, setView] = useState("home");
  const [blogs, setBlogs] = useState(mockBlogs);
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [userRatings, setUserRatings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadBlogs = async () => {
      try {
        setLoading(true);
        const blogList = await blogsApi.list();
        setBlogs(blogList.length ? blogList : mockBlogs);
      } catch (fetchError) {
        setBlogs(mockBlogs);
        setError("Using sample blogs until the backend is ready.");
      } finally {
        setLoading(false);
      }
    };

    loadBlogs();
  }, []);

  const openBlog = (blog) => {
    setSelectedBlog(blog);
    setView("post");
  };

  const handlePublished = (newBlog) => {
    setBlogs((current) => [newBlog, ...current]);
    setView("read");
  };

  const handleRate = async (blogId, rating) => {
    const result = await ratingsApi.rate(blogId, rating);
    setBlogs((current) =>
      current.map((blog) =>
        blog.id === blogId
          ? { ...blog, rating: result.rating, ratingCount: result.ratingCount }
          : blog
      )
    );
    setSelectedBlog((current) =>
      current && current.id === blogId
        ? { ...current, rating: result.rating, ratingCount: result.ratingCount }
        : current
    );
    setUserRatings((current) => ({ ...current, [blogId]: rating }));
    return result;
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0b1020", color: "#e2e8f0" }}>
      <Navbar user={user} active={view} onNavigate={setView} onLogout={onLogout} />

      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "26px 24px 72px" }}>
        {error ? (
          <div style={{ marginBottom: 18, padding: "12px 14px", borderRadius: 14, background: "rgba(245,158,11,0.10)", border: "1px solid rgba(245,158,11,0.20)", color: "#fde68a" }}>
            {error}
          </div>
        ) : null}

        {loading ? (
          <div style={{ color: "#94a3b8", padding: "56px 0", textAlign: "center" }}>Loading blogs...</div>
        ) : null}

        {!loading && view === "home" && (
          <HomeView blogs={blogs} onOpen={openBlog} onWrite={() => setView("create")} onRead={() => setView("read")} />
        )}
        {!loading && view === "read" && <ReadBlogs blogs={blogs} onOpen={openBlog} />}
        {!loading && view === "create" && <CreateBlog user={user} onPublished={handlePublished} />}
        {!loading && view === "post" && selectedBlog ? (
          <PostView
            blog={selectedBlog}
            userRating={userRatings[selectedBlog.id]}
            onRate={(rating) => handleRate(selectedBlog.id, rating)}
            onBack={() => setView("read")}
          />
        ) : null}
      </main>
    </div>
  );
}
