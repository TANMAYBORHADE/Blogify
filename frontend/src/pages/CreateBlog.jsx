import { useMemo, useState } from "react";
import Tag from "../components/Tag";
import { blogsApi } from "../api/axios";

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

// Used for both writing a new post and editing one you already published.
// Pass `blog` to edit it (fields start filled in and Save sends PUT).
export default function CreateBlog({ user, blog, onSaved, onCancel }) {
  const editing = Boolean(blog);
  const [title, setTitle] = useState(blog?.title || "");
  const [content, setContent] = useState(blog?.content || "");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(blog?.tags || []);
  const [fontSize, setFontSize] = useState(blog?.fontSize || 16);
  const [bold, setBold] = useState(blog?.isBold || false);
  const [italic, setItalic] = useState(blog?.isItalic || false);
  const [align, setAlign] = useState(blog?.align || "left");
  const [preview, setPreview] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const previewBlocks = useMemo(() => content.split("\n\n").filter(Boolean), [content]);

  const addTag = () => {
    const normalized = tagInput.trim();
    if (!normalized) return;
    if (!tags.includes(normalized)) {
      setTags((current) => [...current, normalized]);
    }
    setTagInput("");
  };

  const publish = async () => {
    setError("");

    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }
    // Same limits as the server, so people see the problem before sending.
    if (title.trim().length > 200) {
      setError("Title must be at most 200 characters.");
      return;
    }
    if (content.length > 50000) {
      setError("Content must be at most 50000 characters.");
      return;
    }

    try {
      setPublishing(true);
      const payload = {
        title,
        content,
        tags: tags.length ? tags : ["General"],
        fontSize,
        isBold: bold,
        isItalic: italic,
        align,
      };
      const savedBlog = editing ? await blogsApi.update(blog.id, payload) : await blogsApi.create(payload);
      setDone(true);
      setTimeout(() => onSaved(savedBlog), 750);
    } catch (saveError) {
      setError(saveError.response?.data?.message || (editing ? "Failed to save changes." : "Failed to publish blog."));
    } finally {
      setPublishing(false);
    }
  };

  if (done) {
    return (
      <div style={{ minHeight: 540, display: "grid", placeItems: "center", textAlign: "center" }}>
        <div>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🎉</div>
          <h2 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8 }}>{editing ? "Changes saved" : "Blog published"}</h2>
          <p style={{ color: "#94a3b8" }}>Opening your post.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 920, margin: "0 auto", padding: "8px 0 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 22, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: 30, fontWeight: 900, marginBottom: 6 }}>{editing ? "Edit your blog" : "Create a blog"}</h1>
          <p style={{ color: "#94a3b8" }}>{editing ? "Change anything and save. Ratings are kept." : "Write your post, format the text, add tags, and publish."}</p>
        </div>
        <button
          type="button"
          onClick={() => setPreview((current) => !current)}
          style={{
            background: preview ? "rgba(99,102,241,0.16)" : "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.10)",
            color: preview ? "#c4b5fd" : "#cbd5e1",
            padding: "10px 16px",
            borderRadius: 999,
            cursor: "pointer",
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          {preview ? "Edit mode" : "Preview mode"}
        </button>
      </div>

      {preview ? (
        <section style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 18, padding: 28 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            {(tags.length ? tags : ["General"]).map((tag) => (
              <Tag key={tag} label={tag} />
            ))}
          </div>
          <h2 style={{ fontSize: 24, marginBottom: 8, fontWeight: 900 }}>{title || "Untitled post"}</h2>
          <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 22 }}>by {user.name}</p>
          <div
            style={{
              fontSize,
              fontWeight: bold ? 700 : 400,
              fontStyle: italic ? "italic" : "normal",
              textAlign: align,
              lineHeight: 1.9,
              color: "#cbd5e1",
            }}
          >
            {previewBlocks.length
              ? previewBlocks.map((paragraph, index) => (
                  <p key={index} style={{ marginBottom: 18 }}>
                    {paragraph}
                  </p>
                ))
              : <p style={{ color: "#64748b" }}>Your content preview appears here.</p>}
          </div>
        </section>
      ) : (
        <>
          <input
            placeholder="Post title..."
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            style={{ ...inputStyle, fontSize: 18, fontWeight: 800, marginBottom: 14 }}
          />

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
            <span style={{ color: "#94a3b8", fontSize: 12, fontWeight: 700 }}>Font size</span>
            <input type="range" min="12" max="24" value={fontSize} onChange={(event) => setFontSize(Number(event.target.value))} style={{ accentColor: "#6366f1" }} />
            <span style={{ color: "#94a3b8", fontSize: 12 }}>{fontSize}px</span>
            <div style={{ width: 1, height: 18, background: "rgba(255,255,255,0.12)" }} />
            {[
              ["B", bold, () => setBold((current) => !current)],
              ["I", italic, () => setItalic((current) => !current)],
            ].map(([label, active, toggle]) => (
              <button
                key={label}
                type="button"
                onClick={toggle}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: active ? "1px solid rgba(99,102,241,0.45)" : "1px solid rgba(255,255,255,0.10)",
                  background: active ? "rgba(99,102,241,0.18)" : "transparent",
                  color: active ? "#c4b5fd" : "#cbd5e1",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
            <div style={{ width: 1, height: 18, background: "rgba(255,255,255,0.12)" }} />
            {[
              ["←", "left"],
              ["≡", "center"],
              ["→", "right"],
            ].map(([label, value]) => (
              <button
                key={value}
                type="button"
                onClick={() => setAlign(value)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: align === value ? "1px solid rgba(99,102,241,0.45)" : "1px solid rgba(255,255,255,0.10)",
                  background: align === value ? "rgba(99,102,241,0.18)" : "transparent",
                  color: align === value ? "#c4b5fd" : "#cbd5e1",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <textarea
            placeholder="Write your blog content here...\n\nSeparate paragraphs with a blank line."
            value={content}
            onChange={(event) => setContent(event.target.value)}
            style={{
              ...inputStyle,
              minHeight: 280,
              resize: "vertical",
              lineHeight: 1.9,
              fontSize,
              fontWeight: bold ? 700 : 400,
              fontStyle: italic ? "italic" : "normal",
              textAlign: align,
              marginBottom: 14,
            }}
          />

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <input
              placeholder="Add a tag..."
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addTag();
                }
              }}
              style={{ ...inputStyle, width: 180 }}
            />
            <button
              type="button"
              onClick={addTag}
              style={{
                background: "rgba(99,102,241,0.16)",
                border: "1px solid rgba(99,102,241,0.25)",
                color: "#c4b5fd",
                padding: "10px 14px",
                borderRadius: 10,
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              + Add tag
            </button>
            {(tags.length ? tags : []).map((tag) => (
              <span
                key={tag}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  borderRadius: 999,
                  padding: "6px 10px",
                  background: "rgba(99,102,241,0.12)",
                  color: "#c4b5fd",
                  border: "1px solid rgba(99,102,241,0.18)",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setTags((current) => current.filter((value) => value !== tag))}
                  style={{ border: "none", background: "transparent", color: "#94a3b8", cursor: "pointer" }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </>
      )}

      {error ? <p style={{ color: "#fca5a5", fontSize: 13, marginTop: 14 }}>{error}</p> : null}

      <button
        type="button"
        onClick={publish}
        disabled={publishing}
        style={{
          marginTop: 18,
          background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
          border: "none",
          color: "#fff",
          padding: "13px 22px",
          borderRadius: 999,
          cursor: "pointer",
          fontWeight: 800,
          fontSize: 14,
          opacity: publishing ? 0.75 : 1,
        }}
      >
        {publishing ? (editing ? "Saving..." : "Publishing...") : editing ? "Save changes" : "Publish blog"}
      </button>
      {editing ? (
        <button
          type="button"
          onClick={onCancel}
          disabled={publishing}
          style={{
            marginTop: 18,
            marginLeft: 12,
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#cbd5e1",
            padding: "13px 22px",
            borderRadius: 999,
            cursor: "pointer",
            fontWeight: 800,
            fontSize: 14,
          }}
        >
          Cancel
        </button>
      ) : null}
    </div>
  );
}
