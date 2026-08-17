"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { billingApi } from "@/lib/api";
import { Check, Loader2, CreditCard, Zap, Building2, Rocket, Star } from "lucide-react";
import toast from "react-hot-toast";
import { formatCurrency, formatDate } from "@/lib/utils";

const PLAN_ICONS: any = { free: Star, starter: Rocket, pro: Zap, enterprise: Building2 };
const PLAN_COLORS: any = {
  free: "border-gray-200 dark:border-gray-700",
  starter: "border-blue-200 dark:border-blue-800",
  pro: "border-purple-400 dark:border-purple-600 ring-2 ring-purple-400",
  enterprise: "border-emerald-200 dark:border-emerald-800",
};
const PLAN_BTN: any = {
  free: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700",
  starter: "bg-blue-600 text-white hover:bg-blue-700",
  pro: "bg-purple-600 text-white hover:bg-purple-700",
  enterprise: "bg-emerald-600 text-white hover:bg-emerald-700",
};

export default function BillingPage() {
  const { data: plans } = useQuery({ queryKey: ["plans"], queryFn: async () => (await billingApi.getPlans()).data });
  const { data: sub } = useQuery({ queryKey: ["subscription"], queryFn: async () => (await billingApi.getSubscription()).data });
  const { data: payments } = useQuery({ queryKey: ["payments"], queryFn: async () => (await billingApi.getPayments()).data });

  const checkoutMutation = useMutation({
    mutationFn: (plan: string) => billingApi.createCheckout({ plan, billing_cycle: "monthly" }),
    onSuccess: (res) => { window.location.href = res.data.checkout_url; },
    onError: () => toast.error("Failed to create checkout session"),
  });

  const cancelMutation = useMutation({
    mutationFn: () => billingApi.cancelSubscription(),
    onSuccess: () => toast.success("Subscription will cancel at period end"),
    onError: () => toast.error("Failed to cancel subscription"),
  });

  const usagePercent = (used: number, limit: number) => limit > 0 ? Math.min((used / limit) * 100, 100) : 0;

  return (
    <div className="space-y-8 max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Billing & Plans</h1>

      {/* Current Plan */}
      {sub && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
          <h2 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <CreditCard size={18} /> Current Plan
          </h2>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold text-gray-900 dark:text-white capitalize">{sub.plan}</span>
                <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${sub.status === "active" ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400" : "bg-red-100 text-red-600"}`}>
                  {sub.status}
                </span>
                {sub.cancel_at_period_end && (
                  <span className="px-2 py-0.5 bg-orange-100 text-orange-600 text-xs rounded-full">Cancels at period end</span>
                )}
              </div>
              {sub.current_period_end && (
                <p className="text-sm text-gray-500 mt-1">Renews: {formatDate(sub.current_period_end)}</p>
              )}
            </div>

            {sub.plan !== "free" && !sub.cancel_at_period_end && (
              <button onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}
                className="px-4 py-2 text-sm text-red-600 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors flex items-center gap-1">
                {cancelMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                Cancel Plan
              </button>
            )}
          </div>

          {/* Usage bars */}
          <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            {[
              { label: "Searches", used: sub.searches_used, limit: sub.monthly_search_limit },
              { label: "Exports", used: sub.exports_used, limit: sub.monthly_export_limit },
              { label: "AI Credits", used: sub.ai_used, limit: sub.monthly_ai_limit },
            ].map((u) => (
              <div key={u.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-500">{u.label}</span>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{u.used} / {u.limit === 99999 ? "∞" : u.limit}</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${usagePercent(u.used, u.limit) > 80 ? "bg-red-500" : "bg-blue-500"}`}
                    style={{ width: `${usagePercent(u.used, u.limit)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plans */}
      <div>
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Available Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(plans || []).map((plan: any) => {
            const Icon = PLAN_ICONS[plan.name] || Star;
            const isCurrent = sub?.plan === plan.name;
            return (
              <div key={plan.name}
                className={`bg-white dark:bg-gray-900 rounded-xl border p-5 flex flex-col ${PLAN_COLORS[plan.name]} ${plan.name === "pro" ? "relative" : ""}`}>
                {plan.name === "pro" && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-xs px-3 py-0.5 rounded-full font-semibold">
                    Most Popular
                  </div>
                )}
                <div className="mb-3">
                  <Icon size={20} className={plan.name === "pro" ? "text-purple-500" : "text-gray-400"} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white capitalize">{plan.name}</h3>
                <div className="mt-1 mb-3">
                  <span className="text-2xl font-bold text-gray-900 dark:text-white">${plan.price_monthly}</span>
                  <span className="text-xs text-gray-500">/mo</span>
                </div>
                <ul className="space-y-1.5 flex-1 mb-4">
                  {plan.features.map((f: string) => (
                    <li key={f} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                      <Check size={12} className="text-green-500 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                {isCurrent ? (
                  <div className="py-2 text-center text-sm font-semibold text-gray-500 bg-gray-100 dark:bg-gray-800 rounded-lg">
                    Current Plan
                  </div>
                ) : (
                  <button
                    onClick={() => plan.name !== "free" && checkoutMutation.mutate(plan.name)}
                    disabled={plan.name === "free" || checkoutMutation.isPending}
                    className={`py-2 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-1 disabled:opacity-60 ${PLAN_BTN[plan.name]}`}>
                    {checkoutMutation.isPending && <Loader2 size={13} className="animate-spin" />}
                    {plan.name === "free" ? "Default" : "Upgrade"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment History */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-6">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Payment History</h2>
        {(!payments || payments.length === 0) ? (
          <p className="text-sm text-gray-400 text-center py-6">No payments yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-gray-500 border-b border-gray-100 dark:border-gray-800">
                  <th className="pb-2">Date</th>
                  <th className="pb-2">Plan</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {payments.map((p: any) => (
                  <tr key={p.id}>
                    <td className="py-2 text-gray-700 dark:text-gray-300">{formatDate(p.created_at)}</td>
                    <td className="py-2 capitalize text-gray-600 dark:text-gray-400">{p.plan || "-"}</td>
                    <td className="py-2 font-medium text-gray-900 dark:text-white">{formatCurrency(p.amount, p.currency)}</td>
                    <td className="py-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.status === "succeeded" ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400" : "bg-red-100 text-red-600"}`}>
                        {p.status}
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
