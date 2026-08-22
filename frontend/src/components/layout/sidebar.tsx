"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore, useUIStore } from "@/lib/store";
import {
  LayoutDashboard,
  Search,
  Building2,
  Globe,
  Kanban,
  List,
  Heart,
  Mail,
  Users,
  Upload,
  Download,
  Copy,
  FileBarChart2,
  Brain,
  Bot,
  Sparkles,
  Zap,
  Bell,
  CreditCard,
  Settings,
  BarChart3,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";

// ─── Nav group definitions ──────────────────────────────────────────────────

type NavItem = {
  href: string;
  icon: React.ElementType;
  label: string;
  badge?: string;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
  defaultOpen?: boolean;
  adminOnly?: boolean;
  accentColor?: string; // tailwind bg class for active state
};

const NAV_GROUPS: NavGroup[] = [
  {
    id: "main",
    label: "",
    defaultOpen: true,
    items: [
      { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
    ],
  },
  {
    id: "prospecting",
    label: "Prospecting",
    defaultOpen: true,
    items: [
      { href: "/dashboard/search",      icon: Search,   label: "Lead Search" },
      { href: "/dashboard/contacts",    icon: Users,    label: "Contact Search", badge: "New" },
      { href: "/dashboard/companies",   icon: Building2, label: "Companies" },
      { href: "/dashboard/prospecting", icon: Globe,    label: "Web Prospecting" },
    ],
  },
  {
    id: "crm",
    label: "CRM",
    defaultOpen: true,
    items: [
      { href: "/dashboard/pipeline",  icon: Kanban, label: "Pipeline" },
      { href: "/dashboard/lists",     icon: List,   label: "Saved Lists" },
      { href: "/dashboard/favorites", icon: Heart,  label: "Favorites" },
    ],
  },
  {
    id: "outreach",
    label: "Outreach",
    defaultOpen: true,
    items: [
      { href: "/dashboard/outreach", icon: Mail,  label: "Outreach" },
      { href: "/dashboard/team",     icon: Users, label: "Team" },
    ],
  },
  {
    id: "ai",
    label: "AI",
    defaultOpen: true,
    items: [
      { href: "/dashboard/qualify",    icon: Brain,    label: "AI Qualify" },
      { href: "/dashboard/ai",         icon: Bot,      label: "AI Tools" },
      { href: "/dashboard/enrichment", icon: Sparkles, label: "Enrichment" },
    ],
  },
  {
    id: "data",
    label: "Data",
    defaultOpen: false,
    items: [
      { href: "/dashboard/import",     icon: Upload,       label: "Import CSV" },
      { href: "/dashboard/export",     icon: Download,     label: "Export" },
      { href: "/dashboard/duplicates", icon: Copy,         label: "Duplicates" },
      { href: "/dashboard/reports",    icon: FileBarChart2, label: "Reports" },
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    defaultOpen: false,
    items: [
      { href: "/dashboard/integrations",  icon: Zap,  label: "Integrations" },
      { href: "/dashboard/notifications", icon: Bell, label: "Notifications" },
    ],
  },
  {
    id: "account",
    label: "Account",
    defaultOpen: false,
    items: [
      { href: "/dashboard/billing",  icon: CreditCard, label: "Billing" },
      { href: "/dashboard/settings", icon: Settings,   label: "Settings" },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    defaultOpen: true,
    adminOnly: true,
    items: [
      { href: "/dashboard/admin",       icon: BarChart3, label: "Analytics" },
      { href: "/dashboard/admin/users", icon: Users,     label: "Users" },
    ],
  },
];

// ─── Sidebar component ───────────────────────────────────────────────────────

export function Sidebar() {
  const pathname = usePathname();
  const { logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const [userRole, setUserRole]       = useState<string>("user");
  const [userName, setUserName]       = useState<string>("");
  const [userEmail, setUserEmail]     = useState<string>("");
  // track which groups are open
  const [openGroups, setOpenGroups]   = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    NAV_GROUPS.forEach(g => { init[g.id] = g.defaultOpen ?? true; });
    return init;
  });

  useEffect(() => {
    try {
      const str = localStorage.getItem("auth_user");
      if (str) {
        const u = JSON.parse(str);
        setUserRole(u.role || "user");
        setUserName(u.full_name || "");
        setUserEmail(u.email || "");
      }
    } catch { /* ignore */ }
  }, []);

  // Auto-open group that contains the active route
  useEffect(() => {
    NAV_GROUPS.forEach(group => {
      const hasActive = group.items.some(
        item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
      );
      if (hasActive) {
        setOpenGroups(prev => ({ ...prev, [group.id]: true }));
      }
    });
  }, [pathname]);

  const toggleGroup = (id: string) => {
    setOpenGroups(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const isActive = (href: string) =>
    pathname === href || (href !== "/dashboard" && pathname.startsWith(href));

  const handleLogout = () => {
    logout();
    window.location.href = "/";
  };

  const initials = userName
    ? userName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : userEmail.slice(0, 2).toUpperCase();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full z-40 flex flex-col transition-all duration-300 ease-in-out",
        "border-r border-white/[0.07]",
        "bg-[#0f1623]",
        sidebarOpen ? "w-[220px]" : "w-[56px]"
      )}
    >
      {/* ── Logo bar ─────────────────────────────────────────── */}
      <div className={cn(
        "flex items-center h-14 shrink-0 border-b border-white/[0.07]",
        sidebarOpen ? "px-4" : "px-0 justify-center"
      )}>
        {sidebarOpen ? (
          <>
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="w-7 h-7 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-lg shadow-blue-500/30">
                L
              </div>
              <span className="font-semibold text-[15px] text-white truncate">
                LeadGen
              </span>
            </div>
            <button
              onClick={toggleSidebar}
              className="ml-1 w-7 h-7 rounded-md flex items-center justify-center text-white/30 hover:text-white/70 hover:bg-white/[0.08] transition-colors shrink-0"
            >
              <ChevronLeft size={15} />
            </button>
          </>
        ) : (
          <button
            onClick={toggleSidebar}
            className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center text-white font-bold text-xs shadow-lg shadow-blue-500/30 hover:bg-blue-400 transition-colors"
          >
            L
          </button>
        )}
      </div>

      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 scrollbar-none">
        {NAV_GROUPS.map(group => {
          // Hide admin groups from non-admins
          if (group.adminOnly && userRole !== "admin") return null;

          const isOpen = openGroups[group.id] ?? true;
          const hasLabel = !!group.label;

          // Check if any item in this group is active (for collapsed indicator)
          const groupHasActive = group.items.some(item => isActive(item.href));

          return (
            <div key={group.id} className="mb-1">
              {/* Group header */}
              {hasLabel && sidebarOpen && (
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-4 py-1.5 group"
                >
                  <span className="text-[10.5px] font-semibold uppercase tracking-widest text-white/30 group-hover:text-white/50 transition-colors">
                    {group.label}
                  </span>
                  <ChevronDown
                    size={12}
                    className={cn(
                      "text-white/20 transition-transform duration-200 group-hover:text-white/40",
                      isOpen ? "rotate-0" : "-rotate-90"
                    )}
                  />
                </button>
              )}

              {/* Collapsed sidebar: show divider dot if group has active item */}
              {hasLabel && !sidebarOpen && (
                <div className="flex justify-center my-1">
                  <div className={cn(
                    "w-1 h-1 rounded-full",
                    groupHasActive ? "bg-blue-500" : "bg-gray-200 dark:bg-gray-700"
                  )} />
                </div>
              )}

              {/* Items */}
              {(isOpen || !hasLabel) && (
                <div className={cn(sidebarOpen ? "px-2 space-y-0.5" : "px-2 space-y-0.5")}>
                  {group.items.map(({ href, icon: Icon, label, badge }) => {
                    const active = isActive(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        title={!sidebarOpen ? label : undefined}
                        className={cn(
                          "relative flex items-center rounded-md text-sm transition-all duration-150 group",
                          sidebarOpen ? "gap-2.5 px-2.5 py-[7px]" : "justify-center w-8 h-8 mx-auto",
                          active
                            ? group.adminOnly
                              ? "bg-violet-500/20 text-violet-300"
                              : "bg-blue-500/20 text-blue-300"
                            : "text-white/45 hover:bg-white/[0.07] hover:text-white/90"
                        )}
                      >
                        {/* Active indicator bar */}
                        {active && sidebarOpen && (
                          <span className={cn(
                            "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full",
                            group.adminOnly ? "bg-violet-400" : "bg-blue-400"
                          )} />
                        )}

                        <Icon
                          size={15}
                          strokeWidth={active ? 2.2 : 1.8}
                          className="shrink-0"
                        />

                        {sidebarOpen && (
                          <span className={cn(
                            "flex-1 truncate text-[13px] leading-none",
                            active ? "font-medium" : "font-normal"
                          )}>
                            {label}
                          </span>
                        )}

                        {sidebarOpen && badge && (
                          <span className="ml-auto text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded-full font-semibold leading-none">
                            {badge}
                          </span>
                        )}

                        {/* Tooltip for collapsed state */}
                        {!sidebarOpen && (
                          <span className="
                            pointer-events-none absolute left-full ml-2.5 z-50
                            px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap
                            bg-gray-900 text-white
                            opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0
                            transition-all duration-150 shadow-lg
                          ">
                            {label}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* ── User + Logout ─────────────────────────────────────── */}
      <div className={cn(
        "shrink-0 border-t border-white/[0.07] p-2",
      )}>
        {sidebarOpen ? (
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-white/[0.06] group transition-colors">
            {/* Avatar */}
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[11px] font-bold shrink-0 shadow-sm">
              {initials || "U"}
            </div>
            <div className="flex-1 min-w-0">
              {userName && (
                <p className="text-[12px] font-medium text-white/80 truncate leading-none">
                  {userName}
                </p>
              )}
              <p className="text-[11px] text-white/30 truncate leading-none mt-0.5">
                {userEmail}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="w-6 h-6 rounded flex items-center justify-center text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
            >
              <LogOut size={13} />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            title="Sign out"
            className="w-8 h-8 mx-auto rounded-md flex items-center justify-center text-white/25 hover:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={15} />
          </button>
        )}
      </div>
    </aside>
  );
}
