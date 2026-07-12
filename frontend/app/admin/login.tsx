import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";
import { api } from "@/src/api/client";

export default function AdminLogin() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { show } = useToast();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  const onLogin = async () => {
    if (!password) return;
    setLoading(true);
    try {
      await api.adminLogin(password);
      show("Acesso liberado", "success", "shield-check");
      router.replace("/admin/dashboard");
    } catch {
      show("Senha incorreta", "error");
    } finally { setLoading(false); }
  };

  return (
    <LinearGradient colors={[colors.surface, colors.surfaceTertiary]} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={[styles.container, { paddingTop: insets.top + 40 }]}>
          <Pressable testID="admin-back" onPress={() => router.back()} style={styles.backBtn}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>

          <View style={[styles.iconBox, { backgroundColor: colors.brandTertiary }]}>
            <MaterialCommunityIcons name="shield-account-outline" size={44} color={colors.brand} />
          </View>
          <Text style={[styles.title, { color: colors.onSurface }]}>Acesso Restrito</Text>
          <Text style={[styles.subtitle, { color: colors.onSurfaceTertiary }]}>
            Área do pesquisador. Digite a senha para acessar o dashboard.
          </Text>

          <View style={[styles.inputWrap, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="lock-outline" size={20} color={colors.onSurfaceTertiary} />
            <TextInput
              testID="admin-password-input"
              value={password}
              onChangeText={setPassword}
              placeholder="Senha do pesquisador"
              placeholderTextColor={colors.onSurfaceTertiary}
              secureTextEntry={!visible}
              style={[styles.input, { color: colors.onSurface }]}
              onSubmitEditing={onLogin}
            />
            <Pressable onPress={() => setVisible((v) => !v)} testID="password-toggle">
              <MaterialCommunityIcons name={visible ? "eye-off-outline" : "eye-outline"} size={20} color={colors.onSurfaceTertiary} />
            </Pressable>
          </View>

          <Pressable
            testID="admin-login-btn"
            onPress={onLogin}
            disabled={loading}
            style={[styles.cta, { backgroundColor: colors.brand }]}
          >
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Text style={[styles.ctaText, { color: colors.onBrandPrimary }]}>Entrar</Text>
                <MaterialCommunityIcons name="arrow-right" size={20} color={colors.onBrandPrimary} />
              </>
            )}
          </Pressable>

          <View style={[styles.hint, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="information-outline" size={16} color={colors.info} />
            <Text style={[styles.hintText, { color: colors.onSurfaceSecondary }]}>Senha padrão: shoplab2025</Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.xl, alignItems: "center", gap: spacing.md },
  backBtn: { position: "absolute", left: spacing.md, top: 44, padding: spacing.sm },
  iconBox: { width: 100, height: 100, borderRadius: 50, justifyContent: "center", alignItems: "center", marginBottom: spacing.md },
  title: { fontSize: 24, fontWeight: "900" },
  subtitle: { fontSize: 14, textAlign: "center", marginBottom: spacing.lg },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, height: 52, borderRadius: radius.md, borderWidth: 1, width: "100%" },
  input: { flex: 1, fontSize: 15 },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, height: 52, borderRadius: radius.pill, width: "100%", marginTop: spacing.md },
  ctaText: { fontSize: 15, fontWeight: "700" },
  hint: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, marginTop: spacing.lg },
  hintText: { fontSize: 12 },
});
