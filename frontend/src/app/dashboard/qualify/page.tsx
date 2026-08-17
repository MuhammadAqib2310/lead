"use client";

import { useState } from "react";
import { aiQualifyApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Brain, Target, Sparkles, TrendingUp } from "lucide-react";

export default function QualifyPage() {
  const [criteria, setCriteria] = useState("");
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("");
  const [employeeMin, setEmployeeMin] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const qualify = async () => {
    if (!criteria.trim()) return toast.error("Please describe your ideal lead criteria");
    setLoading(true);
    setResults([]);
    try {
      const { data } = await aiQualifyApi.qualify({
        criteria,
        industry: industry || undefined,
        country: country || undefined,
        employee_min: employeeMin ? parseInt(employeeMin) : undefined,
        limit: 20,
      });
      setResults(data.qualified_leads || []);
      if (data.qualified_leads?.length === 0) {
        toast("No leads matched your criteria. Try broader filters.", { icon: "🔍" });
      } else {
        toast.success(`AI qualified ${data.qualified_leads.length} leads!`);
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "AI qualification failed");
    } finally { setLoading(false); }
  };

  const scoreColor = (score: number) => {
    if (score >= 80) return "text-green-600 bg-green-100";
    if (score >= 60) return "text-blue-600 bg-blue-100";
    if (score >= 40) return "text-yellow-600 bg-yellow-100";
    return "text-red-600 bg-red-100";
  };

  const qualifiedLeads = results.filter(r => r.qualified);
  const notQualified = results.filter(r => !r.qualified);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Brain className="w-7 h-7 text-indigo-600" /> AI Lead Qualification
        </h1>
        <p className="text-gray-500 mt-1">Describe your ideal customer — AI will score and rank matching leads</p>
      </div>

      {/* Criteria Input */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900 rounded-lg flex items-center justify-center shrink-0">
            <Sparkles size={16} className="text-indigo-600" />
          </div>
          <div className="flex-1">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 block mb-1">
              Describe your ideal lead *
            </label>
            <textarea
              value={criteria}
              onChange={e => setCriteria(e.target.value)}
              placeholder='e.g. "I want SaaS companies in the USA with 50+ employees that use cloud infrastructure and are likely looking for marketing tools"'
              className="w-full h-24 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-sm resize-none focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Optional filters */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Industry (optional)</label>
            <input value={industry} onChange={e => setIndustry(e.target.value)}
              placeholder="e.g. SaaS, Tech"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Country (optional)</label>
            <input value={country} onChange={e => setCountry(e.target.value)}
              placeholder="e.g. United States"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Min Employees</label>
            <input type="number" value={employeeMin} onChange={e => setEmployeeMin(e.target.value)}
              placeholder="e.g. 50"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent" />
          </div>
        </div>

        <button onClick={qualify} disabled={loading || !criteria.trim()}
          className="w-full mt-4 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
          <Brain size={18} />
          {loading ? "AI is qualifying leads..." : "Qualify Leads with AI"}
        </button>

        {loading && (
          <div className="mt-3 flex items-center gap-2 text-sm text-indigo-600 justify-center">
            <div className="animate-spin w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full" />
            Analyzing leads against your criteria...
          </div>
        )}
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-green-600">{qualifiedLeads.length}</div>
              <div className="text-sm text-green-700 dark:text-green-400 mt-1">Qualified Leads</div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-gray-700 dark:text-gray-300">{results.length}</div>
              <div className="text-sm text-gray-500 mt-1">Total Analyzed</div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-blue-600">
                {results.length ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length) : 0}%
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-400 mt-1">Avg Score</div>
            </div>
          </div>

          {/* Lead list */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
            <div className="p-4 border-b border-gray-100 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">Ranked Results</h3>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {results.map((lead, i) => (
                <div key={lead.id} className={`p-4 flex items-start gap-4 ${!lead.qualified ? "opacity-60" : ""}`}>
                  <div className="w-7 h-7 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900 dark:text-white">{lead.name}</p>
                      {lead.qualified && (
                        <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-medium">
                          ✓ Qualified
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {[lead.industry, lead.country, lead.employee_count ? `${lead.employee_count} employees` : null].filter(Boolean).join(" · ")}
                    </p>
                    {lead.match_reason && (
                      <p className="text-xs text-gray-400 mt-1 flex items-start gap-1">
                        <Sparkles size={11} className="shrink-0 mt-0.5 text-indigo-400" />
                        {lead.match_reason}
                      </p>
                    )}
                  </div>
                  <div className={`text-sm font-bold px-3 py-1.5 rounded-full ${scoreColor(lead.score)}`}>
                    {lead.score}%
                  </div>
                  <div className="w-16">
                    <div className="flex items-center gap-1">
                      <TrendingUp size={12} className="text-gray-400" />
                      <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                        <div className={`h-1.5 rounded-full transition-all ${
                          lead.score >= 80 ? "bg-green-500" : lead.score >= 60 ? "bg-blue-500" : "bg-gray-400"
                        }`} style={{ width: `${lead.score}%` }} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
