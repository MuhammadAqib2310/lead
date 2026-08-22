"use client";

import { useEffect, useState } from "react";
import { getInitials } from "@/lib/utils";
import { Bell, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

export function Header({ title }: { title?: string }) {
  const { theme, setTheme } = useTheme();

  // Read user from localStorage only on client to avoid hydration mismatch
  const [userName, setUserName] = useState("");
  const [token, setToken]       = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem("access_token");
    setToken(t);
    try {
      const str = localStorage.getItem("auth_user");
      if (str) {
        const u = JSON.parse(str);
        setUserName(u.full_name || u.email?.split("@")[0] || "User");
      }
    } catch { /* ignore */ }
  }, []);

  const { data: unread } = useQuery({
    queryKey: ["unread-notifications"],
    queryFn: async () => {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${API_BASE}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const d = await res.json();
      return d.unread_count as number;
    },
    refetchInterval: 30000,
    enabled: !!token,
  });

  return (
    <header className="h-14 border-b border-gray-200/70 dark:border-white/[0.06] bg-white/80 dark:bg-[#0d1120]/80 backdrop-blur-sm flex items-center px-6 gap-4 sticky top-0 z-30">
      {title && (
        <h1 className="font-semibold text-gray-900 dark:text-white text-lg">{title}</h1>
      )}
      <div className="flex-1" />

      <div className="flex items-center gap-3">
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <Link
          href="/dashboard/notifications"
          className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <Bell size={18} />
          {!!unread && unread > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>

        {/* Avatar */}
        <Link href="/dashboard/settings" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
            {getInitials(userName)}
          </div>
          {userName && (
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden md:block">
              {userName}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
