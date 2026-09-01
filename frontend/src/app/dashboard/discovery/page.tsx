"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Sparkles, Play, Settings2, Clock, TrendingUp,
  CheckCircle2, XCircle, Loader2, Building2, Globe,
  RefreshCw, ChevronDown, ChevronUp, Info, Zap,
  BarChart3, Plus, X,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = (path: string, opts?: RequestInit) => {
  const token = localStorage.getItem("access_token");
  return fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...opts?.headers,
    },
  }).then(r => r.json());
};

// ── Available options ─────────────────────────────────────────────────────────
const ALL_INDUSTRIES = [
  "SaaS", "Fintech", "Technology", "E-commerce", "Healthcare",
  "AI & Machine Learning", "Cybersecurity", "Cloud Services",
  "Marketing", "Education", "Logistics", "Real Estate",
  "Manufacturing", "Consulting", "Media", "Biotech",
];

const ALL_COUNTRIES = [
  "United States", "United Kingdom", "Canada", "Australia",
  "Germany", "France", "India", "Singapore", "Netherlands",
  "UAE", "Sweden", "Brazil", "South Africa", "Japan",
];

// ── Toggle chip ───────────────────────────────────────────────────────────────
function Chip({
  label, selected, onToggle, color = "blue",
}: {
  label: string; selected: boolean; onToggle: () => void; color?: "blue" | "purple" | "green";
}) {
  const colors = {
    blue:   selected ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/20"
                     : "bg-white dark:bg-white/[0.04] border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600",
    purple: selected ? "bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/20"
                     : "bg-white dark:bg-white/[0.04] border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:border-purple-400 hover:text-purple-600",
    green:  selected ? "bg-green-600 text-white border-green-600 shadow-sm shadow-green-500/20"
                     : "bg-white dark:bg-white/[0.04] border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:border-green-400 hover:text-green-600",
  };
  return (
    <button
      onClick={onToggle}
      className={cn(
        "px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all duration-150 active:scale-95",
        colors[color]
      )}
    >
      {label}
    </button>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color, sub }: any) {
  return (
    <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-4 flex items-center gap-3 shadow-sm">
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", color)}>
        <Icon size={18} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 dark:text-white leading-none">{value}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-green-500 font-medium mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function DiscoveryPage() {
  const qc = useQueryClient();
  const [showConfig, setShowConfig] = useState(false);
  const [showLogs,   setShowLogs]   = useState(false);
  const [isRunning,  setIsRunning]  = useState(false);

  // Editable config state
  const [selIndustries, setSelIndustries] = useState<string[]>([]);
  const [selCountries,  setSelCountries]  = useState<string[]>([]);
  const [limit,         setLimit]         = useState(8);
  const [enabled,       setEnabled]       = useState(true);
  const [configLoaded,  setConfigLoaded]  = useState(false);

  // ── Fetch status ─────────────────────────────────────────────────────────
  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ["discovery-status"],
    queryFn:  () => api("/discovery/status"),
    refetchInterval: 30000,
  });

  // ── Fetch logs ────────────────────────────────────────────────────────────
  const { data: logsData } = useQuery({
    queryKey: ["discovery-logs"],
    queryFn:  () => api("/discovery/logs?limit=10"),
    enabled:  showLogs,
  });

  // ── Fetch config (once) ───────────────────────────────────────────────────
  useQuery({
    queryKey: ["discovery-config"],
    queryFn:  async () => {
      const cfg = await api("/discovery/config");
      if (!configLoaded) {
        setSelIndustries(cfg.industries || []);
        setSelCountries(cfg.countries   || []);
        setLimit(cfg.limit_per_combo    || 8);
        setEnabled(cfg.enabled          ?? true);
        setConfigLoaded(true);
      }
      return cfg;
    },
  });

  // ── Save config mutation ──────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: () => api("/discovery/config", {
      method: "PUT",
      body:   JSON.stringify({
        enabled,
        schedule:        "02:00",
        industries:      selIndustries,
        countries:       selCountries,
        limit_per_combo: limit,
      }),
    }),
    onSuccess: () => {
      toast.success("Configuration saved!");
      qc.invalidateQueries({ queryKey: ["discovery-config"] });
      qc.invalidateQueries({ queryKey: ["discovery-status"] });
    },
    onError: () => toast.error("Failed to save configuration"),
  });

  // ── Manual run mutation ───────────────────────────────────────────────────
  const runMutation = useMutation({
    mutationFn: () => api("/discovery/run-now", {
      method: "POST",
      body:   JSON.stringify({
        industries:      selIndustries.length ? selIndustries : null,
        countries:       selCountries.length  ? selCountries  : null,
        limit_per_combo: Math.min(limit, 5),
      }),
    }),
    onSuccess: () => {
      toast.success("Discovery started! New leads will appear shortly.");
      setIsRunning(true);
      setTimeout(() => {
        setIsRunning(false);
        qc.invalidateQueries({ queryKey: ["discovery-status"] });
        qc.invalidateQueries({ queryKey: ["discovery-logs"] });
      }, 15000);
    },
    onError: () => toast.error("Failed to start discovery"),
  });

  const toggleIndustry = (i: string) =>
    setSelIndustries(p => p.includes(i) ? p.filter(x => x !== i) : [...p, i]);

  const toggleCountry = (c: string) =>
    setSelCountries(p => p.includes(c) ? p.filter(x => x !== c) : [...p, c]);

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              Auto Lead Discovery
            </h1>
            <span className={cn(
              "flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold",
              status?.enabled
                ? "bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400"
                : "bg-gray-100 dark:bg-white/[0.06] text-gray-500"
            )}>
              <span className={cn(
                "w-1.5 h-1.5 rounded-full",
                status?.enabled ? "bg-green-500 animate-pulse" : "bg-gray-400"
              )} />
              {status?.enabled ? "Active" : "Paused"}
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Automatically discovers and adds new leads every day at 2:00 AM UTC
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all",
              showConfig
                ? "bg-blue-50 dark:bg-blue-500/10 border-blue-300 dark:border-blue-500/30 text-blue-600"
                : "bg-white dark:bg-white/[0.04] border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-300 hover:border-gray-300"
            )}
          >
            <Settings2 size={15} />
            Configure
          </button>
          <button
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending || isRunning}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-sm font-bold transition-all shadow-sm shadow-blue-500/20 disabled:opacity-60"
          >
            {runMutation.isPending || isRunning
              ? <><Loader2 size={15} className="animate-spin" /> Running...</>
              : <><Play size={15} /> Run Now</>
            }
          </button>
        </div>
      </div>

      {/* ── Running banner ──────────────────────────────────────────── */}
      {isRunning && (
        <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 rounded-2xl animate-fade-in">
          <div className="w-9 h-9 bg-blue-100 dark:bg-blue-500/20 rounded-xl flex items-center justify-center shrink-0">
            <Sparkles size={18} className="text-blue-600 dark:text-blue-400 animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300">
              Discovery in progress...
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
              Searching the web for new leads. This takes 10–30 seconds.
            </p>
          </div>
          <div className="ml-auto flex gap-1">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      )}

      {/* ── Stats ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={Building2}  label="Total Leads"      value={status?.total_leads   ?? "—"} color="bg-blue-500"   />
        <StatCard icon={TrendingUp} label="Added Last 24h"   value={status?.leads_last_24h ?? 0}  color="bg-green-500"  sub={status?.leads_last_24h > 0 ? "New today" : undefined} />
        <StatCard icon={Zap}        label="Added Last 7d"    value={status?.leads_last_7d  ?? 0}  color="bg-purple-500" />
        <StatCard icon={RefreshCw}  label="Runs Completed"   value={status?.runs_completed ?? 0}  color="bg-indigo-500" />
      </div>

      {/* ── Last run info ────────────────────────────────────────────── */}
      {status?.last_run && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-4 flex items-center gap-4 flex-wrap shadow-sm">
          <div className="w-9 h-9 bg-green-50 dark:bg-green-500/10 rounded-xl flex items-center justify-center shrink-0">
            <Clock size={17} className="text-green-600 dark:text-green-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Last run</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {new Date(status.last_run).toLocaleString()} ·{" "}
              <span className="text-green-600 dark:text-green-400 font-semibold">
                +{status.last_run_added} leads added
              </span>
              {" "}({status.last_run_found} found)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Clock size={12} />
            Next: Daily at 02:00 UTC
          </div>
        </div>
      )}

      {/* ── How it works ────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-500/5 dark:to-indigo-500/5 border border-blue-100 dark:border-blue-500/10 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-2">How Auto Discovery Works</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { step: "1", title: "Web Search",     desc: "Searches Bing, Yellow Pages & GitHub for companies matching your industries + countries" },
                { step: "2", title: "AI Scoring",     desc: "Each discovered company gets an AI lead score & buying intent score automatically" },
                { step: "3", title: "Auto Add",       desc: "New companies are added to your database — duplicates are skipped automatically" },
              ].map(s => (
                <div key={s.step} className="flex items-start gap-2.5">
                  <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {s.step}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">{s.title}</p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Configuration panel ─────────────────────────────────────── */}
      {showConfig && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm space-y-6 animate-fade-in">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Settings2 size={16} className="text-gray-500" /> Discovery Settings
            </h2>
            <button onClick={() => setShowConfig(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors">
              <X size={15} />
            </button>
          </div>

          {/* Enable/disable */}
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-white/[0.03] rounded-xl border border-gray-100 dark:border-white/[0.05]">
            <div>
              <p className="text-sm font-semibold text-gray-800 dark:text-white">Auto Discovery</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Runs every day at 2:00 AM UTC automatically
              </p>
            </div>
            <button
              onClick={() => setEnabled(!enabled)}
              className={cn(
                "relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200",
                enabled ? "bg-blue-600" : "bg-gray-200 dark:bg-white/[0.10]"
              )}
            >
              <span className={cn(
                "inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform duration-200",
                enabled ? "translate-x-6" : "translate-x-1"
              )} />
            </button>
          </div>

          {/* Industries */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Target Industries
                <span className="ml-2 px-1.5 py-0.5 bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 rounded-full text-[10px]">
                  {selIndustries.length} selected
                </span>
              </label>
              <button
                onClick={() => setSelIndustries(selIndustries.length === ALL_INDUSTRIES.length ? [] : ALL_INDUSTRIES)}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                {selIndustries.length === ALL_INDUSTRIES.length ? "Deselect all" : "Select all"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_INDUSTRIES.map(i => (
                <Chip key={i} label={i} selected={selIndustries.includes(i)}
                  onToggle={() => toggleIndustry(i)} color="blue" />
              ))}
            </div>
          </div>

          {/* Countries */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                Target Countries
                <span className="ml-2 px-1.5 py-0.5 bg-purple-100 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 rounded-full text-[10px]">
                  {selCountries.length} selected
                </span>
              </label>
              <button
                onClick={() => setSelCountries(selCountries.length === ALL_COUNTRIES.length ? [] : ALL_COUNTRIES)}
                className="text-xs text-purple-600 dark:text-purple-400 hover:underline"
              >
                {selCountries.length === ALL_COUNTRIES.length ? "Deselect all" : "Select all"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_COUNTRIES.map(c => (
                <Chip key={c} label={c} selected={selCountries.includes(c)}
                  onToggle={() => toggleCountry(c)} color="purple" />
              ))}
            </div>
          </div>

          {/* Leads per combo */}
          <div>
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2 block">
              Leads per Industry/Country combo: <span className="text-gray-800 dark:text-white">{limit}</span>
            </label>
            <input
              type="range" min={2} max={20} step={2}
              value={limit}
              onChange={e => setLimit(parseInt(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>2 (faster)</span>
              <span>~{selIndustries.length * selCountries.length * limit} total leads/run</span>
              <span>20 (more)</span>
            </div>
          </div>

          {/* Save */}
          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm shadow-blue-500/20"
          >
            {saveMutation.isPending
              ? <><Loader2 size={15} className="animate-spin" /> Saving...</>
              : <><CheckCircle2 size={15} /> Save Configuration</>
            }
          </button>
        </div>
      )}

      {/* ── Run history logs ─────────────────────────────────────────── */}
      <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] shadow-sm overflow-hidden">
        <button
          onClick={() => setShowLogs(!showLogs)}
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-gray-500" />
            <span className="font-semibold text-gray-900 dark:text-white text-sm">Discovery History</span>
            {logsData?.total > 0 && (
              <span className="px-2 py-0.5 bg-gray-100 dark:bg-white/[0.07] rounded-full text-xs text-gray-500">
                {logsData.total} runs
              </span>
            )}
          </div>
          {showLogs ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
        </button>

        {showLogs && (
          <div className="border-t border-gray-100 dark:border-white/[0.06]">
            {(!logsData?.logs || logsData.logs.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Clock size={24} className="text-gray-300 dark:text-gray-600 mb-2" />
                <p className="text-sm text-gray-500">No runs yet</p>
                <p className="text-xs text-gray-400 mt-0.5">Click "Run Now" to start the first discovery</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-50 dark:divide-white/[0.04]">
                {logsData.logs.map((log: any, i: number) => (
                  <div key={i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                    {/* Status icon */}
                    <div className={cn(
                      "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                      log.errors > 0
                        ? "bg-orange-50 dark:bg-orange-500/10"
                        : "bg-green-50 dark:bg-green-500/10"
                    )}>
                      {log.errors > 0
                        ? <XCircle size={15} className="text-orange-500" />
                        : <CheckCircle2 size={15} className="text-green-500" />
                      }
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          +{log.added ?? 0} leads added
                        </span>
                        <span className="text-xs text-gray-400">
                          {log.total_found ?? 0} found · {log.skipped ?? 0} skipped
                        </span>
                        {log.errors > 0 && (
                          <span className="text-xs text-orange-500">{log.errors} errors</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {log.industries?.slice(0, 3).join(", ")}
                        {(log.industries?.length ?? 0) > 3 && ` +${log.industries.length - 3} more`}
                        {" · "}
                        {log.countries?.slice(0, 2).join(", ")}
                        {(log.countries?.length ?? 0) > 2 && ` +${log.countries.length - 2} more`}
                      </p>
                    </div>

                    {/* Time */}
                    <span className="text-xs text-gray-400 shrink-0">
                      {log.started_at
                        ? new Date(log.started_at).toLocaleString()
                        : "—"
                      }
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
