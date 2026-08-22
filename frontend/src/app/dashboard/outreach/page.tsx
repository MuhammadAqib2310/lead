"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail, Send, CheckCircle, XCircle, Clock, Plus, Trash2, Loader2, BarChart3 } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";

const STATUS_CONFIG: any = {
  draft:   { label: "Draft",   color: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",   icon: Clock },
  sent:    { label: "Sent",    color: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",   icon: Send },
  replied: { label: "Replied", color: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400", icon: CheckCircle },
  bounced: { label: "Bounced", color: "bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400",       icon: XCircle },
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = (path: string, opts?: RequestInit) => {
  const token = localStorage.getItem("access_token");
  return fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  }).then(r => r.json());
};

export default function OutreachPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all");
  const [form, setForm] = useState({
    company_id: "", contact_name: "", contact_email: "",
    subject: "", body: "", email_type: "cold", follow_up_date: "", notes: "",
  });

  const F = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const { data: emails, isLoading } = useQuery({
    queryKey: ["outreach"],
    queryFn: () => api("/outreach/"),
  });

  const { data: stats } = useQuery({
    queryKey: ["outreach-stats"],
    queryFn: () => api("/outreach/stats"),
  });

  const createMutation = useMutation({
    mutationFn: () => api("/outreach/", { method: "POST", body: JSON.stringify({ ...form, company_id: parseInt(form.company_id) }) }),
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
    mutationFn: ({ id, status }: any) => api(`/outreach/${id}`, { method: "PUT", body: JSON.stringify({ status }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); toast.success("Updated"); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api(`/outreach/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); qc.invalidateQueries({ queryKey: ["outreach-stats"] }); },
  });

  const filtered = (emails || []).filter((e: any) =>
    filterStatus === "all" || e.status === filterStatus
  );

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Email Outreach</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track all your cold emails and follow-ups</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors">
          <Plus size={15} /> New Email
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            { label: "Total",   value: stats.total,   color: "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white" },
            { label: "Draft",   value: stats.draft,   color: "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400" },
            { label: "Sent",    value: stats.sent,    color: "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400" },
            { label: "Replied", value: stats.replied, color: "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400" },
            { label: "Bounced", value: stats.bounced, color: "bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400" },
          ].map(s => (
            <div key={s.label} className={`p-4 rounded-xl text-center ${s.color}`}>
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-xs mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* New Email Form */}
      {showForm && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">New Outreach Email</h2>
          <div className="grid grid-cols-2 gap-3 mb-3">
            {[
              { k: "company_id",    label: "Company ID *",    type: "number", placeholder: "e.g. 1" },
              { k: "contact_email", label: "Contact Email",   type: "email",  placeholder: "ceo@company.com" },
              { k: "contact_name",  label: "Contact Name",    type: "text",   placeholder: "John Smith" },
              { k: "email_type",    label: "Type",            type: "select", options: ["cold","followup","proposal"] },
            ].map(f => (
              <div key={f.k}>
                <label className="text-xs font-medium text-gray-500 mb-1 block">{f.label}</label>
                {f.type === "select" ? (
                  <select value={(form as any)[f.k]} onChange={e => F(f.k, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {f.options?.map(o => <option key={o}>{o}</option>)}
                  </select>
                ) : (
                  <input type={f.type} value={(form as any)[f.k]} onChange={e => F(f.k, e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                )}
              </div>
            ))}
          </div>
          <div className="mb-3">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Subject *</label>
            <input value={form.subject} onChange={e => F("subject", e.target.value)}
              placeholder="Quick question about your business"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="mb-3">
            <label className="text-xs font-medium text-gray-500 mb-1 block">Email Body *</label>
            <textarea value={form.body} onChange={e => F("body", e.target.value)}
              placeholder="Hi [Name], I noticed that..."
              rows={5}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Follow-up Date</label>
              <input type="date" value={form.follow_up_date} onChange={e => F("follow_up_date", e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Notes</label>
              <input value={form.notes} onChange={e => F("notes", e.target.value)}
                placeholder="Internal notes..."
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)}
              className="flex-1 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800">Cancel</button>
            <button onClick={() => createMutation.mutate()} disabled={!form.company_id || !form.subject || !form.body || createMutation.isPending}
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2">
              {createMutation.isPending && <Loader2 size={14} className="animate-spin" />}
              Save Email
            </button>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {["all", "draft", "sent", "replied", "bounced"].map(s => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${filterStatus === s ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
            {s} {s !== "all" && `(${(emails || []).filter((e: any) => e.status === s).length})`}
          </button>
        ))}
      </div>

      {/* Email list */}
      {isLoading && <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}</div>}

      {!isLoading && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <Mail size={48} className="mx-auto mb-3 opacity-20" />
          <p className="text-lg font-medium">No emails yet</p>
          <p className="text-sm">Click "New Email" to start tracking your outreach</p>
        </div>
      )}

      <div className="space-y-2">
        {filtered.map((e: any) => {
          const cfg = STATUS_CONFIG[e.status] || STATUS_CONFIG.draft;
          const Icon = cfg.icon;
          return (
            <div key={e.id} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-4 group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cfg.color}`}>
                      <Icon size={11} /> {cfg.label}
                    </span>
                    <span className="text-xs text-blue-600 dark:text-blue-400 font-medium capitalize">{e.email_type}</span>
                    <span className="text-xs text-gray-400">{e.company_name}</span>
                    {e.contact_name && <span className="text-xs text-gray-500">→ {e.contact_name}</span>}
                  </div>
                  <p className="font-medium text-sm text-gray-900 dark:text-white mt-1">{e.subject}</p>
                  {e.contact_email && <p className="text-xs text-gray-500 mt-0.5">{e.contact_email}</p>}
                  {e.follow_up_date && (
                    <p className="text-xs text-orange-500 mt-0.5 flex items-center gap-1">
                      <Clock size={11} /> Follow up: {formatDate(e.follow_up_date)}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">{formatDate(e.created_at)}</p>
                </div>

                {/* Actions */}
                <div className="flex gap-1 shrink-0">
                  {e.status === "draft" && (
                    <button onClick={() => sendMutation.mutate(e.id)}
                      className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-lg transition-colors" title="Mark Sent">
                      <Send size={14} />
                    </button>
                  )}
                  {e.status === "sent" && (
                    <button onClick={() => updateMutation.mutate({ id: e.id, status: "replied" })}
                      className="p-1.5 text-green-500 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg transition-colors" title="Mark Replied">
                      <CheckCircle size={14} />
                    </button>
                  )}
                  <button onClick={() => deleteMutation.mutate(e.id)}
                    className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 opacity-0 group-hover:opacity-100 rounded-lg transition-all">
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
