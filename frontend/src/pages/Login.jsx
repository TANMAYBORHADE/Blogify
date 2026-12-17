import { useState } from "react";
import { authApi } from "../api/axios";

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  padding: "13px 14px",
  color: "#e2e8f0",
  fontSize: 14,
  outline: "none",
};

export default function Login({ onSuccess, onBack }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");

    if (!form.email || !form.password || (mode === "register" && !form.name)) {
      setError("Please fill all required fields.");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name: form.name,
        email: form.email,
        password: form.password,
      };

      const result = mode === "login" ? await authApi.login(payload) : await authApi.register(payload);
      onSuccess(result);
    } catch (authError) {
      setError(authError.response?.data?.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at top, rgba(99,102,241,0.2), transparent 35%), #0b1020",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          background: "rgba(15,23,42,0.9)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 24,
          padding: 28,
          color: "#e2e8f0",
          boxShadow: "0 24px 80px rgba(0,0,0,0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              cursor: "pointer",
              padding: 0,
              fontSize: 14,
              fontWeight: 700,
            }}
          >
            ← Back
          </button>
          <div style={{ fontWeight: 900, fontSize: 18 }}>Blogify</div>
        </div>

        <div style={{ display: "flex", background: "rgba(255,255,255,0.04)", padding: 4, borderRadius: 14, marginBottom: 22 }}>
          {[
            ["login", "Sign In"],
            ["register", "Register"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              style={{
                flex: 1,
                border: "none",
                borderRadius: 10,
                padding: "9px 0",
                cursor: "pointer",
                background: mode === value ? "linear-gradient(135deg,#6366f1,#8b5cf6)" : "transparent",
                color: mode === value ? "#fff" : "#94a3b8",
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {mode === "register" && (
            <input
              placeholder="Full Name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              style={inputStyle}
            />
          )}
          <input
            placeholder="Email"
            value={form.email}
            type="email"
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            style={inputStyle}
          />
          <input
            placeholder={mode === "register" ? "Password (min 8 characters)" : "Password"}
            value={form.password}
            type="password"
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            style={inputStyle}
          />
        </div>

        {error ? <p style={{ color: "#fca5a5", fontSize: 13, marginTop: 14 }}>{error}</p> : null}

        <button
          type="button"
          onClick={submit}
          disabled={loading}
          style={{
            width: "100%",
            marginTop: 20,
            padding: "13px 16px",
            background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
            border: "none",
            borderRadius: 14,
            color: "#fff",
            fontWeight: 800,
            fontSize: 15,
            cursor: "pointer",
            opacity: loading ? 0.75 : 1,
          }}
        >
          {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
        </button>
      </div>
    </div>
  );
}
