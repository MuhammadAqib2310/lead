/**
 * Axios API Client with JWT interceptors
 */
import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

// Request interceptor - attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor - handle 401 refresh
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem("refresh_token");
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refresh_token: refresh });
          localStorage.setItem("access_token", data.access_token);
          localStorage.setItem("refresh_token", data.refresh_token);
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// --- Auth ---
export const authApi = {
  register: (data: any) => api.post("/auth/register", data),
  login: (data: any) => api.post("/auth/login", data),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  resetPassword: (token: string, password: string) => api.post("/auth/reset-password", { token, new_password: password }),
  verifyEmail: (token: string) => api.post("/auth/verify-email", { token }),
  getMe: () => api.get("/auth/me"),
};

// --- Users ---
export const userApi = {
  getProfile: () => api.get("/users/me"),
  updateProfile: (data: any) => api.put("/users/me", data),
  changePassword: (data: any) => api.post("/users/me/change-password", data),
  regenerateApiKey: () => api.post("/users/me/regenerate-api-key"),
  getApiKey: () => api.get("/users/me/api-key"),
};

// --- Dashboard ---
export const dashboardApi = {
  get: () => api.get("/dashboard"),
};

// --- Leads ---
export const leadsApi = {
  search: (params: any) => api.get("/leads/search", { params }),
  getCompany: (id: number) => api.get(`/companies/${id}`),
  getContacts: (id: number) => api.get(`/companies/${id}/contacts`),
};

// --- Contacts (People Search) ---
export const contactsApi = {
  search: (params: any) => api.get("/contacts/search", { params }),
  getTitles: () => api.get("/contacts/titles"),
};

// --- AI ---
export const aiApi = {
  coldEmail: (data: any) => api.post("/ai/cold-email", data),
  followUpEmail: (data: any) => api.post("/ai/follow-up-email", data),
  companySummary: (data: any) => api.post("/ai/company-summary", data),
  score: (data: any) => api.post("/ai/score", data),
};

// --- Export ---
export const exportApi = {
  export: (params: any) => api.get("/export", { params, responseType: "blob" }),
  history: () => api.get("/export/history"),
};

// --- Saved Lists ---
export const savedListsApi = {
  getAll: () => api.get("/saved-lists"),
  create: (data: any) => api.post("/saved-lists", data),
  update: (id: number, data: any) => api.put(`/saved-lists/${id}`, data),
  delete: (id: number) => api.delete(`/saved-lists/${id}`),
  addLeads: (id: number, company_ids: number[]) => api.post(`/saved-lists/${id}/leads`, { company_ids }),
  removeLeads: (id: number, companyId: number) => api.delete(`/saved-lists/${id}/leads/${companyId}`),
  getLeads: (id: number) => api.get(`/saved-lists/${id}/leads`),
};

// --- Favorites ---
export const favoritesApi = {
  getAll: () => api.get("/favorites"),
  add: (companyId: number) => api.post(`/favorites/${companyId}`),
  remove: (companyId: number) => api.delete(`/favorites/${companyId}`),
  check: (companyId: number) => api.get(`/favorites/check/${companyId}`),
};

// --- Search History ---
export const searchHistoryApi = {
  getAll: (params?: any) => api.get("/search-history", { params }),
  delete: (id: number) => api.delete(`/search-history/${id}`),
  clear: () => api.delete("/search-history"),
};

// --- Notifications ---
export const notificationsApi = {
  getAll: () => api.get("/notifications"),
  unreadCount: () => api.get("/notifications/unread-count"),
  markRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put("/notifications/mark-all-read"),
  delete: (id: number) => api.delete(`/notifications/${id}`),
};

// --- Billing ---
export const billingApi = {
  getPlans: () => api.get("/billing/plans"),
  getSubscription: () => api.get("/billing/my-subscription"),
  createCheckout: (data: any) => api.post("/billing/checkout", data),
  cancelSubscription: () => api.post("/billing/cancel"),
  getPayments: () => api.get("/billing/payments"),
};

// --- Admin ---
export const adminApi = {
  getStats: () => api.get("/admin/stats"),
  getUsers: (params?: any) => api.get("/admin/users", { params }),
  toggleUser: (id: number) => api.put(`/admin/users/${id}/toggle-active`),
  getApiUsage: () => api.get("/admin/api-usage"),
  getPayments: () => api.get("/admin/payments"),
  getLogs: (params?: any) => api.get("/admin/logs", { params }),
  getSubscriptions: () => api.get("/admin/subscriptions"),
};

// --- Team Collaboration ---
export const teamApi = {
  getAll: () => api.get("/teams/"),
  create: (data: any) => api.post("/teams/", data),
  get: (id: number) => api.get(`/teams/${id}`),
  delete: (id: number) => api.delete(`/teams/${id}`),
  getMembers: (id: number) => api.get(`/teams/${id}/members`),
  joinByCode: (code: string) => api.post(`/teams/join/${code}`),
  removeMember: (teamId: number, userId: number) => api.delete(`/teams/${teamId}/members/${userId}`),
  getActivity: (teamId: number) => api.get(`/teams/${teamId}/activity`),
  assignLead: (teamId: number, companyId: number, data: any) => api.post(`/teams/${teamId}/leads/${companyId}/assign`, data),
  getAssigned: (teamId: number) => api.get(`/teams/${teamId}/leads/assigned`),
  getNotes: (companyId: number) => api.get(`/teams/leads/${companyId}/notes`),
  addNote: (companyId: number, content: string) => api.post(`/teams/leads/${companyId}/notes`, { content }),
  deleteNote: (noteId: number) => api.delete(`/teams/leads/notes/${noteId}`),
};

// --- Email Verification ---
export const emailVerifyApi = {
  verify: (email: string) => api.post("/email/verify", { email }),
  bulkVerify: (emails: string[]) => api.post("/email/verify/bulk", { emails }),
};

// --- Integrations (Zapier, Slack, HubSpot, etc.) ---
export const integrationsApi = {
  getAll: () => api.get("/integrations/"),
  create: (data: any) => api.post("/integrations/", data),
  update: (id: number, data: any) => api.put(`/integrations/${id}`, data),
  delete: (id: number) => api.delete(`/integrations/${id}`),
  test: (id: number) => api.post(`/integrations/${id}/test`),
  getLogs: (id: number) => api.get(`/integrations/${id}/logs`),
  getAvailableEvents: () => api.get("/integrations/events/available"),
};

// --- Duplicate Detection ---
export const duplicatesApi = {
  scan: (threshold?: number) => api.get("/duplicates/scan", { params: { threshold } }),
  merge: (keepId: number, mergeIds: number[]) => api.post("/duplicates/merge", { keep_id: keepId, merge_ids: mergeIds }),
  getSimilar: (companyId: number) => api.get(`/duplicates/similar/${companyId}`),
};

// --- Reports ---
export const reportsApi = {
  weekly: () => api.get("/reports/weekly"),
  monthly: () => api.get("/reports/monthly"),
  sendWeeklyEmail: () => api.post("/reports/send-weekly-email"),
};

// --- Data Enrichment ---
export const enrichmentApi = {
  enrichCsv: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/enrichment/enrich-csv", form, { responseType: "blob" });
  },
  enrichCompany: (companyId: number) => api.post(`/enrichment/enrich-company/${companyId}`),
};

// --- AI Lead Qualification ---
export const aiQualifyApi = {
  qualify: (data: any) => api.post("/ai/qualify-leads", data),
};
