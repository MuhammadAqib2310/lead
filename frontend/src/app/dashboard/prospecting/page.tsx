"use client";

import { useState } from "react";
import {
  Globe, Search, Mail, Phone, Linkedin, Twitter,
  Facebook, Instagram, Plus, Loader2, CheckCircle,
  AlertCircle, Code2, Save, Trash2, ExternalLink,
} from "lucide-react";
import toast from "react-hot-toast";

interface ScrapeResult {
  url: string;
  domain: string;
  name: string | null;
  description: string | null;
  emails: string[];
  phones: string[];
  linkedin: string | null;
  twitter: string | null;
  facebook: string | null;
  instagram: string | null;
  technologies: string[];
  error: string | null;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

const api = async (path: string, body: any) => {
  const token = localStorage.getItem("access_token");
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return res.json();
};

export default function ProspectingPage() {
  const [url,       setUrl]       = useState("");
  const [bulkUrls,  setBulkUrls]  = useState("");
  const [mode,      setMode]      = useState<"single" | "bulk">("single");
  const [loading,   setLoading]   = useState(false);
  const [result,    setResult]    = useState<ScrapeResult | null>(null);
  const [bulkResults, setBulkResults] = useState<ScrapeResult[]>([]);
  const [saveToDb,  setSaveToDb]  = useState(false);

  const handleSingle = async () => {
    if (!url) { toast.error("Enter a URL"); return; }
    setLoading(true); setResult(null);
    try {
      const res = await api("/prospecting/scrape", { url, save_to_db: saveToDb });
      if (res.success) {
        setResult(res.data);
        if (saveToDb && res.saved_id) toast.success(`Saved to database (ID: ${res.saved_id})`);
        else toast.success("Website scraped!");
      } else {
        setResult(res.data);
        toast.error(res.error || "Scraping failed");
      }
    } catch { toast.error("Request failed"); }
    finally { setLoading(false); }
  };

  const handleBulk = async () => {
    const urls = bulkUrls.split("\n").map(u => u.trim()).filter(Boolean);
    if (!urls.length) { toast.error("Enter at least one URL"); return; }
    if (urls.length > 10) { toast.error("Max 10 URLs at once"); return; }
    setLoading(true); setBulkResults([]);
    try {
      const res = await api("/prospecting/scrape/bulk", { urls, save_to_db: saveToDb });
      setBulkResults(res.results || []);
      toast.success(`Done! ${res.success}/${res.total} succeeded`);
    } catch { toast.error("Request failed"); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Globe size={24} className="text-blue-600" /> Web Prospecting
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Enter any website URL — we'll automatically extract company info, emails, phone numbers and social links
        </p>
      </div>

      {/* Mode Toggle */}
      <div className="flex gap-2">
        <button onClick={() => setMode("single")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === "single" ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
          Single URL
        </button>
        <button onClick={() => setMode("bulk")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${mode === "bulk" ? "bg-blue-600 text-white" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
          Bulk (up to 10 URLs)
        </button>
      </div>

      {/* Input Card */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        {mode === "single" ? (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Website URL</label>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <Globe size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSingle()}
                  placeholder="https://company.com  or  company.com"
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button onClick={handleSingle} disabled={loading || !url}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60 transition-colors">
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                {loading ? "Scraping..." : "Scrape"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Website URLs (one per line, max 10)
            </label>
            <textarea
              value={bulkUrls}
              onChange={e => setBulkUrls(e.target.value)}
              placeholder={"https://company1.com\nhttps://company2.com\nhttps://company3.com"}
              rows={6}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono resize-none"
            />
            <button onClick={handleBulk} disabled={loading || !bulkUrls.trim()}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold disabled:opacity-60 transition-colors">
              {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
              {loading ? "Scraping all..." : `Scrape ${bulkUrls.split("\n").filter(u => u.trim()).length} URLs`}
            </button>
          </div>
        )}

        {/* Save option */}
        <label className="flex items-center gap-2 mt-4 cursor-pointer">
          <input type="checkbox" checked={saveToDb} onChange={e => setSaveToDb(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Automatically save scraped companies to database
          </span>
        </label>
      </div>

      {/* Example URLs */}
      <div className="text-xs text-gray-400 flex flex-wrap gap-2 items-center">
        <span>Try:</span>
        {["https://stripe.com", "https://shopify.com", "https://hubspot.com"].map(ex => (
          <button key={ex} onClick={() => { setUrl(ex); setMode("single"); }}
            className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-gray-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors font-mono">
            {ex}
          </button>
        ))}
      </div>

      {/* Single Result */}
      {result && (
        <div className={`bg-white dark:bg-gray-900 rounded-xl border p-6 ${result.error ? "border-red-200 dark:border-red-800" : "border-gray-100 dark:border-gray-800"}`}>
          <div className="flex items-center gap-2 mb-4">
            {result.error ? (
              <AlertCircle size={18} className="text-red-500" />
            ) : (
              <CheckCircle size={18} className="text-green-500" />
            )}
            <h2 className="font-semibold text-gray-900 dark:text-white">
              {result.error ? "Scraping Failed" : result.name || result.domain}
            </h2>
            <a href={result.url} target="_blank" rel="noreferrer"
              className="ml-auto text-blue-600 hover:underline text-xs flex items-center gap-1">
              {result.domain} <ExternalLink size={11} />
            </a>
          </div>

          {result.error ? (
            <p className="text-sm text-red-500">{result.error}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left column */}
              <div className="space-y-4">
                {/* Description */}
                {result.description && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Description</p>
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{result.description}</p>
                  </div>
                )}

                {/* Emails */}
                {result.emails.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase mb-2">
                      Emails Found ({result.emails.length})
                    </p>
                    <div className="space-y-1">
                      {result.emails.map(email => (
                        <div key={email} className="flex items-center gap-2">
                          <Mail size={13} className="text-blue-500 shrink-0" />
                          <a href={`mailto:${email}`} className="text-sm text-blue-600 hover:underline">{email}</a>
                          <button onClick={() => { navigator.clipboard.writeText(email); toast.success("Copied!"); }}
                            className="ml-auto text-xs text-gray-400 hover:text-gray-600 px-1.5 py-0.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
                            copy
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Phones */}
                {result.phones.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Phone Numbers</p>
                    {result.phones.map(p => (
                      <div key={p} className="flex items-center gap-2">
                        <Phone size={13} className="text-green-500" />
                        <span className="text-sm text-gray-700 dark:text-gray-300">{p}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right column */}
              <div className="space-y-4">
                {/* Socials */}
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Social Media</p>
                  <div className="space-y-1.5">
                    {result.linkedin && (
                      <a href={result.linkedin} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-blue-600 hover:underline">
                        <Linkedin size={14} /> LinkedIn
                      </a>
                    )}
                    {result.twitter && (
                      <a href={result.twitter} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-sky-500 hover:underline">
                        <Twitter size={14} /> Twitter / X
                      </a>
                    )}
                    {result.facebook && (
                      <a href={result.facebook} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-indigo-600 hover:underline">
                        <Facebook size={14} /> Facebook
                      </a>
                    )}
                    {result.instagram && (
                      <a href={result.instagram} target="_blank" rel="noreferrer"
                        className="flex items-center gap-2 text-sm text-pink-500 hover:underline">
                        <Instagram size={14} /> Instagram
                      </a>
                    )}
                    {!result.linkedin && !result.twitter && !result.facebook && !result.instagram && (
                      <p className="text-xs text-gray-400">No social links found</p>
                    )}
                  </div>
                </div>

                {/* Tech stack */}
                {result.technologies.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase mb-2 flex items-center gap-1">
                      <Code2 size={12} /> Tech Stack
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {result.technologies.map(t => (
                        <span key={t} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-full text-xs">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bulk Results */}
      {bulkResults.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Bulk Results ({bulkResults.length})
          </h2>
          {bulkResults.map((r, i) => (
            <div key={i} className={`bg-white dark:bg-gray-900 rounded-xl border p-4 ${r.error ? "border-red-200 dark:border-red-800" : "border-gray-100 dark:border-gray-800"}`}>
              <div className="flex items-center gap-2 mb-2">
                {r.error
                  ? <AlertCircle size={15} className="text-red-500" />
                  : <CheckCircle size={15} className="text-green-500" />}
                <span className="font-medium text-sm text-gray-900 dark:text-white">{r.name || r.domain}</span>
                <a href={r.url} target="_blank" rel="noreferrer"
                  className="ml-auto text-xs text-blue-500 hover:underline">{r.domain}</a>
              </div>
              {r.error ? (
                <p className="text-xs text-red-500">{r.error}</p>
              ) : (
                <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                  {r.emails.length > 0 && (
                    <span className="flex items-center gap-1 text-blue-600">
                      <Mail size={11} /> {r.emails[0]}
                    </span>
                  )}
                  {r.phones.length > 0 && (
                    <span className="flex items-center gap-1">
                      <Phone size={11} /> {r.phones[0]}
                    </span>
                  )}
                  {r.linkedin && (
                    <span className="flex items-center gap-1">
                      <Linkedin size={11} className="text-blue-600" /> LinkedIn
                    </span>
                  )}
                  {r.technologies.length > 0 && (
                    <span className="flex items-center gap-1">
                      <Code2 size={11} /> {r.technologies.slice(0, 3).join(", ")}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
