import { ScrollView, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, RefreshControl } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { pipelineApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

const STAGES = [
  { id: "new",         label: "New",         color: "#64748b" },
  { id: "contacted",   label: "Contacted",   color: colors.primary },
  { id: "interested",  label: "Interested",  color: "#f59e0b" },
  { id: "proposal",    label: "Proposal",    color: colors.purple },
  { id: "closed_won",  label: "Won ✅",      color: colors.success },
  { id: "closed_lost", label: "Lost ❌",     color: colors.error },
];

const NEXT: Record<string, string> = {
  new: "contacted", contacted: "interested", interested: "proposal", proposal: "closed_won",
};

export default function PipelineScreen() {
  const qc = useQueryClient();
  const router = useRouter();

  const { data: board, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["pipeline"],
    queryFn: async () => (await pipelineApi.getAll()).data,
  });

  const moveMut = useMutation({
    mutationFn: ({ id, stage }: any) => pipelineApi.move(id, stage),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pipeline"] }); Toast.show({ type: "success", text1: "Stage updated" }); },
  });

  const removeMut = useMutation({
    mutationFn: (id: number) => pipelineApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["pipeline"] }); },
  });

  const total = board ? Object.values(board).reduce((a: number, v: any) => a + v.length, 0) : 0;

  if (isLoading) return <ActivityIndicator color={colors.primary} style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.header}>
        <View>
          <Text style={typography.h2}>Pipeline</Text>
          <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>{total} leads</Text>
        </View>
        <TouchableOpacity onPress={() => router.push("/(tabs)/search")} style={styles.addBtn}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Add Lead</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        {STAGES.map((stage) => {
          const cards: any[] = board?.[stage.id] || [];
          return (
            <View key={stage.id} style={styles.column}>
              <View style={styles.colHeader}>
                <View style={[styles.dot, { backgroundColor: stage.color }]} />
                <Text style={styles.colTitle}>{stage.label}</Text>
                <View style={[styles.countBadge, { backgroundColor: stage.color + "22" }]}>
                  <Text style={[styles.countText, { color: stage.color }]}>{cards.length}</Text>
                </View>
              </View>

              {cards.length === 0 ? (
                <View style={styles.emptyCol}>
                  <Text style={{ color: colors.textMuted, fontSize: 13 }}>Empty</Text>
                </View>
              ) : (
                cards.map((lead: any) => (
                  <TouchableOpacity key={lead.id} style={styles.card} onPress={() => router.push(`/company/${lead.company_id}` as any)} activeOpacity={0.8}>
                    <View style={styles.cardTop}>
                      <Text style={styles.cardName} numberOfLines={1}>{lead.name}</Text>
                      <TouchableOpacity onPress={() => removeMut.mutate(lead.id)} style={{ padding: 4 }}>
                        <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                    {lead.industry && <Text style={styles.cardSub}>{lead.industry}</Text>}
                    {lead.country && <Text style={styles.cardSub}>{lead.country}</Text>}
                    {lead.ai_score > 0 && (
                      <View style={styles.scoreRow}>
                        <Ionicons name="star" size={11} color="#f59e0b" />
                        <Text style={styles.scoreText}>{Math.round(lead.ai_score)}</Text>
                      </View>
                    )}
                    {NEXT[stage.id] && (
                      <TouchableOpacity onPress={() => moveMut.mutate({ id: lead.id, stage: NEXT[stage.id] })} style={styles.moveBtn}>
                        <Text style={styles.moveBtnText}>Move to {STAGES.find(s => s.id === NEXT[stage.id])?.label}</Text>
                        <Ionicons name="arrow-forward" size={12} color={colors.primary} />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.md },
  addBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  column: { marginBottom: spacing.lg },
  colHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  colTitle: { fontSize: 13, fontWeight: "700", color: colors.textSecondary, flex: 1 },
  countBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  countText: { fontSize: 12, fontWeight: "700" },
  emptyCol: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: spacing.md, alignItems: "center", borderWidth: 1, borderColor: colors.border, borderStyle: "dashed" },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  cardName: { fontSize: 14, fontWeight: "600", color: colors.textPrimary, flex: 1, marginRight: 8 },
  cardSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  scoreText: { fontSize: 12, color: "#f59e0b", fontWeight: "600" },
  moveBtn: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8, backgroundColor: colors.infoBg, borderRadius: radius.sm, padding: 6 },
  moveBtnText: { fontSize: 12, color: colors.primary, fontWeight: "600" },
});
