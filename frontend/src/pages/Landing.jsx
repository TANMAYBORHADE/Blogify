import Navbar from "../components/Navbar";

const features = [
  {
    icon: "✍️",
    title: "Write Freely",
    desc: "Create blogs with title, tags, typography controls, and a preview flow before publishing.",
  },
  {
    icon: "📖",
    title: "Read & Explore",
    desc: "Browse blogs by title, author, or tags and open the full article in a clean reading view.",
  },
  {
    icon: "⭐",
    title: "Rate Posts",
    desc: "Leave a rating after reading so the most useful blogs float to the top.",
  },
  {
    icon: "🚀",
    title: "Full Stack Ready",
    desc: "Built to connect React, Express, and PostgreSQL in a simple project layout.",
  },
];

export default function Landing({ onLogin }) {
  return (
    <div style={{ minHeight: "100vh", background: "#0b1020", color: "#e2e8f0" }}>
      <Navbar onLogin={onLogin} onNavigate={() => {}} />

      <main style={{ maxWidth: 1180, margin: "0 auto", padding: "0 24px 72px" }}>
        <section
          style={{
            minHeight: "calc(100vh - 84px)",
            display: "grid",
            alignItems: "center",
            gap: 32,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: "auto auto 12% 12%",
              width: 420,
              height: 420,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(99,102,241,0.28) 0%, rgba(99,102,241,0) 70%)",
              filter: "blur(12px)",
              pointerEvents: "none",
            }}
          />

          <div style={{ position: "relative", zIndex: 1, textAlign: "center", paddingTop: 40 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "7px 14px",
                borderRadius: 999,
                background: "rgba(99,102,241,0.14)",
                border: "1px solid rgba(99,102,241,0.22)",
                color: "#c4b5fd",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 22,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#60a5fa" }} />
              Simple blog platform for writing and reading posts
            </div>
            <h1
              style={{
                fontSize: "clamp(2.8rem, 7vw, 5rem)",
                lineHeight: 1.05,
                margin: "0 auto 20px",
                maxWidth: 920,
                fontWeight: 900,
                letterSpacing: -1.2,
              }}
            >
              Write. Publish. Read. <br />
              <span
                style={{
                  background: "linear-gradient(90deg,#60a5fa,#a78bfa,#f472b6)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                Blogify keeps it simple.
              </span>
            </h1>
            <p style={{ maxWidth: 680, margin: "0 auto 32px", color: "#94a3b8", fontSize: 17, lineHeight: 1.8 }}>
              A clean blogging app where you can land on the app, log in, create and format blog posts, then browse,
              read, and rate blogs from other writers.
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={onLogin}
                style={{
                  background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                  border: "none",
                  color: "white",
                  padding: "14px 24px",
                  borderRadius: 999,
                  cursor: "pointer",
                  fontSize: 15,
                  fontWeight: 800,
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={onLogin}
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "#e2e8f0",
                  padding: "14px 24px",
                  borderRadius: 999,
                  cursor: "pointer",
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                Explore Blogs
              </button>
            </div>
          </div>
        </section>

        <section style={{ padding: "32px 0 18px" }}>
          <h2 style={{ textAlign: "center", fontSize: 28, marginBottom: 30, fontWeight: 900 }}>
            Everything you need to <span style={{ color: "#c4b5fd" }}>create and share</span>
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 18,
            }}
          >
            {features.map((feature) => (
              <article
                key={feature.title}
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 18,
                  padding: 22,
                }}
              >
                <div style={{ fontSize: 28, marginBottom: 12 }}>{feature.icon}</div>
                <h3 style={{ fontWeight: 800, marginBottom: 8, fontSize: 17 }}>{feature.title}</h3>
                <p style={{ color: "#94a3b8", lineHeight: 1.7, fontSize: 14 }}>{feature.desc}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
