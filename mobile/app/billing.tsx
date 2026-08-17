import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Linking } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { billingApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";

const PLANS = [
  { name: "Free", price: "$0", searches: "50/mo", ai: "5 credits", color: "#64748b" },
  { name: "Starter", price: "$49", searches: "500/mo", ai: "50 credits", color: colors.primary },
  { name: "Pro", price: "$149", searches: "5,000/mo", ai: "500 credits", color: colors.purple },
  { name: "Enterprise", price: "$499", searches: "Unlimited", ai: "Unlimited", color: "#f59e0b" },
];

export default function BillingScreen() {
  const router = useRouter();

  const { data: sub, isLoading } = useQuery({
    queryKey: ["subscription"],
    queryFn: async () => {
      try { return (await billingApi.getSubscription()).data; } catch { return null; }
    },
  });

  const { data: plans } = useQuery({
    queryKey: ["plans"],
    queryFn: async () => {
      try { return (await billingApi.getPlans()).data; } catch { return PLANS; }
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={typography.h2}>Billing & Plans</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 100 }}>
        {/* Current Plan */}
        {sub && (
          <View style={styles.currentCard}>
            <View style={styles.currentHeader}>
              <View>
                <Text style={styles.currentLabel}>Current Plan</Text>
                <Text style={styles.currentPlan}>{sub.plan?.charAt(0).toUpperCase() + sub.plan?.slice(1)}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: sub.status === "active" ? colors.successBg : colors.errorBg }]}>
                <Text style={[styles.statusText, { color: sub.status === "active" ? colors.success : colors.error }]}>
                  {sub.status?.toUpperCase()}
                </Text>
              </View>
            </View>
            <View style={styles.usageRow}>
              <UsageStat label="Searches" used={sub.searches_used} total={sub.monthly_search_limit} />
              <UsageStat label="Exports" used={sub.exports_used} total={sub.monthly_export_limit} />
              <UsageStat label="AI Credits" used={sub.ai_used} total={sub.monthly_ai_limit} />
            </View>
            {sub.current_period_end && (
              <Text style={styles.renewText}>
                Renews {new Date(sub.current_period_end).toLocaleDateString()}
              </Text>
            )}
          </View>
        )}

        {isLoading && <ActivityIndicator color={colors.primary} />}

        {/* Upgrade note */}
        <View style={styles.upgradeNote}>
          <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
          <Text style={styles.upgradeText}>To upgrade your plan, visit the web dashboard at leadgen.com/dashboard/billing</Text>
        </View>

        {/* Plans */}
        <Text style={styles.sectionTitle}>Available Plans</Text>
        {PLANS.map((plan) => (
          <View key={plan.name} style={[styles.planCard, sub?.plan === plan.name.toLowerCase() && styles.planCardActive]}>
            <View style={[styles.planIcon, { backgroundColor: plan.color + "22" }]}>
              <Ionicons name="diamond-outline" size={20} color={plan.color} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={styles.planName}>{plan.name}</Text>
                {sub?.plan === plan.name.toLowerCase() && (
                  <View style={[styles.activeBadge, { backgroundColor: plan.color + "22" }]}>
                    <Text style={[styles.activeBadgeText, { color: plan.color }]}>Current</Text>
                  </View>
                )}
              </View>
              <Text style={styles.planMeta}>{plan.searches} searches · {plan.ai}</Text>
            </View>
            <Text style={[styles.planPrice, { color: plan.color }]}>{plan.price}<Text style={styles.planPer}>/mo</Text></Text>
          </View>
        ))}

        <TouchableOpacity
          style={styles.webBtn}
          onPress={() => Linking.openURL("http://localhost:3001/dashboard/billing")}
        >
          <Ionicons name="open-outline" size={16} color="#fff" />
          <Text style={styles.webBtnText}>Manage Billing on Web</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function UsageStat({ label, used, total }: { label: string; used: number; total: number }) {
  const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;
  const over80 = pct > 80;
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 11, color: colors.textMuted, marginBottom: 4 }}>{label}</Text>
      <Text style={[styles.usageNum, { color: over80 ? colors.error : colors.textPrimary }]}>{used}<Text style={{ fontSize: 11, color: colors.textMuted }}>/{total}</Text></Text>
      <View style={styles.usageTrack}>
        <View style={[styles.usageFill, { width: `${pct}%` as any, backgroundColor: over80 ? colors.error : colors.primary }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center" },
  currentCard: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.primary + "44" },
  currentHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: spacing.md },
  currentLabel: { fontSize: 11, color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8 },
  currentPlan: { fontSize: 24, fontWeight: "800", color: colors.textPrimary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  statusText: { fontSize: 11, fontWeight: "700" },
  usageRow: { flexDirection: "row", gap: 16 },
  usageNum: { fontSize: 16, fontWeight: "700" },
  usageTrack: { height: 4, backgroundColor: colors.bgInput, borderRadius: 2, marginTop: 4 },
  usageFill: { height: 4, borderRadius: 2 },
  renewText: { fontSize: 12, color: colors.textMuted, marginTop: spacing.md },
  upgradeNote: { flexDirection: "row", gap: 10, backgroundColor: colors.infoBg, borderRadius: radius.lg, padding: spacing.md, alignItems: "flex-start" },
  upgradeText: { fontSize: 13, color: colors.primary, flex: 1, lineHeight: 18 },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  planCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  planCardActive: { borderColor: colors.primary + "66", backgroundColor: colors.infoBg },
  planIcon: { width: 42, height: 42, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  planName: { fontSize: 15, fontWeight: "700", color: colors.textPrimary },
  planMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  planPrice: { fontSize: 20, fontWeight: "800" },
  planPer: { fontSize: 12, color: colors.textMuted, fontWeight: "400" },
  activeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  activeBadgeText: { fontSize: 11, fontWeight: "700" },
  webBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: colors.primary, borderRadius: radius.xl, padding: 16 },
  webBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
