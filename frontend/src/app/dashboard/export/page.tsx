"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { exportApi } from "@/lib/api";
import { Download, FileText, FileSpreadsheet, FileJson, Clock, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";

const FORMATS = [
  { id: "csv", label: "CSV", icon: FileText, color: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400", desc: "Spreadsheet compatible" },
  { id: "excel", label: "Excel", icon: FileSpreadsheet, color: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400", desc: "Microsoft Excel (.xlsx)" },
  { id: "json", label: "JSON", icon: FileJson, color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400", desc: "Developer friendly" },
  { id: "pdf", label: "PDF", icon: FileText, color: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400", desc: "Print ready report" },
];

export default function ExportPage() {
  const [form, setForm] = useState({ format: "csv", keyword: "", industry: "", country: "", limit: "100" });
  const [isExporting, setIsExporting] = useState(false);

  const { data: history } = useQuery({
    queryKey: ["export-history"],
    queryFn: async () => (await exportApi.history()).data,
  });

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const params: any = { format: form.format, limit: form.limit };
      if (form.keyword) params.keyword = form.keyword;
      if (form.industry) params.industry = form.industry;
      if (form.country) params.country = form.country;

      const res = await exportApi.export(params);
      const mimes: any = { csv: "text/csv", excel: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", json: "application/json", pdf: "application/pdf" };
      const exts: any = { csv: "csv", excel: "xlsx", json: "json", pdf: "pdf" };

      const url = URL.createObjectURL(new Blob([res.data], { type: mimes[form.format] }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `leads_${Date.now()}.${exts[form.format]}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded!");
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Export failed. Check your plan limits.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Export Leads</h1>

      {/* Format Select */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Export Format</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {FORMATS.map((f) => {
            const Icon = f.icon;
            return (
              <button key={f.id} onClick={() => setForm((p) => ({ ...p, format: f.id }))}
                className={`p-4 rounded-xl border-2 text-left transition-all ${form.format === f.id ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30" : "border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700"}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${f.color}`}>
                  <Icon size={16} />
                </div>
                <p className="font-semibold text-sm text-gray-900 dark:text-white">{f.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{f.desc}</p>
              </button>
            );
          })}
        </div>

        <h2 className="font-semibold text-gray-900 dark:text-white mb-3">Filters</h2>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Keyword</label>
            <input value={form.keyword} onChange={(e) => setForm((p) => ({ ...p, keyword: e.target.value }))}
              placeholder="Company name..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Industry</label>
            <input value={form.industry} onChange={(e) => setForm((p) => ({ ...p, industry: e.target.value }))}
              placeholder="Technology..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Country</label>
            <input value={form.country} onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
              placeholder="United States..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 mb-1 block">Max Records</label>
            <select value={form.limit} onChange={(e) => setForm((p) => ({ ...p, limit: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="100">100 records</option>
              <option value="500">500 records</option>
              <option value="1000">1,000 records</option>
              <option value="5000">5,000 records</option>
            </select>
          </div>
        </div>

        <button onClick={handleExport} disabled={isExporting}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
          {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          {isExporting ? "Exporting..." : `Export as ${form.format.toUpperCase()}`}
        </button>
      </div>

      {/* Export History */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Clock size={16} /> Export History
        </h2>
        {(!history || history.length === 0) && (
          <p className="text-sm text-gray-400 text-center py-4">No exports yet</p>
        )}
        <div className="space-y-2">
          {history?.map((e: any) => (
            <div key={e.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-600 text-xs rounded font-mono uppercase">{e.file_format}</span>
                <span className="text-sm text-gray-700 dark:text-gray-300">{e.record_count} records</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2 py-0.5 rounded-full ${e.status === "done" ? "bg-green-100 text-green-600" : "bg-yellow-100 text-yellow-600"}`}>
                  {e.status}
                </span>
                <span className="text-xs text-gray-400">{formatDate(e.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
