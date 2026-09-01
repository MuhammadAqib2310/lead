"use client";

import { useState, useCallback } from "react";
import { useMutation } from "@tanstack/react-query";
import { aiApi } from "@/lib/api";
import {
  Bot, Mail, Zap, BarChart3, Copy, Check,
  Loader2, FileText, Sparkles, Brain,
  Target, TrendingUp, Lightbulb, AtSign,
} from "lucide-react";
import toast from "react-hot-toast";
import { scoreBg } from "@/lib/utils";
import { cn } from "@/lib/utils";

// ── Tab config ────────────────────────────────────────────────────────────────
const TABS = [
  {
    id:       "cold_email",
    label:    "Cold Email",
    icon:     Mail,
    color:    "text-blue-500",
    activeBg: "bg-blue-600",
    desc:     "Generate a personalized cold email for any company",
  },
  {
    id:       "followup",
    label:    "Follow-Up",
    icon:     FileText,
    color:    "text-indigo-500",
    activeBg: "bg-indigo-600",
    desc:     "Write a follow-up based on your previous email",
  },
  {
    id:       "summary",
    label:    "Company Summary",
    icon:     Bot,
    color:    "text-purple-500",
    activeBg: "bg-purple-600",
    desc:     "Get an AI-powered company overview and pitch angle",
  },
  {
    id:       "score",
    label:    "AI Score",
    icon:     BarChart3,
    color:    "text-pink-500",
    activeBg: "bg-pink-600",
    desc:     "Score a lead's buying intent and fit",
  },
];

// ── Copy button ───────────────────────────────────────────────────────────────
function CopyBtn({ text, size = "sm" }: { text: string; size?: "sm" | "xs" }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={copy}
      title="Copy to clipboard"
      className={cn(
        "flex items-center gap-1 rounded-lg border transition-all duration-150",
        copied
          ? "border-green-300 dark:border-green-500/30 bg-green-50 dark:bg-green-500/10 text-green-600"
          : "border-gray-200 dark:border-white/[0.08] text-gray-400 hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-500/40",
        size === "xs" ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs font-medium"
      )}
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}

