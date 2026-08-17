"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus, Trash2, Globe, Mail, Star, ArrowRight, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";

const STAGES = [
  { id: "new",          label: "New Leads",      color: "bg-gray-100 dark:bg-gray-800",          dot: "bg-gray-400",   count_color: "bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400" },
  { id: "contacted",    label: "Contacted",      color: "bg-blue-50 dark:bg-blue-950/30",         dot: "bg-blue-500",   count_color: "bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300" },
  { id: "interested",   label: "Interested",     color: "bg-yellow-50 dark:bg-yellow-950/30",     dot: "bg-yellow-500", count_color: "bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300" },
  { id: "proposal",     label: "Proposal Sent",  color: "bg-purple-50 dark:bg-purple-950/30",     dot: "bg-purple-500", count_color: "bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300" },
  { id: "closed_won",   label: "Closed Won ✅",  color: "bg-green-50 dark:bg-green-950/30",       dot: "bg-green-500",  count_color: "bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300" },
  { id: "closed_lost",  label: "Closed Lost ❌", color: "bg-red-50 dark:bg-red-950/30",           dot: "bg-red-400",    count_color: "bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300" },
];

const NEXT_STAGE: Record<string, string> = {
  new: "contacted", contacted: "interested", interested: "proposal", proposal: "closed_won",
};

const api = (path: string, opts?: RequestInit) => {
  const token = localStorage.getItem("access_token");
  return fetch(`http://localhost:8000/api/v1${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...opts?.headers },
  }).then(r => r.json());
};

export default function PipelinePage() {
  const qc = useQueryClient();
  const [addingId, setAddingId] = useState<number | null>(null);

  const { data: board, isLoading } = useQuery({
    queryKey: ["pipeline"],
    queryFn: () => api("/pipeline/"),
  });

  const moveMutation = useMutation({
    mutationFn: ({ id, stage }: { id: number; stage: string }) =>
      api(`/pipeline/${id}`, { method: "PUT", body: JSON.stringify({ stage }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pipeline"] }); toast.success("Stage updated"); },
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => api(`/pipeline/${id}`, { method: "DELETE" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pipeline"] }); toast.success("Removed"); },
  });

  const addMutation = useMutation({
    mutationFn: ({ company_id, stage }: any) =>
      api("/pipeline/", { method: "POST", body: JSON.stringify({ company_id, stage }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pipeline"] }); toast.success("Added to pipeline"); setAddingId(null); },
  });

  if (isLoading) return (
    <div className="flex items-center justify-center py-20">
      <Loader2 size={32} className="animate-spin text-blue-600" />
    </div>
  );

  const totalLeads = board ? Object.values(board).reduce((a: number, v: any) => a + v.length, 0) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Lead Pipeline</h1>
          <p className="text-sm text-gray-500 mt-0.5">{totalLeads} leads in pipeline</p>
        </div>
        <Link href="/dashboard/search"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors">
          <Plus size={15} /> Add Leads from Search
        </Link>
      </div>

      {/* Quick add by company ID */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-4 flex gap-3">
        <input
          type="number"
          placeholder="Company ID (find in company detail page)"
          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          onChange={e => setAddingId(e.target.value ? parseInt(e.target.value) : null)}
        />
        <button
          onClick={() => addingId && addMutation.mutate({ company_id: addingId, stage: "new" })}
          disabled={!addingId || addMutation.isPending}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {addMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Add to Pipeline
        </button>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {STAGES.map(stage => {
          const cards: any[] = board?.[stage.id] || [];
          return (
            <div key={stage.id} className={`rounded-xl p-3 min-h-48 ${stage.color}`}>
              {/* Stage header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  <div className={`w-2 h-2 rounded-full ${stage.dot}`} />
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 leading-tight">
                    {stage.label}
                  </span>
                </div>
                <span className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${stage.count_color}`}>
                  {cards.length}
                </span>
              </div>

              {/* Cards */}
              <div className="space-y-2">
                {cards.map((lead: any) => (
                  <div key={lead.id}
                    className="bg-white dark:bg-gray-900 rounded-lg p-3 shadow-sm border border-gray-100 dark:border-gray-800 group">
                    <div className="flex items-start justify-between gap-1">
                      <Link href={`/dashboard/companies/${lead.company_id}`}
                        className="font-semibold text-xs text-gray-900 dark:text-white hover:text-blue-600 leading-tight line-clamp-2">
                        {lead.name}
                      </Link>
                      <button
                        onClick={() => removeMutation.mutate(lead.id)}
                        className="p-0.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all shrink-0"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>

                    {lead.industry && (
                      <p className="text-xs text-blue-500 mt-0.5">{lead.industry}</p>
                    )}
                    {lead.country && (
                      <p className="text-xs text-gray-400 mt-0.5">{lead.country}</p>
                    )}
                    {lead.ai_score > 0 && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <Star size={10} className="text-yellow-500" />
                        <span className="text-xs text-yellow-600 font-medium">{Math.round(lead.ai_score)}</span>
                      </div>
                    )}

                    {/* Move to next stage */}
                    {NEXT_STAGE[lead.stage] && (
                      <button
                        onClick={() => moveMutation.mutate({ id: lead.id, stage: NEXT_STAGE[lead.stage] })}
                        className="mt-2 w-full flex items-center justify-center gap-1 py-1 bg-blue-50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-600 rounded text-xs font-medium transition-colors"
                      >
                        Move <ArrowRight size={10} />
                      </button>
                    )}
                  </div>
                ))}

                {cards.length === 0 && (
                  <div className="text-center py-4 text-gray-300 dark:text-gray-600">
                    <Building2 size={20} className="mx-auto mb-1 opacity-40" />
                    <p className="text-xs">Empty</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
