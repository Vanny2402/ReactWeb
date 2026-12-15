import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") ||
  (import.meta.env.DEV ? "/api" : "https://myinvoice-hskf.onrender.com/api");
  // (import.meta.env.DEV ? "/api" : "https://myinvoice-hskf.onrender.com/api");

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 60000, // 60 seconds
  headers: {
    "Content-Type": "application/json",
  },
});

let csrfToken;

api.interceptors.request.use((config) => {
  const method = (config.method || "get").toLowerCase();
  if (csrfToken && !["get", "head", "options"].includes(method)) {
    config.headers["X-XSRF-TOKEN"] = csrfToken;
  }
  return config;
});

export async function refreshCsrfToken() {
  const response = await api.get("/auth/csrf");
  csrfToken = response.data.token;
}

export function clearCsrfToken() {
  csrfToken = undefined;
}

export default api;