"use client";

import { create } from "zustand";

interface User {
  id: number;
  email: string;
  full_name?: string;
  role: string;
  is_verified: boolean;
  avatar_url?: string;
  theme: string;
}

interface AuthState {
  user: User | null;
  access_token: string | null;
  refresh_token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: User, access_token: string, refresh_token: string) => void;
  updateUser: (user: Partial<User>) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  access_token: null,
  refresh_token: null,
  isAuthenticated: false,

  setAuth: (user, access_token, refresh_token) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("access_token",  access_token);
      localStorage.setItem("refresh_token", refresh_token);
      localStorage.setItem("auth_user",     JSON.stringify(user));
    }
    set({ user, access_token, refresh_token, isAuthenticated: true });
  },

  updateUser: (userData) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...userData } : null,
    })),

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("auth_user");
    }
    set({ user: null, access_token: null, refresh_token: null, isAuthenticated: false });
  },
}));

// Helper to get user from localStorage (client-side only)
export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const str = localStorage.getItem("auth_user");
    return str ? JSON.parse(str) : null;
  } catch {
    return null;
  }
}

interface UIState {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
