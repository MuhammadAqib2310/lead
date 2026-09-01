"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { favoritesApi } from "@/lib/api";
import { Heart, Trash2, Globe, Building2, Search } from "lucide-react";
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
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="relative mb-5">
            <div className="w-20 h-20 bg-gradient-to-br from-pink-500/15 to-red-500/15 rounded-2xl flex items-center justify-center border border-pink-200/50 dark:border-pink-500/20">
              <Heart size={36} className="text-pink-500" />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-400 rounded-full opacity-60 blur-[2px]" />
          </div>
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-1.5">No favorites yet</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-5">
            Heart any company from search results to save it here for quick access
          </p>
          <Link
            href="/dashboard/search"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm shadow-blue-500/20"
          >
            <Search size={15} /> Search Leads
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {favorites?.map((fav: any) => (
          <div key={fav.id} className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-5 hover:border-pink-200 dark:hover:border-pink-500/20 hover:shadow-md hover:shadow-pink-500/5 transition-all duration-150 group">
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
