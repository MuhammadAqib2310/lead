import { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { authApi } from "@/lib/api";
import { colors, spacing, radius, typography } from "@/lib/theme";

export default function RegisterScreen() {
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", email: "", company: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const F = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const handleRegister = async () => {
    if (!form.email || !form.full_name || !form.password) {
      Toast.show({ type: "error", text1: "All fields required" });
      return;
    }
    if (form.password.length < 8) {
      Toast.show({ type: "error", text1: "Password must be 8+ characters" });
      return;
    }
    setLoading(true);
    try {
      await authApi.register(form);
      Toast.show({ type: "success", text1: "Account created! Please sign in." });
      router.replace("/(auth)/login");
    } catch (e: any) {
      Toast.show({ type: "error", text1: e?.response?.data?.detail || "Registration failed" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Create Account</Text>
        </View>

        <View style={styles.card}>
          {[
            { k: "full_name", label: "Full Name", placeholder: "John Smith", icon: "person-outline", type: "default" },
            { k: "email", label: "Work Email", placeholder: "john@company.com", icon: "mail-outline", type: "email-address" },
            { k: "company", label: "Company (optional)", placeholder: "Acme Corp", icon: "business-outline", type: "default" },
          ].map((f) => (
            <View key={f.k} style={styles.fieldWrap}>
              <Text style={styles.label}>{f.label}</Text>
              <View style={styles.inputWrap}>
                <Ionicons name={f.icon as any} size={17} color={colors.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  value={(form as any)[f.k]}
                  onChangeText={(v) => F(f.k, v)}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.textMuted}
                  keyboardType={f.type as any}
                  autoCapitalize={f.k === "email" ? "none" : "words"}
                />
              </View>
            </View>
          ))}

          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={17} color={colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={form.password}
                onChangeText={(v) => F("password", v)}
                placeholder="Min 8 characters"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={17} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create Free Account</Text>}
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "center", marginTop: spacing.lg }}>
          <Text style={{ color: colors.textMuted }}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.replace("/(auth)/login")}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, padding: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: spacing.xl, marginTop: spacing.lg },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.bgCard, alignItems: "center", justifyContent: "center" },
  title: { ...typography.h2 },
  card: { backgroundColor: colors.bgCard, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  fieldWrap: { marginBottom: spacing.md },
  label: { ...typography.label, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  inputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: colors.bgInput, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md },
  input: { flex: 1, height: 48, color: colors.textPrimary, fontSize: 15 },
  btn: { height: 52, backgroundColor: colors.primary, borderRadius: radius.md, alignItems: "center", justifyContent: "center", marginTop: spacing.sm },
  btnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
