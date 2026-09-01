"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Users, Search, Filter, Loader2, Mail, Phone,
  Linkedin, Building2, MapPin, ChevronLeft, ChevronRight,
  Star, X, Briefcase, Target, Sparkles, TrendingUp,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const API = (path: string, opts?: RequestInit) => {
  const token = localStorage.getItem("access_token");
  return fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  }).then(r => r.json());
};

const SENIORITY    = ["C-Suite", "VP", "Director", "Manager", "Senior", "Junior"];
const DEPARTMENTS  = ["Sales", "Marketing", "Engineering", "HR", "Finance", "Operations", "Product"];
const JOB_TITLES   = [
  "CEO", "CTO", "COO", "CFO", "CMO", "CRO",
  "VP of Sales", "VP of Marketing", "Head of Business Development",
  "Sales Manager", "Marketing Manager", "Engineering Manager",
  "Founder", "Co-Founder", "Director of Sales",
];

const QUICK_ROLES = ["CEO", "CTO", "VP of Sales", "Founder", "CMO", "CFO", "COO"] as const;

// Example search suggestion chips shown in empty state
const SUGGESTIONS = [
  { label: "CEO at fintech startups",       icon: TrendingUp,  jobTitle: "CEO",        industry: "Fintech" },
  { label: "VP of Sales in SaaS companies", icon: Target,      jobTitle: "VP of Sales", industry: "SaaS" },
  { label: "CTO at AI & ML companies",      icon: Sparkles,    jobTitle: "CTO",        industry: "AI & Machine Learning" },
];

// ─── Toggle Switch ─────────────────────────────────────────────────────────────
function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 group/toggle"
    >
      <span
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
          checked ? "bg-purple-600" : "bg-gray-200 dark:bg-gray-700"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200 ease-in-out",
            checked ? "translate-x-4" : "translate-x-0"
          )}
        />
      </span>
      <span className={cn(
        "text-sm font-medium transition-colors duration-150",
        checked
          ? "text-purple-600 dark:text-purple-400"
          : "text-gray-600 dark:text-gray-400 group-hover/toggle:text-gray-800 dark:group-hover/toggle:text-gray-200"
      )}>
        {label}
      </span>
    </button>
  );
}

