"use client";

import { useState, useEffect } from "react";
import { teamApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Users, Plus, Copy, Trash2, UserMinus, Activity, Check } from "lucide-react";

export default function TeamPage() {
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [activity, setActivity] = useState<any[]>([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamDesc, setNewTeamDesc] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"members" | "activity">("members");

  useEffect(() => { loadTeams(); }, []);

  const loadTeams = async () => {
    try {
      const { data } = await teamApi.getAll();
      setTeams(data);
      if (data.length > 0 && !selectedTeam) {
        selectTeam(data[0]);
      }
    } catch { toast.error("Failed to load teams"); }
    finally { setLoading(false); }
  };

  const selectTeam = async (team: any) => {
    setSelectedTeam(team);
    try {
      const [membersRes, activityRes] = await Promise.all([
        teamApi.getMembers(team.id),
        teamApi.getActivity(team.id),
      ]);
      setMembers(membersRes.data);
      setActivity(activityRes.data);
    } catch { /* ignore */ }
  };

  const createTeam = async () => {
    if (!newTeamName.trim()) return toast.error("Team name required");
    try {
      await teamApi.create({ name: newTeamName, description: newTeamDesc });
      toast.success("Team created!");
      setNewTeamName(""); setNewTeamDesc(""); setShowCreate(false);
      await loadTeams();
    } catch { toast.error("Failed to create team"); }
  };

  const joinTeam = async () => {
    if (!inviteCode.trim()) return;
    try {
      await teamApi.joinByCode(inviteCode.trim());
      toast.success("Joined team!");
      setInviteCode("");
      await loadTeams();
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Invalid invite code");
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Invite code copied!");
  };

  const removeMember = async (userId: number) => {
    if (!selectedTeam) return;
    try {
      await teamApi.removeMember(selectedTeam.id, userId);
      toast.success("Member removed");
      setMembers(members.filter(m => m.user_id !== userId));
    } catch { toast.error("Failed to remove member"); }
  };

  const deleteTeam = async (teamId: number) => {
    if (!confirm("Delete this team?")) return;
    try {
      await teamApi.delete(teamId);
      toast.success("Team deleted");
      setSelectedTeam(null);
      await loadTeams();
    } catch { toast.error("Failed to delete team"); }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Users className="w-7 h-7 text-blue-600" /> Team Collaboration
          </h1>
          <p className="text-gray-500 mt-1">Invite teammates, assign leads, and track activity together</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
          <Plus size={16} /> New Team
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Team List */}
        <div className="space-y-3">
          {/* Join by code */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Join a Team</p>
            <div className="flex gap-2">
              <input value={inviteCode} onChange={e => setInviteCode(e.target.value)}
                placeholder="Enter invite code"
                className="flex-1 text-sm px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent" />
              <button onClick={joinTeam} className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
                Join
              </button>
            </div>
          </div>

          {teams.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Users size={40} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No teams yet</p>
            </div>
          ) : (
            teams.map(team => (
              <div key={team.id}
                onClick={() => selectTeam(team)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedTeam?.id === team.id
                    ? "bg-blue-50 dark:bg-blue-900/30 border-blue-300 dark:border-blue-700"
                    : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-blue-300"
                }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{team.name}</p>
                    <p className="text-sm text-gray-500 mt-0.5">{team.member_count} member{team.member_count !== 1 ? "s" : ""}</p>
                  </div>
                  <button onClick={e => { e.stopPropagation(); deleteTeam(team.id); }}
                    className="p-1 text-gray-400 hover:text-red-500">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <code className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded font-mono text-gray-600 dark:text-gray-300">
                    {team.invite_code}
                  </code>
                  <button onClick={e => { e.stopPropagation(); copyInviteCode(team.invite_code); }}
                    className="text-gray-400 hover:text-blue-600">
                    <Copy size={12} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Team Detail */}
        <div className="md:col-span-2">
          {selectedTeam ? (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
              <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="font-bold text-lg text-gray-900 dark:text-white">{selectedTeam.name}</h2>
                {selectedTeam.description && (
                  <p className="text-sm text-gray-500 mt-1">{selectedTeam.description}</p>
                )}
              </div>

              {/* Tabs */}
              <div className="flex border-b border-gray-200 dark:border-gray-700">
                {(["members", "activity"] as const).map(tab => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    className={`px-4 py-3 text-sm font-medium capitalize transition-colors ${
                      activeTab === tab
                        ? "text-blue-600 border-b-2 border-blue-600"
                        : "text-gray-500 hover:text-gray-700"
                    }`}>
                    {tab === "members" ? <><Users size={14} className="inline mr-1.5" />Members</> :
                     <><Activity size={14} className="inline mr-1.5" />Activity Log</>}
                  </button>
                ))}
              </div>

              <div className="p-4">
                {activeTab === "members" && (
                  <div className="space-y-2">
                    {members.map(member => (
                      <div key={member.id}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center text-blue-600 font-semibold text-sm">
                            {(member.full_name || member.email).charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              {member.full_name || member.email}
                            </p>
                            <p className="text-xs text-gray-500">{member.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            member.role === "owner" ? "bg-purple-100 text-purple-700" :
                            member.role === "admin" ? "bg-blue-100 text-blue-700" :
                            "bg-gray-100 text-gray-600"
                          }`}>{member.role}</span>
                          {member.role !== "owner" && (
                            <button onClick={() => removeMember(member.user_id)}
                              className="p-1 text-gray-400 hover:text-red-500">
                              <UserMinus size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "activity" && (
                  <div className="space-y-2">
                    {activity.length === 0 ? (
                      <p className="text-center text-gray-400 py-8 text-sm">No activity yet</p>
                    ) : activity.map(log => (
                      <div key={log.id} className="flex items-start gap-3 p-2">
                        <div className="w-6 h-6 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                          <Check size={12} className="text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 dark:text-white">
                            <span className="font-medium">{log.user}</span>{" "}
                            <span className="text-gray-500">{log.action.replace(/_/g, " ")}</span>
                          </p>
                          {log.description && <p className="text-xs text-gray-400 mt-0.5">{log.description}</p>}
                        </div>
                        <span className="text-xs text-gray-400 shrink-0">
                          {new Date(log.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center justify-center h-64">
              <div className="text-center text-gray-400">
                <Users size={48} className="mx-auto mb-3 opacity-30" />
                <p>Select a team to view details</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create Team Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Create New Team</h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Team Name *</label>
                <input value={newTeamName} onChange={e => setNewTeamName(e.target.value)}
                  placeholder="e.g. Sales Team Alpha"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
                <textarea value={newTeamDesc} onChange={e => setNewTeamDesc(e.target.value)}
                  placeholder="Optional description"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-transparent text-gray-900 dark:text-white h-20 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <button onClick={() => setShowCreate(false)}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                Cancel
              </button>
              <button onClick={createTeam}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">
                Create Team
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
