"use client";

import { useEffect, useRef, useState } from "react";
import { getInitials } from "@/lib/utils";
import { Bell, Moon, Sun, Settings, LogOut, User, ChevronDown, Search, Command } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Header({ title }: { title?: string }) {
  const { theme, setTheme } = useTheme();
  const { logout } = useAuthStore();
  const router = useRouter();

  const [userName, setUserName] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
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

  const handleLogout = () => {
    logout();
    router.replace("/");
  };

  return (
    <header className="h-14 border-b border-gray-200/70 dark:border-white/[0.06] bg-white/80 dark:bg-[#0d1120]/80 backdrop-blur-sm flex items-center px-6 gap-4 sticky top-0 z-30">
      {title && (
        <h1 className="font-semibold text-gray-900 dark:text-white text-lg">{title}</h1>
      )}
      <div className="flex-1" />

      <div className="flex items-center gap-1.5">
        {/* Command Palette trigger */}
        <button
          onClick={() => {
            const e = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true });
            document.dispatchEvent(e);
          }}
          aria-label="Open command palette"
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/[0.08] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors duration-150 text-xs"
        >
          <Search size={13} />
          <span>Search...</span>
          <span className="flex items-center gap-0.5 ml-1">
            <kbd className="px-1 py-0.5 rounded bg-gray-100 dark:bg-white/[0.08] font-mono text-[10px]">⌘K</kbd>
          </span>
        </button>
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.08] transition-colors duration-150"
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <Link
          href="/dashboard/notifications"
          aria-label={unread && unread > 0 ? `${unread} unread notifications` : "Notifications"}
          className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/[0.08] transition-colors duration-150"
        >
          <Bell size={18} />
          {!!unread && unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold px-0.5 ring-2 ring-white dark:ring-[#0d1120]"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>

        {/* User dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 pl-2 pr-1.5 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.08] transition-colors duration-150 group"
          >
            <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-semibold shadow-sm shadow-blue-500/30">
              {getInitials(userName)}
            </div>
            {userName && (
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 hidden md:block">
                {userName}
              </span>
            )}
            <ChevronDown
              size={14}
              className={cn(
                "text-gray-400 transition-transform duration-200 hidden md:block",
                dropdownOpen && "rotate-180"
              )}
            />
          </button>

          {/* Dropdown menu */}
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-[#141b2d] border border-gray-200 dark:border-white/[0.08] rounded-xl shadow-xl shadow-black/10 dark:shadow-black/40 py-1.5 z-50 animate-fade-in">
              <div className="px-3 py-2 border-b border-gray-100 dark:border-white/[0.06] mb-1">
                <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">{userName}</p>
                <p className="text-xs text-gray-400 truncate">Logged in</p>
              </div>
              <Link
                href="/dashboard/settings"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.06] transition-colors"
              >
                <User size={14} className="text-gray-400" />
                Profile
              </Link>
              <Link
                href="/dashboard/settings"
                onClick={() => setDropdownOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.06] transition-colors"
              >
                <Settings size={14} className="text-gray-400" />
                Settings
              </Link>
              <div className="border-t border-gray-100 dark:border-white/[0.06] mt-1 pt-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
