import axios from "axios";

const rawApiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
const normalizedApiUrl = rawApiUrl.replace(/\/+$/, "");
const apiBaseUrl = normalizedApiUrl ? `${normalizedApiUrl}/api` : "/api";

const api = axios.create({
  baseURL: apiBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("blogify_token");
  const target = new URL(api.getUri(config), window.location.href);
  const apiOrigin = new URL(apiBaseUrl, window.location.href).origin;
  if (target.origin !== apiOrigin) throw new Error("Unexpected API origin");
  if (token && !["/auth/register", "/auth/login"].includes(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says our token is no longer valid (expired, or the user was
// removed), tell the app so it can log out instead of showing broken pages.
// Login/register also return 401 for wrong passwords, so they are skipped.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadToken && !["/auth/register", "/auth/login"].includes(url)) {
      window.dispatchEvent(new Event("blogify:unauthorized"));
    }
    return Promise.reject(error);
  }
);

const readPage = (response) => ({
  blogs: response.data,
  total: Number(response.headers["x-total-count"] ?? response.data.length),
});

export const authApi = {
  me: async (signal) => (await api.get("/auth/me", { signal })).data,
  register: async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    return data;
  },
};

export const blogsApi = {
  // Returns { blogs, total } so the UI knows whether more pages exist.
  list: async ({ page = 1, limit = 12 } = {}) =>
    readPage(await api.get("/blogs", { params: { page, limit } })),
  mine: async ({ page = 1, limit = 12 } = {}) =>
    readPage(await api.get("/blogs/mine", { params: { page, limit } })),
  get: async (id) => (await api.get(`/blogs/${id}`)).data,
  create: async (payload) => (await api.post("/blogs", payload)).data,
  update: async (id, payload) => (await api.put(`/blogs/${id}`, payload)).data,
  remove: async (id) => {
    await api.delete(`/blogs/${id}`);
  },
};

export const ratingsApi = {
  rate: async (blogId, rating) => {
    const { data } = await api.post("/ratings", { blogId, rating });
    return data;
  },
};

export default api;
