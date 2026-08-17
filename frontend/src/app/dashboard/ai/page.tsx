"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { aiApi } from "@/lib/api";
import { Bot, Mail, Zap, BarChart3, Copy, Check, Loader2, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { scoreBg } from "@/lib/utils";

const TABS = [
  { id: "cold_email", label: "Cold Email", icon: Mail },
  { id: "followup", label: "Follow-Up", icon: FileText },
  { id: "summary", label: "Company Summary", icon: Bot },
  { id: "score", label: "AI Score", icon: BarChart3 },
];

export default function AIToolsPage() {
  const [activeTab, setActiveTab] = useState("cold_email");
  const [result, setResult] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    company_id: "", sender_name: "", sender_company: "",
    value_proposition: "", contact_name: "",
    original_subject: "", days_since: "3",
  });

  const F = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const mutation = useMutation({
    mutationFn: async () => {
      const id = parseInt(form.company_id);
      if (!id) throw new Error("Company ID is required");
      if (activeTab === "cold_email") {
        return (await aiApi.coldEmail({ company_id: id, sender_name: form.sender_name, sender_company: form.sender_company, contact_name: form.contact_name, value_proposition: form.value_proposition })).data;
      } else if (activeTab === "followup") {
        return (await aiApi.followUpEmail({ company_id: id, original_email_subject: form.original_subject, days_since_original: parseInt(form.days_since), contact_name: form.contact_name, sender_name: form.sender_name })).data;
      } else if (activeTab === "summary") {
        return (await aiApi.companySummary({ company_id: id })).data;
      } else {
        return (await aiApi.score({ company_id: id })).data;
      }
    },
    onSuccess: (data) => { setResult(data); toast.success("Generated!"); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || e.message || "Failed"),
  });

  const copyAll = () => {
    navigator.clipboard.writeText(JSON.stringify(result, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">AI Tools</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          GPT-powered tools to supercharge your outreach
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => { setActiveTab(id); setResult(null); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === id ? "bg-purple-600 text-white" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Input Details</h2>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">Company ID *</label>
              <input value={form.company_id} onChange={(e) => F("company_id", e.target.value)}
                placeholder="Enter company ID from search results"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
              <p className="text-xs text-gray-400 mt-1">Find the ID in the company detail URL</p>
            </div>

            {activeTab === "cold_email" && (
              <>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Contact Name</label>
                  <input value={form.contact_name} onChange={(e) => F("contact_name", e.target.value)}
                    placeholder="CEO's name (optional)"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Your Name</label>
                  <input value={form.sender_name} onChange={(e) => F("sender_name", e.target.value)}
                    placeholder="John Smith"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Your Company</label>
                  <input value={form.sender_company} onChange={(e) => F("sender_company", e.target.value)}
                    placeholder="Acme Corp"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Value Proposition</label>
                  <textarea value={form.value_proposition} onChange={(e) => F("value_proposition", e.target.value)}
                    placeholder="What problem do you solve for them?"
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
                </div>
              </>
            )}

            {activeTab === "followup" && (
              <>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Original Email Subject</label>
                  <input value={form.original_subject} onChange={(e) => F("original_subject", e.target.value)}
                    placeholder="Re: Partnership opportunity"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Days Since Original</label>
                  <input type="number" value={form.days_since} onChange={(e) => F("days_since", e.target.value)}
                    min="1" max="30"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">Your Name</label>
                  <input value={form.sender_name} onChange={(e) => F("sender_name", e.target.value)}
                    placeholder="John Smith"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
              </>
            )}
          </div>

          <button onClick={() => mutation.mutate()} disabled={mutation.isPending || !form.company_id}
            className="w-full mt-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
            {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />}
            {mutation.isPending ? "Generating..." : "Generate with AI"}
          </button>
        </div>

        {/* Result */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 dark:text-white">AI Output</h2>
            {result && (
              <button onClick={copyAll} className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-500 hover:text-blue-600 transition-colors">
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? "Copied!" : "Copy"}
              </button>
            )}
          </div>

          {!result && !mutation.isPending && (
            <div className="flex flex-col items-center justify-center h-48 text-gray-300 dark:text-gray-600">
              <Bot size={48} className="mb-3" />
              <p className="text-sm">Fill in the form and generate</p>
            </div>
          )}

          {mutation.isPending && (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <Loader2 size={32} className="animate-spin text-purple-500" />
              <p className="text-sm text-gray-400">AI is thinking...</p>
            </div>
          )}

          {result && (
            <div className="space-y-3 text-sm animate-fade-in">
              {/* Cold Email / Follow-up */}
              {result.subject && (
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg">
                  <p className="font-semibold text-purple-700 dark:text-purple-400 mb-1">Subject:</p>
                  <p className="text-gray-800 dark:text-gray-200">{result.subject}</p>
                </div>
              )}
              {result.personalized_first_line && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <p className="font-semibold text-blue-700 dark:text-blue-400 mb-1">Personalized Opening:</p>
                  <p className="text-gray-700 dark:text-gray-300 italic">{result.personalized_first_line}</p>
                </div>
              )}
              {result.body && (
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <p className="font-semibold text-gray-700 dark:text-gray-300 mb-1">Email Body:</p>
                  <p className="text-gray-600 dark:text-gray-400 whitespace-pre-wrap leading-relaxed">{result.body}</p>
                </div>
              )}
              {/* Summary */}
              {result.summary && (
                <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg">
                  <p className="font-semibold text-green-700 dark:text-green-400 mb-1">Summary:</p>
                  <p className="text-gray-700 dark:text-gray-300">{result.summary}</p>
                </div>
              )}
              {result.key_insights?.length > 0 && (
                <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg">
                  <p className="font-semibold text-yellow-700 dark:text-yellow-400 mb-2">Key Insights:</p>
                  {result.key_insights.map((ins: string, i: number) => (
                    <p key={i} className="text-gray-600 dark:text-gray-400">• {ins}</p>
                  ))}
                </div>
              )}
              {/* Score */}
              {result.ai_lead_score !== undefined && (
                <div className="space-y-2">
                  <div className="flex gap-3">
                    <div className={`flex-1 p-3 rounded-lg text-center font-bold ${scoreBg(result.ai_lead_score)}`}>
                      <div className="text-2xl">{Math.round(result.ai_lead_score)}</div>
                      <div className="text-xs mt-0.5">Lead Score</div>
                    </div>
                    <div className={`flex-1 p-3 rounded-lg text-center font-bold ${scoreBg(result.buying_intent_score)}`}>
                      <div className="text-2xl">{Math.round(result.buying_intent_score)}</div>
                      <div className="text-xs mt-0.5">Intent Score</div>
                    </div>
                  </div>
                  {result.recommendation && (
                    <p className="text-gray-600 dark:text-gray-400 text-xs p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                      💡 {result.recommendation}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
