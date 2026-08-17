"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, List, Mail, ArrowRight, CheckCircle, Chrome } from "lucide-react";
import Link from "next/link";

const steps = [
  {
    step: 1,
    icon: <Search size={28} className="text-blue-500" />,
    title: "Search for Leads",
    desc: "Use our powerful search to find companies by industry, location, size, and more.",
    action: "Try Lead Search",
    href: "/dashboard/search",
    tip: "Start with your target industry and country for best results.",
    color: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
  },
  {
    step: 2,
    icon: <List size={28} className="text-green-500" />,
    title: "Save to a List",
    desc: "Organize your leads into saved lists — by campaign, region, or priority.",
    action: "Create a List",
    href: "/dashboard/lists",
    tip: "You can also add leads directly from search results.",
    color: "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
  },
  {
    step: 3,
    icon: <Mail size={28} className="text-purple-500" />,
    title: "Generate Cold Email",
    desc: "Pick a company and let AI write a personalized cold email in seconds.",
    action: "Open AI Tools",
    href: "/dashboard/ai",
    tip: "Add your value proposition for a more tailored email.",
    color: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800",
  },
];

export default function OnboardingPage() {
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const router = useRouter();

  const markDone = (step: number) => {
    setCompleted(prev => new Set([...prev, step]));
  };

  const allDone = completed.size >= steps.length;

  return (
    <div className="max-w-2xl mx-auto py-8">
      {/* Header */}
      <div className="text-center mb-10">
        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center font-bold text-white text-2xl mx-auto mb-4">L</div>
        <h1 className="text-3xl font-black text-gray-900 dark:text-white">Welcome to LeadGen SaaS 🎉</h1>
        <p className="text-gray-500 mt-2">Let&apos;s get you started in 3 simple steps</p>
      </div>

      {/* Progress */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s.step} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              completed.has(s.step)
                ? "bg-green-500 text-white"
                : "bg-gray-200 dark:bg-gray-700 text-gray-500"
            }`}>
              {completed.has(s.step) ? <CheckCircle size={16} /> : s.step}
            </div>
            {i < steps.length - 1 && (
              <div className={`w-12 h-1 rounded-full transition-all ${
                completed.has(s.step) ? "bg-green-400" : "bg-gray-200 dark:bg-gray-700"
              }`} />
            )}
          </div>
        ))}
      </div>

      {/* Steps */}
      <div className="space-y-4">
        {steps.map(s => (
          <div key={s.step} className={`border rounded-2xl p-5 transition-all ${s.color} ${completed.has(s.step) ? "opacity-60" : ""}`}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-white dark:bg-gray-800 rounded-xl flex items-center justify-center shadow-sm shrink-0">
                {s.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">Step {s.step}</span>
                  {completed.has(s.step) && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Completed ✓</span>
                  )}
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">{s.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">{s.desc}</p>
                <p className="text-gray-400 text-xs mt-2">💡 {s.tip}</p>
              </div>
              <Link href={s.href}
                onClick={() => markDone(s.step)}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shrink-0">
                {s.action} <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Chrome Extension promo */}
      <div className="mt-6 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-5 text-white">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
            <Chrome size={22} />
          </div>
          <div className="flex-1">
            <p className="font-bold">Pro Tip: Install the Chrome Extension</p>
            <p className="text-blue-100 text-sm mt-0.5">Capture leads from LinkedIn with 1 click while browsing</p>
          </div>
          <Link href="/dashboard/settings"
            className="px-4 py-2 bg-white text-blue-700 rounded-lg text-sm font-bold hover:bg-blue-50 transition-colors shrink-0">
            Learn More
          </Link>
        </div>
      </div>

      {allDone && (
        <div className="mt-6 text-center">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-2xl p-6">
            <CheckCircle size={40} className="text-green-500 mx-auto mb-3" />
            <h3 className="font-black text-xl text-gray-900 dark:text-white">You&apos;re all set! 🚀</h3>
            <p className="text-gray-500 mt-1 mb-4">You&apos;ve completed the onboarding. Time to generate some leads!</p>
            <button onClick={() => router.push("/dashboard")}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors">
              Go to Dashboard →
            </button>
          </div>
        </div>
      )}

      {!allDone && (
        <div className="mt-6 text-center">
          <button onClick={() => router.push("/dashboard")}
            className="text-gray-400 hover:text-gray-600 text-sm underline">
            Skip onboarding →
          </button>
        </div>
      )}
    </div>
  );
}
