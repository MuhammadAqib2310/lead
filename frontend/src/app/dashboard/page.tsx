"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Building2, Search, Heart, Download, Bot, TrendingUp,
  Clock, Zap, ArrowUp, ArrowDown, Minus, Plus, ArrowRight,
  Sparkles, Target, Trophy, Users,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const COLORS = ["#3B82F6","#10B981","#F59E0B","#EF4444","#8B5CF6","#06B6D4","#84CC16","#F97316"];

// ── Stat card with trend arrow ────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, color, trend, trendLabel }: any) {
  return (
    <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5 flex items-center gap-4 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-200 animate-fade-in group">
      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm", color)}>
        <Icon size={21} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-2xl font-bold text-gray-900 dark:text-white leading-none">{value}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
      </div>
      {trend !== undefined && (
        <div className={cn(
          "flex items-center gap-0.5 text-xs font-semibold px-2 py-1 rounded-full shrink-0",
          trend > 0  ? "bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400" :
          trend < 0  ? "bg-red-50 dark:bg-red-500/10 text-red-500 dark:text-red-400" :
                       "bg-gray-100 dark:bg-white/[0.05] text-gray-400"
        )}>
          {trend > 0 ? <ArrowUp size={11} /> : trend < 0 ? <ArrowDown size={11} /> : <Minus size={11} />}
          {trendLabel}
        </div>
      )}
    </div>
  );
}

function StatSkeleton() {
  return <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5 h-24 skeleton" />;
}

function ChartSkeleton({ height = 220 }: { height?: number }) {
  return <div className="skeleton rounded-xl" style={{ height }} />;
}

// ── Quick action button ───────────────────────────────────────────────────────
function QuickAction({ icon: Icon, label, href, color }: any) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95",
        color
      )}
    >
      <Icon size={15} />
      {label}
    </Link>
  );
}

