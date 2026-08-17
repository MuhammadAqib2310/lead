import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { reportsApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

export default function ReportsScreen() {
  const router = useRouter();
  const { data, isLoading } = useQuery({ queryKey: ["weekly-report"], queryFn: async () => (await reportsApi.weekly()).data });

  const sendEmail = async () => {
    try { await reportsApi.sendWeeklyEmail(); Toast.show({ type: "success", text1: "Report emailed!" }); }
    catch { Toast.show({ type: "error", text1: "Failed to send" }); }
  };

  const w = data;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={typography.h2}>Weekly Report</Text>
        <TouchableOpacity onPress={sendEmail} style={styles.emailBtn}>
          <Ionicons name="mail-outline" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading ? <ActivityIndicator color={colors.primary} style={{ flex: 1 }} /> : w && (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 100 }}>
          {/* Stats */}
          <View style={styles.grid}>
            <StatBox label="Searches" value={w.searches.this_week} sub={`${w.searches.change >= 0 ? "+" : ""}${w.searches.change} vs last week`} color={colors.primary} icon="search" />
            <StatBox label="New Pipeline" value={w.pipeline.new_this_week} color={colors.success} icon="git-branch" />
            <StatBox label="Emails Sent" value={w.outreach.emails_sent} sub={`${w.outreach.reply_rate}% reply rate`} color="#f59e0b" icon="mail" />
            <StatBox label="Follow-ups Due" value={w.outreach.follow_ups_due} color={w.outreach.follow_ups_due > 0 ? colors.error : colors.textMuted} icon="alarm" />
          </View>

          {/* Pipeline breakdown */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pipeline by Stage</Text>
            {Object.entries(w.pipeline.by_stage || {}).map(([stage, count]) => (
              <View key={stage} style={styles.barRow}>
                <Text style={styles.barLabel}>{stage.replace(/_/g, " ")}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${Math.min(100, ((count as number) / (w.pipeline.total_leads || 1)) * 100)}%` }]} />
                </View>
                <Text style={styles.barCount}>{count as number}</Text>
              </View>
            ))}
          </View>

          {/* Outreach */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Outreach Summary</Text>
            {[
              ["Emails Sent", w.outreach.emails_sent],
              ["Replies", w.outreach.emails_replied],
              ["Reply Rate", `${w.outreach.reply_rate}%`],
              ["Follow-ups Due", w.outreach.follow_ups_due],
            ].map(([l, v]) => (
              <View key={l as string} style={styles.row}>
                <Text style={styles.rowLabel}>{l as string}</Text>
                <Text style={styles.rowValue}>{v}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.emailBigBtn} onPress={sendEmail}>
            <Ionicons name="mail-outline" size={18} color={colors.primary} />
            <Text style={styles.emailBigBtnText}>Email This Report to Me</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

function StatBox({ label, value, sub, color, icon }: any) {
  return (
    <View style={[styles.statBox, { borderLeftColor: color, borderLeftWidth: 3 }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.statVal, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {sub && <Text style={[styles.statSub, { color: value > 0 ? colors.success : colors.textMuted }]}>{sub}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center" },
  emailBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statBox: { width: "47%", backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border },
  statVal: { fontSize: 26, fontWeight: "800", marginTop: 6 },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  statSub: { fontSize: 11, marginTop: 2 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 13, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  barLabel: { fontSize: 12, color: colors.textSecondary, width: 90, textTransform: "capitalize" },
  barTrack: { flex: 1, height: 6, backgroundColor: colors.bgInput, borderRadius: 3 },
  barFill: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  barCount: { fontSize: 12, fontWeight: "700", color: colors.textPrimary, width: 24, textAlign: "right" },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.borderLight },
  rowLabel: { fontSize: 14, color: colors.textSecondary },
  rowValue: { fontSize: 14, fontWeight: "700", color: colors.textPrimary },
  emailBigBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: colors.infoBg, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.primary + "44" },
  emailBigBtnText: { fontSize: 15, fontWeight: "700", color: colors.primary },
});
