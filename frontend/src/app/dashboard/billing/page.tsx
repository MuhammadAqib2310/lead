"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { billingApi } from "@/lib/api";
import {
  Check, Loader2, CreditCard, Zap, Building2,
  Rocket, Star, AlertTriangle, Calendar,
  Receipt, ArrowRight, Sparkles, Shield,
} from "lucide-react";
import toast from "react-hot-toast";
import { formatCurrency, formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

// ── Plan config ───────────────────────────────────────────────────────────────
const PLAN_CONFIG: Record<string, {
  icon:       React.ElementType;
  iconColor:  string;
  iconBg:     string;
  border:     string;
  ring?:      string;
  badge?:     string;
  badgeBg?:   string;
  btnClass:   string;
  highlight?: boolean;
}> = {
  free: {
    icon:      Star,
    iconColor: "text-gray-500",
    iconBg:    "bg-gray-100 dark:bg-gray-700",
    border:    "border-gray-200 dark:border-white/[0.08]",
    btnClass:  "bg-gray-100 dark:bg-white/[0.07] text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/[0.12]",
  },
  starter: {
    icon:      Rocket,
    iconColor: "text-blue-500",
    iconBg:    "bg-blue-50 dark:bg-blue-500/15",
    border:    "border-blue-200 dark:border-blue-500/30",
    btnClass:  "bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-500/20",
  },
  pro: {
    icon:       Zap,
    iconColor:  "text-purple-500",
    iconBg:     "bg-purple-50 dark:bg-purple-500/15",
    border:     "border-purple-400 dark:border-purple-500/50",
    ring:       "ring-2 ring-purple-400 dark:ring-purple-500/50",
    badge:      "Most Popular",
    badgeBg:    "bg-gradient-to-r from-purple-600 to-indigo-600",
    btnClass:   "bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:opacity-90 shadow-sm shadow-purple-500/30",
    highlight:  true,
  },
  enterprise: {
    icon:      Building2,
    iconColor: "text-emerald-500",
    iconBg:    "bg-emerald-50 dark:bg-emerald-500/15",
    border:    "border-emerald-200 dark:border-emerald-500/30",
    btnClass:  "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-500/20",
  },
};

// ── Animated usage bar ────────────────────────────────────────────────────────
function UsageBar({
  label, used, limit, icon: Icon, color,
}: {
  label:  string;
  used:   number;
  limit:  number;
  icon:   React.ElementType;
  color:  string;
}) {
  const isUnlimited = limit >= 99999;
  const pct         = isUnlimited ? 0 : Math.min((used / limit) * 100, 100);
  const isHigh      = pct > 80;
  const isMed       = pct > 60;

  const barColor = isHigh
    ? "bg-red-500"
    : isMed
    ? "bg-orange-400"
    : color;

  return (
    <div className="bg-gray-50 dark:bg-white/[0.03] rounded-2xl p-4 border border-gray-100 dark:border-white/[0.05]">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center", color === "bg-blue-500" ? "bg-blue-50 dark:bg-blue-500/10" : color === "bg-purple-500" ? "bg-purple-50 dark:bg-purple-500/10" : "bg-orange-50 dark:bg-orange-500/10")}>
            <Icon size={14} className={color === "bg-blue-500" ? "text-blue-500" : color === "bg-purple-500" ? "text-purple-500" : "text-orange-500"} />
          </div>
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
        </div>
        {isHigh && !isUnlimited && (
          <AlertTriangle size={14} className="text-red-500" />
        )}
      </div>

      {/* Numbers */}
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-2xl font-bold text-gray-900 dark:text-white">{used.toLocaleString()}</span>
        <span className="text-sm text-gray-400">/ {isUnlimited ? "∞" : limit.toLocaleString()}</span>
      </div>

      {/* Bar */}
      {!isUnlimited ? (
        <>
          <div className="h-2 bg-gray-200 dark:bg-white/[0.08] rounded-full overflow-hidden">
            <div
              className={cn("h-full rounded-full transition-all duration-700 ease-out", barColor)}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className={cn(
            "text-xs mt-1.5 font-medium",
            isHigh ? "text-red-500" : isMed ? "text-orange-500" : "text-gray-400"
          )}>
            {isHigh
              ? "Almost at limit!"
              : isMed
              ? `${Math.round(100 - pct)}% remaining`
              : `${Math.round(pct)}% used`
            }
          </p>
        </>
      ) : (
        <p className="text-xs text-emerald-500 font-medium mt-1">Unlimited</p>
      )}
    </div>
  );
}

// ── Plan card ─────────────────────────────────────────────────────────────────
function PlanCard({
  plan, isCurrent, onUpgrade, isLoading,
}: {
  plan:      any;
  isCurrent: boolean;
  onUpgrade: (name: string) => void;
  isLoading: boolean;
}) {
  const cfg = PLAN_CONFIG[plan.name] || PLAN_CONFIG.free;
  const Icon = cfg.icon;

  return (
    <div className={cn(
      "relative bg-white dark:bg-[#141b2d] rounded-2xl border p-5 flex flex-col transition-all duration-200",
      cfg.border,
      cfg.ring,
      cfg.highlight && "shadow-lg shadow-purple-500/10 dark:shadow-purple-500/20",
      !isCurrent && !cfg.highlight && "hover:shadow-md hover:border-blue-200 dark:hover:border-blue-500/30"
    )}>
      {/* "Most Popular" badge */}
      {cfg.badge && (
        <div className={cn(
          "absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-white text-[11px] font-bold shadow-md whitespace-nowrap",
          cfg.badgeBg
        )}>
          ✦ {cfg.badge}
        </div>
      )}

      {/* Icon */}
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", cfg.iconBg)}>
        <Icon size={18} className={cfg.iconColor} />
      </div>

      {/* Name */}
      <h3 className="font-bold text-gray-900 dark:text-white capitalize text-base">{plan.name}</h3>

      {/* Price */}
      <div className="flex items-baseline gap-0.5 mt-1 mb-4">
        <span className="text-3xl font-black text-gray-900 dark:text-white">${plan.price_monthly}</span>
        <span className="text-sm text-gray-400">/mo</span>
      </div>

      {/* Features */}
      <ul className="space-y-2 flex-1 mb-5">
        {(plan.features || []).map((f: string) => (
          <li key={f} className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
            <Check size={13} className="text-green-500 shrink-0 mt-0.5" />
            {f}
          </li>
        ))}
      </ul>

      {/* CTA */}
      {isCurrent ? (
        <div className="py-2.5 text-center text-sm font-semibold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-white/[0.05] rounded-xl flex items-center justify-center gap-1.5">
          <Shield size={13} className="text-green-500" /> Current Plan
        </div>
      ) : (
        <button
          onClick={() => plan.name !== "free" && onUpgrade(plan.name)}
          disabled={plan.name === "free" || isLoading}
          className={cn(
            "py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 flex items-center justify-center gap-1.5 disabled:opacity-50 active:scale-95",
            cfg.btnClass
          )}
        >
          {isLoading ? (
            <Loader2 size={13} className="animate-spin" />
          ) : plan.name === "free" ? (
            "Free Plan"
          ) : (
            <>Upgrade <ArrowRight size={13} /></>
          )}
        </button>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function BillingPage() {
  const { data: plans    } = useQuery({ queryKey: ["plans"],        queryFn: async () => (await billingApi.getPlans()).data           });
  const { data: sub      } = useQuery({ queryKey: ["subscription"], queryFn: async () => (await billingApi.getSubscription()).data    });
  const { data: payments } = useQuery({ queryKey: ["payments"],     queryFn: async () => (await billingApi.getPayments()).data        });

  const checkoutMutation = useMutation({
    mutationFn: (plan: string) => billingApi.createCheckout({ plan, billing_cycle: "monthly" }),
    onSuccess:  (res) => { window.location.href = res.data.checkout_url; },
    onError:    ()    => toast.error("Failed to create checkout session"),
  });

  const cancelMutation = useMutation({
    mutationFn: () => billingApi.cancelSubscription(),
    onSuccess:  () => toast.success("Subscription will cancel at period end"),
    onError:    () => toast.error("Failed to cancel"),
  });

  return (
    <div className="space-y-8 max-w-5xl">

      {/* ── Page header ──────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Billing & Plans</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage your subscription and usage</p>
      </div>

      {/* ── Current Plan card ─────────────────────────────────────────── */}
      {sub && (
        <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">

          {/* Header row */}
          <div className="flex items-start justify-between flex-wrap gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-blue-50 dark:bg-blue-500/10 rounded-xl flex items-center justify-center">
                <CreditCard size={20} className="text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-lg font-bold text-gray-900 dark:text-white capitalize">
                    {sub.plan} Plan
                  </span>
                  <span className={cn(
                    "px-2.5 py-0.5 text-xs rounded-full font-semibold",
                    sub.status === "active"
                      ? "bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400"
                      : "bg-red-100 text-red-600"
                  )}>
                    {sub.status === "active" ? "● Active" : sub.status}
                  </span>
                  {sub.cancel_at_period_end && (
                    <span className="px-2.5 py-0.5 bg-orange-100 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 text-xs rounded-full font-semibold">
                      Cancels at period end
                    </span>
                  )}
                </div>
                {sub.current_period_end && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1.5">
                    <Calendar size={12} />
                    Renews {formatDate(sub.current_period_end)}
                  </p>
                )}
              </div>
            </div>

            {/* Cancel button */}
            {sub.plan !== "free" && !sub.cancel_at_period_end && (
              <button
                onClick={() => cancelMutation.mutate()}
                disabled={cancelMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-2 text-sm text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors disabled:opacity-50"
              >
                {cancelMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                Cancel Plan
              </button>
            )}
          </div>

          {/* Usage bars */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <UsageBar
              label="Searches"
              used={sub.searches_used  || 0}
              limit={sub.monthly_search_limit || 0}
              icon={Sparkles}
              color="bg-blue-500"
            />
            <UsageBar
              label="Exports"
              used={sub.exports_used   || 0}
              limit={sub.monthly_export_limit || 0}
              icon={Receipt}
              color="bg-purple-500"
            />
            <UsageBar
              label="AI Credits"
              used={sub.ai_used        || 0}
              limit={sub.monthly_ai_limit || 0}
              icon={Zap}
              color="bg-orange-500"
            />
          </div>
        </div>
      )}

      {/* ── Plans grid ────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900 dark:text-white">Available Plans</h2>
          <span className="text-xs text-gray-400">Billed monthly · Cancel anytime</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          {(plans || []).map((plan: any) => (
            <PlanCard
              key={plan.name}
              plan={plan}
              isCurrent={sub?.plan === plan.name}
              onUpgrade={(name) => checkoutMutation.mutate(name)}
              isLoading={checkoutMutation.isPending}
            />
          ))}
        </div>

        {/* No plans loaded */}
        {(!plans || plans.length === 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-80 skeleton rounded-2xl" />
            ))}
          </div>
        )}
      </div>

      {/* ── Payment History ───────────────────────────────────────────── */}
      <div className="bg-white dark:bg-[#141b2d] rounded-2xl border border-gray-100 dark:border-white/[0.07] p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <Receipt size={17} className="text-gray-500" />
          <h2 className="font-semibold text-gray-900 dark:text-white">Payment History</h2>
        </div>

        {(!payments || payments.length === 0) ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-12 h-12 bg-gray-100 dark:bg-white/[0.05] rounded-2xl flex items-center justify-center mb-3">
              <Receipt size={20} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">No payments yet</p>
            <p className="text-xs text-gray-400 mt-0.5">Your billing history will appear here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-gray-100 dark:border-white/[0.06]">
                  {["Date", "Plan", "Amount", "Status"].map(h => (
                    <th key={h} className="pb-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {payments.map((p: any) => (
                  <tr
                    key={p.id}
                    className="border-b border-gray-50 dark:border-white/[0.04] last:border-0 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 text-gray-700 dark:text-gray-300">
                      {formatDate(p.created_at)}
                    </td>
                    <td className="py-3.5 capitalize text-gray-600 dark:text-gray-400">
                      {p.plan || "—"}
                    </td>
                    <td className="py-3.5 font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(p.amount, p.currency)}
                    </td>
                    <td className="py-3.5">
                      <span className={cn(
                        "px-2.5 py-1 rounded-full text-xs font-semibold",
                        p.status === "succeeded"
                          ? "bg-green-100 dark:bg-green-500/15 text-green-700 dark:text-green-400"
                          : "bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400"
                      )}>
                        {p.status === "succeeded" ? "✓ Paid" : p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
