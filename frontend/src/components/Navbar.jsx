export default function Navbar({ user, active, onNavigate, onLogin, onLogout }) {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 30,
        backdropFilter: "blur(18px)",
        background: "rgba(11,16,32,0.82)",
        borderBottom: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: "0 auto",
          flexWrap: "wrap",
          padding: "16px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <button
          type="button"
          onClick={() => onNavigate && onNavigate(user ? "home" : "landing")}
          style={{
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
            fontSize: 20,
            fontWeight: 900,
            backgroundImage: "linear-gradient(90deg,#60a5fa,#a78bfa,#f472b6)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Blogify
        </button>

        {user ? (
          <nav style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {[
              ["home", "Home"],
              ["read", "Read Blogs"],
              ["mine", "My Posts"],
              ["create", "Create Blog"],
              ["profile", "Profile"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate && onNavigate(key)}
                style={{
                  background: active === key ? "rgba(99,102,241,0.16)" : "transparent",
                  border: active === key ? "1px solid rgba(99,102,241,0.34)" : "1px solid transparent",
                  color: active === key ? "#c4b5fd" : "#94a3b8",
                  padding: "8px 14px",
                  borderRadius: 999,
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {label}
              </button>
            ))}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: 8 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 800,
                  background: "linear-gradient(135deg,#6366f1,#a78bfa)",
                }}
              >
                {(user.name || "U")[0].toUpperCase()}
              </div>
              <span style={{ color: "#cbd5e1", fontSize: 13 }}>{user.name}</span>
              <button
                type="button"
                onClick={onLogout}
                style={{
                  background: "transparent",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "#94a3b8",
                  padding: "8px 12px",
                  borderRadius: 999,
                  cursor: "pointer",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Logout
              </button>
            </div>
          </nav>
        ) : (
          <button
            type="button"
            onClick={onLogin}
            style={{
              background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
              border: "none",
              color: "#fff",
              padding: "10px 18px",
              borderRadius: 999,
              cursor: "pointer",
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
