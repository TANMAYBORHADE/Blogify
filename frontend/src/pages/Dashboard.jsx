import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import BlogCard from "../components/BlogCard";
import { blogsApi, ratingsApi } from "../api/axios";
import usePagedBlogs from "../hooks/usePagedBlogs";
import CreateBlog from "./CreateBlog";
import ReadBlogs from "./ReadBlogs";
import Profile from "./Profile";
import PostView from "./PostView";

function HomeView({ blogs, status, error, onWrite, onRead }) {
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
            <BlogCard key={blog.id} blog={blog} />
          ))}
        </div>
      ) : (
        <p style={{ color: "#64748b" }}>No posts yet. Be the first to write one.</p>
      )}
    </div>
  );
}

const links = { home: "/dashboard", read: "/blogs", mine: "/my-posts", create: "/write", profile: "/profile" };

function Feed({ view }) {
  const navigate = useNavigate();
  const mine = view === "mine";
  const list = usePagedBlogs(mine ? blogsApi.mine : blogsApi.list);
  const write = () => navigate(links.create);
  if (view === "home") {
    return <HomeView {...list} onWrite={write} onRead={() => navigate(links.read)} />;
  }
  if (mine) {
    return <ReadBlogs list={list} heading="My posts"
      subheading="Your private drafts and published posts. Open one to edit it."
      emptyText="You have no posts yet." emptyActionLabel="Write your first post" onEmptyAction={write} />;
  }
  return <ReadBlogs list={list} />;
}

function PostRoute({ user, editing, ratings, remember }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [blog, setBlog] = useState(null);
  const [error, setError] = useState("");
  const back = Object.values(links).includes(location.state?.back) ? location.state.back : links.read;

  useEffect(() => {
    let active = true;
    blogsApi.get(id).then((post) => {
      if (active) setBlog(post);
    }).catch((err) => {
      if (active) setError(err.response?.data?.message || "Could not load this post.");
    });
    return () => { active = false; };
  }, [id]);

  if (error) return <p role="alert">{error} <Link to="/">Go home</Link></p>;
  if (!blog) return <p role="status">Loading post…</p>;
  const owner = user && String(blog.authorId) === String(user.id);
  const detail = "/blogs/" + blog.id;
  if (editing) {
    if (!owner) return <Navigate to={detail} replace />;
    const done = () => navigate(detail, { replace: true, state: { back } });
    return <CreateBlog user={user} blog={blog} onSaved={done} onCancel={done} />;
  }
  return (
    <PostView blog={blog} userId={user?.id} isOwner={owner} userRating={ratings[id]}
      onBack={() => navigate(user ? back : "/")}
      onEdit={() => navigate(detail + "/edit", { state: { back } })}
      onDelete={async () => { await blogsApi.remove(id); navigate(back, { replace: true }); }}
      onRate={async (rating) => {
        const updated = await ratingsApi.rate(id, rating);
        setBlog({ ...blog, rating: updated.rating, ratingCount: updated.ratingCount });
        remember((current) => ({ ...current, [id]: rating }));
      }} />
  );
}

export default function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [ratings, remember] = useState({});
  const active = Object.keys(links).find((key) => links[key] === location.pathname);
  const login = { from: location.pathname };
  const protect = (page) => user ? page : <Navigate to="/login" state={login} replace />;
  const post = <PostRoute key={location.pathname} user={user} ratings={ratings} remember={remember} />;

  return (
    <div style={{ minHeight: "100vh", background: "#0b1020", color: "#e2e8f0" }}>
      <Navbar user={user} active={active} onNavigate={(key) => navigate(links[key] || "/")}
        onLogin={() => navigate("/login", { state: login })} onLogout={onLogout} />
      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "26px 24px 72px" }}>
        <Routes>
          {["home", "read", "mine"].map((view) =>
            <Route key={view} path={links[view]} element={protect(<Feed key={view} view={view} />)} />)}
          <Route path="/profile" element={protect(<Profile onPosts={() => navigate(links.mine)} />)} />
          <Route path="/write" element={protect(<CreateBlog user={user} onSaved={(created) =>
            navigate("/blogs/" + created.id, { replace: true, state: { back: links.mine } })} />)} />
          <Route path="/blogs/:id" element={post} />
          <Route path="/blogs/:id/edit" element={protect(<PostRoute key={location.pathname} user={user} editing />)} />
          <Route path="*" element={<p>Page not found. <Link to="/">Go home</Link></p>} />
        </Routes>
      </main>
    </div>
  );
}
