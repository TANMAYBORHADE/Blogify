import { useCallback, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import BlogCard from "../components/BlogCard";
import { blogsApi, ratingsApi } from "../api/axios";
import usePagedBlogs from "../hooks/usePagedBlogs";
import CreateBlog from "./CreateBlog";
import ReadBlogs from "./ReadBlogs";
import Profile from "./Profile";
import PostView from "./PostView";

function HomeView({ blogs, status, error, onOpen, onWrite, onRead }) {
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

      <h2 style={{ fontSize: 18, marginBottom: 14, color: "#cbd5e1", fontWeight: 900 }}>Latest posts</h2>
      {status === "loading" ? (
        <p style={{ color: "#94a3b8" }}>Loading blogs...</p>
      ) : status === "error" ? (
        <p style={{ color: "#fca5a5" }}>{error}</p>
      ) : featured.length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {featured.map((blog) => (
            <BlogCard key={blog.id} blog={blog} onClick={() => onOpen(blog)} />
          ))}
        </div>
      ) : (
        <p style={{ color: "#64748b" }}>No posts yet. Be the first to write one.</p>
      )}
    </div>
  );
}

export default function Dashboard({ user, onLogout }) {
  const [view, setView] = useState("home");
  const [selectedBlog, setSelectedBlog] = useState(null);
  const [backView, setBackView] = useState("read");
  const [userRatings, setUserRatings] = useState({});

  const fetchAll = useCallback((params) => blogsApi.list(params), []);
  const fetchMine = useCallback((params) => blogsApi.mine(params), []);
  const all = usePagedBlogs(fetchAll);
  const mine = usePagedBlogs(fetchMine);

  const openBlog = (blog) => {
    setSelectedBlog(blog);
    setBackView(view === "mine" ? "mine" : "read");
    setView("post");
  };

  // Lists are cheap to refetch, so after any write we just start them over.
  const refreshLists = () => {
    all.reload();
    mine.reload();
  };

  const handleSaved = (savedBlog) => {
    refreshLists();
    setSelectedBlog(savedBlog);
    setBackView("mine");
    setView("post");
  };

  const handleDelete = async (blogId) => {
    await blogsApi.remove(blogId);
    refreshLists();
    setSelectedBlog(null);
    setView(backView);
  };

  const handleRate = async (blogId, rating) => {
    const result = await ratingsApi.rate(blogId, rating);
    const changes = { rating: result.rating, ratingCount: result.ratingCount };
    all.patch(blogId, changes);
    mine.patch(blogId, changes);
    setSelectedBlog((current) => (current && current.id === blogId ? { ...current, ...changes } : current));
    setUserRatings((current) => ({ ...current, [blogId]: rating }));
    return result;
  };

  const isOwner = selectedBlog && String(selectedBlog.authorId) === String(user.id);

  return (
    <div style={{ minHeight: "100vh", background: "#0b1020", color: "#e2e8f0" }}>
      <Navbar user={user} active={view === "edit" ? "mine" : view} onNavigate={setView} onLogout={onLogout} />

      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "26px 24px 72px" }}>
        {view === "profile" && <Profile onPosts={() => setView("mine")} />}
        {view === "home" && (
          <HomeView
            blogs={all.blogs}
            status={all.status}
            error={all.error}
            onOpen={openBlog}
            onWrite={() => setView("create")}
            onRead={() => setView("read")}
          />
        )}
        {view === "read" && <ReadBlogs list={all} onOpen={openBlog} />}
        {view === "mine" && (
          <ReadBlogs
            list={mine}
            onOpen={openBlog}
            heading="My posts"
            subheading="Your private drafts and published posts. Open one to edit it."
            emptyText="You have no posts yet."
            emptyActionLabel="Write your first post"
            onEmptyAction={() => setView("create")}
          />
        )}
        {view === "create" && <CreateBlog key="create" user={user} onSaved={handleSaved} />}
        {view === "edit" && selectedBlog && isOwner ? (
          <CreateBlog
            key={`edit-${selectedBlog.id}`}
            user={user}
            blog={selectedBlog}
            onSaved={handleSaved}
            onCancel={() => setView("post")}
          />
        ) : null}
        {view === "post" && selectedBlog ? (
          <PostView
            userId={user.id}
            key={selectedBlog.id}
            blog={selectedBlog}
            isOwner={isOwner}
            userRating={userRatings[selectedBlog.id]}
            onRate={(rating) => handleRate(selectedBlog.id, rating)}
            onEdit={() => setView("edit")}
            onDelete={() => handleDelete(selectedBlog.id)}
            onBack={() => setView(backView)}
          />
        ) : null}
      </main>
    </div>
  );
}
