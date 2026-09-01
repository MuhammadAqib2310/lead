"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  Users, Search, ShieldCheck, ShieldOff,
  CheckCircle2, XCircle, Loader2, Crown,
  Mail, Calendar, MoreVertical, UserX, UserCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const PLAN_STYLE: Record<string, string> = {
  free:       "bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-gray-400",
  starter:    "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400",
  pro:        "bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-400",
  enterprise: "bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
};

const ROLE_STYLE: Record<string, string> = {
  admin: "bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400",
  user:  "bg-gray-100 dark:bg-white/[0.06] text-gray-500 dark:text-gray-400",
};

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch]   = useState("");
  const [filter, setFilter]   = useState("all"); // all | active | inactive | paid
  const [openMenu, setOpenMenu] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users-full"],
    queryFn:  async () => (await adminApi.getUsers({ limit: 200 })).data,
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => adminApi.toggleUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users-full"] });
      toast.success("User status updated");
      setOpenMenu(null);
    },
    onError: () => toast.error("Failed to update"),
  });

  // Filter + search
  const allUsers: any[] = data?.results || data || [];
  const filtered = allUsers.filter((u: any) => {
    const matchSearch =
      !search ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.full_name?.toLowerCase().includes(search.toLowerCase());

    const matchFilter =
      filter === "all"      ? true :
      filter === "active"   ? u.is_active :
      filter === "inactive" ? !u.is_active :
      filter === "paid"     ? u.plan !== "free" : true;

    return matchSearch && matchFilter;
  });

  // Stats
  const total    = allUsers.length;
  const active   = allUsers.filter((u: any) => u.is_active).length;
  const verified = allUsers.filter((u: any) => u.is_verified).length;
  const paid     = allUsers.filter((u: any) => u.plan && u.plan !== "free").length;

  return (
    <div className="space-y-6">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
          User Management
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          View and manage all registered users
        </p>
      </div>

      {/* ── Stats row ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Users",    value: total,    icon: Users,        color: "bg-blue-500"   },
          { label: "Active",         value: active,   icon: UserCheck,    color: "bg-green-500"  },
          { label: "Verified",       value: verified, icon: ShieldCheck,  color: "bg-indigo-500" },
          { label: "Paid Users",     value: paid,     icon: Crown,        color: "bg-purple-500" },
        ].map(s => (
          <div key={s.label}
            className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-4 flex items-center gap-3 shadow-sm">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", s.color)}>
              <s.icon size={18} className="text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white leading-none">{s.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Search + filter ─────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3 items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-white dark:bg-[#141b2d] text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1.5 flex-wrap">
          {[
            { id: "all",      label: "All",      count: total    },
            { id: "active",   label: "Active",   count: active   },
            { id: "inactive", label: "Inactive", count: total - active },
            { id: "paid",     label: "Paid",     count: paid     },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all",
                filter === f.id
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                  : "bg-white dark:bg-white/[0.04] border border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:border-gray-300"
              )}
            >
              {f.label}
              <span className={cn(
                "px-1.5 py-0.5 rounded-full text-[10px] font-bold",
                filter === f.id
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 dark:bg-white/[0.07] text-gray-500"
              )}>
                {f.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] shadow-sm overflow-hidden">

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20 gap-3">
            <Loader2 size={24} className="animate-spin text-blue-500" />
            <span className="text-sm text-gray-500">Loading users...</span>
          </div>
        )}

        {/* Empty */}
        {!isLoading && filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 bg-gray-100 dark:bg-white/[0.05] rounded-2xl flex items-center justify-center mb-3">
              <Users size={24} className="text-gray-400" />
            </div>
            <p className="font-medium text-gray-600 dark:text-gray-300">No users found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting your search or filter</p>
          </div>
        )}

        {/* Table */}
        {!isLoading && filtered.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-white/[0.06]">
                  {["User", "Role / Plan", "Status", "Joined", "Last Login", "Actions"].map(h => (
                    <th key={h}
                      className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((u: any) => (
                  <tr
                    key={u.id}
                    className="border-b border-gray-50 dark:border-white/[0.04] last:border-0 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    {/* User info */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm shadow-blue-500/20">
                          {(u.full_name?.[0] || u.email?.[0] || "?").toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white text-sm leading-none">
                            {u.full_name || "—"}
                          </p>
                          <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                            <Mail size={10} /> {u.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Role + Plan */}
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold w-fit",
                          ROLE_STYLE[u.role] || ROLE_STYLE.user
                        )}>
                          {u.role === "admin" && <ShieldCheck size={10} />}
                          {u.role}
                        </span>
                        <span className={cn(
                          "inline-flex px-2 py-0.5 rounded-full text-xs font-semibold w-fit capitalize",
                          PLAN_STYLE[u.plan || "free"] || PLAN_STYLE.free
                        )}>
                          {u.plan || "free"}
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold w-fit",
                          u.is_active
                            ? "bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400"
                            : "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400"
                        )}>
                          <span className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            u.is_active ? "bg-green-500" : "bg-red-500"
                          )} />
                          {u.is_active ? "Active" : "Inactive"}
                        </span>
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold w-fit",
                          u.is_verified
                            ? "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400"
                            : "bg-gray-100 dark:bg-white/[0.05] text-gray-500 dark:text-gray-400"
                        )}>
                          {u.is_verified
                            ? <><CheckCircle2 size={10} /> Verified</>
                            : <><XCircle      size={10} /> Unverified</>
                          }
                        </span>
                      </div>
                    </td>

                    {/* Joined */}
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <Calendar size={11} />
                        {u.created_at ? formatDate(u.created_at) : "—"}
                      </span>
                    </td>

                    {/* Last login */}
                    <td className="px-5 py-3.5">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {u.last_login ? formatDate(u.last_login) : (
                          <span className="text-gray-300 dark:text-gray-600">Never</span>
                        )}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5">
                      <div className="relative">
                        <button
                          onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/[0.07] transition-colors"
                        >
                          <MoreVertical size={15} />
                        </button>

                        {/* Dropdown */}
                        {openMenu === u.id && (
                          <div className="absolute right-0 top-8 z-20 w-40 bg-white dark:bg-[#1e2a40] border border-gray-200 dark:border-white/[0.08] rounded-xl shadow-xl shadow-black/10 py-1 animate-fade-in">
                            <button
                              onClick={() => toggleMutation.mutate(u.id)}
                              disabled={toggleMutation.isPending}
                              className={cn(
                                "w-full flex items-center gap-2.5 px-3.5 py-2 text-sm transition-colors",
                                u.is_active
                                  ? "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                                  : "text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-500/10"
                              )}
                            >
                              {toggleMutation.isPending
                                ? <Loader2 size={13} className="animate-spin" />
                                : u.is_active
                                ? <UserX size={13} />
                                : <UserCheck size={13} />
                              }
                              {u.is_active ? "Deactivate" : "Activate"}
                            </button>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(u.email);
                                toast.success("Email copied!");
                                setOpenMenu(null);
                              }}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors"
                            >
                              <Mail size={13} /> Copy Email
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Footer count */}
            <div className="px-5 py-3 border-t border-gray-50 dark:border-white/[0.04] text-xs text-gray-400">
              Showing {filtered.length} of {total} users
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
