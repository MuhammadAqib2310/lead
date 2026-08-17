"use client";

import { useState, useRef } from "react";
import { enrichmentApi, emailVerifyApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Sparkles, Upload, CheckCircle, XCircle, AlertCircle } from "lucide-react";

export default function EnrichmentPage() {
  const [activeTab, setActiveTab] = useState<"csv" | "email">("csv");
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [emails, setEmails] = useState("");
  const [verifyResults, setVerifyResults] = useState<any[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => {
    if (!f.name.endsWith(".csv")) return toast.error("Please upload a CSV file");
    setFile(f);
  };

  const enrichCsv = async () => {
    if (!file) return toast.error("Please select a CSV file");
    setProcessing(true);
    try {
      const { data } = await enrichmentApi.enrichCsv(file);
      const url = URL.createObjectURL(new Blob([data], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `enriched_${file.name}`;
      a.click();
      toast.success("Enriched CSV downloaded!");
      setFile(null);
    } catch { toast.error("Enrichment failed"); }
    finally { setProcessing(false); }
  };

  const verifyEmails = async () => {
    const emailList = emails.split(/[\n,;]+/).map(e => e.trim()).filter(Boolean);
    if (emailList.length === 0) return toast.error("Enter at least one email");
    if (emailList.length > 100) return toast.error("Max 100 emails at once");
    setProcessing(true);
    try {
      const { data } = await emailVerifyApi.bulkVerify(emailList);
      setVerifyResults(data);
    } catch { toast.error("Verification failed"); }
    finally { setProcessing(false); }
  };

  const validCount = verifyResults.filter(r => r.is_valid).length;
  const invalidCount = verifyResults.length - validCount;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-purple-500" /> Data Enrichment
        </h1>
        <p className="text-gray-500 mt-1">Enrich your CSV data and verify emails in bulk</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
        <button onClick={() => setActiveTab("csv")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "csv" ? "bg-white dark:bg-gray-700 shadow text-purple-600" : "text-gray-500"}`}>
          CSV Enrichment
        </button>
        <button onClick={() => setActiveTab("email")}
          className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === "email" ? "bg-white dark:bg-gray-700 shadow text-purple-600" : "text-gray-500"}`}>
          Email Verification
        </button>
      </div>

      {activeTab === "csv" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-2">CSV Data Enrichment</h2>
          <p className="text-sm text-gray-500 mb-6">
            Upload a CSV with company names — we'll automatically fill in missing fields like email, phone, website, industry, and location.
          </p>

          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
              dragOver
                ? "border-purple-400 bg-purple-50 dark:bg-purple-900/20"
                : file
                ? "border-green-400 bg-green-50 dark:bg-green-900/20"
                : "border-gray-300 dark:border-gray-600 hover:border-purple-400"
            }`}>
            <input ref={fileRef} type="file" accept=".csv" className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
            <Upload size={36} className={`mx-auto mb-3 ${file ? "text-green-500" : "text-gray-400"}`} />
            {file ? (
              <div>
                <p className="font-semibold text-green-700 dark:text-green-400">{file.name}</p>
                <p className="text-sm text-gray-500 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div>
                <p className="font-medium text-gray-700 dark:text-gray-300">Drop CSV here or click to browse</p>
                <p className="text-sm text-gray-400 mt-1">Supports up to 500 rows</p>
              </div>
            )}
          </div>

          {/* Sample CSV hint */}
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">Expected CSV columns:</p>
            <code className="text-xs text-blue-600 dark:text-blue-300 mt-1 block">
              name, email (optional), phone (optional), website (optional), ...
            </code>
          </div>

          <button onClick={enrichCsv} disabled={!file || processing}
            className="w-full mt-4 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
            <Sparkles size={18} />
            {processing ? "Enriching Data..." : "Enrich & Download"}
          </button>
        </div>
      )}

      {activeTab === "email" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="font-bold text-gray-900 dark:text-white text-lg mb-2">Bulk Email Verification</h2>
            <p className="text-sm text-gray-500 mb-4">
              Paste emails (one per line, comma, or semicolon separated). We check syntax, detect disposable domains, and verify common providers.
            </p>
            <textarea
              value={emails}
              onChange={e => setEmails(e.target.value)}
              placeholder={"john@company.com\njane@startup.io\nbob@mailinator.com"}
              className="w-full h-32 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-sm font-mono resize-none"
            />
            <button onClick={verifyEmails} disabled={processing || !emails.trim()}
              className="w-full mt-3 py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 disabled:opacity-50 transition-colors">
              {processing ? "Verifying..." : "Verify Emails"}
            </button>
          </div>

          {verifyResults.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
              {/* Summary */}
              <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex gap-4">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle size={16} />
                  <span className="text-sm font-medium">{validCount} Valid</span>
                </div>
                <div className="flex items-center gap-2 text-red-500">
                  <XCircle size={16} />
                  <span className="text-sm font-medium">{invalidCount} Invalid</span>
                </div>
                <div className="ml-auto text-sm text-gray-500">
                  {verifyResults.length} total · {Math.round((validCount / verifyResults.length) * 100)}% valid
                </div>
              </div>

              {/* Results */}
              <div className="divide-y divide-gray-100 dark:divide-gray-700">
                {verifyResults.map((result, i) => (
                  <div key={i} className="flex items-center gap-3 p-3">
                    {result.is_valid ? (
                      <CheckCircle size={16} className="text-green-500 shrink-0" />
                    ) : result.is_disposable ? (
                      <AlertCircle size={16} className="text-orange-400 shrink-0" />
                    ) : (
                      <XCircle size={16} className="text-red-500 shrink-0" />
                    )}
                    <span className="flex-1 text-sm font-mono text-gray-900 dark:text-white">{result.email}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      result.status === "valid" ? "bg-green-100 text-green-700" :
                      result.is_disposable ? "bg-orange-100 text-orange-700" :
                      "bg-red-100 text-red-700"
                    }`}>
                      {result.is_valid ? "✅ Valid" : result.is_disposable ? "⚠️ Disposable" : "❌ Invalid"}
                    </span>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${
                      result.confidence === "high" ? "bg-gray-100 text-gray-600" : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {result.confidence}
                    </span>
                    {result.reason && (
                      <span className="text-xs text-gray-400 max-w-40 truncate">{result.reason}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
