"use client";

import { useState } from "react";
import { duplicatesApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Copy, Merge, Search, AlertTriangle, CheckCircle } from "lucide-react";

export default function DuplicatesPage() {
  const [scanning, setScanning] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [selected, setSelected] = useState<Record<number, Set<number>>>({});
  const [threshold, setThreshold] = useState(0.7);
  const [merging, setMerging] = useState<number | null>(null);

  const scan = async () => {
    setScanning(true);
    setGroups([]);
    try {
      const { data } = await duplicatesApi.scan(threshold);
      setGroups(data);
      if (data.length === 0) toast.success("No duplicates found! Your data is clean.");
      else toast(`Found ${data.length} potential duplicate group(s)`, { icon: "⚠️" });
    } catch { toast.error("Scan failed"); }
    finally { setScanning(false); }
  };

  const toggleSelect = (groupIdx: number, dupId: number) => {
    setSelected(prev => {
      const s = new Set(prev[groupIdx] || []);
      s.has(dupId) ? s.delete(dupId) : s.add(dupId);
      return { ...prev, [groupIdx]: s };
    });
  };

  const merge = async (group: any, groupIdx: number) => {
    const toMerge = Array.from(selected[groupIdx] || []);
    if (toMerge.length === 0) {
      return toast.error("Select duplicates to merge");
    }
    setMerging(groupIdx);
    try {
      const { data } = await duplicatesApi.merge(group.original_id, toMerge);
      toast.success(data.message);
      setGroups(prev => prev.filter((_, i) => i !== groupIdx));
      setSelected(prev => {
        const { [groupIdx]: _, ...rest } = prev;
        return rest;
      });
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Merge failed");
    } finally { setMerging(null); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Copy className="w-7 h-7 text-orange-500" /> Duplicate Detection
        </h1>
        <p className="text-gray-500 mt-1">Find and merge duplicate company entries to keep your data clean</p>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
        <div className="flex items-end gap-4 flex-wrap">
          <div className="flex-1 min-w-48">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
              Similarity Threshold: {Math.round(threshold * 100)}%
            </label>
            <input type="range" min="0.5" max="0.95" step="0.05"
              value={threshold} onChange={e => setThreshold(parseFloat(e.target.value))}
              className="w-full accent-blue-600" />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>More results (50%)</span>
              <span>Higher accuracy (95%)</span>
            </div>
          </div>
          <button onClick={scan} disabled={scanning}
            className="flex items-center gap-2 px-5 py-2.5 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-medium disabled:opacity-60 transition-colors">
            <Search size={16} />
            {scanning ? "Scanning..." : "Scan for Duplicates"}
          </button>
        </div>
      </div>

      {/* Results */}
      {scanning && (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="animate-spin w-10 h-10 border-4 border-orange-400 border-t-transparent rounded-full mx-auto mb-3" />
            <p className="text-gray-500">Scanning database for duplicates...</p>
          </div>
        </div>
      )}

      {!scanning && groups.length === 0 && (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
          <Copy size={48} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500 font-medium">Click "Scan for Duplicates" to begin</p>
          <p className="text-sm text-gray-400 mt-1">We'll check for companies with similar names, websites, or emails</p>
        </div>
      )}

      {groups.map((group, groupIdx) => (
        <div key={groupIdx} className="bg-white dark:bg-gray-800 rounded-xl border border-orange-200 dark:border-orange-800">
          {/* Original */}
          <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <CheckCircle size={16} className="text-blue-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">{group.original_name}</p>
                <p className="text-xs text-gray-500">ID #{group.original_id} — Keep this record</p>
              </div>
            </div>
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">PRIMARY</span>
          </div>

          {/* Duplicates */}
          <div className="p-4 space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Potential Duplicates ({group.duplicates.length})
            </p>
            {group.duplicates.map((dup: any) => (
              <div key={dup.id}
                onClick={() => toggleSelect(groupIdx, dup.id)}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                  selected[groupIdx]?.has(dup.id)
                    ? "bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700"
                    : "bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 hover:border-orange-300"
                }`}>
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${
                  selected[groupIdx]?.has(dup.id)
                    ? "bg-red-500 border-red-500"
                    : "border-gray-300"
                }`}>
                  {selected[groupIdx]?.has(dup.id) && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white text-sm">{dup.name}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {[dup.website, dup.email, dup.city, dup.country].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <AlertTriangle size={12} className="text-orange-400" />
                  <span className="text-xs text-orange-600 dark:text-orange-400">{dup.reason}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Merge Action */}
          <div className="p-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {selected[groupIdx]?.size || 0} duplicate(s) selected to merge
            </p>
            <button
              onClick={() => merge(group, groupIdx)}
              disabled={!selected[groupIdx]?.size || merging === groupIdx}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm font-medium disabled:opacity-50 transition-colors">
              <Merge size={14} />
              {merging === groupIdx ? "Merging..." : "Merge Selected"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
