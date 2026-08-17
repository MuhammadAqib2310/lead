import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Linking } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { leadsApi, favoritesApi, pipelineApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";

export default function CompanyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();

  const { data: company, isLoading } = useQuery({
    queryKey: ["company", id],
    queryFn: async () => (await leadsApi.getCompany(Number(id))).data,
  });
  const { data: contacts } = useQuery({
    queryKey: ["contacts", id],
    queryFn: async () => (await leadsApi.getContacts(Number(id))).data,
  });

  const addFav = async () => {
    try { await favoritesApi.add(Number(id)); Toast.show({ type: "success", text1: "Added to favorites" }); }
    catch { Toast.show({ type: "error", text1: "Already in favorites" }); }
  };

  const addPipeline = useMutation({
    mutationFn: () => pipelineApi.add(Number(id)),
    onSuccess: () => Toast.show({ type: "success", text1: "Added to pipeline" }),
  });

  if (isLoading) return <ActivityIndicator color={colors.primary} style={{ flex: 1, backgroundColor: colors.bg }} />;
  if (!company) return <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}><Text style={{ color: colors.textMuted }}>Company not found</Text></View>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={addFav} style={styles.iconBtn}>
            <Ionicons name="heart-outline" size={20} color="#f43f5e" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => addPipeline.mutate()} style={styles.iconBtn}>
            <Ionicons name="git-branch-outline" size={20} color={colors.success} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}>
        {/* Company hero */}
        <View style={styles.hero}>
          <View style={styles.heroAvatar}>
            <Text style={styles.heroAvatarText}>{company.name.charAt(0)}</Text>
          </View>
          <Text style={styles.heroName}>{company.name}</Text>
          {company.industry && (
            <View style={styles.badge}><Text style={styles.badgeText}>{company.industry}</Text></View>
          )}
          {company.description && (
            <Text style={styles.desc}>{company.description}</Text>
          )}
        </View>

        {/* AI Scores */}
        {(company.ai_lead_score > 0 || company.buying_intent_score > 0) && (
          <View style={styles.scoresRow}>
            <View style={[styles.scoreBox, { backgroundColor: colors.infoBg }]}>
              <Text style={[styles.scoreNum, { color: colors.primary }]}>{Math.round(company.ai_lead_score || 0)}</Text>
              <Text style={styles.scoreLabel}>AI Score</Text>
            </View>
            <View style={[styles.scoreBox, { backgroundColor: colors.purpleBg }]}>
              <Text style={[styles.scoreNum, { color: colors.purple }]}>{Math.round(company.buying_intent_score || 0)}</Text>
              <Text style={styles.scoreLabel}>Intent</Text>
            </View>
          </View>
        )}

        {/* Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Company Details</Text>
          {[
            { icon: "location-outline", label: "Location", value: [company.city, company.state, company.country].filter(Boolean).join(", ") },
            { icon: "people-outline", label: "Employees", value: company.employee_range || (company.employee_count ? `${company.employee_count}` : null) },
            { icon: "trending-up-outline", label: "Revenue", value: company.revenue_range },
            { icon: "calendar-outline", label: "Founded", value: company.founded_year ? String(company.founded_year) : null },
          ].filter(r => r.value).map(row => (
            <View key={row.label} style={styles.detailRow}>
              <Ionicons name={row.icon as any} size={15} color={colors.textMuted} />
              <Text style={styles.detailLabel}>{row.label}</Text>
              <Text style={styles.detailValue}>{row.value}</Text>
            </View>
          ))}
        </View>

        {/* Contact info */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Contact Info</Text>
          {company.email && (
            <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL(`mailto:${company.email}`)}>
              <Ionicons name="mail-outline" size={15} color={colors.primary} />
              <Text style={[styles.detailValue, { color: colors.primary }]}>{company.email}</Text>
            </TouchableOpacity>
          )}
          {company.phone && (
            <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL(`tel:${company.phone}`)}>
              <Ionicons name="call-outline" size={15} color={colors.success} />
              <Text style={[styles.detailValue, { color: colors.success }]}>{company.phone}</Text>
            </TouchableOpacity>
          )}
          {company.website && (
            <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL(company.website)}>
              <Ionicons name="globe-outline" size={15} color={colors.purple} />
              <Text style={[styles.detailValue, { color: colors.purple }]} numberOfLines={1}>{company.website}</Text>
            </TouchableOpacity>
          )}
          {company.linkedin && (
            <TouchableOpacity style={styles.contactRow} onPress={() => Linking.openURL(company.linkedin)}>
              <Ionicons name="logo-linkedin" size={15} color="#0077b5" />
              <Text style={[styles.detailValue, { color: "#0077b5" }]}>LinkedIn Profile</Text>
            </TouchableOpacity>
          )}
          {!company.email && !company.phone && !company.website && (
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>No contact info available</Text>
          )}
        </View>

        {/* Decision Makers */}
        {contacts && contacts.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Decision Makers ({contacts.length})</Text>
            {contacts.map((c: any) => (
              <View key={c.id} style={styles.contactCard}>
                <View style={styles.contactAvatar}>
                  <Text style={styles.contactAvatarText}>{(c.full_name || "?").charAt(0)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={styles.contactName}>{c.full_name}</Text>
                    {c.is_decision_maker === 1 && (
                      <View style={[styles.badge, { backgroundColor: colors.warningBg }]}>
                        <Text style={[styles.badgeText, { color: colors.warning }]}>DM</Text>
                      </View>
                    )}
                  </View>
                  {c.job_title && <Text style={styles.contactTitle}>{c.job_title}</Text>}
                  {c.email && (
                    <TouchableOpacity onPress={() => Linking.openURL(`mailto:${c.email}`)}>
                      <Text style={[styles.contactTitle, { color: colors.primary }]}>{c.email}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        <TouchableOpacity
          style={styles.aiBtn}
          onPress={() => router.push("/(tabs)/ai" as any)}
        >
          <Ionicons name="sparkles" size={16} color={colors.purple} />
          <Text style={styles.aiBtnText}>Generate AI Cold Email</Text>
          <Text style={styles.aiBtnHint}>Company ID: {id}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  backBtn: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  headerActions: { flexDirection: "row", gap: 10 },
  iconBtn: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  hero: { alignItems: "center", marginBottom: spacing.lg },
  heroAvatar: { width: 72, height: 72, borderRadius: radius.xl, backgroundColor: colors.primary + "33", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  heroAvatarText: { fontSize: 30, fontWeight: "800", color: colors.primary },
  heroName: { fontSize: 22, fontWeight: "700", color: colors.textPrimary, textAlign: "center", marginBottom: 8 },
  badge: { backgroundColor: colors.infoBg, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: 12, color: colors.primary, fontWeight: "600" },
  desc: { fontSize: 14, color: colors.textSecondary, textAlign: "center", marginTop: 10, lineHeight: 20 },
  scoresRow: { flexDirection: "row", gap: 12, marginBottom: spacing.md },
  scoreBox: { flex: 1, borderRadius: radius.lg, padding: 16, alignItems: "center" },
  scoreNum: { fontSize: 32, fontWeight: "800" },
  scoreLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.borderLight },
  detailLabel: { fontSize: 13, color: colors.textMuted, width: 80 },
  detailValue: { fontSize: 14, color: colors.textPrimary, flex: 1 },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.borderLight },
  contactCard: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.borderLight },
  contactAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary + "22", alignItems: "center", justifyContent: "center" },
  contactAvatarText: { color: colors.primary, fontWeight: "700" },
  contactName: { fontSize: 14, fontWeight: "600", color: colors.textPrimary },
  contactTitle: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  aiBtn: { backgroundColor: colors.purpleBg, borderRadius: radius.xl, padding: spacing.md, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: colors.purple + "44" },
  aiBtnText: { fontSize: 15, fontWeight: "700", color: colors.purple, flex: 1 },
  aiBtnHint: { fontSize: 12, color: colors.textMuted },
});
