"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";
import {
  Bell, CheckCheck, Trash2, Info, CheckCircle,
  AlertTriangle, XCircle, Inbox,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const TYPE_CONFIG: Record<string, { icon: any; iconColor: string; bg: string; border: string }> = {
  info:    { icon: Info,          iconColor: "text-blue-500",   bg: "bg-blue-50 dark:bg-blue-500/10",    border: "border-blue-100 dark:border-blue-500/20" },
  success: { icon: CheckCircle,   iconColor: "text-green-500",  bg: "bg-green-50 dark:bg-green-500/10",  border: "border-green-100 dark:border-green-500/20" },
  warning: { icon: AlertTriangle, iconColor: "text-amber-500",  bg: "bg-amber-50 dark:bg-amber-500/10",  border: "border-amber-100 dark:border-amber-500/20" },
  error:   { icon: XCircle,       iconColor: "text-red-500",    bg: "bg-red-50 dark:bg-red-500/10",      border: "border-red-100 dark:border-red-500/20" },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return "Just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

function groupNotifications(notifications: any[]) {
  const now   = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yday  = today - 86400000;
  const week  = today - 7 * 86400000;

  const groups: { label: string; items: any[] }[] = [
    { label: "Today",     items: [] },
    { label: "Yesterday", items: [] },
    { label: "This Week", items: [] },
    { label: "Older",     items: [] },
  ];

  notifications.forEach(n => {
    const t = new Date(n.created_at).getTime();
    if (t >= today)     groups[0].items.push(n);
    else if (t >= yday) groups[1].items.push(n);
    else if (t >= week) groups[2].items.push(n);
    else                groups[3].items.push(n);
  });

  return groups.filter(g => g.items.length > 0);
}

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await notificationsApi.getAll()).data,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["unread-notifications"] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["unread-notifications"] });
      toast.success("All marked as read");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      qc.invalidateQueries({ queryKey: ["unread-notifications"] });
    },
  });

  const unread  = notifications?.filter((n: any) => !n.is_read).length || 0;
  const groups  = notifications ? groupNotifications(notifications) : [];

  return (
    <div className="max-w-2xl space-y-6">

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Notifications</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {unread > 0 ? `${unread} unread notification${unread > 1 ? "s" : ""}` : "You're all caught up!"}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => markAllReadMutation.mutate()}
            disabled={markAllReadMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
          >
            <CheckCheck size={15} />
            Mark all read
          </button>
        )}
      </div>

      {/* ── Loading ─────────────────────────────────────────────── */}
      {isLoading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 skeleton rounded-2xl" />
          ))}
        </div>
      )}

      {/* ── Empty state ─────────────────────────────────────────── */}
      {!isLoading && (!notifications || notifications.length === 0) && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 bg-gray-100 dark:bg-white/[0.05] rounded-2xl flex items-center justify-center mb-4">
            <Inbox size={28} className="text-gray-400" />
          </div>
          <p className="font-semibold text-gray-700 dark:text-gray-300">All clear!</p>
          <p className="text-sm text-gray-400 mt-1">No notifications right now. Check back later.</p>
        </div>
      )}

      {/* ── Grouped notifications ────────────────────────────────── */}
      {groups.map(group => (
        <div key={group.label} className="space-y-2">
          {/* Group label */}
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              {group.label}
            </span>
            <div className="flex-1 h-px bg-gray-100 dark:bg-white/[0.05]" />
          </div>

          {/* Notification items */}
          <div className="space-y-2">
            {group.items.map((n: any) => {
              const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.info;
              const Icon = cfg.icon;

              return (
                <div
                  key={n.id}
                  className={cn(
                    "relative flex items-start gap-3.5 p-4 rounded-2xl border transition-all duration-150 group",
                    n.is_read
                      ? "bg-white dark:bg-[#141b2d] border-gray-100 dark:border-white/[0.06]"
                      : cn("bg-white dark:bg-[#141b2d] border-l-4", cfg.border, "shadow-sm")
                  )}
                  onClick={() => !n.is_read && markReadMutation.mutate(n.id)}
                  style={{ cursor: !n.is_read ? "pointer" : "default" }}
                >
                  {/* Icon */}
                  <div className={cn("p-2 rounded-xl shrink-0 mt-0.5", cfg.bg)}>
                    <Icon size={15} className={cfg.iconColor} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={cn(
                        "text-sm leading-snug",
                        n.is_read
                          ? "text-gray-600 dark:text-gray-400 font-normal"
                          : "text-gray-900 dark:text-white font-semibold"
                      )}>
                        {n.title}
                      </p>
                      <span className="text-xs text-gray-400 shrink-0 mt-0.5">{timeAgo(n.created_at)}</span>
                    </div>
                    {n.message && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!n.is_read && (
                      <button
                        onClick={(e) => { e.stopPropagation(); markReadMutation.mutate(n.id); }}
                        title="Mark as read"
                        className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors"
                      >
                        <CheckCircle size={14} />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(n.id); }}
                      title="Delete"
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Unread dot */}
                  {!n.is_read && (
                    <div className="absolute top-4 right-14 w-2 h-2 bg-blue-500 rounded-full" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
