"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { savedListsApi } from "@/lib/api";
import { List, Plus, Trash2, Edit2, Users, Download, Upload, Loader2, X, Check } from "lucide-react";
import toast from "react-hot-toast";
import { formatDate } from "@/lib/utils";

export default function SavedListsPage() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newName, setNewName] = useState("");
  const [editName, setEditName] = useState("");
  const [selectedList, setSelectedList] = useState<any>(null);

  const { data: lists, isLoading } = useQuery({
    queryKey: ["saved-lists"],
    queryFn: async () => (await savedListsApi.getAll()).data,
  });

  const { data: leads } = useQuery({
    queryKey: ["list-leads", selectedList?.id],
    queryFn: async () => (await savedListsApi.getLeads(selectedList.id)).data,
    enabled: !!selectedList,
  });

  const createMutation = useMutation({
    mutationFn: () => savedListsApi.create({ name: newName }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved-lists"] });
      setShowCreate(false);
      setNewName("");
      toast.success("List created");
    },
  });

  const renameMutation = useMutation({
    mutationFn: (id: number) => savedListsApi.update(id, { name: editName }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved-lists"] });
      setEditingId(null);
      toast.success("List renamed");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => savedListsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["saved-lists"] });
      if (selectedList) setSelectedList(null);
      toast.success("List deleted");
    },
  });

  const removeLeadMutation = useMutation({
    mutationFn: ({ listId, companyId }: { listId: number; companyId: number }) =>
      savedListsApi.removeLeads(listId, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["list-leads", selectedList?.id] });
      qc.invalidateQueries({ queryKey: ["saved-lists"] });
      toast.success("Lead removed");
    },
  });

  const handleExportList = (listId: number) => {
    window.open(`${process.env.NEXT_PUBLIC_API_URL}/export?format=csv&list_id=${listId}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Saved Lists</h1>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors">
          <Plus size={15} /> New List
        </button>
      </div>

      {/* Create List Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 w-full max-w-sm shadow-xl">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Create New List</h2>
            <input value={newName} onChange={(e) => setNewName(e.target.value)}
              placeholder="List name (e.g. Tech Companies Q1)"
              onKeyDown={(e) => e.key === "Enter" && newName && createMutation.mutate()}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4" />
            <div className="flex gap-2">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                Cancel
              </button>
              <button onClick={() => newName && createMutation.mutate()} disabled={!newName || createMutation.isPending}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-1">
                {createMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lists Panel */}
        <div className="lg:col-span-1 space-y-2">
          {isLoading && [...Array(3)].map((_, i) => <div key={i} className="h-20 skeleton rounded-xl" />)}
          {!isLoading && (!lists || lists.length === 0) && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-14 h-14 bg-blue-50 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center mb-3 border border-blue-100 dark:border-blue-500/20">
                <List size={24} className="text-blue-500" />
              </div>
              <p className="font-medium text-gray-700 dark:text-gray-300 text-sm">No lists yet</p>
              <p className="text-xs text-gray-400 mt-0.5">Create a list to organize your leads</p>
              <button onClick={() => setShowCreate(true)}
                className="mt-3 flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors">
                <Plus size={12} /> New List
              </button>
            </div>
          )}
          {lists?.map((list: any) => (
            <div key={list.id}
              onClick={() => setSelectedList(list)}
              className={`bg-white dark:bg-gray-900 rounded-xl border p-4 cursor-pointer transition-all ${selectedList?.id === list.id ? "border-blue-500 shadow-md" : "border-gray-100 dark:border-gray-800 hover:shadow-sm"}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: list.color + "20" }}>
                    <List size={15} style={{ color: list.color }} />
                  </div>
                  <div>
                    {editingId === list.id ? (
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <input value={editName} onChange={(e) => setEditName(e.target.value)}
                          className="w-28 px-2 py-0.5 text-sm border border-blue-400 rounded focus:outline-none"
                          onKeyDown={(e) => e.key === "Enter" && renameMutation.mutate(list.id)} />
                        <button onClick={() => renameMutation.mutate(list.id)} className="text-green-500"><Check size={14} /></button>
                        <button onClick={() => setEditingId(null)} className="text-gray-400"><X size={14} /></button>
                      </div>
                    ) : (
                      <p className="font-medium text-sm text-gray-900 dark:text-white">{list.name}</p>
                    )}
                    <p className="text-xs text-gray-500">{list.lead_count} leads</p>
                  </div>
                </div>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button onClick={() => { setEditingId(list.id); setEditName(list.name); }}
                    className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded transition-colors">
                    <Edit2 size={13} />
                  </button>
                  <button onClick={() => deleteMutation.mutate(list.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-1">Created {formatDate(list.created_at)}</p>
            </div>
          ))}
        </div>

        {/* List Leads */}
        <div className="lg:col-span-2">
          {!selectedList ? (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-12 text-center text-gray-400">
              <List size={48} className="mx-auto mb-3 opacity-20" />
              <p>Select a list to view its leads</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
                <div>
                  <h2 className="font-semibold text-gray-900 dark:text-white">{selectedList.name}</h2>
                  <p className="text-xs text-gray-500">{leads?.length || 0} leads</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleExportList(selectedList.id)}
                    className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-lg text-xs text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <Download size={13} /> Export
                  </button>
                </div>
              </div>
              <div className="p-3 space-y-1">
                {(!leads || leads.length === 0) && (
                  <p className="text-center py-10 text-sm text-gray-400">No leads in this list yet</p>
                )}
                {leads?.map((lead: any) => (
                  <div key={lead.id} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-100 dark:bg-blue-950 rounded-lg flex items-center justify-center text-blue-600 font-bold text-xs">
                        {lead.name[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{lead.name}</p>
                        <p className="text-xs text-gray-500">{lead.industry} · {lead.country}</p>
                      </div>
                    </div>
                    <button onClick={() => removeLeadMutation.mutate({ listId: selectedList.id, companyId: lead.id })}
                      className="p-1.5 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
