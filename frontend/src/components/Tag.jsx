const TAG_COLORS = {
  DevOps: "#6366f1",
  Docker: "#0ea5e9",
  Architecture: "#f59e0b",
  Microservices: "#10b981",
  "CI/CD": "#ef4444",
  GitHub: "#8b5cf6",
  General: "#14b8a6",
};

export default function Tag({ label }) {
  const color = TAG_COLORS[label] || "#6366f1";

  return (
    <span
      style={{
        background: `${color}22`,
        color,
        border: `1px solid ${color}55`,
        borderRadius: 999,
        padding: "3px 10px",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 0.2,
      }}
    >
      {label}
    </span>
  );
}
