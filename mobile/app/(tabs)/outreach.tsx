import { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, RefreshControl, Modal, TextInput, ScrollView } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { outreachApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

const STATUS: any = {
  draft:   { label: "Draft",   color: "#64748b", icon: "time-outline" },
  sent:    { label: "Sent",    color: colors.primary, icon: "send-outline" },
  replied: { label: "Replied", color: colors.success, icon: "checkmark-circle-outline" },
  bounced: { label: "Bounced", color: colors.error, icon: "close-circle-outline" },
};

const INITIAL_FORM = { company_id: "", contact_name: "", contact_email: "", subject: "", body: "", email_type: "cold" };

export default function OutreachScreen() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const F = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const { data: emails, isLoading, refetch, isRefetching } = useQuery({ queryKey: ["outreach"], queryFn: async () => (await outreachApi.getAll()).data });
  const { data: stats } = useQuery({ queryKey: ["outreach-stats"], queryFn: async () => (await outreachApi.getStats()).data });

  const createMut = useMutation({
    mutationFn: () => outreachApi.create({ ...form, company_id: parseInt(form.company_id) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); qc.invalidateQueries({ queryKey: ["outreach-stats"] }); setShowModal(false); setForm(INITIAL_FORM); Toast.show({ type: "success", text1: "Email saved!" }); },
    onError: () => Toast.show({ type: "error", text1: "Failed to save" }),
  });

  const sendMut = useMutation({
    mutationFn: (id: number) => outreachApi.markSent(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); Toast.show({ type: "success", text1: "Marked as sent" }); },
  });

  const replyMut = useMutation({
    mutationFn: (id: number) => outreachApi.update(id, { status: "replied" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); Toast.show({ type: "success", text1: "Marked as replied" }); },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => outreachApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["outreach"] }); },
  });

  const filtered = (emails || []).filter((e: any) => filter === "all" || e.status === filter);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={typography.h2}>Outreach</Text>
        <TouchableOpacity onPress={() => setShowModal(true)} style={styles.addBtn}>
          <Ionicons name="add" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      {stats && (
        <View style={styles.statsRow}>
          {[["Total", stats.total, "#64748b"], ["Sent", stats.sent, colors.primary], ["Replied", stats.replied, colors.success], ["Bounced", stats.bounced, colors.error]].map(([l, v, c]) => (
            <View key={l as string} style={[styles.statChip, { borderColor: c as string }]}>
              <Text style={[styles.statVal, { color: c as string }]}>{v}</Text>
              <Text style={styles.statLbl}>{l as string}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Filter tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {["all", "draft", "sent", "replied", "bounced"].map(s => (
          <TouchableOpacity key={s} onPress={() => setFilter(s)} style={[styles.filterTab, filter === s && styles.filterTabActive]}>
            <Text style={[styles.filterText, filter === s && styles.filterTextActive]}>{s.charAt(0).toUpperCase() + s.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* List */}
      {isLoading ? <ActivityIndicator color={colors.primary} style={{ flex: 1 }} /> : (
        <FlatList
          data={filtered}
          keyExtractor={i => String(i.id)}
          contentContainerStyle={{ padding: spacing.lg, gap: 10, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="mail-outline" size={48} color={colors.textMuted} style={{ opacity: 0.3 }} />
              <Text style={styles.emptyText}>No emails yet</Text>
            </View>
          }
          renderItem={({ item }) => {
            const cfg = STATUS[item.status] || STATUS.draft;
            return (
              <View style={styles.card}>
                <View style={styles.cardRow}>
                  <View style={[styles.statusDot, { backgroundColor: cfg.color + "33" }]}>
                    <Ionicons name={cfg.icon} size={14} color={cfg.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.subject} numberOfLines={1}>{item.subject}</Text>
                    <Text style={styles.meta}>{item.contact_email || item.company_name}</Text>
                  </View>
                  <TouchableOpacity onPress={() => deleteMut.mutate(item.id)} style={{ padding: 6 }}>
                    <Ionicons name="trash-outline" size={14} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>
                <View style={styles.actions}>
                  <View style={[styles.badge, { backgroundColor: cfg.color + "22" }]}>
                    <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                  {item.status === "draft" && (
                    <TouchableOpacity onPress={() => sendMut.mutate(item.id)} style={styles.actionBtn}>
                      <Ionicons name="send" size={13} color={colors.primary} />
                      <Text style={styles.actionText}>Mark Sent</Text>
                    </TouchableOpacity>
                  )}
                  {item.status === "sent" && (
                    <TouchableOpacity onPress={() => replyMut.mutate(item.id)} style={[styles.actionBtn, { backgroundColor: colors.successBg }]}>
                      <Ionicons name="checkmark" size={13} color={colors.success} />
                      <Text style={[styles.actionText, { color: colors.success }]}>Mark Replied</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Add Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={styles.modalHeader}>
            <Text style={typography.h3}>New Email</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: 14 }}>
            {[
              { k: "company_id", label: "Company ID *", placeholder: "e.g. 1", keyboard: "numeric" },
              { k: "contact_name", label: "Contact Name", placeholder: "John Smith", keyboard: "default" },
              { k: "contact_email", label: "Contact Email", placeholder: "ceo@company.com", keyboard: "email-address" },
              { k: "subject", label: "Subject *", placeholder: "Quick question...", keyboard: "default" },
            ].map(f => (
              <View key={f.k}>
                <Text style={styles.label}>{f.label}</Text>
                <TextInput
                  style={styles.input}
                  value={(form as any)[f.k]}
                  onChangeText={v => F(f.k, v)}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.textMuted}
                  keyboardType={f.keyboard as any}
                  autoCapitalize="none"
                />
              </View>
            ))}
            <View>
              <Text style={styles.label}>Email Body *</Text>
              <TextInput
                style={[styles.input, { height: 120, textAlignVertical: "top", paddingTop: 12 }]}
                value={form.body}
                onChangeText={v => F("body", v)}
                placeholder="Hi [Name], I noticed..."
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </View>
            <TouchableOpacity
              style={[styles.addBtn, { height: 52, borderRadius: radius.md, justifyContent: "center", alignItems: "center" }]}
              onPress={() => createMut.mutate()}
              disabled={!form.company_id || !form.subject || !form.body || createMut.isPending}
            >
              {createMut.isPending ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff", fontWeight: "700", fontSize: 16 }}>Save Email</Text>}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  addBtn: { width: 36, height: 36, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  statChip: { flex: 1, backgroundColor: colors.bgCard, borderRadius: radius.md, padding: 10, alignItems: "center", borderWidth: 1 },
  statVal: { fontSize: 20, fontWeight: "700" },
  statLbl: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  filters: { gap: 8, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  filterTab: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border },
  filterTabActive: { backgroundColor: colors.infoBg, borderColor: colors.primary },
  filterText: { fontSize: 13, color: colors.textSecondary, fontWeight: "600" },
  filterTextActive: { color: colors.primary },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: colors.border },
  cardRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 },
  statusDot: { width: 32, height: 32, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  subject: { fontSize: 14, fontWeight: "600", color: colors.textPrimary },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  actions: { flexDirection: "row", gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  badgeText: { fontSize: 12, fontWeight: "600" },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.infoBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  actionText: { fontSize: 12, color: colors.primary, fontWeight: "600" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  emptyText: { color: colors.textMuted, fontSize: 15, marginTop: 12 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: spacing.lg, paddingTop: 60, borderBottomWidth: 1, borderColor: colors.border },
  label: { fontSize: 12, fontWeight: "600", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  input: { backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, height: 48, color: colors.textPrimary, fontSize: 15 },
});
