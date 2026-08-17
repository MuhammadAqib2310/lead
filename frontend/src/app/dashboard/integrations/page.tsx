"use client";

import { useState, useEffect } from "react";
import { integrationsApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Zap, Plus, Trash2, Play, CheckCircle, XCircle, ChevronDown } from "lucide-react";

const INTEGRATION_ICONS: Record<string, string> = {
  zapier: "⚡",
  hubspot: "🟠",
  slack: "💬",
  salesforce: "☁️",
  custom: "🔗",
};

const INTEGRATION_COLORS: Record<string, string> = {
  zapier: "bg-orange-100 text-orange-700",
  hubspot: "bg-orange-50 text-orange-600",
  slack: "bg-purple-100 text-purple-700",
  salesforce: "bg-blue-100 text-blue-700",
  custom: "bg-gray-100 text-gray-700",
};

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [availableEvents, setAvailableEvents] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<number | null>(null);
  const [logs, setLogs] = useState<Record<number, any[]>>({});
  const [form, setForm] = useState({
    name: "", integration_type: "zapier", webhook_url: "", events: ["lead_added"],
  });

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [intRes, evRes] = await Promise.all([
        integrationsApi.getAll(),
        integrationsApi.getAvailableEvents(),
      ]);
      setIntegrations(intRes.data);
      setAvailableEvents(evRes.data.events || []);
    } catch { toast.error("Failed to load integrations"); }
    finally { setLoading(false); }
  };

  const create = async () => {
    if (!form.name || !form.webhook_url) return toast.error("Name and URL required");
    try {
      await integrationsApi.create(form);
      toast.success("Integration created!");
      setShowCreate(false);
      setForm({ name: "", integration_type: "zapier", webhook_url: "", events: ["lead_added"] });
      await loadAll();
    } catch { toast.error("Failed to create integration"); }
  };

  const toggle = async (integration: any) => {
    try {
      await integrationsApi.update(integration.id, { is_active: !integration.is_active });
      setIntegrations(prev => prev.map(i => i.id === integration.id ? { ...i, is_active: !i.is_active } : i));
    } catch { toast.error("Failed to update"); }
  };

  const testIntegration = async (id: number) => {
    try {
      await integrationsApi.test(id);
      toast.success("Test webhook sent!");
    } catch { toast.error("Test failed"); }
  };

  const deleteIntegration = async (id: number) => {
    if (!confirm("Delete this integration?")) return;
    try {
      await integrationsApi.delete(id);
      setIntegrations(prev => prev.filter(i => i.id !== id));
      toast.success("Deleted");
    } catch { toast.error("Failed to delete"); }
  };

  const loadLogs = async (id: number) => {
    if (expandedLogs === id) { setExpandedLogs(null); return; }
    try {
      const { data } = await integrationsApi.getLogs(id);
      setLogs(prev => ({ ...prev, [id]: data }));
      setExpandedLogs(id);
    } catch { toast.error("Failed to load logs"); }
  };

  const toggleEvent = (event: string) => {
    setForm(prev => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter(e => e !== event)
        : [...prev.events, event],
    }));
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Zap className="w-7 h-7 text-yellow-500" /> Integrations
          </h1>
          <p className="text-gray-500 mt-1">Connect LeadGen to Zapier, HubSpot, Slack, Salesforce, and more</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
          <Plus size={16} /> Add Integration
        </button>
      </div>

      {/* Integration cards */}
      {integrations.length === 0 ? (
        <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700">
          <Zap size={48} className="mx-auto mb-4 text-yellow-400 opacity-60" />
          <p className="text-gray-500 font-medium">No integrations yet</p>
          <p className="text-sm text-gray-400 mt-1">Connect to Zapier, Slack, or HubSpot to automate your workflow</p>
          <button onClick={() => setShowCreate(true)}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            Add Your First Integration
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map(integration => (
            <div key={integration.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="p-4 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${INTEGRATION_COLORS[integration.integration_type] || "bg-gray-100"}`}>
                  {INTEGRATION_ICONS[integration.integration_type] || "🔗"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900 dark:text-white">{integration.name}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      integration.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}>
                      {integration.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 truncate mt-0.5">{integration.webhook_url}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {(integration.events || []).map((ev: string) => (
                      <span key={ev} className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 px-2 py-0.5 rounded">
                        {ev}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{integration.trigger_count} fires</span>
                  <button onClick={() => toggle(integration)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${integration.is_active ? "bg-green-500" : "bg-gray-300"}`}>
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${integration.is_active ? "translate-x-4.5" : "translate-x-0.5"}`} />
                  </button>
                  <button onClick={() => testIntegration(integration.id)}
                    className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg" title="Test">
                    <Play size={14} />
                  </button>
                  <button onClick={() => loadLogs(integration.id)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Logs">
                    <ChevronDown size={14} className={expandedLogs === integration.id ? "rotate-180" : ""} />
                  </button>
                  <button onClick={() => deleteIntegration(integration.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Logs */}
              {expandedLogs === integration.id && (
                <div className="border-t border-gray-100 dark:border-gray-700 p-4">
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Recent Webhook Logs</p>
                  {(logs[integration.id] || []).length === 0 ? (
                    <p className="text-sm text-gray-400">No logs yet</p>
                  ) : (
                    <div className="space-y-1">
                      {(logs[integration.id] || []).map(log => (
                        <div key={log.id} className="flex items-center gap-3 text-xs py-1">
                          {log.success ? (
                            <CheckCircle size={12} className="text-green-500 shrink-0" />
                          ) : (
                            <XCircle size={12} className="text-red-500 shrink-0" />
                          )}
                          <span className="text-gray-600 dark:text-gray-400">{log.event}</span>
                          <span className={`px-1.5 py-0.5 rounded font-mono ${log.success ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                            {log.response_status || "N/A"}
                          </span>
                          <span className="text-gray-400 ml-auto">{new Date(log.triggered_at).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Add New Integration</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Name *</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Zapier → HubSpot"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Integration Type</label>
                <select value={form.integration_type} onChange={e => setForm(p => ({ ...p, integration_type: e.target.value }))}
                  className="w-full mt-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700">
                  {["zapier", "hubspot", "slack", "salesforce", "custom"].map(t => (
                    <option key={t} value={t}>{INTEGRATION_ICONS[t]} {t.charAt(0).toUpperCase() + t.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Webhook URL *</label>
                <input value={form.webhook_url} onChange={e => setForm(p => ({ ...p, webhook_url: e.target.value }))}
                  placeholder="https://hooks.zapier.com/..."
                  className="w-full mt-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">Trigger Events</label>
                <div className="flex flex-wrap gap-2">
                  {availableEvents.map(ev => (
                    <button key={ev} onClick={() => toggleEvent(ev)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        form.events.includes(ev)
                          ? "bg-blue-600 text-white border-blue-600"
                          : "border-gray-300 text-gray-600 hover:border-blue-400"
                      }`}>
                      {ev}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">
                Cancel
              </button>
              <button onClick={create}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                Create Integration
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
