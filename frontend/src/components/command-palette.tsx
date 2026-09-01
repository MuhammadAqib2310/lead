"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search, LayoutDashboard, Users, Building2, Kanban,
  Heart, Mail, Brain, Bot, Sparkles, Upload, Download,
  FileBarChart2, Zap, Bell, CreditCard, Settings, BarChart3,
  Globe, List, Copy, ArrowRight, Command, Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ── All navigable pages ────────────────────────────────────────────────────
const NAV_ITEMS = [
  { label: "Dashboard",        href: "/dashboard",              icon: LayoutDashboard, group: "Pages",       keywords: ["home","overview","stats"] },
  { label: "Lead Search",      href: "/dashboard/search",       icon: Search,          group: "Prospecting", keywords: ["leads","find","companies","search"] },
  { label: "Contact Search",   href: "/dashboard/contacts",     icon: Users,           group: "Prospecting", keywords: ["contacts","people","ceo","vp","founders"] },
  { label: "Companies",        href: "/dashboard/companies",    icon: Building2,       group: "Prospecting", keywords: ["company","companies","business"] },
  { label: "Web Prospecting",  href: "/dashboard/prospecting",  icon: Globe,           group: "Prospecting", keywords: ["web","prospect","scrape"] },
  { label: "Pipeline",         href: "/dashboard/pipeline",     icon: Kanban,          group: "CRM",         keywords: ["pipeline","kanban","deals","stages"] },
  { label: "Saved Lists",      href: "/dashboard/lists",        icon: List,            group: "CRM",         keywords: ["lists","saved","collections"] },
  { label: "Favorites",        href: "/dashboard/favorites",    icon: Heart,           group: "CRM",         keywords: ["favorites","saved","bookmarked"] },
  { label: "Outreach",         href: "/dashboard/outreach",     icon: Mail,            group: "Outreach",    keywords: ["email","outreach","campaigns","sequences"] },
  { label: "Team",             href: "/dashboard/team",         icon: Users,           group: "Outreach",    keywords: ["team","collaborate","members"] },
  { label: "AI Qualify",       href: "/dashboard/qualify",      icon: Brain,           group: "AI",          keywords: ["qualify","score","ai","rank"] },
  { label: "AI Tools",         href: "/dashboard/ai",           icon: Bot,             group: "AI",          keywords: ["ai","tools","email","generate","write"] },
  { label: "Enrichment",       href: "/dashboard/enrichment",   icon: Sparkles,        group: "AI",          keywords: ["enrich","data","fill","augment"] },
  { label: "Import CSV",       href: "/dashboard/import",       icon: Upload,          group: "Data",        keywords: ["import","upload","csv","bulk"] },
  { label: "Export",           href: "/dashboard/export",       icon: Download,        group: "Data",        keywords: ["export","download","csv","excel"] },
  { label: "Duplicates",       href: "/dashboard/duplicates",   icon: Copy,            group: "Data",        keywords: ["duplicates","merge","clean","dedup"] },
  { label: "Reports",          href: "/dashboard/reports",      icon: FileBarChart2,   group: "Data",        keywords: ["reports","analytics","weekly","monthly"] },
  { label: "Integrations",     href: "/dashboard/integrations", icon: Zap,             group: "Workspace",   keywords: ["zapier","slack","hubspot","webhook","connect"] },
  { label: "Notifications",    href: "/dashboard/notifications",icon: Bell,            group: "Workspace",   keywords: ["notifications","alerts","inbox"] },
  { label: "Billing",          href: "/dashboard/billing",      icon: CreditCard,      group: "Account",     keywords: ["billing","plan","subscription","upgrade","payment"] },
  { label: "Settings",         href: "/dashboard/settings",     icon: Settings,        group: "Account",     keywords: ["settings","profile","password","api","key"] },
  { label: "Admin Analytics",  href: "/dashboard/admin",        icon: BarChart3,       group: "Admin",       keywords: ["admin","analytics","users","stats"] },
];

