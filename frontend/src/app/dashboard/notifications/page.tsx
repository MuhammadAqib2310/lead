"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";
import { Bell, CheckCheck, Trash2, Info, CheckCircle, AlertTriangle, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";

const TYPE_CONFIG: any = {
  info: { icon: Info, color: "text-blue-500 bg-blue-50 dark:bg-blue-950/30" },
  success: { icon: CheckCircle, color: "text-green-500 bg-green-50 dark:bg-green-950/30" },
  warning: { icon: AlertTriangle, color: "text-yellow-500 bg-yellow-50 dark:bg-yellow-950/30" },
  error: { icon: XCircle, color: "text-red-500 bg-red-50 dark:bg-red-950/30" },
};

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await notificationsApi.getAll()).data,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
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
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const unread = notifications?.filter((n: any) => !n.is_read).length || 0;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          {unread > 0 && <p className="text-sm text-gray-500 mt-0.5">{unread} unread</p>}
        </div>
        {unread > 0 && (
          <button onClick={() => markAllReadMutation.mutate()}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-blue-600 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors">
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => <div key={i} className="h-16 skeleton rounded-xl" />)}
        </div>
      )}

      {!isLoading && (!notifications || notifications.length === 0) && (
        <div className="text-center py-20 text-gray-400">
          <Bell size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">No notifications</p>
          <p className="text-sm">You're all caught up!</p>
        </div>
      )}

      <div className="space-y-2">
        {notifications?.map((n: any) => {
          const cfg = TYPE_CONFIG[n.type] || TYPE_CONFIG.info;
          const Icon = cfg.icon;
          return (
            <div key={n.id}
              className={`bg-white dark:bg-gray-900 rounded-xl border p-4 flex items-start gap-3 transition-colors ${!n.is_read ? "border-blue-100 dark:border-blue-900" : "border-gray-100 dark:border-gray-800"}`}>
              <div className={`p-2 rounded-lg shrink-0 ${cfg.color}`}>
                <Icon size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-medium ${!n.is_read ? "text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-400"}`}>
                    {n.title}
                    {!n.is_read && <span className="ml-2 w-2 h-2 bg-blue-500 rounded-full inline-block" />}
                  </p>
                  <span className="text-xs text-gray-400 shrink-0">{formatDate(n.created_at)}</span>
                </div>
                {n.message && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{n.message}</p>}
              </div>
              <div className="flex gap-1 shrink-0">
                {!n.is_read && (
                  <button onClick={() => markReadMutation.mutate(n.id)}
                    className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded transition-colors" title="Mark as read">
                    <CheckCircle size={14} />
                  </button>
                )}
                <button onClick={() => deleteMutation.mutate(n.id)}
                  className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
