"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search, List, Mail, ArrowRight,
  CheckCircle2, Chrome, Sparkles,
  Rocket, Target, Trophy, ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";

// ── Steps config ───────────────────────────────────────────────────────────────
const STEPS = [
  {
    step:    1,
    icon:    Search,
    title:   "Search for Leads",
    desc:    "Use our powerful search to find companies by industry, location, size, and more.",
    action:  "Try Lead Search",
    href:    "/dashboard/search",
    tip:     "Start with your target industry and country for best results.",
    iconColor:  "text-blue-500",
    iconBg:     "bg-blue-50 dark:bg-blue-500/10",
    cardBg:     "bg-blue-50/60 dark:bg-blue-500/5",
    cardBorder: "border-blue-200 dark:border-blue-500/20",
    dotColor:   "bg-blue-500",
    btnClass:   "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20",
  },
  {
    step:    2,
    icon:    List,
    title:   "Save to a List",
    desc:    "Organize your leads into saved lists — by campaign, region, or priority.",
    action:  "Create a List",
    href:    "/dashboard/lists",
    tip:     "You can also add leads directly from search results.",
    iconColor:  "text-emerald-500",
    iconBg:     "bg-emerald-50 dark:bg-emerald-500/10",
    cardBg:     "bg-emerald-50/60 dark:bg-emerald-500/5",
    cardBorder: "border-emerald-200 dark:border-emerald-500/20",
    dotColor:   "bg-emerald-500",
    btnClass:   "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20",
  },
  {
    step:    3,
    icon:    Mail,
    title:   "Generate Cold Email",
    desc:    "Pick a company and let AI write a personalized cold email in seconds.",
    action:  "Open AI Tools",
    href:    "/dashboard/ai",
    tip:     "Add your value proposition for a more tailored email.",
    iconColor:  "text-purple-500",
    iconBg:     "bg-purple-50 dark:bg-purple-500/10",
    cardBg:     "bg-purple-50/60 dark:bg-purple-500/5",
    cardBorder: "border-purple-200 dark:border-purple-500/20",
    dotColor:   "bg-purple-500",
    btnClass:   "bg-purple-600 hover:bg-purple-700 shadow-purple-500/20",
  },
] as const;

// ── Confetti burst ─────────────────────────────────────────────────────────────
function fireConfetti() {
  // First burst — center
  confetti({
    particleCount: 120,
    spread:        80,
    origin:        { x: 0.5, y: 0.55 },
    colors:        ["#3B82F6", "#10B981", "#8B5CF6", "#F59E0B", "#EF4444", "#06B6D4"],
    ticks:         200,
  });

  // Slight delay — left side
  setTimeout(() => {
    confetti({
      particleCount: 60,
      angle:         60,
      spread:        55,
      origin:        { x: 0, y: 0.6 },
      colors:        ["#3B82F6", "#10B981", "#8B5CF6"],
    });
  }, 150);

  // Slight delay — right side
  setTimeout(() => {
    confetti({
      particleCount: 60,
      angle:         120,
      spread:        55,
      origin:        { x: 1, y: 0.6 },
      colors:        ["#F59E0B", "#EF4444", "#06B6D4"],
    });
  }, 300);
}

