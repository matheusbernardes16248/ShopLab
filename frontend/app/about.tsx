import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { spacing, radius } from "@/src/theme/colors";

export default function About() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border, backgroundColor: colors.surfaceSecondary }]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}><MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} /></Pressable>
        <Text style={[styles.title, { color: colors.onSurface }]}>Sobre a Pesquisa</Text>
        <View style={styles.iconBtn} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md, paddingBottom: 40 }}>
        <View style={[styles.card, { backgroundColor: colors.brandTertiary }]}>
          <MaterialCommunityIcons name="flask-outline" size={30} color={colors.onBrandTertiary} />
          <Text style={[styles.cardTitle, { color: colors.onBrandTertiary }]}>Pesquisa Acadêmica</Text>
          <Text style={[styles.cardText, { color: colors.onBrandTertiary }]}>
            O ShopLab é um aplicativo de simulação criado exclusivamente para estudar padrões de comportamento do consumidor em ambientes de e-commerce.
          </Text>
        </View>

        <Section title="O que coletamos" icon="database-outline" colors={colors}>
          Tempo em cada tela, cliques, produtos visualizados, itens adicionados/removidos do carrinho, aplicação de cupons, escolhas de frete e método de pagamento, além de eventos de navegação.
        </Section>

        <Section title="O que não coletamos" icon="shield-lock-outline" colors={colors}>
          Nenhuma informação financeira real. Nenhum dado pessoal identificável. Nenhuma compra real é efetuada. Todos os pagamentos são simulações internas.
        </Section>

        <Section title="Como os dados são usados" icon="chart-donut" colors={colors}>
          Os dados agregados alimentam o dashboard do pesquisador com funis de conversão, mapas de calor, tempo médio de navegação e outras métricas de UX. Você pode exportá-los em CSV.
        </Section>

        <Section title="Seus direitos" icon="account-check-outline" colors={colors}>
          Sua participação é voluntária. Você pode reiniciar sua sessão a qualquer momento no Perfil, o que apaga sua identificação local.
        </Section>
      </ScrollView>
    </View>
  );
}

const Section = ({ title, icon, children, colors }: any) => (
  <View style={[styles.section, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
    <View style={styles.sectionHeader}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.brand} />
      <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{title}</Text>
    </View>
    <Text style={[styles.sectionText, { color: colors.onSurfaceSecondary }]}>{children}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingBottom: spacing.md, borderBottomWidth: 1, paddingHorizontal: spacing.md },
  iconBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { flex: 1, textAlign: "center", fontSize: 18, fontWeight: "800" },
  card: { borderRadius: radius.lg, padding: spacing.xl, gap: spacing.sm, alignItems: "flex-start" },
  cardTitle: { fontSize: 18, fontWeight: "800" },
  cardText: { fontSize: 14, lineHeight: 20 },
  section: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "800" },
  sectionText: { fontSize: 13, lineHeight: 20 },
});
