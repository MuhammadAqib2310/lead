"use client";

import { useState, useEffect } from "react";
import { reportsApi } from "@/lib/api";
import toast from "react-hot-toast";
import { BarChart3, Mail, TrendingUp, TrendingDown, Search, Target, Download, Bell } from "lucide-react";

export default function ReportsPage() {
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [monthlyData, setMonthlyData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"weekly" | "monthly">("weekly");

  useEffect(() => { loadReports(); }, []);

  const loadReports = async () => {
    try {
      const [weekly, monthly] = await Promise.all([
        reportsApi.weekly(),
        reportsApi.monthly(),
      ]);
      setWeeklyData(weekly.data);
      setMonthlyData(monthly.data);
    } catch { toast.error("Failed to load reports"); }
    finally { setLoading(false); }
  };

  const sendWeeklyEmail = async () => {
    try {
      await reportsApi.sendWeeklyEmail();
      toast.success("Weekly report sent to your email!");
    } catch { toast.error("Failed to send email"); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );

  const w = weeklyData;
  const m = monthlyData;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-blue-600" /> Reports & Analytics
          </h1>
          <p className="text-gray-500 mt-1">Track your lead generation performance</p>
        </div>
        <button onClick={sendWeeklyEmail}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
          <Mail size={16} /> Email My Report
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
        {(["weekly", "monthly"] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
              activeTab === t ? "bg-white dark:bg-gray-700 shadow text-blue-600" : "text-gray-500"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {activeTab === "weekly" && w && (
        <>
          {/* Stats cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              icon={<Search size={20} className="text-blue-500" />}
              label="Searches"
              value={w.searches.this_week}
              change={w.searches.change}
              bg="bg-blue-50 dark:bg-blue-900/20"
            />
            <StatCard
              icon={<Target size={20} className="text-green-500" />}
              label="New Pipeline Leads"
              value={w.pipeline.new_this_week}
              bg="bg-green-50 dark:bg-green-900/20"
            />
            <StatCard
              icon={<Mail size={20} className="text-purple-500" />}
              label="Emails Sent"
              value={w.outreach.emails_sent}
              subtitle={`${w.outreach.reply_rate}% reply rate`}
              bg="bg-purple-50 dark:bg-purple-900/20"
            />
            <StatCard
              icon={<Download size={20} className="text-orange-500" />}
              label="Exports"
              value={w.exports}
              bg="bg-orange-50 dark:bg-orange-900/20"
            />
          </div>

          {/* Pipeline breakdown */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Pipeline by Stage</h3>
              <div className="space-y-2">
                {Object.entries(w.pipeline.by_stage || {}).map(([stage, count]) => (
                  <div key={stage} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                      {stage.replace(/_/g, " ")}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className="h-2 bg-blue-500 rounded-full"
                          style={{ width: `${Math.min(100, ((count as number) / (w.pipeline.total_leads || 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white w-6 text-right">
                        {count as number}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Outreach Summary</h3>
              <div className="space-y-3">
                <Row label="Emails Sent" value={w.outreach.emails_sent} />
                <Row label="Replies Received" value={w.outreach.emails_replied} />
                <Row label="Reply Rate" value={`${w.outreach.reply_rate}%`} />
                <Row label="Follow-ups Due (7d)" value={w.outreach.follow_ups_due}
                  highlight={w.outreach.follow_ups_due > 0} />
              </div>

              {w.outreach.follow_ups_due > 0 && (
                <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm font-medium">
                    <Bell size={14} />
                    {w.outreach.follow_ups_due} follow-up{w.outreach.follow_ups_due > 1 ? "s" : ""} due this week!
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === "monthly" && m && (
        <>
          {/* Pipeline stages */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Pipeline Overview (30 days)</h3>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {Object.entries(m.pipeline_stages || {}).map(([stage, count]) => (
                <div key={stage} className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{count as number}</div>
                  <div className="text-xs text-gray-500 mt-1 capitalize">{stage.replace(/_/g, " ")}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Industries */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Top Industries Searched</h3>
            {m.top_industries.length === 0 ? (
              <p className="text-gray-400 text-sm">No search data yet</p>
            ) : (
              <div className="space-y-2">
                {m.top_industries.map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-5 h-5 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-xs text-blue-700 font-bold">
                      {i + 1}
                    </span>
                    <span className="flex-1 text-sm text-gray-700 dark:text-gray-300">{item.industry}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                        <div className="h-1.5 bg-blue-500 rounded-full"
                          style={{ width: `${(item.count / (m.top_industries[0]?.count || 1)) * 100}%` }} />
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{item.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Daily activity chart (simple bars) */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Daily Search Activity</h3>
            <div className="flex items-end gap-0.5 h-20">
              {m.daily_activity.map((day: any, i: number) => {
                const maxVal = Math.max(...m.daily_activity.map((d: any) => d.searches), 1);
                const height = Math.max(4, (day.searches / maxVal) * 80);
                return (
                  <div key={i} className="flex-1 group relative">
                    <div
                      className="bg-blue-400 dark:bg-blue-600 rounded-t hover:bg-blue-600 dark:hover:bg-blue-400 transition-colors cursor-pointer"
                      style={{ height: `${height}px` }}
                      title={`${day.date}: ${day.searches} searches`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>{m.period.start.slice(0, 10)}</span>
              <span>{m.period.end.slice(0, 10)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, change, subtitle, bg }: any) {
  return (
    <div className={`${bg} rounded-xl p-4 border border-transparent`}>
      <div className="flex items-center gap-2 mb-2">{icon}<span className="text-sm text-gray-600 dark:text-gray-400">{label}</span></div>
      <div className="text-3xl font-bold text-gray-900 dark:text-white">{value}</div>
      {change !== undefined && (
        <div className={`flex items-center gap-1 text-sm mt-1 ${change >= 0 ? "text-green-600" : "text-red-500"}`}>
          {change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          {change >= 0 ? "+" : ""}{change} vs last week
        </div>
      )}
      {subtitle && <div className="text-xs text-gray-500 mt-1">{subtitle}</div>}
    </div>
  );
}

function Row({ label, value, highlight }: any) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
      <span className={`text-sm font-semibold ${highlight ? "text-amber-600" : "text-gray-900 dark:text-white"}`}>
        {value}
      </span>
    </div>
  );
}
