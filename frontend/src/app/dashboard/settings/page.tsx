"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { User, Lock, Key, Copy, Check, Loader2, Eye, EyeOff, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";

const TABS = ["Profile", "Password", "API Keys"];

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const qc = useQueryClient();
  const [tab, setTab] = useState("Profile");
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    company: "",
    phone: "",
  });

  const [passwords, setPasswords] = useState({
    current_password: "", new_password: "", confirm: "",
  });

  const profileMutation = useMutation({
    mutationFn: () => userApi.updateProfile(profile),
    onSuccess: (res) => {
      updateUser(res.data);
      toast.success("Profile updated");
    },
    onError: () => toast.error("Update failed"),
  });

  const passwordMutation = useMutation({
    mutationFn: () => userApi.changePassword({
      current_password: passwords.current_password,
      new_password: passwords.new_password,
    }),
    onSuccess: () => {
      toast.success("Password changed successfully");
      setPasswords({ current_password: "", new_password: "", confirm: "" });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  const regenerateMutation = useMutation({
    mutationFn: () => userApi.regenerateApiKey(),
    onSuccess: (res) => {
      setApiKey(res.data.api_key);
      toast.success("API key regenerated");
    },
    onError: () => toast.error("Failed"),
  });

  const fetchApiKey = async () => {
    const res = await userApi.getApiKey();
    setApiKey(res.data.api_key);
  };

  const copyKey = () => {
    if (apiKey) {
      navigator.clipboard.writeText(apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Copied!");
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>

      {/* Tab Bar */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            {t === "Profile" && <User size={14} />}
            {t === "Password" && <Lock size={14} />}
            {t === "API Keys" && <Key size={14} />}
            {t}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {tab === "Profile" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-5">Profile Information</h2>

          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-gray-800">
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
              {user?.full_name?.[0] || user?.email?.[0] || "?"}
            </div>
            <div>
              <p className="font-medium text-gray-900 dark:text-white">{user?.full_name || "No name set"}</p>
              <p className="text-sm text-gray-500">{user?.email}</p>
              <p className="text-xs text-gray-400 mt-0.5 capitalize">{user?.role} account</p>
            </div>
          </div>

          <div className="space-y-4">
            {[
              { key: "full_name", label: "Full Name", placeholder: "John Smith" },
              { key: "company", label: "Company", placeholder: "Acme Corp" },
              { key: "phone", label: "Phone", placeholder: "+1 555 000 0000" },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{f.label}</label>
                <input value={(profile as any)[f.key]} onChange={(e) => setProfile((p) => ({ ...p, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input value={user?.email || ""} disabled
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 text-sm text-gray-400 cursor-not-allowed" />
            </div>

            <button onClick={() => profileMutation.mutate()} disabled={profileMutation.isPending}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
              {profileMutation.isPending && <Loader2 size={15} className="animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* Password Tab */}
      {tab === "Password" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-5">Change Password</h2>
          <div className="space-y-4">
            {[
              { key: "current_password", label: "Current Password" },
              { key: "new_password", label: "New Password" },
              { key: "confirm", label: "Confirm New Password" },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{f.label}</label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={(passwords as any)[f.key]}
                    onChange={(e) => setPasswords((p) => ({ ...p, [f.key]: e.target.value }))}
                    placeholder="••••••••"
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
            ))}

            {passwords.new_password && passwords.confirm && passwords.new_password !== passwords.confirm && (
              <p className="text-red-500 text-xs">Passwords do not match</p>
            )}

            <button
              onClick={() => passwordMutation.mutate()}
              disabled={!passwords.current_password || !passwords.new_password || passwords.new_password !== passwords.confirm || passwordMutation.isPending}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
              {passwordMutation.isPending && <Loader2 size={15} className="animate-spin" />}
              Update Password
            </button>
          </div>
        </div>
      )}

      {/* API Keys Tab */}
      {tab === "API Keys" && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-2">API Key</h2>
          <p className="text-sm text-gray-500 mb-5">Use this key to access the LeadGen API programmatically.</p>

          {!apiKey ? (
            <button onClick={fetchApiKey}
              className="flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              <Eye size={15} /> Show API Key
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-xs font-mono text-gray-700 dark:text-gray-300 truncate">
                  {apiKey}
                </code>
                <button onClick={copyKey}
                  className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-500 hover:text-blue-600 transition-colors">
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                </button>
              </div>
              <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg text-xs text-yellow-700 dark:text-yellow-400">
                ⚠️ Keep this key secret. Never share it publicly or commit it to version control.
              </div>
              <button onClick={() => regenerateMutation.mutate()} disabled={regenerateMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 border border-red-200 dark:border-red-800 text-red-600 rounded-lg text-sm hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors">
                {regenerateMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                Regenerate Key
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
