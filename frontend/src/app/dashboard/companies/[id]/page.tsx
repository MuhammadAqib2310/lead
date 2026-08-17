"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { leadsApi, aiApi, favoritesApi } from "@/lib/api";
import { scoreColor, scoreBg } from "@/lib/utils";
import {
  Globe, Mail, Phone, MapPin, Users, TrendingUp, Building2,
  Linkedin, Twitter, Facebook, Instagram, Heart, Bot,
  Loader2, ChevronLeft, Star, Zap, Copy, Check,
} from "lucide-react";
import toast from "react-hot-toast";
import Link from "next/link";
import { useState } from "react";

function InfoRow({ icon: Icon, label, value, href }: any) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
      <Icon size={15} className="text-gray-400 shrink-0" />
      <span className="text-xs text-gray-500 w-24 shrink-0">{label}</span>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline truncate">{value}</a>
      ) : (
        <span className="text-sm text-gray-900 dark:text-gray-100 truncate">{value}</span>
      )}
    </div>
  );
}

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const companyId = parseInt(id);
  const [aiTab, setAiTab] = useState<"email" | "summary" | "score">("email");
  const [aiResult, setAiResult] = useState<any>(null);
  const [senderName, setSenderName] = useState("");
  const [senderCompany, setSenderCompany] = useState("");
  const [isFav, setIsFav] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: company, isLoading } = useQuery({
    queryKey: ["company", companyId],
    queryFn: async () => (await leadsApi.getCompany(companyId)).data,
  });

  const { data: contacts } = useQuery({
    queryKey: ["contacts", companyId],
    queryFn: async () => (await leadsApi.getContacts(companyId)).data,
  });

  const { data: favCheck } = useQuery({
    queryKey: ["fav-check", companyId],
    queryFn: async () => {
      const res = await favoritesApi.check(companyId);
      setIsFav(res.data.is_favorite);
      return res.data.is_favorite;
    },
  });

  const aiMutation = useMutation({
    mutationFn: async () => {
      if (aiTab === "email") {
        const res = await aiApi.coldEmail({
          company_id: companyId,
          sender_name: senderName || "Your Name",
          sender_company: senderCompany || "Your Company",
        });
        return res.data;
      } else if (aiTab === "summary") {
        const res = await aiApi.companySummary({ company_id: companyId });
        return res.data;
      } else {
        const res = await aiApi.score({ company_id: companyId });
        return res.data;
      }
    },
    onSuccess: (data) => { setAiResult(data); toast.success("AI result generated!"); },
    onError: () => toast.error("AI generation failed. Check your plan limits."),
  });

  const toggleFav = async () => {
    try {
      if (isFav) { await favoritesApi.remove(companyId); setIsFav(false); toast.success("Removed from favorites"); }
      else { await favoritesApi.add(companyId); setIsFav(true); toast.success("Added to favorites"); }
    } catch { toast.error("Failed"); }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied!");
  };

  if (isLoading) return (
    <div className="space-y-4">
      <div className="h-32 skeleton rounded-xl" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-48 skeleton rounded-xl" />)}
      </div>
    </div>
  );

  if (!company) return <div className="text-center py-20 text-gray-400">Company not found</div>;

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Back */}
      <Link href="/dashboard/search" className="flex items-center gap-1 text-sm text-gray-500 hover:text-blue-600 transition-colors">
        <ChevronLeft size={16} /> Back to Search
      </Link>

      {/* Header Card */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-2xl shrink-0">
              {company.name[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{company.name}</h1>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {company.industry && (
                  <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-600 text-xs rounded-full">{company.industry}</span>
                )}
                {company.company_size && (
                  <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs rounded-full">{company.company_size}</span>
                )}
                {company.city && (
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <MapPin size={11} />{company.city}, {company.country}
                  </span>
                )}
              </div>
              {company.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-xl">{company.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button onClick={toggleFav}
              className={`p-2 rounded-lg border transition-colors ${isFav ? "bg-red-50 border-red-200 text-red-500" : "border-gray-200 dark:border-gray-700 text-gray-400 hover:text-red-500"}`}>
              <Heart size={18} fill={isFav ? "currentColor" : "none"} />
            </button>
            {company.website && (
              <a href={company.website} target="_blank" rel="noreferrer"
                className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors">
                <Globe size={14} /> Visit Website
              </a>
            )}
          </div>
        </div>

        {/* AI Scores */}
        {(company.ai_lead_score || company.buying_intent_score) && (
          <div className="flex gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <div className={`px-4 py-2 rounded-lg text-sm font-semibold ${scoreBg(company.ai_lead_score)}`}>
              <Star size={14} className="inline mr-1" />
              AI Lead Score: {Math.round(company.ai_lead_score)}
            </div>
            <div className={`px-4 py-2 rounded-lg text-sm font-semibold ${scoreBg(company.buying_intent_score)}`}>
              <Zap size={14} className="inline mr-1" />
              Buying Intent: {Math.round(company.buying_intent_score)}
            </div>
          </div>
        )}
      </div>

      {/* 3 columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Company Info */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Building2 size={16} /> Company Info
          </h2>
          <InfoRow icon={Mail} label="Email" value={company.email} href={company.email ? `mailto:${company.email}` : undefined} />
          <InfoRow icon={Phone} label="Phone" value={company.phone} />
          <InfoRow icon={Globe} label="Website" value={company.website} href={company.website} />
          <InfoRow icon={MapPin} label="Address" value={company.address} />
          <InfoRow icon={MapPin} label="City" value={company.city} />
          <InfoRow icon={MapPin} label="State" value={company.state} />
          <InfoRow icon={MapPin} label="Country" value={company.country} />
          <InfoRow icon={MapPin} label="ZIP" value={company.postal_code} />
          <InfoRow icon={Users} label="Employees" value={company.employee_range} />
          <InfoRow icon={TrendingUp} label="Revenue" value={company.revenue_range} />

          {/* Social */}
          <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            {company.linkedin && <a href={company.linkedin} target="_blank" rel="noreferrer" className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"><Linkedin size={16} /></a>}
            {company.twitter && <a href={company.twitter} target="_blank" rel="noreferrer" className="p-2 bg-sky-50 dark:bg-sky-950 text-sky-500 rounded-lg hover:bg-sky-100 transition-colors"><Twitter size={16} /></a>}
            {company.facebook && <a href={company.facebook} target="_blank" rel="noreferrer" className="p-2 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"><Facebook size={16} /></a>}
            {company.instagram && <a href={company.instagram} target="_blank" rel="noreferrer" className="p-2 bg-pink-50 dark:bg-pink-950 text-pink-500 rounded-lg hover:bg-pink-100 transition-colors"><Instagram size={16} /></a>}
          </div>
        </div>

        {/* Decision Makers */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Users size={16} /> Decision Makers
          </h2>
          {(!contacts || contacts.length === 0) ? (
            <p className="text-sm text-gray-400 text-center py-8">No contacts found</p>
          ) : (
            <div className="space-y-3">
              {contacts.map((c: any) => (
                <div key={c.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-sm text-gray-900 dark:text-white">{c.full_name}</p>
                      <p className="text-xs text-blue-600 dark:text-blue-400">{c.job_title}</p>
                    </div>
                    {c.is_decision_maker === 1 && (
                      <span className="px-2 py-0.5 bg-green-100 dark:bg-green-950 text-green-600 text-xs rounded-full font-medium">Key</span>
                    )}
                  </div>
                  <div className="mt-2 space-y-1">
                    {c.email && (
                      <a href={`mailto:${c.email}`} className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
                        <Mail size={11} />{c.email}
                      </a>
                    )}
                    {c.linkedin && (
                      <a href={c.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600">
                        <Linkedin size={11} />LinkedIn
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Tools */}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
            <Bot size={16} /> AI Tools
          </h2>

          {/* Tab buttons */}
          <div className="flex gap-1 mb-4 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
            {(["email", "summary", "score"] as const).map((tab) => (
              <button key={tab} onClick={() => { setAiTab(tab); setAiResult(null); }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors capitalize
                  ${aiTab === tab ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
                {tab === "email" ? "Cold Email" : tab === "summary" ? "Summary" : "Score"}
              </button>
            ))}
          </div>

          {aiTab === "email" && (
            <div className="space-y-2 mb-3">
              <input value={senderName} onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <input value={senderCompany} onChange={(e) => setSenderCompany(e.target.value)}
                placeholder="Your Company"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          )}

          <button onClick={() => aiMutation.mutate()} disabled={aiMutation.isPending}
            className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60">
            {aiMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Bot size={14} />}
            {aiMutation.isPending ? "Generating..." : "Generate with AI"}
          </button>

          {aiResult && (
            <div className="mt-3 p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg text-xs space-y-2 relative">
              <button onClick={() => copyToClipboard(JSON.stringify(aiResult, null, 2))}
                className="absolute top-2 right-2 p-1.5 bg-white dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-blue-600 transition-colors">
                {copied ? <Check size={12} /> : <Copy size={12} />}
              </button>
              {aiTab === "email" && aiResult.subject && (
                <>
                  <p className="font-semibold text-purple-700 dark:text-purple-400">Subject: {aiResult.subject}</p>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{aiResult.body}</p>
                </>
              )}
              {aiTab === "summary" && (
                <>
                  <p className="text-gray-700 dark:text-gray-300">{aiResult.summary}</p>
                  {aiResult.key_insights?.map((ins: string, i: number) => (
                    <p key={i} className="text-gray-600 dark:text-gray-400">• {ins}</p>
                  ))}
                </>
              )}
              {aiTab === "score" && (
                <>
                  <div className="flex gap-3">
                    <div className={`px-3 py-1 rounded-lg font-bold text-sm ${scoreBg(aiResult.ai_lead_score)}`}>
                      Lead: {Math.round(aiResult.ai_lead_score)}
                    </div>
                    <div className={`px-3 py-1 rounded-lg font-bold text-sm ${scoreBg(aiResult.buying_intent_score)}`}>
                      Intent: {Math.round(aiResult.buying_intent_score)}
                    </div>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 mt-1">{aiResult.recommendation}</p>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Company Summary */}
      {company.company_summary && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-5">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
            <Bot size={16} className="text-purple-500" /> AI Company Summary
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">{company.company_summary}</p>
        </div>
      )}
    </div>
  );
}