// ─── Main page ─────────────────────────────────────────────────────────────────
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

  // Quick role chip click
  const quickSearch = (title: string) => {
    setJobTitle(title);
    setActiveQuery({ jobTitle: title, dmOnly: true, page: 1 });
  };

  // Suggestion chip click
  const runSuggestion = (s: typeof SUGGESTIONS[number]) => {
    setJobTitle(s.jobTitle);
    setIndustry(s.industry);
    setActiveQuery({ jobTitle: s.jobTitle, industry: s.industry, page: 1 });
  };

  const activeRoleSelected = QUICK_ROLES.find(
    t => activeQuery?.jobTitle === t && !activeQuery?.keyword
  );

  return (
    <div className="space-y-5">
      {/* ── Page header ────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Contact Search</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Find decision makers — CEOs, CTOs, VPs & more
          </p>
        </div>
      </div>

      {/* ── Quick role chips ────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-gray-400 dark:text-gray-500 shrink-0">Quick find:</span>
        {QUICK_ROLES.map(t => {
          const isSelected = activeQuery?.jobTitle === t;
          return (
            <button
              key={t}
              onClick={() => quickSearch(t)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150",
                "hover:shadow-sm active:scale-95",
                isSelected
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25"
                  : "bg-white dark:bg-white/[0.04] border-gray-200 dark:border-white/[0.1] text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600 dark:hover:border-blue-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10"
              )}
            >
              {t}
            </button>
          );
        })}

        {/* Decision Makers toggle — visually distinct from role chips */}
        <div className="ml-1 pl-3 border-l border-gray-200 dark:border-white/[0.08]">
          <ToggleSwitch
            checked={dmOnly}
            onChange={(v) => {
              setDmOnly(v);
              if (v) setActiveQuery((prev: any) => prev
                ? { ...prev, dmOnly: true }
                : { dmOnly: true, page: 1 }
              );
            }}
            label="Decision Makers Only"
          />
        </div>
      </div>

      {/* ── Search bar ──────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-200 dark:border-white/[0.07] p-4 shadow-sm">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && runSearch()}
              placeholder="Search by name, email, job title, company..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all duration-150",
              showFilters
                ? "bg-blue-50 dark:bg-blue-500/10 border-blue-300 dark:border-blue-500/40 text-blue-600 dark:text-blue-400"
                : "border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/[0.05] hover:border-gray-300"
            )}
          >
            <Filter size={15} />
            Filters
            {(jobTitle || seniority || department || country || industry) && (
              <span className="w-2 h-2 bg-blue-500 rounded-full" />
            )}
          </button>
          <button
            onClick={() => runSearch()}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-sm font-semibold transition-all duration-150 shadow-sm shadow-blue-500/20"
          >
            {isFetching ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Search
          </button>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-white/[0.06] grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">Job Title</label>
              <select value={jobTitle} onChange={e => setJobTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500">
                <option value="">All Titles</option>
                {JOB_TITLES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">Seniority</label>
              <select value={seniority} onChange={e => setSeniority(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500">
                <option value="">Any Level</option>
                {SENIORITY.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">Department</label>
              <select value={department} onChange={e => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500">
                <option value="">All Depts</option>
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">Country</label>
              <input value={country} onChange={e => setCountry(e.target.value)}
                placeholder="e.g. United States"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500" />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">Industry</label>
              <input value={industry} onChange={e => setIndustry(e.target.value)}
                placeholder="e.g. SaaS"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500" />
            </div>
            <div className="flex items-end pb-0.5">
              <ToggleSwitch checked={dmOnly} onChange={setDmOnly} label="Decision Makers Only" />
            </div>
            <div className="flex items-end">
              <button onClick={clearAll}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-500 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10">
                <X size={14} /> Clear All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Empty state ──────────────────────────────────────────────── */}
      {!activeQuery && !isLoading && (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          {/* Illustration */}
          <div className="relative mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-indigo-600/20 dark:from-blue-500/15 dark:to-indigo-600/15 rounded-2xl flex items-center justify-center border border-blue-200/50 dark:border-blue-500/20 shadow-lg shadow-blue-500/10">
              <Users size={36} className="text-blue-500 dark:text-blue-400" />
            </div>
            {/* Floating accent dots */}
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-500 rounded-full opacity-60 blur-[2px]" />
            <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-blue-400 rounded-full opacity-40 blur-[2px]" />
          </div>

          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-1.5">
            Find Decision Makers
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-6">
            Click a role above, type a keyword, or try one of these popular searches:
          </p>

          {/* Suggestion chips */}
          <div className="flex flex-wrap justify-center gap-2.5">
            {SUGGESTIONS.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.label}
                  onClick={() => runSuggestion(s)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-white/[0.05] border border-gray-200 dark:border-white/[0.1] text-sm text-gray-700 dark:text-gray-300 font-medium hover:border-blue-400 hover:text-blue-600 dark:hover:border-blue-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 hover:shadow-sm transition-all duration-150 group/chip"
                >
                  <Icon size={14} className="text-gray-400 group-hover/chip:text-blue-500 transition-colors" />
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Loading skeletons ─────────────────────────────────────────── */}
      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-28 skeleton rounded-2xl" />
          ))}
        </div>
      )}

      {/* ── Results ──────────────────────────────────────────────────── */}
      {data && (
        <>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              <span className="font-semibold text-gray-900 dark:text-white">{data.total?.toLocaleString()}</span> contacts found
              {activeQuery?.jobTitle && (
                <span> · <span className="text-blue-600 dark:text-blue-400 font-medium">{activeQuery.jobTitle}</span></span>
              )}
              {activeQuery?.dmOnly && (
                <span> · <span className="text-purple-600 dark:text-purple-400 font-medium">Decision Makers</span></span>
              )}
            </span>
          </div>

          {data.results?.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 bg-gray-100 dark:bg-white/[0.05] rounded-2xl flex items-center justify-center mb-3">
                <Users size={28} className="text-gray-400" />
              </div>
              <p className="font-medium text-gray-600 dark:text-gray-400">No contacts found</p>
              <p className="text-sm text-gray-400 mt-0.5">Try adjusting your filters</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.results?.map((contact: any) => (
              <div
                key={contact.id}
                className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-4 hover:border-blue-200 dark:hover:border-blue-500/20 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-150 group"
              >
                <div className="flex items-start gap-3">
                  {/* Avatar */}
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm shadow-purple-500/20">
                    {(contact.first_name?.[0] || "?")}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900 dark:text-white text-sm">
                        {contact.full_name}
                      </span>
                      {contact.is_decision_maker === 1 && (
                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full text-xs font-semibold ring-1 ring-amber-200 dark:ring-amber-500/20">
                          <Star size={9} fill="currentColor" /> DM
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Briefcase size={11} className="text-gray-400 shrink-0" />
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">{contact.job_title}</span>
                      {contact.seniority && (
                        <span className="text-xs text-gray-400">· {contact.seniority}</span>
                      )}
                    </div>

                    {contact.company && (
                      <div className="flex items-center gap-1 mt-1">
                        <Building2 size={11} className="text-gray-400 shrink-0" />
                        <Link
                          href={`/dashboard/companies/${contact.company.id}`}
                          className="text-xs text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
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

                  {/* Hover actions */}
                  <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                    {contact.email && (
                      <button onClick={() => copyEmail(contact.email)}
                        title="Copy email"
                        className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors">
                        <Mail size={14} />
                      </button>
                    )}
                    {contact.linkedin && (
                      <a href={contact.linkedin} target="_blank" rel="noreferrer"
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors">
                        <Linkedin size={14} />
                      </a>
                    )}
                    {contact.phone && (
                      <a href={`tel:${contact.phone}`}
                        className="p-1.5 text-gray-400 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-500/10 rounded-lg transition-colors">
                        <Phone size={14} />
                      </a>
                    )}
                  </div>
                </div>

                {/* Email row */}
                {contact.email && (
                  <div className="mt-2.5 pt-2.5 border-t border-gray-50 dark:border-white/[0.05] flex items-center justify-between gap-2">
                    <span className="text-xs text-gray-400 font-mono truncate">{contact.email}</span>
                    <button
                      onClick={() => copyEmail(contact.email)}
                      className="text-xs text-blue-500 hover:text-blue-600 dark:hover:text-blue-300 shrink-0 font-medium transition-colors"
                    >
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
                className="p-2 rounded-xl border border-gray-200 dark:border-white/[0.08] disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors">
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: Math.min(5, data.total_pages) }, (_, i) => {
                const p = Math.max(1, page - 2) + i;
                if (p > data.total_pages) return null;
                return (
                  <button key={p} onClick={() => runSearch(p)}
                    className={cn(
                      "w-8 h-8 rounded-xl text-sm font-medium transition-colors",
                      p === page
                        ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                        : "border border-gray-200 dark:border-white/[0.08] hover:bg-gray-50 dark:hover:bg-white/[0.05] text-gray-600 dark:text-gray-400"
                    )}>
                    {p}
                  </button>
                );
              })}
              <span className="text-xs text-gray-400">of {data.total_pages}</span>
              <button onClick={() => runSearch(page + 1)} disabled={page >= data.total_pages}
                className="p-2 rounded-xl border border-gray-200 dark:border-white/[0.08] disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
