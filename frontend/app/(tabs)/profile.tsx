import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Switch } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useSession, useScreenTracker } from "@/src/session/SessionContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";

export default function Profile() {
  useScreenTracker("profile");
  const insets = useSafeAreaInsets();
  const { colors, scheme, toggle } = useTheme();
  const { sessionId, resetSession } = useSession();
  const { show } = useToast();

  const onReset = async () => {
    await resetSession();
    show("Sessão reiniciada", "info", "refresh");
    router.replace("/consent");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.onSurface }]}>Perfil</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}>
        <View style={[styles.avatarBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.brandTertiary }]}>
            <MaterialCommunityIcons name="account" size={44} color={colors.brand} />
          </View>
          <Text style={[styles.name, { color: colors.onSurface }]}>Participante da Pesquisa</Text>
          <Text style={[styles.sessionId, { color: colors.onSurfaceTertiary }]}>ID: {sessionId}</Text>
        </View>

        <Text style={[styles.section, { color: colors.onSurfaceTertiary }]}>PREFERÊNCIAS</Text>
        <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <MaterialCommunityIcons name={scheme === "dark" ? "weather-night" : "weather-sunny"} size={22} color={colors.brand} />
              <Text style={[styles.rowLabel, { color: colors.onSurface }]}>Modo Escuro</Text>
            </View>
            <Switch testID="theme-toggle" value={scheme === "dark"} onValueChange={toggle} trackColor={{ true: colors.brand, false: colors.border }} thumbColor="#fff" />
          </View>
        </View>

        <Text style={[styles.section, { color: colors.onSurfaceTertiary }]}>PESQUISA</Text>
        <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <Pressable
            testID="admin-entry"
            onPress={() => router.push("/admin/login")}
            style={[styles.rowBtn, { borderBottomColor: colors.divider }]}
          >
            <View style={styles.rowLeft}>
              <MaterialCommunityIcons name="chart-donut" size={22} color={colors.info} />
              <Text style={[styles.rowLabel, { color: colors.onSurface }]}>Dashboard do Pesquisador</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.onSurfaceTertiary} />
          </Pressable>
          <Pressable
            testID="about-btn"
            onPress={() => router.push("/about")}
            style={[styles.rowBtn, { borderBottomColor: colors.divider }]}
          >
            <View style={styles.rowLeft}>
              <MaterialCommunityIcons name="information-outline" size={22} color={colors.info} />
              <Text style={[styles.rowLabel, { color: colors.onSurface }]}>Sobre esta pesquisa</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.onSurfaceTertiary} />
          </Pressable>
          <Pressable
            testID="reset-session"
            onPress={onReset}
            style={styles.rowBtn}
          >
            <View style={styles.rowLeft}>
              <MaterialCommunityIcons name="restart" size={22} color={colors.error} />
              <Text style={[styles.rowLabel, { color: colors.error }]}>Reiniciar sessão</Text>
            </View>
          </Pressable>
        </View>

        <View style={[styles.notice, { backgroundColor: colors.brandTertiary }]}>
          <MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.onBrandTertiary} />
          <Text style={[styles.noticeText, { color: colors.onBrandTertiary }]}>
            Lembrete: Nenhuma compra é real. Esta é uma simulação de pesquisa acadêmica.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1 },
  title: { fontSize: 22, fontWeight: "800" },
  avatarBox: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.xl, alignItems: "center", gap: spacing.sm },
  avatar: { width: 88, height: 88, borderRadius: 44, justifyContent: "center", alignItems: "center" },
  name: { fontSize: 18, fontWeight: "700", marginTop: spacing.sm },
  sessionId: { fontSize: 11, fontFamily: "monospace" },
  section: { fontSize: 11, fontWeight: "700", letterSpacing: 1, marginTop: spacing.xl, marginBottom: spacing.sm },
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.lg },
  rowBtn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: "transparent" },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  rowLabel: { fontSize: 15, fontWeight: "600" },
  notice: {
    flexDirection: "row", gap: spacing.md, padding: spacing.lg,
    borderRadius: radius.lg, marginTop: spacing.xl, alignItems: "center",
  },
  noticeText: { flex: 1, fontSize: 13, fontWeight: "500" },
});
