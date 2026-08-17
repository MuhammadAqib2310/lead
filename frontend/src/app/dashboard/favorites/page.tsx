"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { favoritesApi } from "@/lib/api";
import { Heart, Trash2, Globe, Building2, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

export default function FavoritesPage() {
  const qc = useQueryClient();

  const { data: favorites, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => (await favoritesApi.getAll()).data,
  });

  const removeMutation = useMutation({
    mutationFn: (companyId: number) => favoritesApi.remove(companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["favorites"] });
      toast.success("Removed from favorites");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Favorites</h1>
        <span className="text-sm text-gray-500">{favorites?.length || 0} saved</span>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-32 skeleton rounded-xl" />)}
        </div>
      )}

      {!isLoading && (!favorites || favorites.length === 0) && (
        <div className="text-center py-20 text-gray-400">
          <Heart size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">No favorites yet</p>
          <p className="text-sm">Heart a company from search results to save it here</p>
          <Link href="/dashboard/search" className="inline-flex items-center gap-1 mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            Search Leads
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {favorites?.map((fav: any) => (
          <div key={fav.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-red-500 rounded-lg flex items-center justify-center text-white font-bold text-sm">
                  {fav.company?.name?.[0] || "?"}
                </div>
                <div>
                  <Link href={`/dashboard/companies/${fav.company_id}`}
                    className="font-semibold text-sm text-gray-900 dark:text-white hover:text-blue-600 transition-colors">
                    {fav.company?.name}
                  </Link>
                  {fav.company?.industry && (
                    <p className="text-xs text-gray-500">{fav.company.industry}</p>
                  )}
                </div>
              </div>
              <button onClick={() => removeMutation.mutate(fav.company_id)}
                className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded opacity-0 group-hover:opacity-100 transition-all">
                <Trash2 size={13} />
              </button>
            </div>

            <div className="space-y-1">
              {fav.company?.email && (
                <p className="text-xs text-gray-500 truncate">📧 {fav.company.email}</p>
              )}
              {fav.company?.website && (
                <a href={fav.company.website} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline truncate">
                  <Globe size={10} />{fav.company.website.replace(/https?:\/\//, "")}
                </a>
              )}
            </div>

            <div className="flex gap-2 mt-3 pt-3 border-t border-gray-50 dark:border-gray-800">
              <Link href={`/dashboard/companies/${fav.company_id}`}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 text-xs text-blue-600 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors">
                <Building2 size={12} /> View Details
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
