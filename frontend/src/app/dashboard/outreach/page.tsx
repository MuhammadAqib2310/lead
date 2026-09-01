"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Mail, Send, CheckCircle, XCircle, Clock, Plus,
  Trash2, Loader2, X, ArrowRight, Inbox,
  BarChart3, TrendingUp, MessageSquare, AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

// ── Status config ──────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, {
  label:   string;
  icon:    React.ElementType;
  pill:    string;
  dot:     string;
}> = {
  draft:   { label: "Draft",   icon: Clock,         pill: "bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-gray-400",        dot: "bg-gray-400"   },
  sent:    { label: "Sent",    icon: Send,           pill: "bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400",         dot: "bg-blue-500"   },
  replied: { label: "Replied", icon: CheckCircle,    pill: "bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400",    dot: "bg-green-500"  },
  bounced: { label: "Bounced", icon: XCircle,        pill: "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400",            dot: "bg-red-500"    },
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = (path: string, opts?: RequestInit) => {
  const token = localStorage.getItem("access_token");
  return fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  }).then(r => r.json());
};

// ── Stat card ──────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color, sub }: {
  label: string; value: number; icon: React.ElementType;
  color: string; sub?: string;
}) {
  return (
    <div className={cn(
      "bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-4",
      "flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow duration-200"
    )}>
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

// ── Input field ────────────────────────────────────────────────────────────────
const INPUT_CLS = "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors";

// ── Main page ──────────────────────────────────────────────────────────────────
export default function OutreachPage() {
  const qc = useQueryClient();
  const [showForm,      setShowForm]      = useState(false);
  const [filterStatus,  setFilterStatus]  = useState("all");
  const [form, setForm] = useState({
    company_id: "", contact_name: "", contact_email: "",
    subject: "", body: "", email_type: "cold",
    follow_up_date: "", notes: "",
  });

  const F = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const { data: emails, isLoading } = useQuery({
    queryKey: ["outreach"],
    queryFn:  () => api("/outreach/"),
  });

  const { data: stats } = useQuery({
    queryKey: ["outreach-stats"],
    queryFn:  () => api("/outreach/stats"),
  });

  const createMutation = useMutation({
    mutationFn: () => api("/outreach/", {
      method: "POST",
      body:   JSON.stringify({ ...form, company_id: parseInt(form.company_id) }),
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach"] });
      qc.invalidateQueries({ queryKey: ["outreach-stats"] });
      setShowForm(false);
      setForm({ company_id: "", contact_name: "", contact_email: "", subject: "", body: "", email_type: "cold", follow_up_date: "", notes: "" });
      toast.success("Email saved!");
    },
    onError: () => toast.error("Failed to save"),
  });

  const sendMutation = useMutation({
    mutationFn: (id: number) => api(`/outreach/${id}/send`, { method: "PUT" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); toast.success("Marked as sent"); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: any) =>
      api(`/outreach/${id}`, { method: "PUT", body: JSON.stringify({ status }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); toast.success("Updated"); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api(`/outreach/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["outreach"] });
      qc.invalidateQueries({ queryKey: ["outreach-stats"] });
    },
  });

  const filtered = (emails || []).filter(
    (e: any) => filterStatus === "all" || e.status === filterStatus
  );

  const statusCounts = ["draft", "sent", "replied", "bounced"].reduce((acc: any, s) => {
    acc[s] = (emails || []).filter((e: any) => e.status === s).length;
    return acc;
  }, {});

  // Reply rate
  const replyRate = stats?.sent > 0
    ? Math.round((stats.replied / stats.sent) * 100)
    : 0;

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
            Email Outreach
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Track all your cold emails and follow-ups
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-sm font-semibold transition-all shadow-sm shadow-blue-500/20"
        >
          <Plus size={15} /> New Email
        </button>
      </div>

      {/* ── Stats cards ────────────────────────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard label="Total"   value={stats.total}   icon={BarChart3}      color="bg-gray-500"   />
          <StatCard label="Draft"   value={stats.draft}   icon={Clock}          color="bg-gray-400"   />
          <StatCard label="Sent"    value={stats.sent}    icon={Send}           color="bg-blue-500"   />
          <StatCard
            label="Replied"
            value={stats.replied}
            icon={MessageSquare}
            color="bg-green-500"
            sub={replyRate > 0 ? `${replyRate}% rate` : undefined}
          />
          <StatCard label="Bounced" value={stats.bounced} icon={AlertCircle}    color="bg-red-500"    />
        </div>
      )}

      {/* ── New Email form ──────────────────────────────────────────── */}
      {showForm && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">

          {/* Form header */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-50 dark:bg-blue-500/10 rounded-xl flex items-center justify-center">
                <Mail size={15} className="text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="font-semibold text-gray-900 dark:text-white">New Outreach Email</h2>
            </div>
            <button
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            {/* Company ID */}
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
                Company ID *
              </label>
              <input
                type="number"
                value={form.company_id}
                onChange={e => F("company_id", e.target.value)}
                placeholder="e.g. 42"
                className={INPUT_CLS}
              />
            </div>

            {/* Email type */}
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
                Email Type
              </label>
              <select
                value={form.email_type}
                onChange={e => F("email_type", e.target.value)}
                className={INPUT_CLS}
              >
                <option value="cold">Cold Email</option>
                <option value="followup">Follow-up</option>
                <option value="proposal">Proposal</option>
              </select>
            </div>

            {/* Contact name */}
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
                Contact Name
              </label>
              <input
                value={form.contact_name}
                onChange={e => F("contact_name", e.target.value)}
                placeholder="John Smith"
                className={INPUT_CLS}
              />
            </div>

            {/* Contact email */}
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
                Contact Email
              </label>
              <input
                type="email"
                value={form.contact_email}
                onChange={e => F("contact_email", e.target.value)}
                placeholder="ceo@company.com"
                className={INPUT_CLS}
              />
            </div>
          </div>

          {/* Subject */}
          <div className="mb-4">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
              Subject *
            </label>
            <input
              value={form.subject}
              onChange={e => F("subject", e.target.value)}
              placeholder="Quick question about your business"
              className={INPUT_CLS}
            />
          </div>

          {/* Body */}
          <div className="mb-4">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
              Email Body *
            </label>
            <textarea
              value={form.body}
              onChange={e => F("body", e.target.value)}
              placeholder="Hi [Name], I noticed that..."
              rows={5}
              className={cn(INPUT_CLS, "resize-none")}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            {/* Follow-up date */}
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
                Follow-up Date
              </label>
              <input
                type="date"
                value={form.follow_up_date}
                onChange={e => F("follow_up_date", e.target.value)}
                className={INPUT_CLS}
              />
            </div>

            {/* Notes */}
            <div>
              <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
                Internal Notes
              </label>
              <input
                value={form.notes}
                onChange={e => F("notes", e.target.value)}
                placeholder="e.g. Met at SaaStr conference"
                className={INPUT_CLS}
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setShowForm(false)}
              className="flex-1 py-2.5 border border-gray-200 dark:border-white/[0.08] rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => createMutation.mutate()}
              disabled={!form.company_id || !form.subject || !form.body || createMutation.isPending}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors shadow-sm shadow-blue-500/20"
            >
              {createMutation.isPending
                ? <><Loader2 size={14} className="animate-spin" /> Saving...</>
                : <><Mail size={14} /> Save Email</>
              }
            </button>
          </div>
        </div>
      )}

      {/* ── Filter tabs ─────────────────────────────────────────────── */}
      <div className="flex gap-2 flex-wrap">
        {["all", "draft", "sent", "replied", "bounced"].map(s => {
          const cfg   = STATUS_CONFIG[s as keyof typeof STATUS_CONFIG];
          const count = s === "all" ? (emails || []).length : statusCounts[s] || 0;
          const isActive = filterStatus === s;

          return (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all duration-150",
                isActive
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                  : "bg-white dark:bg-white/[0.04] border border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-white/[0.15]"
              )}
            >
              {s !== "all" && cfg && (
                <span className={cn("w-1.5 h-1.5 rounded-full", isActive ? "bg-white" : cfg.dot)} />
              )}
              {s}
              <span className={cn(
                "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                isActive
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 dark:bg-white/[0.07] text-gray-500 dark:text-gray-400"
              )}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── Loading skeletons ────────────────────────────────────────── */}
      {isLoading && (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 skeleton rounded-2xl" />
          ))}
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────────── */}
      {!isLoading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="relative mb-5">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500/15 to-indigo-500/15 rounded-2xl flex items-center justify-center border border-blue-200/50 dark:border-blue-500/20">
              {filterStatus === "all"
                ? <Inbox     size={36} className="text-blue-400" />
                : <Mail      size={36} className="text-blue-400" />
              }
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-400 rounded-full opacity-60 blur-[2px]" />
            <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-indigo-400 rounded-full opacity-40 blur-[2px]" />
          </div>

          <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-1.5">
            {filterStatus === "all" ? "No emails yet" : `No ${filterStatus} emails`}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mb-5">
            {filterStatus === "all"
              ? "Start tracking your cold emails and follow-ups to close more deals"
              : `You don't have any ${filterStatus} emails right now`
            }
          </p>

          {filterStatus === "all" && (
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-blue-500/20"
            >
              <Plus size={15} /> Add First Email
            </button>
          )}
        </div>
      )}

      {/* ── Email list ───────────────────────────────────────────────── */}
      <div className="space-y-3">
        {filtered.map((e: any) => {
          const cfg  = STATUS_CONFIG[e.status] || STATUS_CONFIG.draft;
          const Icon = cfg.icon;

          return (
            <div
              key={e.id}
              className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-4 group hover:border-blue-200 dark:hover:border-blue-500/20 hover:shadow-md hover:shadow-blue-500/5 transition-all duration-150"
            >
              <div className="flex items-start gap-4">

                {/* Status icon */}
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                  e.status === "replied" ? "bg-green-50 dark:bg-green-500/10" :
                  e.status === "sent"    ? "bg-blue-50 dark:bg-blue-500/10" :
                  e.status === "bounced" ? "bg-red-50 dark:bg-red-500/10" :
                                           "bg-gray-100 dark:bg-white/[0.05]"
                )}>
                  <Icon size={16} className={
                    e.status === "replied" ? "text-green-500" :
                    e.status === "sent"    ? "text-blue-500"  :
                    e.status === "bounced" ? "text-red-500"   :
                                             "text-gray-400"
                  } />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {/* Status pill */}
                    <span className={cn(
                      "flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold",
                      cfg.pill
                    )}>
                      <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dot)} />
                      {cfg.label}
                    </span>

                    {/* Email type */}
                    <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium capitalize">
                      {e.email_type}
                    </span>

                    {/* Company */}
                    {e.company_name && (
                      <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                        {e.company_name}
                      </span>
                    )}
                  </div>

                  {/* Subject */}
                  <p className="font-semibold text-sm text-gray-900 dark:text-white mb-0.5">
                    {e.subject}
                  </p>

                  <div className="flex items-center gap-3 flex-wrap text-xs text-gray-400">
                    {e.contact_name && (
                      <span className="flex items-center gap-1">
                        → {e.contact_name}
                        {e.contact_email && ` <${e.contact_email}>`}
                      </span>
                    )}
                    {e.follow_up_date && (
                      <span className="flex items-center gap-1 text-orange-500 font-medium">
                        <Clock size={11} />
                        Follow up: {formatDate(e.follow_up_date)}
                      </span>
                    )}
                    <span>{formatDate(e.created_at)}</span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                  {e.status === "draft" && (
                    <button
                      onClick={() => sendMutation.mutate(e.id)}
                      title="Mark as sent"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20 rounded-xl transition-colors"
                    >
                      <Send size={12} /> Send
                    </button>
                  )}
                  {e.status === "sent" && (
                    <button
                      onClick={() => updateMutation.mutate({ id: e.id, status: "replied" })}
                      title="Mark as replied"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 hover:bg-green-100 dark:hover:bg-green-500/20 rounded-xl transition-colors"
                    >
                      <CheckCircle size={12} /> Replied
                    </button>
                  )}
                  {e.status !== "draft" && e.status !== "sent" && (
                    <button
                      onClick={() => updateMutation.mutate({ id: e.id, status: "draft" })}
                      title="Reset to draft"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/[0.05] hover:bg-gray-200 dark:hover:bg-white/[0.08] rounded-xl transition-colors"
                    >
                      <ArrowRight size={12} /> Reset
                    </button>
                  )}
                  <button
                    onClick={() => deleteMutation.mutate(e.id)}
                    title="Delete"
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
