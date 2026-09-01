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
      { href: "/dashboard/search",      icon: Search,    label: "Lead Search" },
      { href: "/dashboard/contacts",    icon: Users,     label: "Contact Search", badge: "New" },
      { href: "/dashboard/companies",   icon: Building2, label: "Companies" },
      { href: "/dashboard/prospecting", icon: Globe,     label: "Web Prospecting" },
      { href: "/dashboard/discovery",   icon: Sparkles,  label: "Auto Discovery",  badge: "AI" },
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
      { href: "/dashboard/ai",         icon: Bot,      label: "AI Tools", badge: "New" },
      { href: "/dashboard/enrichment", icon: Sparkles, label: "Enrichment" },
    ],
  },
  {
    id: "data",
    label: "Data",
    defaultOpen: false,
    items: [
      { href: "/dashboard/import",     icon: Upload,        label: "Import CSV" },
      { href: "/dashboard/export",     icon: Download,      label: "Export" },
      { href: "/dashboard/duplicates", icon: Copy,          label: "Duplicates" },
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

// ─── Badge component (reusable) ───────────────────────────────────────────────
function NavBadge({ label, variant = "blue" }: { label: string; variant?: "blue" | "violet" | "green" | "amber" }) {
  const colors: Record<string, string> = {
    blue:   "bg-blue-500/15 text-blue-400 ring-1 ring-blue-500/20",
    violet: "bg-violet-500/15 text-violet-400 ring-1 ring-violet-500/20",
    green:  "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20",
    amber:  "bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/20",
  };
  return (
    <span className={cn(
      "ml-auto text-[10px] px-1.5 py-0.5 rounded-full font-semibold leading-none",
      colors[variant]
    )}>
      {label}
    </span>
  );
}

// ─── Sidebar component ────────────────────────────────────────────────────────
export function Sidebar() {
  const pathname = usePathname();
  const { logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const [userRole, setUserRole]   = useState<string>("user");
  const [userName, setUserName]   = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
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
      if (hasActive) setOpenGroups(prev => ({ ...prev, [group.id]: true }));
    });
  }, [pathname]);

  const toggleGroup = (id: string) =>
    setOpenGroups(prev => ({ ...prev, [id]: !prev[id] }));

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
        "border-r border-white/[0.06]",
        "bg-[#0f1623]",
        sidebarOpen ? "w-[220px]" : "w-[56px]"
      )}
    >
      {/* ── Logo bar ──────────────────────────────────────────────── */}
      <div className={cn(
        "flex items-center h-14 shrink-0 border-b border-white/[0.06]",
        sidebarOpen ? "px-4" : "px-0 justify-center"
      )}>
        {sidebarOpen ? (
          <>
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0 shadow-md shadow-blue-500/30">
                L
              </div>
              <span className="font-semibold text-[15px] text-white truncate tracking-tight">
                LeadGen
              </span>
            </div>
            <button
              onClick={toggleSidebar}
              className="ml-1 w-7 h-7 rounded-md flex items-center justify-center text-white/25 hover:text-white/70 hover:bg-white/[0.07] transition-colors duration-150 shrink-0"
            >
              <ChevronLeft size={15} />
            </button>
          </>
        ) : (
          <button
            onClick={toggleSidebar}
            className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-md shadow-blue-500/30 hover:opacity-90 transition-opacity"
          >
            L
          </button>
        )}
      </div>

      {/* ── Nav ────────────────────────────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2 scrollbar-none">
        {NAV_GROUPS.map((group, groupIndex) => {
          if (group.adminOnly && userRole !== "admin") return null;

          const isOpen = openGroups[group.id] ?? true;
          const hasLabel = !!group.label;
          const groupHasActive = group.items.some(item => isActive(item.href));

          return (
            <div key={group.id}>
              {/* Divider between groups (except first) */}
              {groupIndex > 0 && sidebarOpen && (
                <div className="mx-3 my-1 border-t border-white/[0.05]" />
              )}

              {/* Group header label */}
              {hasLabel && sidebarOpen && (
                <button
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-4 pt-2.5 pb-1 group/header"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/25 group-hover/header:text-white/45 transition-colors duration-150">
                    {group.label}
                  </span>
                  <ChevronDown
                    size={11}
                    className={cn(
                      "text-white/15 transition-all duration-200 group-hover/header:text-white/35",
                      isOpen ? "rotate-0" : "-rotate-90"
                    )}
                  />
                </button>
              )}

              {/* Collapsed: dot indicator for group with active item */}
              {hasLabel && !sidebarOpen && (
                <div className="flex justify-center my-1.5">
                  <div className={cn(
                    "w-1 h-1 rounded-full transition-colors",
                    groupHasActive ? "bg-blue-500" : "bg-white/10"
                  )} />
                </div>
              )}

              {/* Nav items */}
              {(isOpen || !hasLabel) && (
                <div className={cn(
                  "space-y-0.5",
                  sidebarOpen ? "px-2 pb-1" : "px-2 pb-1"
                )}>
                  {group.items.map(({ href, icon: Icon, label, badge }) => {
                    const active = isActive(href);
                    const isAdmin = group.adminOnly;

                    return (
                      <Link
                        key={href}
                        href={href}
                        title={!sidebarOpen ? label : undefined}
                        className={cn(
                          "relative flex items-center rounded-lg text-sm transition-all duration-150 group/item",
                          sidebarOpen ? "gap-2.5 px-2.5 py-[7px]" : "justify-center w-9 h-9 mx-auto",
                          active
                            ? isAdmin
                              ? "bg-violet-500/15 text-violet-300"
                              : "bg-blue-500/15 text-blue-300"
                            : "text-white/40 hover:bg-white/[0.06] hover:text-white/85"
                        )}
                      >
                        {/* Active left indicator */}
                        {active && sidebarOpen && (
                          <span className={cn(
                            "absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full",
                            isAdmin ? "bg-violet-400" : "bg-blue-400"
                          )} />
                        )}

                        <Icon
                          size={15}
                          strokeWidth={active ? 2.2 : 1.7}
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

                        {/* Badge */}
                        {sidebarOpen && badge && (
                          <NavBadge label={badge} variant={isAdmin ? "violet" : "blue"} />
                        )}

                        {/* Tooltip for collapsed state */}
                        {!sidebarOpen && (
                          <span className="pointer-events-none absolute left-full ml-3 z-50 px-2 py-1 rounded-lg text-xs font-medium whitespace-nowrap bg-gray-900 text-white opacity-0 -translate-x-1 group-hover/item:opacity-100 group-hover/item:translate-x-0 transition-all duration-150 shadow-lg border border-white/[0.08]">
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

      {/* ── User + Logout ─────────────────────────────────────────── */}
      <div className="shrink-0 border-t border-white/[0.06] p-2">
        {sidebarOpen ? (
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-white/[0.05] group/user transition-colors duration-150 cursor-default">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[11px] font-bold shrink-0 shadow-sm">
              {initials || "U"}
            </div>
            <div className="flex-1 min-w-0">
              {userName && (
                <p className="text-[12px] font-medium text-white/75 truncate leading-none">{userName}</p>
              )}
              <p className="text-[11px] text-white/25 truncate leading-none mt-0.5">{userEmail}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="w-6 h-6 rounded flex items-center justify-center text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover/user:opacity-100"
            >
              <LogOut size={13} />
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            title="Sign out"
            className="w-9 h-9 mx-auto rounded-lg flex items-center justify-center text-white/20 hover:text-red-400 hover:bg-red-500/10 transition-colors duration-150"
          >
            <LogOut size={15} />
          </button>
        )}
      </div>
    </aside>
  );
}
