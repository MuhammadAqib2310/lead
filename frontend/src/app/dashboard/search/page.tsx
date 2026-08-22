"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { leadsApi, favoritesApi } from "@/lib/api";
import { formatNumber, scoreColor } from "@/lib/utils";
import {
  Search, Filter, Download, Heart, Globe, Mail,
  Phone, MapPin, Users, TrendingUp, ChevronLeft,
  ChevronRight, Loader2, X, Building2, ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

// ── Static data ────────────────────────────────────────────
const COUNTRIES = [
  "United States","United Kingdom","Canada","Australia","Germany",
  "France","India","Singapore","Netherlands","Pakistan",
  "UAE","Saudi Arabia","Brazil","South Africa","Sweden",
  "Spain","Italy","Japan","China","South Korea",
];

const INDUSTRIES = [
  "Technology","Healthcare","Finance","Retail","Manufacturing",
  "SaaS","Fintech","Biotech","Logistics","Media",
  "Education","Marketing","Consulting","Real Estate","E-commerce",
  "Telecommunications","Energy","Food & Beverage","Automotive","Insurance",
  "Legal","HR & Recruiting","Cybersecurity","AI & Machine Learning","Cloud Services",
];

const EMPLOYEE_RANGES = ["1-10","11-50","51-200","201-500","501-1000","1000+"];
const REVENUE_RANGES  = ["<$1M","$1M-$10M","$10M-$50M","$50M-$100M","$100M+"];

// ── Country autocomplete component ─────────────────────────
function CountryInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen]       = useState(false);
  const [query, setQuery]     = useState(value);
  const ref                   = useRef<HTMLDivElement>(null);

  const filtered = query.length > 0
    ? COUNTRIES.filter((c) => c.toLowerCase().includes(query.toLowerCase()))
    : COUNTRIES;

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <label className="text-xs font-medium text-gray-500 mb-1 block">Country</label>
      <div className="relative">
        <MapPin size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={query}
          onChange={(e) => { setQuery(e.target.value); onChange(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Search country..."
          className="w-full pl-8 pr-8 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {query ? (
          <button onClick={() => { setQuery(""); onChange(""); setOpen(false); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <X size={13} />
          </button>
        ) : (
          <ChevronDown size={13} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400" />
        )}
      </div>

      {open && filtered.length > 0 && (
        <div className="absolute z-50 top-full mt-1 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl max-h-52 overflow-y-auto">
          {filtered.map((country) => (
            <button key={country} type="button"
              onClick={() => { setQuery(country); onChange(country); setOpen(false); }}
              className={`w-full text-left px-3 py-2 text-sm hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors flex items-center gap-2
                ${value === country ? "bg-blue-50 dark:bg-blue-950/30 text-blue-600 font-medium" : "text-gray-700 dark:text-gray-300"}`}>
              <span className="text-base">{countryFlag(country)}</span>
              {country}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function countryFlag(country: string): string {
  const flags: Record<string, string> = {
    "United States": "🇺🇸", "United Kingdom": "🇬🇧", "Canada": "🇨🇦",
    "Australia": "🇦🇺", "Germany": "🇩🇪", "France": "🇫🇷",
    "India": "🇮🇳", "Singapore": "🇸🇬", "Netherlands": "🇳🇱",
    "Pakistan": "🇵🇰", "UAE": "🇦🇪", "Saudi Arabia": "🇸🇦",
    "Brazil": "🇧🇷", "South Africa": "🇿🇦", "Sweden": "🇸🇪",
    "Spain": "🇪🇸", "Italy": "🇮🇹", "Japan": "🇯🇵",
    "China": "🇨🇳", "South Korea": "🇰🇷",
  };
  return flags[country] || "🌍";
}

// ── Main page ──────────────────────────────────────────────
export default function SearchPage() {
  const [keyword,      setKeyword]      = useState("");
  const [industry,     setIndustry]     = useState("");
  const [country,      setCountry]      = useState("");
  const [state,        setState]        = useState("");
  const [city,         setCity]         = useState("");
  const [zipCode,      setZipCode]      = useState("");
  const [employeeRange,setEmployeeRange]= useState("");
  const [revenueRange, setRevenueRange] = useState("");
  const [sortBy,       setSortBy]       = useState("name");
  const [showFilters,  setShowFilters]  = useState(false);
  const [page,         setPage]         = useState(1);
  const [activeQuery,  setActiveQuery]  = useState<any>(null);
  const [selectedIds,  setSelectedIds]  = useState<number[]>([]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["leads-search", activeQuery],
    queryFn: async () => {
      if (!activeQuery) return null;
      const params: any = { page: activeQuery.page, page_size: 20, sort_by: activeQuery.sortBy || "name" };
      if (activeQuery.keyword)       params.keyword       = activeQuery.keyword;
      if (activeQuery.industry)      params.industry      = activeQuery.industry;
      if (activeQuery.country)       params.country       = activeQuery.country;
      if (activeQuery.state)         params.state         = activeQuery.state;
      if (activeQuery.city)          params.city          = activeQuery.city;
      if (activeQuery.zipCode)       params.zip_code      = activeQuery.zipCode;
      if (activeQuery.employeeRange) params.employee_range= activeQuery.employeeRange;
      if (activeQuery.revenueRange)  params.revenue_range = activeQuery.revenueRange;
      const res = await leadsApi.search(params);
      return res.data;
    },
    enabled: !!activeQuery,
  });

  const runSearch = (pg = 1) => {
    setPage(pg);
    setActiveQuery({ keyword, industry, country, state, city, zipCode, employeeRange, revenueRange, sortBy, page: pg });
  };

  const clearAll = () => {
    setKeyword(""); setIndustry(""); setCountry(""); setState("");
    setCity(""); setZipCode(""); setEmployeeRange(""); setRevenueRange("");
    setSortBy("name"); setActiveQuery(null); setPage(1);
  };

  const toggleSelect = (id: number) =>
    setSelectedIds((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  const handleFav = async (id: number, e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    try { await favoritesApi.add(id); toast.success("Added to favorites"); }
    catch { toast.error("Already in favorites"); }
  };

  // Quick-country search
  const searchByCountry = (c: string) => {
    setCountry(c); setKeyword("");
    setActiveQuery({ country: c, page: 1, sortBy: "name" });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Lead Search</h1>
        {selectedIds.length > 0 && (
          <div className="flex gap-2 items-center">
            <span className="text-sm text-gray-500">{selectedIds.length} selected</span>
            <button onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 text-xs border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Quick country buttons */}
      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-gray-500 self-center">Quick search:</span>
        {COUNTRIES.map((c) => (
          <button key={c} onClick={() => searchByCountry(c)}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border transition-colors
              ${activeQuery?.country === c && !activeQuery?.keyword
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600"}`}>
            {countryFlag(c)} {c}
          </button>
        ))}
      </div>

      {/* Search bar */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runSearch()}
              placeholder="Search by company name, industry, email..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm transition-colors ${showFilters ? "bg-blue-50 border-blue-300 text-blue-600 dark:bg-blue-950/30" : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
            <Filter size={15} /> Filters
            {(industry || country || state || city || employeeRange || revenueRange) && (
              <span className="w-2 h-2 bg-blue-500 rounded-full" />
            )}
          </button>
          <button onClick={() => runSearch()}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            {isFetching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Search
          </button>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 md:grid-cols-4 gap-3">
            {/* Country with autocomplete */}
            <CountryInput value={country} onChange={setCountry} />

            {/* Industry */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Industry</label>
              <select value={industry} onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Industries</option>
                {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
              </select>
            </div>

            {/* State */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">State / Province</label>
              <input value={state} onChange={(e) => setState(e.target.value)}
                placeholder="e.g. California"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            {/* City */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">City</label>
              <input value={city} onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. New York"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            {/* ZIP */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">ZIP Code</label>
              <input value={zipCode} onChange={(e) => setZipCode(e.target.value)}
                placeholder="e.g. 10001"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            {/* Employee Range */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Employee Range</label>
              <select value={employeeRange} onChange={(e) => setEmployeeRange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Any Size</option>
                {EMPLOYEE_RANGES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>

            {/* Revenue Range */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Revenue Range</label>
              <select value={revenueRange} onChange={(e) => setRevenueRange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Any Revenue</option>
                {REVENUE_RANGES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </div>

            {/* Sort */}
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Sort By</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="name">Name</option>
                <option value="ai_lead_score">AI Score</option>
                <option value="employee_count">Employees</option>
              </select>
            </div>

            <div className="flex items-end">
              <button onClick={clearAll}
                className="flex items-center gap-1 px-3 py-2 text-sm text-gray-500 hover:text-red-500 transition-colors">
                <X size={14} /> Clear All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* No search yet */}
      {!activeQuery && !isLoading && (
        <div className="text-center py-16 text-gray-400">
          <Search size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">Start searching</p>
          <p className="text-sm">Click a country above or type a keyword and press Search</p>
        </div>
      )}

      {isLoading && (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}
        </div>
      )}

      {/* Results */}
      {data && (
        <>
          <div className="flex items-center justify-between text-sm text-gray-500 flex-wrap gap-2">
            <span>
              <span className="font-semibold text-gray-900 dark:text-white">{formatNumber(data.total)}</span> results
              {activeQuery?.country && <span> in <span className="text-blue-600 font-medium">{countryFlag(activeQuery.country)} {activeQuery.country}</span></span>}
              {activeQuery?.industry && <span> · {activeQuery.industry}</span>}
            </span>
            <a href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1"}/export?format=csv&country=${activeQuery?.country || ""}&keyword=${activeQuery?.keyword || ""}&limit=500`}
              target="_blank" rel="noreferrer"
              className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-xs">
              <Download size={13} /> Export CSV
            </a>
          </div>

          {data.results.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Building2 size={40} className="mx-auto mb-2 opacity-20" />
              <p>No results found. Try different filters.</p>
            </div>
          )}

          <div className="space-y-2">
            {data.results.map((company: any) => (
              <div key={company.id}
                className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-4 flex items-center gap-4 hover:shadow-md transition-shadow group">
                {/* Checkbox */}
                <input type="checkbox"
                  checked={selectedIds.includes(company.id)}
                  onChange={() => toggleSelect(company.id)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 shrink-0" />

                {/* Avatar */}
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {company.name[0]}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/dashboard/companies/${company.id}`}
                      className="font-semibold text-gray-900 dark:text-white hover:text-blue-600 transition-colors text-sm">
                      {company.name}
                    </Link>
                    {company.industry && (
                      <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 rounded-full text-xs">
                        {company.industry}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400 flex-wrap">
                    {(company.city || company.country) && (
                      <span className="flex items-center gap-1">
                        <MapPin size={11} />
                        {countryFlag(company.country)} {company.city}{company.country ? `, ${company.country}` : ""}
                      </span>
                    )}
                    {company.employee_range && (
                      <span className="flex items-center gap-1"><Users size={11} />{company.employee_range}</span>
                    )}
                    {company.revenue_range && (
                      <span className="flex items-center gap-1"><TrendingUp size={11} />{company.revenue_range}</span>
                    )}
                    {company.email && (
                      <span className="flex items-center gap-1"><Mail size={11} />{company.email}</span>
                    )}
                    {company.website && (
                      <a href={company.website} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1 hover:text-blue-600">
                        <Globe size={11} />{company.website.replace(/https?:\/\//, "")}
                      </a>
                    )}
                  </div>
                </div>

                {/* AI Scores */}
                {(company.ai_lead_score || company.buying_intent_score) && (
                  <div className="flex gap-3 shrink-0 text-center">
                    <div>
                      <div className={`text-sm font-bold ${scoreColor(company.ai_lead_score)}`}>
                        {Math.round(company.ai_lead_score || 0)}
                      </div>
                      <div className="text-xs text-gray-400">Score</div>
                    </div>
                    <div>
                      <div className={`text-sm font-bold ${scoreColor(company.buying_intent_score)}`}>
                        {Math.round(company.buying_intent_score || 0)}
                      </div>
                      <div className="text-xs text-gray-400">Intent</div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button onClick={(e) => handleFav(company.id, e)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors">
                    <Heart size={15} />
                  </button>
                  <Link href={`/dashboard/companies/${company.id}`}
                    className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors">
                    <Building2 size={15} />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {data.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button onClick={() => runSearch(page - 1)} disabled={page <= 1}
                className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800">
                <ChevronLeft size={16} />
              </button>
              {/* Page numbers */}
              {Array.from({ length: Math.min(5, data.total_pages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > data.total_pages) return null;
                return (
                  <button key={p} onClick={() => runSearch(p)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors
                      ${p === page ? "bg-blue-600 text-white" : "border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"}`}>
                    {p}
                  </button>
                );
              })}
              <span className="text-xs text-gray-400">of {data.total_pages}</span>
              <button onClick={() => runSearch(page + 1)} disabled={page >= data.total_pages}
                className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-gray-800">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
