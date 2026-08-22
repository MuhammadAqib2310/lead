"use client";

import { useState, useRef } from "react";
import { Upload, Download, CheckCircle, XCircle, FileText, Loader2, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

export default function ImportPage() {
  const [file,     setFile]     = useState<File | null>(null);
  const [loading,  setLoading]  = useState(false);
  const [result,   setResult]   = useState<any>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    if (!f.name.endsWith(".csv")) {
      toast.error("Only CSV files allowed");
      return;
    }
    setFile(f);
    setResult(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  const handleImport = async () => {
    if (!file) { toast.error("Please select a CSV file"); return; }
    setLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      const form  = new FormData();
      form.append("file", file);
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${API_BASE}/import/csv`, {
        method:  "POST",
        headers: { Authorization: `Bearer ${token}` },
        body:    form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Import failed");
      setResult(data);
      toast.success(`Imported ${data.added} companies!`);
    } catch (err: any) {
      toast.error(err.message || "Import failed");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
    window.open(`${API_BASE}/import/csv/template`, "_blank");
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import Leads</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Upload a CSV file to bulk import companies into your database
        </p>
      </div>

      {/* Template download */}
      <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-4 flex items-center justify-between gap-4">
        <div>
          <p className="font-medium text-blue-800 dark:text-blue-300 text-sm">Download CSV Template</p>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
            Use our template to format your data correctly
          </p>
        </div>
        <button onClick={downloadTemplate}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors shrink-0">
          <Download size={15} /> Download Template
        </button>
      </div>

      {/* CSV Columns info */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Supported CSV Columns</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            "name", "email", "phone", "website",
            "industry", "country", "city", "state",
            "employee_range", "revenue_range", "description", "linkedin",
            "twitter", "address", "contact name", "contact email",
            "job title", "founded year", "zip code", "facebook",
          ].map(col => (
            <span key={col}
              className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-lg text-xs font-mono">
              {col}
            </span>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          * Only <span className="font-semibold text-gray-600 dark:text-gray-300">name</span> column is required. All others are optional.
        </p>
      </div>

      {/* Upload area */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
          dragging
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
            : file
            ? "border-green-400 bg-green-50 dark:bg-green-950/20"
            : "border-gray-200 dark:border-gray-700 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/10"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />

        {file ? (
          <div className="space-y-2">
            <FileText size={40} className="mx-auto text-green-500" />
            <p className="font-semibold text-gray-900 dark:text-white">{file.name}</p>
            <p className="text-sm text-gray-500">
              {(file.size / 1024).toFixed(1)} KB
            </p>
            <button
              onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null); }}
              className="text-xs text-red-500 hover:underline"
            >
              Remove file
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <Upload size={40} className="mx-auto text-gray-300 dark:text-gray-600" />
            <p className="font-semibold text-gray-600 dark:text-gray-400">
              Drag & drop your CSV here
            </p>
            <p className="text-sm text-gray-400">or click to browse</p>
            <p className="text-xs text-gray-300 dark:text-gray-600 mt-2">Supports .csv files</p>
          </div>
        )}
      </div>

      {/* Import button */}
      {file && !result && (
        <button
          onClick={handleImport}
          disabled={loading}
          className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <><Loader2 size={18} className="animate-spin" /> Importing...</>
          ) : (
            <><Upload size={18} /> Import CSV</>
          )}
        </button>
      )}

      {/* Result */}
      {result && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6 space-y-4">
          <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <CheckCircle size={18} className="text-green-500" />
            Import Complete
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Added",      value: result.added,      color: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400" },
              { label: "Updated",    value: result.updated,    color: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400" },
              { label: "Skipped",    value: result.skipped,    color: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400" },
              { label: "Total Rows", value: result.total_rows, color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
            ].map(s => (
              <div key={s.label} className={`p-4 rounded-xl text-center ${s.color}`}>
                <div className="text-2xl font-bold">{s.value}</div>
                <div className="text-xs mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {result.errors?.length > 0 && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl">
              <p className="font-medium text-red-700 dark:text-red-400 text-sm flex items-center gap-1 mb-2">
                <AlertTriangle size={14} /> Errors ({result.errors.length})
              </p>
              <div className="space-y-1">
                {result.errors.map((e: string, i: number) => (
                  <p key={i} className="text-xs text-red-600 dark:text-red-400 font-mono">{e}</p>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => { setFile(null); setResult(null); }}
              className="flex-1 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Import Another File
            </button>
            <a href="/dashboard/search"
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold text-center transition-colors">
              View Leads →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