// ── Score result relevance ──────────────────────────────────────────────────
function scoreItem(item: typeof NAV_ITEMS[0], query: string): number {
  const q = query.toLowerCase();
  if (item.label.toLowerCase() === q) return 100;
  if (item.label.toLowerCase().startsWith(q)) return 80;
  if (item.label.toLowerCase().includes(q)) return 60;
  if (item.keywords.some(k => k.startsWith(q))) return 50;
  if (item.keywords.some(k => k.includes(q))) return 30;
  if (item.group.toLowerCase().includes(q)) return 20;
  return 0;
}

// ── Group color chips ───────────────────────────────────────────────────────
const GROUP_COLORS: Record<string, string> = {
  Pages:       "bg-blue-500/10 text-blue-500",
  Prospecting: "bg-green-500/10 text-green-600",
  CRM:         "bg-purple-500/10 text-purple-500",
  Outreach:    "bg-orange-500/10 text-orange-500",
  AI:          "bg-pink-500/10 text-pink-500",
  Data:        "bg-cyan-500/10 text-cyan-600",
  Workspace:   "bg-indigo-500/10 text-indigo-500",
  Account:     "bg-gray-500/10 text-gray-500",
  Admin:       "bg-red-500/10 text-red-500",
};

// ── Component ────────────────────────────────────────────────────────────────
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Filter + rank results
  const results = query.trim()
    ? NAV_ITEMS
        .map(item => ({ item, score: scoreItem(item, query.trim()) }))
        .filter(r => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(r => r.item)
    : NAV_ITEMS.slice(0, 8); // default: show top 8 pages

  // Open on Ctrl+K / Cmd+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen(prev => !prev);
      }
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  // Reset active index when results change
  useEffect(() => { setActiveIndex(0); }, [query]);

  // Scroll active item into view
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${activeIndex}"]`) as HTMLElement;
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const navigate = useCallback((href: string) => {
    setOpen(false);
    router.push(href);
  }, [router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[activeIndex]) {
      navigate(results[activeIndex].href);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4"
      onClick={() => setOpen(false)}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="relative w-full max-w-xl bg-white dark:bg-[#141b2d] rounded-2xl shadow-2xl shadow-black/30 border border-gray-200 dark:border-white/[0.08] overflow-hidden animate-fade-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-white/[0.06]">
          <Search size={17} className="text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search pages, features, settings..."
            className="flex-1 bg-transparent text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
          />
          <kbd className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-white/[0.07] text-gray-400 text-xs font-mono">
            esc
          </kbd>
        </div>

        {/* Results list */}
        <div ref={listRef} className="max-h-80 overflow-y-auto py-2 scrollbar-none">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">
              No results for &quot;{query}&quot;
            </div>
          ) : (
            <>
              {!query && (
                <p className="px-4 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                  Quick navigation
                </p>
              )}
              {results.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.href}
                    data-idx={idx}
                    onClick={() => navigate(item.href)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-75",
                      isActive
                        ? "bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04]"
                    )}
                  >
                    <div className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                      isActive
                        ? "bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400"
                        : "bg-gray-100 dark:bg-white/[0.06] text-gray-500 dark:text-gray-400"
                    )}>
                      <Icon size={14} />
                    </div>

                    <span className="flex-1 text-left font-medium">{item.label}</span>

                    <span className={cn(
                      "hidden sm:block px-2 py-0.5 rounded-full text-[10px] font-semibold",
                      GROUP_COLORS[item.group] || "bg-gray-100 text-gray-500"
                    )}>
                      {item.group}
                    </span>

                    {isActive && (
                      <ArrowRight size={13} className="text-blue-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Footer hint */}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 dark:border-white/[0.06] text-[11px] text-gray-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-gray-100 dark:bg-white/[0.07] font-mono text-[10px]">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-gray-100 dark:bg-white/[0.07] font-mono text-[10px]">↵</kbd>
              open
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 rounded bg-gray-100 dark:bg-white/[0.07] font-mono text-[10px]">esc</kbd>
              close
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Command size={10} />
            <span>K to open</span>
          </div>
        </div>
      </div>
    </div>
  );
}
