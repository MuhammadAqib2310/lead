import axios from "axios";
import * as SecureStore from "expo-secure-store";

// ── Change this to your backend IP when testing on real device ──
// Use your PC's local network IP, e.g. "http://192.168.1.10:8000/api/v1"
export const API_BASE = "http://10.0.2.2:8000/api/v1"; // Android emulator
// export const API_BASE = "http://192.168.1.x:8000/api/v1"; // Real device

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = await SecureStore.getItemAsync("refresh_token");
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, {
            refresh_token: refresh,
          });
          await SecureStore.setItemAsync("access_token", data.access_token);
          await SecureStore.setItemAsync("refresh_token", data.refresh_token);
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return api(original);
        } catch {
          await SecureStore.deleteItemAsync("access_token");
          await SecureStore.deleteItemAsync("refresh_token");
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  register: (data: any) => api.post("/auth/register", data),
  me: () => api.get("/auth/me"),
};

// ── Dashboard ────────────────────────────────────────────────
export const dashboardApi = {
  get: () => api.get("/dashboard"),
};

// ── Leads ────────────────────────────────────────────────────
export const leadsApi = {
  search: (params: any) => api.get("/leads/search", { params }),
  getCompany: (id: number) => api.get(`/companies/${id}`),
  getContacts: (id: number) => api.get(`/companies/${id}/contacts`),
};

// ── Pipeline ─────────────────────────────────────────────────
export const pipelineApi = {
  getAll: () => api.get("/pipeline/"),
  add: (company_id: number, stage = "new") =>
    api.post("/pipeline/", { company_id, stage }),
  move: (id: number, stage: string) =>
    api.put(`/pipeline/${id}`, { stage }),
  remove: (id: number) => api.delete(`/pipeline/${id}`),
};

// ── Outreach ─────────────────────────────────────────────────
export const outreachApi = {
  getAll: () => api.get("/outreach/"),
  getStats: () => api.get("/outreach/stats"),
  create: (data: any) => api.post("/outreach/", data),
  markSent: (id: number) => api.put(`/outreach/${id}/send`),
  update: (id: number, data: any) => api.put(`/outreach/${id}`, data),
  delete: (id: number) => api.delete(`/outreach/${id}`),
};

// ── AI ───────────────────────────────────────────────────────
export const aiApi = {
  coldEmail: (data: any) => api.post("/ai/cold-email", data),
  score: (data: any) => api.post("/ai/score", data),
  qualify: (data: any) => api.post("/ai/qualify-leads", data),
  summary: (data: any) => api.post("/ai/company-summary", data),
};

// ── Favorites ────────────────────────────────────────────────
export const favoritesApi = {
  getAll: () => api.get("/favorites"),
  add: (id: number) => api.post(`/favorites/${id}`),
  remove: (id: number) => api.delete(`/favorites/${id}`),
};

// ── Notifications ────────────────────────────────────────────
export const notificationsApi = {
  getAll: () => api.get("/notifications"),
  unreadCount: () => api.get("/notifications/unread-count"),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put("/notifications/mark-all-read"),
};

// ── Reports ──────────────────────────────────────────────────
export const reportsApi = {
  weekly: () => api.get("/reports/weekly"),
};

// ── Users ────────────────────────────────────────────────────
export const userApi = {
  getProfile: () => api.get("/users/me"),
  updateProfile: (data: any) => api.put("/users/me", data),
  changePassword: (data: any) => api.post("/users/me/change-password", data),
};

// ── Billing ──────────────────────────────────────────────────
export const billingApi = {
  getPlans: () => api.get("/billing/plans"),
  getSubscription: () => api.get("/billing/my-subscription"),
};
