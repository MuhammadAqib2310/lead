"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { searchHistoryApi } from "@/lib/api";
import { Clock, Trash2, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export default function SearchHistoryPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["search-history"],
    queryFn: async () => (await searchHistoryApi.getAll()).data,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => searchHistoryApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["search-history"] }),
  });

  const clearMutation = useMutation({
    mutationFn: () => searchHistoryApi.clear(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["search-history"] });
      toast.success("History cleared");
    },
  });

  const searches = data?.results || [];

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Search History</h1>
        {searches.length > 0 && (
          <button onClick={() => clearMutation.mutate()}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors">
            <X size={14} /> Clear All
          </button>
        )}
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => <div key={i} className="h-14 skeleton rounded-xl" />)}
        </div>
      )}

      {!isLoading && searches.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <Clock size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">No search history</p>
          <p className="text-sm">Your recent searches will appear here</p>
          <Link href="/dashboard/search" className="inline-flex items-center gap-1 mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            Start Searching
          </Link>
        </div>
      )}

      <div className="space-y-2">
        {searches.map((s: any) => (
          <div key={s.id}
            className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center gap-3 group hover:shadow-sm transition-shadow">
            <div className="p-2 bg-blue-50 dark:bg-blue-950 rounded-lg">
              <Search size={14} className="text-blue-500" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {s.keyword || "All leads"}
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5 flex-wrap">
                {s.industry && <span>Industry: {s.industry}</span>}
                {s.country && <span>Country: {s.country}</span>}
                <span>{s.result_count} results</span>
                <span>·</span>
                <span>{formatDate(s.created_at)}</span>
              </div>
            </div>

            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <Link
                href={`/dashboard/search?keyword=${encodeURIComponent(s.keyword || "")}&industry=${s.industry || ""}&country=${s.country || ""}`}
                className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded transition-colors" title="Run again">
                <Search size={14} />
              </Link>
              <button onClick={() => deleteMutation.mutate(s.id)}
                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
