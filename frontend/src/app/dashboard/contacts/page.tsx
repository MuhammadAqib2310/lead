"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Users, Search, Filter, Loader2, Mail, Phone,
  Linkedin, Building2, MapPin, ChevronLeft, ChevronRight,
  Star, X, Briefcase,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const API = (path: string, opts?: RequestInit) => {
  const token = localStorage.getItem("access_token");
  return fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  }).then(r => r.json());
};

const SENIORITY = ["C-Suite", "VP", "Director", "Manager", "Senior", "Junior"];
const DEPARTMENTS = ["Sales", "Marketing", "Engineering", "HR", "Finance", "Operations", "Product"];
const JOB_TITLES = [
  "CEO", "CTO", "COO", "CFO", "CMO", "CRO",
  "VP of Sales", "VP of Marketing", "Head of Business Development",
  "Sales Manager", "Marketing Manager", "Engineering Manager",
  "Founder", "Co-Founder", "Director of Sales",
];

export default function ContactSearchPage() {
  const [keyword,     setKeyword]     = useState("");
  const [jobTitle,    setJobTitle]    = useState("");
  const [seniority,   setSeniority]   = useState("");
  const [department,  setDepartment]  = useState("");
  const [country,     setCountry]     = useState("");
  const [industry,    setIndustry]    = useState("");
  const [dmOnly,      setDmOnly]      = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [page,        setPage]        = useState(1);
  const [activeQuery, setActiveQuery] = useState<any>(null);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["contacts-search", activeQuery],
    queryFn: async () => {
      if (!activeQuery) return null;
      const params = new URLSearchParams();
      params.set("page", activeQuery.page);
      params.set("page_size", "20");
      if (activeQuery.keyword)    params.set("keyword", activeQuery.keyword);
      if (activeQuery.jobTitle)   params.set("job_title", activeQuery.jobTitle);
      if (activeQuery.seniority)  params.set("seniority", activeQuery.seniority);
      if (activeQuery.department) params.set("department", activeQuery.department);
      if (activeQuery.country)    params.set("country", activeQuery.country);
      if (activeQuery.industry)   params.set("industry", activeQuery.industry);
      if (activeQuery.dmOnly)     params.set("decision_maker_only", "true");
      return API(`/contacts/search?${params.toString()}`);
    },
    enabled: !!activeQuery,
  });

  const runSearch = (pg = 1) => {
    setPage(pg);
    setActiveQuery({ keyword, jobTitle, seniority, department, country, industry, dmOnly, page: pg });
  };

  const clearAll = () => {
    setKeyword(""); setJobTitle(""); setSeniority(""); setDepartment("");
    setCountry(""); setIndustry(""); setDmOnly(false);
    setActiveQuery(null); setPage(1);
  };

  const copyEmail = (email: string) => {
    navigator.clipboard.writeText(email);
    toast.success("Email copied!");
  };

  const quickSearch = (title: string) => {
    setJobTitle(title);
    setActiveQuery({ jobTitle: title, dmOnly: true, page: 1 });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Contact Search</h1>
          <p className="text-sm text-gray-500 mt-0.5">Find decision makers — CEOs, CTOs, VPs & more</p>
        </div>
      </div>

      {/* Quick role buttons */}
      <div className="flex flex-wrap gap-2">
        <span className="text-xs text-gray-500 self-center">Quick find:</span>
        {["CEO", "CTO", "VP of Sales", "Founder", "CMO", "CFO", "COO"].map(t => (
          <button key={t} onClick={() => quickSearch(t)}
            className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border transition-colors
              ${activeQuery?.jobTitle === t
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600"}`}>
            {t}
          </button>
        ))}
        <button onClick={() => { setDmOnly(true); setActiveQuery({ dmOnly: true, page: 1 }); }}
          className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border transition-colors
            ${activeQuery?.dmOnly && !activeQuery?.jobTitle
              ? "bg-purple-600 text-white border-purple-600"
              : "bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-purple-600 hover:border-purple-400"}`}>
          <Star size={11} /> Decision Makers Only
        </button>
      </div>

      {/* Search bar */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && runSearch()}
              placeholder="Search by name, email, job title, company..."
              className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm transition-colors ${showFilters ? "bg-blue-50 border-blue-300 text-blue-600" : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
            <Filter size={15} /> Filters
            {(jobTitle || seniority || department || country || industry) && (
              <span className="w-2 h-2 bg-blue-500 rounded-full" />
            )}
          </button>
          <button onClick={() => runSearch()}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
            {isFetching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Search
          </button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Job Title</label>
              <select value={jobTitle} onChange={e => setJobTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Titles</option>
                {JOB_TITLES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Seniority</label>
              <select value={seniority} onChange={e => setSeniority(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Any Level</option>
                {SENIORITY.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Department</label>
              <select value={department} onChange={e => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Depts</option>
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Country</label>
              <input value={country} onChange={e => setCountry(e.target.value)}
                placeholder="e.g. United States"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Industry</label>
              <input value={industry} onChange={e => setIndustry(e.target.value)}
                placeholder="e.g. SaaS"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex items-end gap-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={dmOnly} onChange={e => setDmOnly(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Decision Makers Only</span>
              </label>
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

      {/* Empty state */}
      {!activeQuery && (
        <div className="text-center py-16 text-gray-400">
          <Users size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">Find Decision Makers</p>
          <p className="text-sm">Click a role above or search by name/title</p>
        </div>
      )}

      {isLoading && (
        <div className="space-y-2">
          {[...Array(8)].map((_, i) => <div key={i} className="h-20 bg-gray-100 dark:bg-gray-800 animate-pulse rounded-xl" />)}
        </div>
      )}

      {/* Results */}
      {data && (
        <>
          <div className="text-sm text-gray-500">
            <span className="font-semibold text-gray-900 dark:text-white">{data.total?.toLocaleString()}</span> contacts found
            {activeQuery?.jobTitle && <span> · <span className="text-blue-600">{activeQuery.jobTitle}</span></span>}
            {activeQuery?.dmOnly && <span> · <span className="text-purple-600">Decision Makers</span></span>}
          </div>

          {data.results?.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Users size={40} className="mx-auto mb-2 opacity-20" />
              <p>No contacts found. Try different filters.</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.results?.map((contact: any) => (
              <div key={contact.id}
                className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-4 hover:shadow-md transition-shadow group">
                <div className="flex items-start gap-3">
                  {/* Avatar */}
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {(contact.first_name?.[0] || "?")}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">
                        {contact.full_name}
                      </span>
                      {contact.is_decision_maker === 1 && (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-yellow-50 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-400 rounded-full text-xs font-medium">
                          <Star size={10} /> DM
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 mt-0.5">
                      <Briefcase size={11} className="text-gray-400 shrink-0" />
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">{contact.job_title}</span>
                      {contact.seniority && (
                        <span className="text-xs text-gray-400">· {contact.seniority}</span>
                      )}
                    </div>

                    {contact.company && (
                      <div className="flex items-center gap-1 mt-1">
                        <Building2 size={11} className="text-gray-400 shrink-0" />
                        <Link href={`/dashboard/companies/${contact.company.id}`}
                          className="text-xs text-gray-600 dark:text-gray-400 hover:text-blue-600 transition-colors">
                          {contact.company.name}
                        </Link>
                        {contact.company.industry && (
                          <span className="text-xs text-gray-400">· {contact.company.industry}</span>
                        )}
                      </div>
                    )}

                    {contact.company?.country && (
                      <div className="flex items-center gap-1 mt-0.5">
                        <MapPin size={11} className="text-gray-400" />
                        <span className="text-xs text-gray-400">
                          {contact.company.city}{contact.company.city ? ", " : ""}{contact.company.country}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {contact.email && (
                      <button onClick={() => copyEmail(contact.email)}
                        title="Copy email"
                        className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors">
                        <Mail size={14} />
                      </button>
                    )}
                    {contact.linkedin && (
                      <a href={contact.linkedin} target="_blank" rel="noreferrer"
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors">
                        <Linkedin size={14} />
                      </a>
                    )}
                    {contact.phone && (
                      <a href={`tel:${contact.phone}`}
                        className="p-1.5 text-gray-400 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg transition-colors">
                        <Phone size={14} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Email shown always if exists */}
                {contact.email && (
                  <div className="mt-2 pt-2 border-t border-gray-50 dark:border-gray-800 flex items-center justify-between">
                    <span className="text-xs text-gray-400 font-mono truncate">{contact.email}</span>
                    <button onClick={() => copyEmail(contact.email)}
                      className="text-xs text-blue-500 hover:text-blue-600 shrink-0 ml-2">
                      Copy
                    </button>
                  </div>
                )}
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
