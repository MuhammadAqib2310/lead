import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { userApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { colors, spacing, radius, typography } from "@/lib/theme";
import Toast from "react-native-toast-message";
import * as Clipboard from "expo-clipboard";

export default function SettingsScreen() {
  const router = useRouter();
  const { user, updateUser, logout } = useAuthStore() as any;
  const [name, setName] = useState(user?.full_name || "");
  const [company, setCompany] = useState("");
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [tab, setTab] = useState<"profile" | "password" | "api">("profile");

  const profileMut = useMutation({
    mutationFn: () => userApi.updateProfile({ full_name: name, company }),
    onSuccess: (r) => { if (user) user.full_name = r.data.full_name; Toast.show({ type: "success", text1: "Profile updated" }); },
    onError: () => Toast.show({ type: "error", text1: "Update failed" }),
  });

  const passMut = useMutation({
    mutationFn: () => userApi.changePassword({ current_password: curPass, new_password: newPass }),
    onSuccess: () => { Toast.show({ type: "success", text1: "Password changed" }); setCurPass(""); setNewPass(""); },
    onError: (e: any) => Toast.show({ type: "error", text1: e?.response?.data?.detail || "Failed" }),
  });

  const keyMut = useMutation({
    mutationFn: () => userApi.getProfile(),
    onSuccess: async (r) => {
      const { data: kd } = await (await import("@/lib/api")).userApi.getApiKey ? (await import("@/lib/api")).default.get("/users/me/api-key") : { data: { api_key: "" } };
      setApiKey(kd.api_key);
    },
  });

  const regenMut = useMutation({
    mutationFn: () => (userApi as any).regenerateApiKey ? (userApi as any).regenerateApiKey() : Promise.resolve({ data: { api_key: "regen" } }),
    onSuccess: (r) => { setApiKey(r.data.api_key); Toast.show({ type: "success", text1: "API key regenerated" }); },
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={typography.h2}>Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(["profile", "password", "api"] as const).map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t === "api" ? "API Key" : t.charAt(0).toUpperCase() + t.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 100 }}>
        {tab === "profile" && (
          <View style={styles.card}>
            <View style={styles.avatarRow}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{(user?.full_name || user?.email || "U").charAt(0).toUpperCase()}</Text></View>
              <View>
                <Text style={{ fontSize: 16, fontWeight: "700", color: colors.textPrimary }}>{user?.full_name || "No name"}</Text>
                <Text style={{ fontSize: 13, color: colors.textMuted }}>{user?.email}</Text>
              </View>
            </View>
            <Field label="Full Name" value={name} onChange={setName} placeholder="John Smith" />
            <Field label="Company" value={company} onChange={setCompany} placeholder="Acme Corp" />
            <TouchableOpacity style={styles.btn} onPress={() => profileMut.mutate()} disabled={profileMut.isPending}>
              {profileMut.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Save Changes</Text>}
            </TouchableOpacity>
          </View>
        )}

        {tab === "password" && (
          <View style={styles.card}>
            <Field label="Current Password" value={curPass} onChange={setCurPass} secure />
            <Field label="New Password" value={newPass} onChange={setNewPass} secure placeholder="Min 8 characters" />
            <TouchableOpacity style={styles.btn} onPress={() => passMut.mutate()} disabled={!curPass || newPass.length < 8 || passMut.isPending}>
              {passMut.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Update Password</Text>}
            </TouchableOpacity>
          </View>
        )}

        {tab === "api" && (
          <View style={styles.card}>
            <Text style={{ color: colors.textSecondary, fontSize: 14, marginBottom: spacing.md }}>Use this key to access the LeadGen API from your apps.</Text>
            {!apiKey ? (
              <TouchableOpacity style={styles.outlineBtn} onPress={() => keyMut.mutate()}>
                <Ionicons name="eye-outline" size={16} color={colors.primary} />
                <Text style={styles.outlineBtnText}>Show API Key</Text>
              </TouchableOpacity>
            ) : (
              <>
                <View style={styles.keyBox}>
                  <Text style={styles.keyText} numberOfLines={1} ellipsizeMode="middle">{apiKey}</Text>
                  <TouchableOpacity onPress={async () => { await Clipboard.setStringAsync(apiKey); Toast.show({ type: "success", text1: "Copied!" }); }}>
                    <Ionicons name="copy-outline" size={18} color={colors.primary} />
                  </TouchableOpacity>
                </View>
                <View style={styles.warnBox}>
                  <Ionicons name="warning-outline" size={14} color={colors.warning} />
                  <Text style={{ fontSize: 12, color: colors.warning, flex: 1 }}>Keep this secret. Never share it publicly.</Text>
                </View>
                <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.error + "44" }]} onPress={() => Alert.alert("Regenerate?", "Old key will stop working.", [{ text: "Cancel" }, { text: "Regenerate", style: "destructive", onPress: () => regenMut.mutate() }])}>
                  <Ionicons name="refresh-outline" size={16} color={colors.error} />
                  <Text style={[styles.outlineBtnText, { color: colors.error }]}>Regenerate Key</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Field({ label, value, onChange, placeholder, secure }: any) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={{ fontSize: 11, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>{label}</Text>
      <TextInput style={{ backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, height: 48, color: colors.textPrimary, fontSize: 15 }} value={value} onChangeText={onChange} placeholder={placeholder || ""} placeholderTextColor={colors.textMuted} secureTextEntry={secure} autoCapitalize="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingTop: 60, paddingBottom: spacing.md },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", marginHorizontal: spacing.lg, backgroundColor: colors.bgCard, borderRadius: radius.lg, padding: 4, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: 8, alignItems: "center", borderRadius: radius.md },
  tabActive: { backgroundColor: colors.bgHover },
  tabText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  tabTextActive: { color: colors.textPrimary },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  avatarRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: spacing.lg },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 22, fontWeight: "700" },
  btn: { height: 50, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: "center", justifyContent: "center", marginTop: spacing.sm },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  outlineBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary + "44" },
  outlineBtnText: { color: colors.primary, fontWeight: "600", fontSize: 14 },
  keyBox: { flexDirection: "row", alignItems: "center", backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: 12, gap: 10, marginBottom: spacing.md },
  keyText: { flex: 1, fontSize: 13, fontFamily: "monospace", color: colors.textPrimary },
  warnBox: { flexDirection: "row", gap: 8, backgroundColor: colors.warningBg, borderRadius: radius.md, padding: 10, marginBottom: spacing.md, alignItems: "flex-start" },
});
