"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUIStore } from "@/lib/store";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { CommandPalette } from "@/components/command-palette";
import { cn } from "@/lib/utils";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { sidebarOpen } = useUIStore();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    // Only runs on client - safe to use localStorage here
    const token = localStorage.getItem("access_token");
    if (!token) {
      router.replace("/");
    } else {
      setAuthorized(true);
    }
    setMounted(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Don't render anything until client-side check is done
  // This prevents hydration mismatch
  if (!mounted) return null;

  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-100 dark:bg-none dark:bg-[#080b12]">
      <Sidebar />
      <CommandPalette />
      <div className={cn(
        "transition-all duration-300 ease-in-out min-h-screen",
        sidebarOpen ? "ml-[220px]" : "ml-[56px]"
      )}>
        <Header />
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
