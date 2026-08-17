import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { notificationsApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

export default function NotificationsScreen() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["notifications"], queryFn: async () => (await notificationsApi.getAll()).data });
  const readAll = useMutation({ mutationFn: () => notificationsApi.markAllRead(), onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) });
  const readOne = useMutation({ mutationFn: (id: number) => notificationsApi.markRead(id), onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={typography.h2}>Notifications</Text>
        <TouchableOpacity onPress={() => readAll.mutate()}>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>Mark All Read</Text>
        </TouchableOpacity>
      </View>
      {isLoading ? <ActivityIndicator color={colors.primary} style={{ flex: 1 }} /> : (
        <FlatList
          data={data || []}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={{ padding: spacing.lg, gap: 8, paddingBottom: 100 }}
          ListEmptyComponent={<View style={{ alignItems: "center", padding: 40 }}><Ionicons name="notifications-off-outline" size={48} color={colors.textMuted} /><Text style={{ color: colors.textMuted, marginTop: 12 }}>No notifications</Text></View>}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => readOne.mutate(item.id)} style={[styles.card, !item.is_read && styles.cardUnread]}>
              <View style={[styles.dot, !item.is_read && { backgroundColor: colors.primary }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.nTitle}>{item.title}</Text>
                <Text style={styles.nMsg}>{item.message}</Text>
                <Text style={styles.nTime}>{new Date(item.created_at).toLocaleDateString()}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center" },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: colors.border, flexDirection: "row", gap: 12 },
  cardUnread: { borderColor: colors.primary + "44", backgroundColor: colors.infoBg },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: 6 },
  nTitle: { fontSize: 14, fontWeight: "700", color: colors.textPrimary },
  nMsg: { fontSize: 13, color: colors.textSecondary, marginTop: 3, lineHeight: 18 },
  nTime: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
});
