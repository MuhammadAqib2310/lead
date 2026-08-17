import { ScrollView, View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { dashboardApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { colors, spacing, radius, typography } from "@/lib/theme";

function StatCard({ icon, label, value, color }: any) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 3 }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "22" }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.statValue}>{value ?? 0}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const router = useRouter();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await dashboardApi.get()).data,
  });

  const s = data?.stats;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good day 👋</Text>
          <Text style={styles.name}>{user?.full_name || user?.email}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push("/(tabs)/more")} style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.full_name || user?.email || "U").charAt(0).toUpperCase()}
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <>
          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickRow}>
            {[
              { icon: "search", label: "Search Leads", route: "/(tabs)/search", color: colors.primary },
              { icon: "git-branch", label: "Pipeline", route: "/(tabs)/pipeline", color: colors.success },
              { icon: "mail", label: "Outreach", route: "/(tabs)/outreach", color: "#f59e0b" },
              { icon: "sparkles", label: "AI Tools", route: "/(tabs)/ai", color: colors.purple },
            ].map((a) => (
              <TouchableOpacity key={a.label} style={styles.quickCard} onPress={() => router.push(a.route as any)}>
                <View style={[styles.quickIcon, { backgroundColor: a.color + "22" }]}>
                  <Ionicons name={a.icon as any} size={22} color={a.color} />
                </View>
                <Text style={styles.quickLabel}>{a.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Stats */}
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <StatCard icon="business" label="Total Leads" value={s?.total_leads?.toLocaleString()} color={colors.primary} />
            <StatCard icon="search" label="Searches" value={s?.total_searches} color={colors.success} />
            <StatCard icon="heart" label="Favorites" value={s?.favorites_count} color="#f43f5e" />
            <StatCard icon="download" label="Exports" value={s?.export_count} color="#f59e0b" />
          </View>

          {/* Recent Searches */}
          {data?.recent_searches?.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Recent Searches</Text>
              <View style={styles.card}>
                {data.recent_searches.slice(0, 5).map((s: any) => (
                  <View key={s.id} style={styles.searchRow}>
                    <Ionicons name="time-outline" size={15} color={colors.textMuted} />
                    <Text style={styles.searchText} numberOfLines={1}>
                      {s.keyword || "All leads"}
                    </Text>
                    <Text style={styles.searchCount}>{s.result_count} results</Text>
                  </View>
                ))}
              </View>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingTop: 60, paddingBottom: 100 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.xl },
  greeting: { fontSize: 13, color: colors.textMuted },
  name: { fontSize: 20, fontWeight: "700", color: colors.textPrimary },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  sectionTitle: { fontSize: 13, fontWeight: "600", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 10, marginTop: spacing.lg },
  quickRow: { flexDirection: "row", gap: 10 },
  quickCard: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 12, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  quickIcon: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  quickLabel: { fontSize: 11, fontWeight: "600", color: colors.textSecondary, textAlign: "center" },
  statsGrid: { gap: 10 },
  statCard: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  statIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.textPrimary },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  searchText: { flex: 1, fontSize: 14, color: colors.textPrimary },
  searchCount: { fontSize: 12, color: colors.textMuted },
});
