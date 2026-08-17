"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api";
import { formatNumber } from "@/lib/utils";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Building2, Search, Heart, Download, Bot, TrendingUp, Clock, Zap } from "lucide-react";

const COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#06B6D4", "#84CC16", "#F97316"];

function StatCard({ icon: Icon, label, value, sub, color }: any) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5 flex items-center gap-4 animate-fade-in">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        {sub && <p className="text-xs text-green-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function SkeletonCard() {
  return <div className="bg-white dark:bg-gray-900 rounded-xl border p-5 h-24 skeleton" />;
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const res = await dashboardApi.get();
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const s = data?.stats;
  const stats = [
    { icon: Building2, label: "Total Leads", value: formatNumber(s?.total_leads || 0), color: "bg-blue-500", sub: "In database" },
    { icon: Search, label: "Today's Searches", value: s?.today_leads || 0, color: "bg-green-500" },
    { icon: Heart, label: "Saved Leads", value: s?.saved_leads || 0, color: "bg-pink-500" },
    { icon: Download, label: "Exports", value: s?.export_count || 0, color: "bg-orange-500" },
    { icon: TrendingUp, label: "Total Searches", value: s?.total_searches || 0, color: "bg-purple-500" },
    { icon: Zap, label: "API Calls Today", value: s?.api_calls_today || 0, color: "bg-yellow-500" },
    { icon: Bot, label: "API Calls / Month", value: s?.api_calls_month || 0, color: "bg-indigo-500" },
    { icon: Heart, label: "Favorites", value: s?.favorites_count || 0, color: "bg-red-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Searches */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Monthly Search Activity</h2>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data?.monthly_searches || []}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area type="monotone" dataKey="count" stroke="#3B82F6" fill="url(#colorCount)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Leads by Industry */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Leads by Industry</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={data?.leads_by_industry || []} dataKey="count" nameKey="industry" cx="50%" cy="50%" outerRadius={75} label={({ industry }) => industry}>
                {(data?.leads_by_industry || []).map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Leads by Country */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Leads by Country</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data?.leads_by_country || []}>
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis dataKey="country" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Searches */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">Recent Searches</h2>
            <a href="/dashboard/history" className="text-xs text-blue-600 hover:underline">View all</a>
          </div>
          <div className="space-y-2">
            {(data?.recent_searches || []).map((s: any) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                <div className="flex items-center gap-2">
                  <Clock size={14} className="text-gray-400" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{s.keyword || "All leads"}</span>
                </div>
                <span className="text-xs text-gray-400">{s.result_count} results</span>
              </div>
            ))}
            {(!data?.recent_searches?.length) && (
              <p className="text-sm text-gray-400 text-center py-4">No searches yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Top Keywords */}
      {data?.top_searches?.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Top Search Keywords</h2>
          <div className="flex flex-wrap gap-2">
            {data.top_searches.map((k: any) => (
              <span key={k.keyword} className="px-3 py-1 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-full text-sm">
                {k.keyword} <span className="font-bold">({k.count})</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
