"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/lib/api";
import { formatNumber, formatCurrency, formatDate } from "@/lib/utils";
import { Users, Building2, Search, Download, DollarSign, BarChart3, ToggleLeft, ToggleRight } from "lucide-react";
import toast from "react-hot-toast";
import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

export default function AdminPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("overview");

  const { data: stats } = useQuery({ queryKey: ["admin-stats"], queryFn: async () => (await adminApi.getStats()).data });
  const { data: users } = useQuery({ queryKey: ["admin-users"], queryFn: async () => (await adminApi.getUsers()).data, enabled: tab === "users" });
  const { data: apiUsage } = useQuery({ queryKey: ["admin-api"], queryFn: async () => (await adminApi.getApiUsage()).data, enabled: tab === "api" });
  const { data: payments } = useQuery({ queryKey: ["admin-payments"], queryFn: async () => (await adminApi.getPayments()).data, enabled: tab === "payments" });
  const { data: logs } = useQuery({ queryKey: ["admin-logs"], queryFn: async () => (await adminApi.getLogs()).data, enabled: tab === "logs" });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => adminApi.toggleUser(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-users"] }); toast.success("User status updated"); },
  });

  const statCards = stats ? [
    { label: "Total Users", value: formatNumber(stats.total_users), icon: Users, color: "bg-blue-500" },
    { label: "Active Users", value: formatNumber(stats.active_users), icon: ToggleRight, color: "bg-green-500" },
    { label: "Total Leads", value: formatNumber(stats.total_companies), icon: Building2, color: "bg-indigo-500" },
    { label: "Total Searches", value: formatNumber(stats.total_searches), icon: Search, color: "bg-yellow-500" },
    { label: "Total Exports", value: formatNumber(stats.total_exports), icon: Download, color: "bg-orange-500" },
    { label: "Paying Users", value: formatNumber(stats.paying_users), icon: DollarSign, color: "bg-purple-500" },
    { label: "Total Revenue", value: formatCurrency(stats.total_revenue), icon: DollarSign, color: "bg-emerald-500" },
  ] : [];

  const TABS = ["overview", "users", "api", "payments", "logs"];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
            {t}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {statCards.map((s) => (
              <div key={s.label} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                  <s.icon size={18} className="text-white" />
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Users */}
      {tab === "users" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">All Users ({users?.total || 0})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr className="text-left text-xs font-medium text-gray-500">
                  {["ID", "Email", "Name", "Plan", "Verified", "Active", "Last Login", "Actions"].map((h) => (
                    <th key={h} className="px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {users?.results?.map((u: any) => (
                  <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 text-gray-500 text-xs">{u.id}</td>
                    <td className="px-4 py-3 text-gray-900 dark:text-white">{u.email}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{u.full_name || "-"}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${u.plan === "free" ? "bg-gray-100 text-gray-600" : "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400"}`}>
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`w-2 h-2 rounded-full inline-block ${u.is_verified ? "bg-green-500" : "bg-red-400"}`} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={`w-2 h-2 rounded-full inline-block ${u.is_active ? "bg-green-500" : "bg-red-400"}`} />
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{u.last_login ? formatDate(u.last_login) : "Never"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleMutation.mutate(u.id)}
                        className={`px-2 py-1 text-xs rounded-lg ${u.is_active ? "bg-red-100 text-red-600 hover:bg-red-200" : "bg-green-100 text-green-600 hover:bg-green-200"} transition-colors`}>
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* API Usage */}
      {tab === "api" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">API Endpoint Usage</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={apiUsage || []} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="endpoint" type="category" tick={{ fontSize: 10 }} width={200} />
              <Tooltip />
              <Bar dataKey="count" fill="#3B82F6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Payments */}
      {tab === "payments" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">Payment Transactions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr className="text-left text-xs font-medium text-gray-500">
                  {["User ID", "Plan", "Amount", "Currency", "Status", "Date"].map((h) => (
                    <th key={h} className="px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {payments?.map((p: any) => (
                  <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-4 py-3 text-gray-500">{p.user_id}</td>
                    <td className="px-4 py-3 capitalize text-gray-700 dark:text-gray-300">{p.plan || "-"}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">${p.amount}</td>
                    <td className="px-4 py-3 uppercase text-gray-500 text-xs">{p.currency}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.status === "succeeded" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Logs */}
      {tab === "logs" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-semibold text-gray-900 dark:text-white">System Logs</h2>
          </div>
          <div className="p-4 space-y-1 max-h-96 overflow-y-auto font-mono">
            {(!logs || logs.length === 0) && <p className="text-sm text-gray-400 text-center py-4">No logs</p>}
            {logs?.map((l: any) => (
              <div key={l.id} className="flex items-start gap-3 text-xs py-1 border-b border-gray-50 dark:border-gray-800">
                <span className={`px-1.5 py-0.5 rounded text-xs font-bold shrink-0 ${l.level === "ERROR" ? "bg-red-100 text-red-600" : l.level === "WARNING" ? "bg-yellow-100 text-yellow-600" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"}`}>
                  {l.level}
                </span>
                <span className="text-gray-600 dark:text-gray-400 flex-1">{l.message}</span>
                <span className="text-gray-400 shrink-0">{formatDate(l.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
