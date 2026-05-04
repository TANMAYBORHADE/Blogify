import { useState } from "react";

export default function StarRating({ value = 0, onChange, readonly = false }) {
  const [hovered, setHovered] = useState(0);
  const activeValue = hovered || value;

  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => {
            if (!readonly && onChange) onChange(star);
          }}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          style={{
            border: "none",
            background: "transparent",
            cursor: readonly ? "default" : "pointer",
            fontSize: readonly ? 14 : 22,
            lineHeight: 1,
            padding: 0,
            color: star <= activeValue ? "#f59e0b" : "#334155",
            transition: "color 0.15s ease",
          }}
          aria-label={`${star} star${star > 1 ? "s" : ""}`}
          disabled={readonly}
        >
          ★
        </button>
      ))}
    </div>
  );
}
