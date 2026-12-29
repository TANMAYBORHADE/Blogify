import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Comments({ blogId, userId, isOwner }) {
  const path = `/blogs/${blogId}/comments`;
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(null);
  const [text, setText] = useState("");
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  async function load(before, signal) {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.get(path, { params: { before }, signal });
      if (signal?.aborted) return;
      setItems((old) => before ? [...old, ...data.comments] : data.comments);
      setNext(data.next);
    } catch {
      if (!signal?.aborted) setError("Could not load comments. Please try again.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    load(undefined, controller.signal);
    return () => controller.abort();
  }, [path]);

  async function change(action, id) {
    if (busy) return;
    if (action === "delete" && !window.confirm("Delete this comment?")) return;
    setBusy(true);
    setError("");
    try {
      if (action === "delete") {
        await api.delete(`${path}/${id}`);
        setItems((old) => old.filter((item) => item.id !== id));
        if (edit?.id === id) setEdit(null);
      } else if (action === "edit") {
        const content = edit.content.trim();
        await api.put(`${path}/${id}`, { content });
        setItems((old) => old.map((c) => c.id === id ? { ...c, content, edited: true } : c));
        setEdit(null);
      } else {
        await api.post(path, { content: text.trim() });
        setText("");
        await load();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not update comments.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="discussion" aria-labelledby="comments-title">
      <h2 id="comments-title">Comments</h2>
      {userId ? <form onSubmit={(e) => { e.preventDefault(); change("create"); }}>
        <textarea aria-label="Add a comment" placeholder="Join the conversation…" rows={3}
          maxLength={2000} disabled={busy || !!edit} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="comment-row">
          <small>{text.length} / 2000</small>
          <button disabled={busy || !!edit || !text.trim()}>Post comment</button>
        </div>
      </form> : <p>Sign in to rate this post or join the conversation.</p>}
      {error && <p role="alert">{error} <button disabled={busy} onClick={() => load()}>Refresh</button></p>}
      {!items.length && !error && !next && <p>{busy ? "Loading comments…" : "No comments yet."}</p>}
      {items.map((c) => {
        const mine = String(userId) === String(c.authorId);
        return (
          <article key={c.id}>
            <strong>{c.author}</strong>
            <small> · {new Date(c.createdAt).toLocaleString()}{c.edited && " · edited"}</small>
            {edit?.id === c.id ? (
              <form onSubmit={(e) => { e.preventDefault(); change("edit", c.id); }}>
                <textarea aria-label="Edit comment" rows={3} maxLength={2000} disabled={busy}
                  value={edit.content} onChange={(e) => setEdit({ ...edit, content: e.target.value })} />
                <button disabled={busy || !edit.content.trim()}>Save comment</button>
                <button type="button" disabled={busy} onClick={() => setEdit(null)}>Cancel</button>
              </form>
            ) : (
              <>
                <p>{c.content}</p>
                {mine && <button disabled={busy || !!edit} onClick={() => setEdit(c)}>Edit comment</button>}
                {(mine || isOwner) && <button disabled={busy} onClick={() => change("delete", c.id)}>Delete comment</button>}
              </>
            )}
          </article>
        );
      })}
      {next && <button disabled={busy} onClick={() => load(next)}>Older comments</button>}
    </section>
  );
}
