import { useCallback, useEffect, useRef, useState } from "react";

const PAGE_SIZE = 12;

// Loads a list of blogs one page at a time.
//   fetchPage({ page, limit }) must resolve to { blogs, total }
// `reload()` starts again from page 1 (used after create / edit / delete).
// `patch(id, changes)` updates one loaded blog in place (used for ratings).
export default function usePagedBlogs(fetchPage) {
  const [blogs, setBlogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const pageRef = useRef(1);
  // Ignore answers from requests that were replaced by a newer one.
  const requestRef = useRef(0);

  const reload = useCallback(async () => {
    const request = ++requestRef.current;
    pageRef.current = 1;
    setStatus("loading");
    setError("");
    try {
      const result = await fetchPage({ page: 1, limit: PAGE_SIZE });
      if (request !== requestRef.current) return;
      setBlogs(result.blogs);
      setTotal(result.total);
      setStatus("ready");
    } catch (loadError) {
      if (request !== requestRef.current) return;
      setError(loadError.response?.data?.message || "Could not load blogs. Please try again.");
      setStatus("error");
    }
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    const request = ++requestRef.current;
    const nextPage = pageRef.current + 1;
    setLoadingMore(true);
    setError("");
    try {
      const result = await fetchPage({ page: nextPage, limit: PAGE_SIZE });
      if (request !== requestRef.current) return;
      pageRef.current = nextPage;
      // Skip anything we already have (a post published meanwhile shifts pages).
      setBlogs((current) => {
        const seen = new Set(current.map((blog) => blog.id));
        return [...current, ...result.blogs.filter((blog) => !seen.has(blog.id))];
      });
      setTotal(result.total);
    } catch (loadError) {
      if (request !== requestRef.current) return;
      setError(loadError.response?.data?.message || "Could not load more blogs.");
    } finally {
      if (request === requestRef.current) setLoadingMore(false);
    }
  }, [fetchPage, loadingMore]);

  const patch = useCallback((id, changes) => {
    setBlogs((current) => current.map((blog) => (blog.id === id ? { ...blog, ...changes } : blog)));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    blogs,
    total,
    status,
    error,
    loadingMore,
    hasMore: blogs.length < total,
    reload,
    loadMore,
    patch,
  };
}
