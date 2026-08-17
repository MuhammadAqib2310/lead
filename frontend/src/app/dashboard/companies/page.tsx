"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { leadsApi, favoritesApi } from "@/lib/api";
import { formatNumber, scoreColor } from "@/lib/utils";
import {
  Search, Building2, MapPin, Users, Globe, Mail,
  Heart, ExternalLink, ChevronLeft, ChevronRight,
  Loader2, TrendingUp, Filter, X
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

const INDUSTRIES = [
  "Technology", "Healthcare", "Finance", "Retail", "Manufacturing",
  "SaaS", "Fintech", "Biotech", "Logistics", "Media",
  "Education", "Marketing", "Consulting", "Real Estate", "E-commerce",
];

export default function CompaniesPage() {
  const [keyword, setKeyword]     = useState("");
  const [industry, setIndustry]   = useState("");
  const [country, setCountry]     = useState("");
  const [page, setPage]           = useState(1);
  const [showFilter, setShowFilter] = useState(false);
  const [activeSearch, setActiveSearch] = useState<any>({ page: 1, page_size: 20 });

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["companies-list", activeSearch],
    queryFn: async () => {
      const params: any = { page: activeSearch.page, page_size: 20 };
      if (activeSearch.keyword)  params.keyword  = activeSearch.keyword;
      if (activeSearch.industry) params.industry = activeSearch.industry;
      if (activeSearch.country)  params.country  = activeSearch.country;
      const res = await leadsApi.search(params);
      return res.data;
    },
  });

  const handleSearch = () => {
    setPage(1);
    setActiveSearch({ keyword, industry, country, page: 1, page_size: 20 });
  };

  const handlePageChange = (p: number) => {
    setPage(p);
    setActiveSearch((prev: any) => ({ ...prev, page: p }));
  };

  const handleFavorite = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await favoritesApi.add(id);
      toast.success("Added to favorites");
    } catch {
      toast.error("Already in favorites");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Companies</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {data ? `${formatNumber(data.total)} companies found` : "Browse all companies"}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Search companies..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={() => setShowFilter(!showFilter)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm transition-colors ${showFilter ? "bg-blue-50 border-blue-300 text-blue-600" : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}
          >
            <Filter size={15} /> Filters
          </button>
          <button
            onClick={handleSearch}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            {isFetching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Search
          </button>
        </div>

        {showFilter && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Industry</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Industries</option>
                {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Country</label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g. United States"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => { setKeyword(""); setIndustry(""); setCountry(""); setShowFilter(false); setActiveSearch({ page: 1, page_size: 20 }); }}
                className="flex items-center gap-1 px-3 py-2 text-sm text-gray-500 hover:text-red-500 transition-colors"
              >
                <X size={14} /> Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Loading skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="h-44 skeleton rounded-xl" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && data && data.results.length === 0 && (
        <div className="text-center py-20 text-gray-400">
          <Building2 size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">No companies found</p>
          <p className="text-sm">Try different search terms</p>
        </div>
      )}

      {/* Companies Grid */}
      {!isLoading && data && data.results.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.results.map((company: any) => (
              <Link
                key={company.id}
                href={`/dashboard/companies/${company.id}`}
                className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5 hover:shadow-md hover:border-blue-200 dark:hover:border-blue-800 transition-all group block"
              >
                {/* Company Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
                      {company.name[0]}
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors leading-tight">
                        {company.name}
                      </h3>
                      {company.industry && (
                        <span className="text-xs text-blue-600 dark:text-blue-400">
                          {company.industry}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleFavorite(company.id, e)}
                    className="p-1.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Heart size={14} />
                  </button>
                </div>

                {/* Details */}
                <div className="space-y-1.5">
                  {company.city && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <MapPin size={11} className="shrink-0" />
                      {company.city}{company.country ? `, ${company.country}` : ""}
                    </div>
                  )}
                  {company.email && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 truncate">
                      <Mail size={11} className="shrink-0" />
                      {company.email}
                    </div>
                  )}
                  {company.employee_range && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Users size={11} className="shrink-0" />
                      {company.employee_range} employees
                    </div>
                  )}
                  {company.revenue_range && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <TrendingUp size={11} className="shrink-0" />
                      {company.revenue_range}
                    </div>
                  )}
                  {company.website && (
                    <div className="flex items-center gap-1.5 text-xs text-blue-500 truncate">
                      <Globe size={11} className="shrink-0" />
                      {company.website.replace(/https?:\/\//, "")}
                    </div>
                  )}
                </div>

                {/* AI Scores */}
                {(company.ai_lead_score || company.buying_intent_score) && (
                  <div className="flex gap-3 mt-3 pt-3 border-t border-gray-50 dark:border-gray-800">
                    {company.ai_lead_score && (
                      <div className="text-center">
                        <div className={`text-sm font-bold ${scoreColor(company.ai_lead_score)}`}>
                          {Math.round(company.ai_lead_score)}
                        </div>
                        <div className="text-xs text-gray-400">AI Score</div>
                      </div>
                    )}
                    {company.buying_intent_score && (
                      <div className="text-center">
                        <div className={`text-sm font-bold ${scoreColor(company.buying_intent_score)}`}>
                          {Math.round(company.buying_intent_score)}
                        </div>
                        <div className="text-xs text-gray-400">Intent</div>
                      </div>
                    )}
                    <div className="flex-1 flex items-center justify-end">
                      <span className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1 group-hover:underline">
                        View Details <ExternalLink size={10} />
                      </span>
                    </div>
                  </div>
                )}
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {data.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <ChevronLeft size={15} /> Prev
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-400 px-3">
                Page {page} of {data.total_pages}
              </span>
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= data.total_pages}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
