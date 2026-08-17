import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuthStore } from "@/lib/store";
import { colors, spacing, radius, typography } from "@/lib/theme";
import { useQuery } from "@tanstack/react-query";
import { reportsApi, notificationsApi } from "@/lib/api";

function MenuItem({ icon, label, subtitle, onPress, color, showArrow = true, right }: any) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIcon, { backgroundColor: (color || colors.primary) + "22" }]}>
        <Ionicons name={icon} size={18} color={color || colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuLabel}>{label}</Text>
        {subtitle && <Text style={styles.menuSub}>{subtitle}</Text>}
      </View>
      {right || (showArrow && <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />)}
    </TouchableOpacity>
  );
}

export default function MoreScreen() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const { data: unread } = useQuery({
    queryKey: ["unread-count"],
    queryFn: async () => (await notificationsApi.unreadCount()).data.unread_count as number,
  });

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: async () => { await logout(); router.replace("/(auth)/login"); } },
    ]);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={styles.header}>
        <Text style={typography.h2}>More</Text>
      </View>

      {/* Profile card */}
      <TouchableOpacity style={styles.profileCard} onPress={() => router.push("/settings" as any)} activeOpacity={0.8}>
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>
            {(user?.full_name || user?.email || "U").charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{user?.full_name || "No name"}</Text>
          <Text style={styles.profileEmail}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user?.role?.toUpperCase()}</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      {/* Features */}
      <Text style={styles.sectionLabel}>Features</Text>
      <View style={styles.section}>
        <MenuItem icon="heart-outline" label="Favorites" onPress={() => router.push("/favorites" as any)} color="#f43f5e" />
        <MenuItem icon="list-outline" label="Saved Lists" onPress={() => router.push("/savedlists" as any)} color={colors.primary} />
        <MenuItem icon="time-outline" label="Search History" onPress={() => router.push("/history" as any)} color="#f59e0b" />
        <MenuItem
          icon="notifications-outline" label="Notifications" color={colors.purple}
          onPress={() => router.push("/notifications" as any)}
          right={unread ? <View style={styles.badge}><Text style={styles.badgeText}>{unread}</Text></View> : undefined}
        />
      </View>

      {/* Analytics */}
      <Text style={styles.sectionLabel}>Analytics</Text>
      <View style={styles.section}>
        <MenuItem icon="bar-chart-outline" label="Weekly Report" subtitle="View your activity summary" onPress={() => router.push("/reports" as any)} color={colors.success} />
        <MenuItem icon="download-outline" label="Export Data" onPress={() => router.push("/export" as any)} color="#f59e0b" />
      </View>

      {/* Account */}
      <Text style={styles.sectionLabel}>Account</Text>
      <View style={styles.section}>
        <MenuItem icon="card-outline" label="Billing & Plans" onPress={() => router.push("/billing" as any)} color={colors.primary} />
        <MenuItem icon="settings-outline" label="Settings" onPress={() => router.push("/settings" as any)} color={colors.textSecondary} />
        <MenuItem icon="key-outline" label="API Key" subtitle="For developers" onPress={() => router.push("/apikey" as any)} color="#f59e0b" />
      </View>

      {/* Sign out */}
      <View style={[styles.section, { marginBottom: spacing.xl }]}>
        <TouchableOpacity style={[styles.menuItem, { borderColor: colors.errorBg }]} onPress={handleLogout}>
          <View style={[styles.menuIcon, { backgroundColor: colors.errorBg }]}>
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.error }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <Text style={{ textAlign: "center", color: colors.textMuted, fontSize: 12, marginBottom: spacing.lg }}>
        LeadGen Mobile v1.0.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  profileCard: { flexDirection: "row", alignItems: "center", gap: 14, marginHorizontal: spacing.lg, backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.lg },
  profileAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  profileAvatarText: { color: "#fff", fontSize: 22, fontWeight: "700" },
  profileName: { fontSize: 16, fontWeight: "700", color: colors.textPrimary },
  profileEmail: { fontSize: 13, color: colors.textMuted, marginTop: 1 },
  roleBadge: { backgroundColor: colors.infoBg, borderRadius: radius.full, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start", marginTop: 4 },
  roleText: { fontSize: 10, fontWeight: "700", color: colors.primary, letterSpacing: 0.5 },
  sectionLabel: { fontSize: 11, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, paddingHorizontal: spacing.lg, marginBottom: 8 },
  section: { marginHorizontal: spacing.lg, backgroundColor: colors.bgCard, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.lg, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 12, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  menuIcon: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  menuLabel: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
  menuSub: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  badge: { backgroundColor: colors.error, borderRadius: radius.full, minWidth: 20, height: 20, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
