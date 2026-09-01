"use client";

import { useState, useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { userApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import {
  User, Lock, Key, Copy, Check, Loader2,
  Eye, EyeOff, RefreshCw, CheckCircle2, XCircle,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "Profile",  icon: User  },
  { id: "Password", icon: Lock  },
  { id: "API Keys", icon: Key   },
];

// ── Password strength logic ─────────────────────────────────────────────────
type StrengthLevel = "empty" | "weak" | "fair" | "good" | "strong";

interface StrengthResult {
  level:   StrengthLevel;
  score:   number;        // 0–4
  label:   string;
  color:   string;        // tailwind bg color
  textColor: string;
  checks: { label: string; pass: boolean }[];
}

function getStrength(password: string): StrengthResult {
  const checks = [
    { label: "At least 8 characters",          pass: password.length >= 8 },
    { label: "Contains uppercase letter",       pass: /[A-Z]/.test(password) },
    { label: "Contains number",                 pass: /[0-9]/.test(password) },
    { label: "Contains special character",      pass: /[^A-Za-z0-9]/.test(password) },
  ];

  if (!password) return { level: "empty", score: 0, label: "", color: "bg-gray-200 dark:bg-gray-700", textColor: "", checks };

  const passed = checks.filter(c => c.pass).length;

  if (passed <= 1) return { level: "weak",   score: 1, label: "Weak",   color: "bg-red-500",    textColor: "text-red-500",    checks };
  if (passed === 2) return { level: "fair",   score: 2, label: "Fair",   color: "bg-orange-400", textColor: "text-orange-500", checks };
  if (passed === 3) return { level: "good",   score: 3, label: "Good",   color: "bg-yellow-400", textColor: "text-yellow-500", checks };
  return               { level: "strong", score: 4, label: "Strong", color: "bg-green-500",  textColor: "text-green-500",  checks };
}

// ── Strength bar component ──────────────────────────────────────────────────
function PasswordStrengthBar({ password }: { password: string }) {
  const strength = useMemo(() => getStrength(password), [password]);

  if (!password) return null;

  return (
    <div className="mt-3 space-y-3">
      {/* Segmented bar */}
      <div className="flex gap-1">
        {[1, 2, 3, 4].map(i => (
          <div
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-all duration-300",
              i <= strength.score ? strength.color : "bg-gray-200 dark:bg-gray-700"
            )}
          />
        ))}
      </div>

      {/* Label */}
      <div className="flex items-center justify-between">
        <span className={cn("text-xs font-semibold", strength.textColor)}>
          {strength.label}
        </span>
        {strength.level === "strong" && (
          <span className="flex items-center gap-1 text-xs text-green-500 font-medium">
            <ShieldCheck size={12} /> Great password!
          </span>
        )}
      </div>

      {/* Checklist */}
      <div className="grid grid-cols-2 gap-1.5">
        {strength.checks.map(c => (
          <div key={c.label} className={cn(
            "flex items-center gap-1.5 text-xs transition-colors",
            c.pass ? "text-green-600 dark:text-green-400" : "text-gray-400 dark:text-gray-500"
          )}>
            {c.pass
              ? <CheckCircle2 size={12} className="shrink-0" />
              : <XCircle      size={12} className="shrink-0" />
            }
            {c.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main component ──────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [tab,     setTab]     = useState("Profile");
  const [apiKey,  setApiKey]  = useState<string | null>(null);
  const [copied,  setCopied]  = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass,     setShowNewPass]     = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [profile, setProfile] = useState({
    full_name: user?.full_name || "",
    company:   "",
    phone:     "",
  });

  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password:     "",
    confirm:          "",
  });

  const passwordStrength = useMemo(
    () => getStrength(passwords.new_password),
    [passwords.new_password]
  );

  const passwordsMatch = passwords.confirm
    ? passwords.new_password === passwords.confirm
    : true;

  // ── Mutations ─────────────────────────────────────────────────────────────
  const profileMutation = useMutation({
    mutationFn: () => userApi.updateProfile(profile),
    onSuccess:  (res) => { updateUser(res.data); toast.success("Profile updated"); },
    onError:    ()    => toast.error("Update failed"),
  });

  const passwordMutation = useMutation({
    mutationFn: () => userApi.changePassword({
      current_password: passwords.current_password,
      new_password:     passwords.new_password,
    }),
    onSuccess: () => {
      toast.success("Password changed!");
      setPasswords({ current_password: "", new_password: "", confirm: "" });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  const regenerateMutation = useMutation({
    mutationFn: () => userApi.regenerateApiKey(),
    onSuccess:  (res) => { setApiKey(res.data.api_key); toast.success("API key regenerated"); },
    onError:    ()    => toast.error("Failed"),
  });

  const fetchApiKey = async () => {
    const res = await userApi.getApiKey();
    setApiKey(res.data.api_key);
  };

  const copyKey = () => {
    if (!apiKey) return;
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied!");
  };

  const canSubmitPassword =
    !!passwords.current_password &&
    !!passwords.new_password &&
    passwordsMatch &&
    passwordStrength.score >= 2 &&
    !passwordMutation.isPending;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-2xl">

      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Settings</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage your profile, security, and API access</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 dark:bg-white/[0.05] p-1 rounded-xl w-fit">
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150",
              tab === id
                ? "bg-white dark:bg-[#1e2a40] text-gray-900 dark:text-white shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
            )}
          >
            <Icon size={14} />
            {id}
          </button>
        ))}
      </div>

      {/* ── PROFILE TAB ──────────────────────────────────────────────────── */}
      {tab === "Profile" && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-5">Profile Information</h2>

          {/* Avatar row */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-white/[0.06]">
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-md shadow-blue-500/20">
                {user?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "?"}
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full border-2 border-white dark:border-[#141b2d]" title="Active" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">{user?.full_name || "No name set"}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
              <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 capitalize">
                {user?.role} account
              </span>
            </div>
          </div>

          {/* Fields */}
          <div className="space-y-4">
            {[
              { key: "full_name", label: "Full Name",    placeholder: "John Smith"        },
              { key: "company",   label: "Company",      placeholder: "Acme Corp"         },
              { key: "phone",     label: "Phone Number", placeholder: "+1 555 000 0000"   },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {f.label}
                </label>
                <input
                  value={(profile as any)[f.key]}
                  onChange={(e) => setProfile(p => ({ ...p, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-colors"
                />
              </div>
            ))}

            {/* Email — read only */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Email <span className="text-xs text-gray-400 font-normal">(cannot be changed)</span>
              </label>
              <input
                value={user?.email || ""}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.05] bg-gray-100 dark:bg-white/[0.02] text-sm text-gray-400 cursor-not-allowed"
              />
            </div>

            <button
              onClick={() => profileMutation.mutate()}
              disabled={profileMutation.isPending}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm shadow-blue-500/20"
            >
              {profileMutation.isPending && <Loader2 size={15} className="animate-spin" />}
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* ── PASSWORD TAB ─────────────────────────────────────────────────── */}
      {tab === "Password" && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-1">Change Password</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
            Choose a strong password to keep your account secure.
          </p>

          <div className="space-y-4">

            {/* Current password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showCurrentPass ? "text" : "password"}
                  value={passwords.current_password}
                  onChange={(e) => setPasswords(p => ({ ...p, current_password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 pr-10 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showCurrentPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* New password + strength */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  value={passwords.new_password}
                  onChange={(e) => setPasswords(p => ({ ...p, new_password: e.target.value }))}
                  placeholder="••••••••"
                  className={cn(
                    "w-full px-3.5 py-2.5 rounded-xl border bg-gray-50 dark:bg-white/[0.04] text-sm focus:outline-none focus:ring-2 pr-10 transition-colors",
                    passwords.new_password
                      ? passwordStrength.score >= 3
                        ? "border-green-400 dark:border-green-500/50 focus:ring-green-500/30"
                        : passwordStrength.score === 2
                        ? "border-yellow-400 dark:border-yellow-500/50 focus:ring-yellow-500/30"
                        : "border-red-400 dark:border-red-500/50 focus:ring-red-500/30"
                      : "border-gray-200 dark:border-white/[0.08] focus:ring-blue-500/40 focus:border-blue-500"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showNewPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {/* Live strength indicator */}
              <PasswordStrengthBar password={passwords.new_password} />
            </div>

            {/* Confirm password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPass ? "text" : "password"}
                  value={passwords.confirm}
                  onChange={(e) => setPasswords(p => ({ ...p, confirm: e.target.value }))}
                  placeholder="••••••••"
                  className={cn(
                    "w-full px-3.5 py-2.5 rounded-xl border bg-gray-50 dark:bg-white/[0.04] text-sm focus:outline-none focus:ring-2 pr-10 transition-colors",
                    passwords.confirm
                      ? passwordsMatch
                        ? "border-green-400 dark:border-green-500/50 focus:ring-green-500/30"
                        : "border-red-400 dark:border-red-500/50 focus:ring-red-500/30"
                      : "border-gray-200 dark:border-white/[0.08] focus:ring-blue-500/40 focus:border-blue-500"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showConfirmPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              {/* Match / mismatch indicator */}
              {passwords.confirm && (
                <p className={cn(
                  "flex items-center gap-1.5 text-xs mt-1.5 font-medium",
                  passwordsMatch ? "text-green-600 dark:text-green-400" : "text-red-500"
                )}>
                  {passwordsMatch
                    ? <><CheckCircle2 size={12} /> Passwords match</>
                    : <><XCircle size={12} /> Passwords do not match</>
                  }
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              onClick={() => passwordMutation.mutate()}
              disabled={!canSubmitPassword}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm shadow-blue-500/20 mt-2"
            >
              {passwordMutation.isPending
                ? <><Loader2 size={15} className="animate-spin" /> Updating...</>
                : <><ShieldCheck size={15} /> Update Password</>
              }
            </button>

            {/* Hint: why disabled */}
            {passwords.new_password && passwordStrength.score < 2 && (
              <p className="text-xs text-center text-gray-400">
                Password is too weak — please make it stronger
              </p>
            )}
          </div>
        </div>
      )}

      {/* ── API KEYS TAB ─────────────────────────────────────────────────── */}
      {tab === "API Keys" && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-1">API Key</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
            Use this key to access the LeadGen API programmatically.
          </p>

          {!apiKey ? (
            <button
              onClick={fetchApiKey}
              className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 dark:border-white/[0.08] rounded-xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.05] transition-colors"
            >
              <Eye size={15} /> Reveal API Key
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3.5 py-2.5 bg-gray-50 dark:bg-white/[0.04] border border-gray-200 dark:border-white/[0.08] rounded-xl text-xs font-mono text-gray-700 dark:text-gray-300 truncate">
                  {apiKey}
                </code>
                <button
                  onClick={copyKey}
                  className="p-2.5 border border-gray-200 dark:border-white/[0.08] rounded-xl text-gray-500 hover:text-blue-600 hover:border-blue-300 transition-colors"
                >
                  {copied ? <Check size={15} className="text-green-500" /> : <Copy size={15} />}
                </button>
              </div>

              <div className="flex items-start gap-2.5 p-3.5 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl text-xs text-amber-700 dark:text-amber-400">
                <span className="text-base leading-none">⚠️</span>
                <p>Keep this key secret. Never share it publicly or commit it to version control.</p>
              </div>

              <button
                onClick={() => regenerateMutation.mutate()}
                disabled={regenerateMutation.isPending}
                className="flex items-center gap-2 px-4 py-2.5 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 rounded-xl text-sm font-medium hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-60"
              >
                {regenerateMutation.isPending
                  ? <Loader2 size={14} className="animate-spin" />
                  : <RefreshCw size={14} />
                }
                Regenerate Key
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