// ── Output block ──────────────────────────────────────────────────────────────
function OutputBlock({
  label, children, icon: Icon, iconClass, bgClass, copyText,
}: {
  label:      string;
  children:   React.ReactNode;
  icon:       React.ElementType;
  iconClass:  string;
  bgClass:    string;
  copyText?:  string;
}) {
  return (
    <div className={cn("rounded-2xl border p-4 space-y-2", bgClass)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon size={14} className={iconClass} />
          <span className={cn("text-xs font-semibold uppercase tracking-wide", iconClass)}>
            {label}
          </span>
        </div>
        {copyText && <CopyBtn text={copyText} />}
      </div>
      <div>{children}</div>
    </div>
  );
}

// ── Form input ────────────────────────────────────────────────────────────────
function FormField({
  label, hint, children,
}: {
  label:    string;
  hint?:    string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 block uppercase tracking-wide">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}

const INPUT_CLS =
  "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-white/[0.08] bg-gray-50 dark:bg-white/[0.04] text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 transition-colors";

// ── Thinking animation ────────────────────────────────────────────────────────
function ThinkingState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-5">
      {/* Animated brain icon */}
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 bg-purple-500/20 rounded-2xl animate-ping" />
        <div className="relative w-16 h-16 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-2xl flex items-center justify-center border border-purple-300/30 dark:border-purple-500/20">
          <Brain size={28} className="text-purple-500 animate-pulse" />
        </div>
      </div>

      <div className="text-center space-y-1">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">AI is thinking...</p>
        <p className="text-xs text-gray-400">Analyzing company data and crafting your content</p>
      </div>

      {/* Animated dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

// ── Empty output state ────────────────────────────────────────────────────────
function EmptyOutput({ activeTab }: { activeTab: string }) {
  const tab = TABS.find(t => t.id === activeTab)!;
  const Icon = tab.icon;

  return (
    <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
      <div className="w-14 h-14 bg-purple-50 dark:bg-purple-500/10 rounded-2xl flex items-center justify-center border border-purple-100 dark:border-purple-500/20">
        <Icon size={24} className="text-purple-400" />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">Output will appear here</p>
        <p className="text-xs text-gray-400 mt-0.5 max-w-[200px] mx-auto">{tab.desc}</p>
      </div>
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <Sparkles size={12} className="text-purple-400" />
        Powered by GPT-4
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AIToolsPage() {
  const [activeTab, setActiveTab] = useState("cold_email");
  const [result, setResult]       = useState<any>(null);
  const [form, setForm] = useState({
    company_id:         "",
    sender_name:        "",
    sender_company:     "",
    value_proposition:  "",
    contact_name:       "",
    original_subject:   "",
    days_since:         "3",
  });

  const F = useCallback(
    (k: string, v: string) => setForm(p => ({ ...p, [k]: v })),
    []
  );

  const activeTabConfig = TABS.find(t => t.id === activeTab)!;

  const mutation = useMutation({
    mutationFn: async () => {
      const id = parseInt(form.company_id);
      if (!id) throw new Error("Company ID is required");
      switch (activeTab) {
        case "cold_email":
          return (await aiApi.coldEmail({
            company_id:        id,
            sender_name:       form.sender_name,
            sender_company:    form.sender_company,
            contact_name:      form.contact_name,
            value_proposition: form.value_proposition,
          })).data;
        case "followup":
          return (await aiApi.followUpEmail({
            company_id:            id,
            original_email_subject: form.original_subject,
            days_since_original:   parseInt(form.days_since),
            contact_name:          form.contact_name,
            sender_name:           form.sender_name,
          })).data;
        case "summary":
          return (await aiApi.companySummary({ company_id: id })).data;
        default:
          return (await aiApi.score({ company_id: id })).data;
      }
    },
    onSuccess: (data) => { setResult(data); toast.success("Generated!"); },
    onError:   (e: any) => toast.error(e?.response?.data?.detail || e.message || "Failed"),
  });

  const handleTabChange = (id: string) => {
    setActiveTab(id);
    setResult(null);
  };

  // Full email text for "copy all"
  const fullEmailText = result
    ? [result.subject && `Subject: ${result.subject}`, result.personalized_first_line, result.body]
        .filter(Boolean).join("\n\n")
    : "";

  return (
    <div className="space-y-6 max-w-5xl">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">AI Tools</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            GPT-4 powered tools to supercharge your outreach
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 rounded-xl">
          <Sparkles size={13} className="text-purple-500" />
          <span className="text-xs font-semibold text-purple-600 dark:text-purple-400">GPT-4 Powered</span>
        </div>
      </div>

      {/* ── Tab bar ─────────────────────────────────────────────────── */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map(({ id, label, icon: Icon, activeBg }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => handleTabChange(id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-95",
                isActive
                  ? cn(activeBg, "text-white shadow-sm")
                  : "bg-white dark:bg-white/[0.04] border border-gray-200 dark:border-white/[0.08] text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-white/[0.07] hover:border-gray-300"
              )}
            >
              <Icon size={15} />
              {label}
            </button>
          );
        })}
      </div>

      {/* ── Main grid ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── LEFT: Input form ────────────────────────────────────── */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm space-y-4">

          {/* Form header */}
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100 dark:border-white/[0.06]">
            <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", `bg-${activeTabConfig.color.split('-')[1]}-50 dark:bg-${activeTabConfig.color.split('-')[1]}-500/10`)}>
              <activeTabConfig.icon size={14} className={activeTabConfig.color} />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white text-sm">{activeTabConfig.label}</h2>
              <p className="text-xs text-gray-400">{activeTabConfig.desc}</p>
            </div>
          </div>

          {/* Company ID — always shown */}
          <FormField
            label="Company ID *"
            hint="Find this in the company detail URL e.g. /companies/42"
          >
            <input
              value={form.company_id}
              onChange={e => F("company_id", e.target.value)}
              placeholder="e.g. 42"
              type="number"
              className={INPUT_CLS}
            />
          </FormField>

          {/* Cold Email fields */}
          {activeTab === "cold_email" && (
            <>
              <FormField label="Contact Name">
                <input
                  value={form.contact_name}
                  onChange={e => F("contact_name", e.target.value)}
                  placeholder="CEO's first name (optional)"
                  className={INPUT_CLS}
                />
              </FormField>
              <FormField label="Your Name">
                <input
                  value={form.sender_name}
                  onChange={e => F("sender_name", e.target.value)}
                  placeholder="John Smith"
                  className={INPUT_CLS}
                />
              </FormField>
              <FormField label="Your Company">
                <input
                  value={form.sender_company}
                  onChange={e => F("sender_company", e.target.value)}
                  placeholder="Acme Corp"
                  className={INPUT_CLS}
                />
              </FormField>
              <FormField
                label="Value Proposition"
                hint="The more specific, the better the email"
              >
                <textarea
                  value={form.value_proposition}
                  onChange={e => F("value_proposition", e.target.value)}
                  placeholder="e.g. We help SaaS companies reduce churn by 30% using AI-powered onboarding"
                  rows={3}
                  className={cn(INPUT_CLS, "resize-none")}
                />
              </FormField>
            </>
          )}

          {/* Follow-up fields */}
          {activeTab === "followup" && (
            <>
              <FormField label="Original Email Subject">
                <input
                  value={form.original_subject}
                  onChange={e => F("original_subject", e.target.value)}
                  placeholder="Quick question about your stack"
                  className={INPUT_CLS}
                />
              </FormField>
              <FormField label="Days Since Sent">
                <input
                  type="number"
                  value={form.days_since}
                  onChange={e => F("days_since", e.target.value)}
                  min="1" max="30"
                  className={INPUT_CLS}
                />
              </FormField>
              <FormField label="Contact Name">
                <input
                  value={form.contact_name}
                  onChange={e => F("contact_name", e.target.value)}
                  placeholder="Their first name"
                  className={INPUT_CLS}
                />
              </FormField>
              <FormField label="Your Name">
                <input
                  value={form.sender_name}
                  onChange={e => F("sender_name", e.target.value)}
                  placeholder="John Smith"
                  className={INPUT_CLS}
                />
              </FormField>
            </>
          )}

          {/* Summary & Score — only need company ID */}
          {(activeTab === "summary" || activeTab === "score") && (
            <div className="flex items-center gap-2.5 p-3.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl text-xs text-blue-600 dark:text-blue-400">
              <Lightbulb size={14} className="shrink-0" />
              {activeTab === "summary"
                ? "Just enter the Company ID — AI will fetch all details and generate a full summary."
                : "AI will analyze company size, industry, tech stack, and signals to compute a lead score."
              }
            </div>
          )}

          {/* Generate button */}
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !form.company_id}
            className={cn(
              "w-full py-3 rounded-xl text-sm font-bold transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]",
              activeTabConfig.activeBg,
              "text-white shadow-sm"
            )}
          >
            {mutation.isPending ? (
              <><Loader2 size={15} className="animate-spin" /> Generating...</>
            ) : (
              <><Zap size={15} /> Generate with AI</>
            )}
          </button>
        </div>

        {/* ── RIGHT: Output ────────────────────────────────────────── */}
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-white/[0.06]">
            <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <Sparkles size={15} className="text-purple-500" />
              AI Output
            </h2>
            {result && fullEmailText && (
              <CopyBtn text={fullEmailText} />
            )}
          </div>

          {/* States */}
          {mutation.isPending && <ThinkingState />}
          {!result && !mutation.isPending && <EmptyOutput activeTab={activeTab} />}

          {/* Results */}
          {result && !mutation.isPending && (
            <div className="space-y-3 animate-fade-in">

              {/* Subject line */}
              {result.subject && (
                <OutputBlock
                  label="Subject Line"
                  icon={AtSign}
                  iconClass="text-purple-500"
                  bgClass="bg-purple-50/50 dark:bg-purple-500/5 border-purple-100 dark:border-purple-500/15"
                  copyText={result.subject}
                >
                  <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    {result.subject}
                  </p>
                </OutputBlock>
              )}

              {/* Personalized opening */}
              {result.personalized_first_line && (
                <OutputBlock
                  label="Personalized Opening"
                  icon={Sparkles}
                  iconClass="text-blue-500"
                  bgClass="bg-blue-50/50 dark:bg-blue-500/5 border-blue-100 dark:border-blue-500/15"
                  copyText={result.personalized_first_line}
                >
                  <p className="text-sm text-gray-700 dark:text-gray-300 italic leading-relaxed">
                    &ldquo;{result.personalized_first_line}&rdquo;
                  </p>
                </OutputBlock>
              )}

              {/* Email body */}
              {result.body && (
                <OutputBlock
                  label="Email Body"
                  icon={Mail}
                  iconClass="text-gray-500"
                  bgClass="bg-gray-50 dark:bg-white/[0.03] border-gray-200 dark:border-white/[0.06]"
                  copyText={result.body}
                >
                  <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap leading-relaxed">
                    {result.body}
                  </p>
                </OutputBlock>
              )}

              {/* Company summary */}
              {result.summary && (
                <OutputBlock
                  label="Summary"
                  icon={Bot}
                  iconClass="text-green-600"
                  bgClass="bg-green-50/50 dark:bg-green-500/5 border-green-100 dark:border-green-500/15"
                  copyText={result.summary}
                >
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    {result.summary}
                  </p>
                </OutputBlock>
              )}

              {/* Key insights */}
              {result.key_insights?.length > 0 && (
                <OutputBlock
                  label="Key Insights"
                  icon={Lightbulb}
                  iconClass="text-amber-500"
                  bgClass="bg-amber-50/50 dark:bg-amber-500/5 border-amber-100 dark:border-amber-500/15"
                  copyText={result.key_insights.join("\n")}
                >
                  <ul className="space-y-1.5">
                    {result.key_insights.map((ins: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <span className="text-amber-500 font-bold shrink-0">•</span>
                        {ins}
                      </li>
                    ))}
                  </ul>
                </OutputBlock>
              )}

              {/* AI Score */}
              {result.ai_lead_score !== undefined && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className={cn("p-4 rounded-2xl text-center border", scoreBg(result.ai_lead_score))}>
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <Target size={14} />
                        <span className="text-xs font-semibold uppercase tracking-wide">Lead Score</span>
                      </div>
                      <div className="text-4xl font-black">{Math.round(result.ai_lead_score)}</div>
                      <div className="text-xs mt-1 opacity-70">out of 100</div>
                    </div>
                    <div className={cn("p-4 rounded-2xl text-center border", scoreBg(result.buying_intent_score))}>
                      <div className="flex items-center justify-center gap-1 mb-1">
                        <TrendingUp size={14} />
                        <span className="text-xs font-semibold uppercase tracking-wide">Intent Score</span>
                      </div>
                      <div className="text-4xl font-black">{Math.round(result.buying_intent_score)}</div>
                      <div className="text-xs mt-1 opacity-70">out of 100</div>
                    </div>
                  </div>

                  {result.recommendation && (
                    <div className="flex items-start gap-2.5 p-3.5 bg-blue-50 dark:bg-blue-500/10 border border-blue-100 dark:border-blue-500/20 rounded-xl">
                      <Lightbulb size={14} className="text-blue-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                        {result.recommendation}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
