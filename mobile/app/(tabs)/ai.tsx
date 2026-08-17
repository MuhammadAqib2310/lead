import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { aiApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";
import * as Clipboard from "expo-clipboard";

const TOOLS = [
  { id: "cold_email", label: "Cold Email", icon: "mail", color: colors.primary },
  { id: "score",      label: "Lead Score", icon: "trending-up", color: "#f59e0b" },
  { id: "qualify",    label: "AI Qualify", icon: "filter", color: colors.purple },
  { id: "summary",    label: "Summary",    icon: "document-text", color: colors.success },
];

export default function AIScreen() {
  const [tool, setTool] = useState("cold_email");
  const [companyId, setCompanyId] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderCompany, setSenderCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [valueProp, setValueProp] = useState("");
  const [criteria, setCriteria] = useState("");
  const [result, setResult] = useState<any>(null);

  const mut = useMutation({
    mutationFn: async () => {
      const id = parseInt(companyId);
      if (tool !== "qualify" && !id) throw new Error("Company ID required");
      if (tool === "cold_email") return (await aiApi.coldEmail({ company_id: id, sender_name: senderName, sender_company: senderCompany, contact_name: contactName, value_proposition: valueProp })).data;
      if (tool === "score")      return (await aiApi.score({ company_id: id })).data;
      if (tool === "qualify")    return (await aiApi.qualify({ criteria, limit: 10 })).data;
      if (tool === "summary")    return (await aiApi.summary({ company_id: id })).data;
    },
    onSuccess: (d) => { setResult(d); Toast.show({ type: "success", text1: "Generated!" }); },
    onError: (e: any) => Toast.show({ type: "error", text1: e?.response?.data?.detail || e.message || "Failed" }),
  });

  const copy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Toast.show({ type: "success", text1: "Copied!" });
  };

  const selectedTool = TOOLS.find(t => t.id === tool)!;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 100 }}>
      <View style={styles.header}>
        <Text style={typography.h2}>AI Tools</Text>
        <Text style={{ color: colors.textMuted, fontSize: 13, marginTop: 2 }}>GPT-4 powered lead intelligence</Text>
      </View>

      {/* Tool selector */}
      <View style={styles.toolRow}>
        {TOOLS.map(t => (
          <TouchableOpacity key={t.id} onPress={() => { setTool(t.id); setResult(null); }} style={[styles.toolBtn, tool === t.id && { backgroundColor: t.color + "22", borderColor: t.color }]}>
            <Ionicons name={t.icon as any} size={18} color={tool === t.id ? t.color : colors.textMuted} />
            <Text style={[styles.toolLabel, tool === t.id && { color: t.color }]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Input Form */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Input Details</Text>

        {tool !== "qualify" && (
          <View style={styles.field}>
            <Text style={styles.label}>Company ID *</Text>
            <TextInput style={styles.input} value={companyId} onChangeText={setCompanyId} placeholder="e.g. 1" placeholderTextColor={colors.textMuted} keyboardType="numeric" />
          </View>
        )}

        {tool === "cold_email" && (
          <>
            <View style={styles.field}>
              <Text style={styles.label}>Your Name</Text>
              <TextInput style={styles.input} value={senderName} onChangeText={setSenderName} placeholder="John Smith" placeholderTextColor={colors.textMuted} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Your Company</Text>
              <TextInput style={styles.input} value={senderCompany} onChangeText={setSenderCompany} placeholder="Acme Corp" placeholderTextColor={colors.textMuted} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Contact Name</Text>
              <TextInput style={styles.input} value={contactName} onChangeText={setContactName} placeholder="CEO name (optional)" placeholderTextColor={colors.textMuted} />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Value Proposition</Text>
              <TextInput style={[styles.input, { height: 80, textAlignVertical: "top", paddingTop: 12 }]} value={valueProp} onChangeText={setValueProp} placeholder="What problem do you solve?" placeholderTextColor={colors.textMuted} multiline />
            </View>
          </>
        )}

        {tool === "qualify" && (
          <View style={styles.field}>
            <Text style={styles.label}>Describe your ideal lead</Text>
            <TextInput style={[styles.input, { height: 100, textAlignVertical: "top", paddingTop: 12 }]} value={criteria} onChangeText={setCriteria} placeholder={'e.g. "SaaS companies in USA with 50+ employees"'} placeholderTextColor={colors.textMuted} multiline />
          </View>
        )}

        <TouchableOpacity
          style={[styles.genBtn, { backgroundColor: selectedTool.color }, mut.isPending && { opacity: 0.7 }]}
          onPress={() => mut.mutate()}
          disabled={mut.isPending}
        >
          {mut.isPending ? <ActivityIndicator color="#fff" /> : (
            <>
              <Ionicons name="sparkles" size={16} color="#fff" />
              <Text style={styles.genBtnText}>Generate with AI</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Result */}
      {result && (
        <View style={styles.card}>
          <View style={styles.resultHeader}>
            <Text style={styles.sectionTitle}>AI Output</Text>
            <TouchableOpacity onPress={() => copy(JSON.stringify(result, null, 2))} style={styles.copyBtn}>
              <Ionicons name="copy-outline" size={15} color={colors.textSecondary} />
              <Text style={styles.copyText}>Copy</Text>
            </TouchableOpacity>
          </View>

          {result.subject && (
            <View style={styles.resultBlock}>
              <Text style={styles.resultLabel}>Subject</Text>
              <Text style={styles.resultText}>{result.subject}</Text>
              <TouchableOpacity onPress={() => copy(result.subject)} style={styles.inlineCopy}>
                <Ionicons name="copy-outline" size={13} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          {result.body && (
            <View style={styles.resultBlock}>
              <Text style={styles.resultLabel}>Email Body</Text>
              <Text style={styles.resultText}>{result.body}</Text>
              <TouchableOpacity onPress={() => copy(result.body)} style={styles.inlineCopy}>
                <Ionicons name="copy-outline" size={13} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          {result.summary && (
            <View style={styles.resultBlock}>
              <Text style={styles.resultLabel}>Summary</Text>
              <Text style={styles.resultText}>{result.summary}</Text>
            </View>
          )}

          {result.key_insights?.length > 0 && (
            <View style={styles.resultBlock}>
              <Text style={styles.resultLabel}>Key Insights</Text>
              {result.key_insights.map((i: string, idx: number) => (
                <Text key={idx} style={styles.resultText}>• {i}</Text>
              ))}
            </View>
          )}

          {result.ai_lead_score !== undefined && (
            <View style={styles.scoreRow}>
              <View style={[styles.scoreBox, { backgroundColor: colors.infoBg }]}>
                <Text style={[styles.scoreNum, { color: colors.primary }]}>{Math.round(result.ai_lead_score)}</Text>
                <Text style={styles.scoreLabel}>Lead Score</Text>
              </View>
              <View style={[styles.scoreBox, { backgroundColor: colors.purpleBg }]}>
                <Text style={[styles.scoreNum, { color: colors.purple }]}>{Math.round(result.buying_intent_score || 0)}</Text>
                <Text style={styles.scoreLabel}>Intent Score</Text>
              </View>
            </View>
          )}

          {result.qualified_leads && (
            <View>
              <Text style={styles.resultLabel}>{result.qualified_leads.length} Qualified Leads</Text>
              {result.qualified_leads.slice(0, 8).map((l: any) => (
                <View key={l.id} style={styles.qualifyRow}>
                  <Text style={styles.qualifyName} numberOfLines={1}>{l.name}</Text>
                  <View style={[styles.badge, { backgroundColor: l.score >= 60 ? colors.successBg : colors.warningBg }]}>
                    <Text style={[styles.badgeText, { color: l.score >= 60 ? colors.success : colors.warning }]}>{l.score}%</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  toolRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  toolBtn: { flex: 1, alignItems: "center", gap: 6, paddingVertical: 10, borderRadius: radius.lg, backgroundColor: colors.bgCard, borderWidth: 1, borderColor: colors.border },
  toolLabel: { fontSize: 11, fontWeight: "600", color: colors.textMuted },
  card: { marginHorizontal: spacing.lg, backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, marginBottom: spacing.md },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.textPrimary, marginBottom: spacing.md },
  field: { marginBottom: spacing.md },
  label: { fontSize: 11, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 },
  input: { backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, height: 46, color: colors.textPrimary, fontSize: 15 },
  genBtn: { height: 50, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  genBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  resultHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md },
  copyBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  copyText: { fontSize: 12, color: colors.textSecondary },
  resultBlock: { backgroundColor: colors.bgInput, borderRadius: radius.md, padding: 12, marginBottom: 10 },
  resultLabel: { fontSize: 11, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 6 },
  resultText: { fontSize: 14, color: colors.textPrimary, lineHeight: 20 },
  inlineCopy: { position: "absolute", top: 10, right: 10 },
  scoreRow: { flexDirection: "row", gap: 10 },
  scoreBox: { flex: 1, borderRadius: radius.md, padding: 14, alignItems: "center" },
  scoreNum: { fontSize: 28, fontWeight: "800" },
  scoreLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  qualifyRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.border },
  qualifyName: { fontSize: 14, color: colors.textPrimary, flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.full },
  badgeText: { fontSize: 12, fontWeight: "700" },
});