export default function DashboardPage() {
  const [userName, setUserName] = useState("");

  useEffect(() => {
    try {
      const str = localStorage.getItem("auth_user");
      if (str) {
        const u = JSON.parse(str);
        setUserName(u.full_name?.split(" ")[0] || u.email?.split("@")[0] || "there");
      }
    } catch { /* ignore */ }
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await dashboardApi.get();
      return res.data;
    },
  });

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const s = data?.stats;

  const stats = [
    {
      icon: Building2, label: "Total Leads",     value: formatNumber(s?.total_leads || 0),
      color: "bg-blue-500 shadow-blue-500/20",
      trend: s?.total_leads > 0 ? 1 : 0, trendLabel: "In DB",
    },
    {
      icon: Search,    label: "Today's Searches", value: s?.today_leads || 0,
      color: "bg-emerald-500 shadow-emerald-500/20",
      trend: s?.today_leads > 0 ? 1 : 0, trendLabel: "Today",
    },
    {
      icon: Heart,     label: "Saved Leads",      value: s?.saved_leads || 0,
      color: "bg-pink-500 shadow-pink-500/20",
      sub: `${s?.favorites_count || 0} favorites`,
    },
    {
      icon: Download,  label: "Total Exports",    value: s?.export_count || 0,
      color: "bg-orange-500 shadow-orange-500/20",
    },
    {
      icon: TrendingUp,label: "Total Searches",   value: formatNumber(s?.total_searches || 0),
      color: "bg-purple-500 shadow-purple-500/20",
    },
    {
      icon: Zap,       label: "API Calls Today",  value: s?.api_calls_today || 0,
      color: "bg-yellow-500 shadow-yellow-500/20",
      trend: s?.api_calls_today > 0 ? 1 : 0, trendLabel: "Live",
    },
    {
      icon: Bot,       label: "API / Month",      value: formatNumber(s?.api_calls_month || 0),
      color: "bg-indigo-500 shadow-indigo-500/20",
    },
    {
      icon: Users,     label: "Contacts Found",   value: formatNumber(s?.total_contacts || 0),
      color: "bg-cyan-500 shadow-cyan-500/20",
    },
  ];

  return (
    <div className="space-y-6 max-w-[1400px]">

      {/* ── Welcome Banner ──────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 right-24 w-32 h-32 bg-white/5 rounded-full translate-y-1/2 pointer-events-none" />

        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-blue-200 text-sm font-medium mb-1">
              {greeting}, {userName} 👋
            </p>
            <h1 className="text-2xl font-bold">
              Welcome back to LeadGen
            </h1>
            <p className="text-blue-200 text-sm mt-1">
              {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </div>

          {/* Quick actions */}
          <div className="flex items-center gap-2 flex-wrap">
            <QuickAction
              icon={Search}
              label="New Search"
              href="/dashboard/search"
              color="bg-white text-blue-700 hover:bg-blue-50"
            />
            <QuickAction
              icon={Users}
              label="Find Contacts"
              href="/dashboard/contacts"
              color="bg-white/15 text-white hover:bg-white/25 border border-white/20"
            />
            <QuickAction
              icon={Plus}
              label="Import CSV"
              href="/dashboard/import"
              color="bg-white/15 text-white hover:bg-white/25 border border-white/20"
            />
          </div>
        </div>
      </div>

      {/* ── Stats Grid ─────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <StatSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s) => <StatCard key={s.label} {...s} />)}
        </div>
      )}

      {/* ── Charts Row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Monthly Searches */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">Monthly Search Activity</h2>
            <span className="text-xs text-gray-400">Last 12 months</span>
          </div>
          {isLoading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data?.monthly_searches || []}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3B82F6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" className="dark:opacity-10" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb", fontSize: 12 }}
                />
                <Area type="monotone" dataKey="count" stroke="#3B82F6" strokeWidth={2.5} fill="url(#colorCount)" dot={false} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Leads by Industry */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">Leads by Industry</h2>
          </div>
          {isLoading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={data?.leads_by_industry || []}
                  dataKey="count"
                  nameKey="industry"
                  cx="50%" cy="50%"
                  outerRadius={80}
                  innerRadius={40}
                  label={({ industry, percent }) =>
                    percent > 0.05 ? `${industry} ${(percent * 100).toFixed(0)}%` : ""
                  }
                  labelLine={false}
                >
                  {(data?.leads_by_industry || []).map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Leads by Country */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">Leads by Country</h2>
          </div>
          {isLoading ? <ChartSkeleton /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data?.leads_by_country || []} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" className="dark:opacity-10" />
                <XAxis dataKey="country" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb", fontSize: 12 }} />
                <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Searches */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">Recent Searches</h2>
            <Link href="/dashboard/history" className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          {isLoading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-10 skeleton rounded-lg" />)}</div>
          ) : (
            <div className="space-y-1">
              {(data?.recent_searches || []).map((s: any) => (
                <div key={s.id} className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center">
                      <Clock size={13} className="text-blue-500" />
                    </div>
                    <span className="text-sm text-gray-700 dark:text-gray-300">{s.keyword || "All leads"}</span>
                  </div>
                  <span className="text-xs font-medium text-gray-400 bg-gray-50 dark:bg-white/[0.05] px-2 py-0.5 rounded-full">
                    {s.result_count} results
                  </span>
                </div>
              ))}
              {!data?.recent_searches?.length && (
                <div className="py-8 text-center">
                  <Search size={28} className="mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                  <p className="text-sm text-gray-400">No searches yet</p>
                  <Link href="/dashboard/search" className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1 block">
                    Start your first search →
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Bottom row: Quick actions + Top Keywords ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Quick links */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {[
              { icon: Search,      label: "Search Leads",      href: "/dashboard/search",   color: "text-blue-600 bg-blue-50 dark:bg-blue-500/10" },
              { icon: Users,       label: "Contact Search",    href: "/dashboard/contacts", color: "text-purple-600 bg-purple-50 dark:bg-purple-500/10" },
              { icon: Sparkles,    label: "Enrich Data",       href: "/dashboard/enrichment",color: "text-pink-600 bg-pink-50 dark:bg-pink-500/10" },
              { icon: Target,      label: "Pipeline",          href: "/dashboard/pipeline", color: "text-orange-600 bg-orange-50 dark:bg-orange-500/10" },
              { icon: Trophy,      label: "Reports",           href: "/dashboard/reports",  color: "text-green-600 bg-green-50 dark:bg-green-500/10" },
            ].map(item => (
              <Link key={item.href} href={item.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors group">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", item.color)}>
                  <item.icon size={15} />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors flex-1">
                  {item.label}
                </span>
                <ArrowRight size={13} className="text-gray-300 dark:text-gray-600 group-hover:text-gray-500 transition-colors" />
              </Link>
            ))}
          </div>
        </div>

        {/* Top Keywords */}
        <div className="lg:col-span-2 bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Top Search Keywords</h2>
          {isLoading ? (
            <div className="flex flex-wrap gap-2">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-7 w-24 skeleton rounded-full" />
              ))}
            </div>
          ) : data?.top_searches?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {data.top_searches.map((k: any, i: number) => (
                <Link
                  key={k.keyword}
                  href={`/dashboard/search?keyword=${encodeURIComponent(k.keyword)}`}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all hover:scale-105",
                    i === 0 ? "bg-blue-600 text-white hover:bg-blue-700" :
                    i === 1 ? "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-200" :
                               "bg-gray-100 dark:bg-white/[0.06] text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/[0.10]"
                  )}
                >
                  {k.keyword}
                  <span className={cn(
                    "text-xs font-bold",
                    i === 0 ? "text-blue-200" : "text-gray-400"
                  )}>
                    {k.count}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center">
              <TrendingUp size={28} className="mx-auto mb-2 text-gray-300 dark:text-gray-600" />
              <p className="text-sm text-gray-400">No keyword data yet</p>
              <p className="text-xs text-gray-400 mt-0.5">Run some searches to see top keywords here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
