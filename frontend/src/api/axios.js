import axios from "axios";

const rawApiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
const normalizedApiUrl = rawApiUrl.replace(/\/+$/, "");
const apiBaseUrl = normalizedApiUrl ? `${normalizedApiUrl}/api` : "/api";

const api = axios.create({
  baseURL: apiBaseUrl,
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("blogify_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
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
  list: async () => {
    const { data } = await api.get("/blogs");
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post("/blogs", payload);
    return data;
  },
};

export const ratingsApi = {
  rate: async (blogId, rating) => {
    const { data } = await api.post("/ratings", { blogId, rating });
    return data;
  },
};

export default api;
