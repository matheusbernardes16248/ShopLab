import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useSession } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";

export default function Consent() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { giveConsent } = useSession();

  const onAccept = async () => {
    await giveConsent();
    router.replace("/(tabs)");
  };

  return (
    <LinearGradient
      colors={[colors.brand, colors.brandSecondary]}
      style={[styles.container, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg }]}
    >
      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.logoWrap}>
            <MaterialCommunityIcons name="shopping-outline" size={44} color={colors.onBrandPrimary} />
          </View>
          <Text style={[styles.brand, { color: colors.onBrandPrimary }]}>ShopLab</Text>
          <Text style={[styles.tag, { color: colors.onBrandPrimary }]}>Pesquisa de Comportamento do Consumidor</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surfaceSecondary }]}>
          <Text style={[styles.title, { color: colors.onSurface }]}>Termo de Consentimento</Text>
          <Text style={[styles.p, { color: colors.onSurfaceSecondary }]}>
            Você está prestes a participar de uma pesquisa acadêmica sobre comportamento de consumo em ambientes de e-commerce.
          </Text>

          <View style={styles.bullet}>
            <MaterialCommunityIcons name="shield-check-outline" size={22} color={colors.success} />
            <Text style={[styles.bulletText, { color: colors.onSurface }]}>
              Nenhuma compra real será efetuada. Todos os pagamentos são simulados internamente.
            </Text>
          </View>
          <View style={styles.bullet}>
            <MaterialCommunityIcons name="chart-line" size={22} color={colors.brand} />
            <Text style={[styles.bulletText, { color: colors.onSurface }]}>
              Coletamos dados de navegação (telas visitadas, cliques, tempos, produtos vistos) de forma anônima.
            </Text>
          </View>
          <View style={styles.bullet}>
            <MaterialCommunityIcons name="lock-outline" size={22} color={colors.info} />
            <Text style={[styles.bulletText, { color: colors.onSurface }]}>
              Nenhuma informação financeira ou pessoal real é enviada para servidores externos.
            </Text>
          </View>
          <View style={styles.bullet}>
            <MaterialCommunityIcons name="account-check-outline" size={22} color={colors.brandSecondary} />
            <Text style={[styles.bulletText, { color: colors.onSurface }]}>
              Ao continuar, você concorda em participar de forma voluntária.
            </Text>
          </View>

          <Pressable
            testID="consent-accept-button"
            onPress={onAccept}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: colors.brand, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={[styles.ctaText, { color: colors.onBrandPrimary }]}>Aceitar e Continuar</Text>
            <MaterialCommunityIcons name="arrow-right" size={20} color={colors.onBrandPrimary} />
          </Pressable>

          <Text style={[styles.footer, { color: colors.onSurfaceTertiary }]}>
            Ao continuar, você reconhece que esta é uma simulação de e-commerce para fins de pesquisa.
          </Text>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg },
  hero: { alignItems: "center", paddingVertical: spacing.xl, gap: spacing.sm },
  logoWrap: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: "rgba(255,255,255,0.22)",
    justifyContent: "center", alignItems: "center",
  },
  brand: { fontSize: 34, fontWeight: "800", letterSpacing: -0.5 },
  tag: { fontSize: 14, opacity: 0.95 },
  card: {
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 6,
  },
  title: { fontSize: 22, fontWeight: "800", marginBottom: spacing.xs },
  p: { fontSize: 14, lineHeight: 20, marginBottom: spacing.sm },
  bullet: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start", marginVertical: spacing.xs },
  bulletText: { flex: 1, fontSize: 14, lineHeight: 20 },
  cta: {
    marginTop: spacing.lg,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.pill,
    minHeight: 52,
  },
  ctaText: { fontSize: 16, fontWeight: "700" },
  footer: { fontSize: 12, textAlign: "center", marginTop: spacing.sm },
});
