import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { favoritesApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

export default function FavoritesScreen() {
  const router = useRouter();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => (await favoritesApi.getAll()).data,
  });

  const removeMut = useMutation({
    mutationFn: (id: number) => favoritesApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["favorites"] }); Toast.show({ type: "success", text1: "Removed from favorites" }); },
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={typography.h2}>Favorites</Text>
        <View style={{ width: 36 }} />
      </View>

      {isLoading ? <ActivityIndicator color={colors.primary} style={{ flex: 1 }} /> : (
        <FlatList
          data={data || []}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: spacing.lg, gap: 10, paddingBottom: 100 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", padding: 48 }}>
              <Ionicons name="heart-outline" size={52} color={colors.textMuted} style={{ opacity: 0.3 }} />
              <Text style={{ color: colors.textMuted, marginTop: 12, fontSize: 16 }}>No favorites yet</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 4 }}>Add leads from search results</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} onPress={() => router.push(`/company/${item.company_id}` as any)} activeOpacity={0.8}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(item.company_name || "?").charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{item.company_name}</Text>
                {item.company_industry && <Text style={styles.sub}>{item.company_industry}</Text>}
                {item.company_country && (
                  <Text style={styles.sub}>{item.company_country}</Text>
                )}
              </View>
              <TouchableOpacity onPress={() => removeMut.mutate(item.company_id)} style={styles.removeBtn}>
                <Ionicons name="heart" size={18} color="#f43f5e" />
              </TouchableOpacity>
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
  card: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary + "33", alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontWeight: "700", fontSize: 18 },
  name: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
  sub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  removeBtn: { padding: 8 },
});