// ── Progress bar ───────────────────────────────────────────────────────────────
function ProgressBar({ total, done }: { total: number; done: number }) {
  const pct = Math.round((done / total) * 100);
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          Progress
        </span>
        <span className={cn(
          "text-xs font-bold",
          pct === 100 ? "text-green-500" : "text-blue-600 dark:text-blue-400"
        )}>
          {done}/{total} steps
        </span>
      </div>
      <div className="h-2 bg-gray-100 dark:bg-white/[0.07] rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700 ease-out",
            pct === 100
              ? "bg-gradient-to-r from-green-400 to-emerald-500"
              : "bg-gradient-to-r from-blue-500 to-indigo-500"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Step dots ──────────────────────────────────────────────────────────────────
function StepDots({
  steps, completed, current,
}: {
  steps:     typeof STEPS;
  completed: Set<number>;
  current:   number;
}) {
  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((s, i) => {
        const isDone    = completed.has(s.step);
        const isActive  = current === s.step;

        return (
          <div key={s.step} className="flex items-center gap-2">
            <div className={cn(
              "w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300",
              isDone
                ? "bg-green-500 text-white shadow-md shadow-green-500/30"
                : isActive
                ? cn("text-white shadow-md", s.dotColor.replace("bg-", "bg-"), "shadow-blue-500/30")
                : "bg-gray-200 dark:bg-white/[0.08] text-gray-400"
            )}
              style={isActive && !isDone
                ? { backgroundColor: s.dotColor === "bg-blue-500"   ? "#3B82F6"
                                    : s.dotColor === "bg-emerald-500" ? "#10B981"
                                    : "#8B5CF6" }
                : undefined
              }
            >
              {isDone
                ? <CheckCircle2 size={17} />
                : <span>{s.step}</span>
              }
            </div>

            {/* Connector line */}
            {i < steps.length - 1 && (
              <div className={cn(
                "w-16 h-1 rounded-full transition-all duration-500",
                isDone
                  ? "bg-green-400"
                  : "bg-gray-200 dark:bg-white/[0.08]"
              )} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const router    = useRouter();
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [currentStep, setCurrentStep] = useState(1);
  const confettiFired = useRef(false);

  const allDone = completed.size >= STEPS.length;

  // Fire confetti exactly once when all steps are done
  useEffect(() => {
    if (allDone && !confettiFired.current) {
      confettiFired.current = true;
      // Small delay so DOM settles first
      setTimeout(fireConfetti, 200);
    }
  }, [allDone]);

  const markDone = useCallback((step: number) => {
    setCompleted(prev => {
      const next = new Set([...prev, step]);
      return next;
    });
    // Advance to next step automatically
    if (step < STEPS.length) {
      setCurrentStep(step + 1);
    }
  }, []);

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">

      {/* ── Top header ──────────────────────────────────────────────── */}
      <div className="text-center mb-8">
        <div className="relative inline-block mb-4">
          {/* Glow ring */}
          <div className="absolute inset-0 bg-blue-500/20 rounded-2xl blur-lg scale-110" />
          <div className="relative w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center font-black text-white text-2xl shadow-lg shadow-blue-500/30">
            L
          </div>
        </div>

        <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">
          Welcome to LeadGen! 🎉
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">
          Let&apos;s get you up and running in 3 simple steps
        </p>
      </div>

      {/* ── Progress bar ────────────────────────────────────────────── */}
      <div className="mb-6">
        <ProgressBar total={STEPS.length} done={completed.size} />
      </div>

      {/* ── Step dots ────────────────────────────────────────────────── */}
      <div className="mb-8">
        <StepDots steps={STEPS} completed={completed} current={currentStep} />
      </div>

      {/* ── Step cards ───────────────────────────────────────────────── */}
      <div className="space-y-4">
        {STEPS.map(s => {
          const Icon    = s.icon;
          const isDone  = completed.has(s.step);
          const isNext  = currentStep === s.step && !isDone;

          return (
            <div
              key={s.step}
              className={cn(
                "border rounded-2xl p-5 transition-all duration-300",
                s.cardBg,
                s.cardBorder,
                isDone && "opacity-60 scale-[0.99]",
                isNext && "ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#080b12]",
                isNext && s.dotColor === "bg-blue-500"    && "ring-blue-400",
                isNext && s.dotColor === "bg-emerald-500" && "ring-emerald-400",
                isNext && s.dotColor === "bg-purple-500"  && "ring-purple-400",
              )}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center shadow-sm shrink-0",
                  s.iconBg
                )}>
                  <Icon size={22} className={s.iconColor} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                      Step {s.step}
                    </span>
                    {isDone && (
                      <span className="flex items-center gap-1 text-xs bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400 px-2 py-0.5 rounded-full font-semibold">
                        <CheckCircle2 size={11} /> Completed
                      </span>
                    )}
                    {isNext && (
                      <span className="flex items-center gap-1 text-xs bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full font-semibold animate-pulse">
                        <Sparkles size={10} /> Up next
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-gray-900 dark:text-white text-base">
                    {s.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mt-1 leading-relaxed">
                    {s.desc}
                  </p>
                  <p className="text-gray-400 text-xs mt-1.5 flex items-center gap-1">
                    💡 {s.tip}
                  </p>
                </div>

                {/* CTA button */}
                <Link
                  href={s.href}
                  onClick={() => markDone(s.step)}
                  className={cn(
                    "flex items-center gap-1.5 px-4 py-2.5 text-white rounded-xl text-sm font-bold transition-all duration-150 shrink-0 shadow-sm active:scale-95",
                    isDone
                      ? "bg-green-500 hover:bg-green-600 shadow-green-500/20"
                      : cn(s.btnClass, "shadow-sm")
                  )}
                >
                  {isDone ? (
                    <><CheckCircle2 size={14} /> Done</>
                  ) : (
                    <>{s.action} <ArrowRight size={14} /></>
                  )}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Chrome Extension promo ──────────────────────────────────── */}
      <div className="mt-6 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 rounded-2xl p-5 text-white shadow-lg shadow-blue-500/20 relative overflow-hidden">
        {/* BG decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />

        <div className="relative flex items-center gap-4 flex-wrap">
          <div className="w-11 h-11 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
            <Chrome size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold">Pro Tip: Install the Chrome Extension</p>
            <p className="text-blue-200 text-sm mt-0.5">
              Capture leads from LinkedIn with 1 click while browsing
            </p>
          </div>
          <Link
            href="/dashboard/settings"
            className="flex items-center gap-1.5 px-4 py-2 bg-white text-blue-700 rounded-xl text-sm font-bold hover:bg-blue-50 transition-colors shrink-0"
          >
            Learn More <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {/* ── Completion card ──────────────────────────────────────────── */}
      {allDone && (
        <div className="mt-6 animate-fade-in">
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-500/10 dark:to-emerald-500/5 border border-green-200 dark:border-green-500/20 rounded-2xl p-8 text-center shadow-sm">
            {/* Trophy icon */}
            <div className="relative inline-block mb-4">
              <div className="absolute inset-0 bg-yellow-400/30 rounded-2xl blur-lg scale-110" />
              <div className="relative w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-400 rounded-2xl flex items-center justify-center shadow-lg shadow-yellow-400/30 mx-auto">
                <Trophy size={28} className="text-white" />
              </div>
            </div>

            <h3 className="font-black text-2xl text-gray-900 dark:text-white mb-2">
              You&apos;re all set! 🚀
            </h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 max-w-xs mx-auto">
              You&apos;ve completed the onboarding. Time to generate some leads and close deals!
            </p>

            {/* Stats row */}
            <div className="flex items-center justify-center gap-4 mb-6">
              {[
                { icon: Target,  label: "Leads found",   val: "0" },
                { icon: Rocket,  label: "Lists created",  val: "0" },
                { icon: Mail,    label: "Emails sent",    val: "0" },
              ].map(item => (
                <div key={item.label} className="text-center">
                  <item.icon size={18} className="text-gray-400 mx-auto mb-1" />
                  <p className="text-lg font-black text-gray-900 dark:text-white">{item.val}</p>
                  <p className="text-xs text-gray-400">{item.label}</p>
                </div>
              ))}
            </div>

            <button
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold text-sm hover:opacity-90 transition-opacity shadow-md shadow-blue-500/20 active:scale-95"
            >
              Go to Dashboard <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Skip button ──────────────────────────────────────────────── */}
      {!allDone && (
        <div className="mt-6 text-center">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm transition-colors underline underline-offset-2"
          >
            Skip onboarding →
          </button>
        </div>
      )}
    </div>
  );
}
