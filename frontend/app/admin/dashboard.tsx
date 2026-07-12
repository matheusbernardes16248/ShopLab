import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";
import { api } from "@/src/api/client";

const screenLabels: Record<string, string> = {
  home: "Início",
  categories: "Categorias",
  cart: "Carrinho",
  orders: "Pedidos",
  profile: "Perfil",
  checkout: "Checkout",
  checkout_success: "Confirmação",
  search: "Busca",
};

const shippingLabels: Record<string, string> = {
  expressa: "Expressa",
  padrao: "Padrão",
  economica: "Econômica",
};

const paymentLabels: Record<string, string> = {
  pix: "PIX",
  cartao: "Cartão",
  boleto: "Boleto",
  carteira: "Carteira",
};

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { show } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setData(await api.adminDashboard()); }
    catch { show("Erro ao carregar", "error"); }
    finally { setLoading(false); setRefreshing(false); }
  }, [show]);

  useEffect(() => { load(); }, [load]);

  const onExport = async () => {
    try {
      await Linking.openURL(api.exportUrl());
      show("Exportando CSV...", "info", "download");
    } catch { show("Não foi possível abrir", "error"); }
  };

  const onReset = async () => {
    try { await api.adminReset("shoplab2025"); show("Dados de pesquisa reiniciados", "success"); load(); }
    catch { show("Erro", "error"); }
  };

  if (loading || !data) {
    return <View style={{ flex: 1, backgroundColor: colors.surface, justifyContent: "center" }}><ActivityIndicator color={colors.brand} /></View>;
  }

  const funnelMax = Math.max(...data.funnel.map((f: any) => f.count || 1), 1);
  const screenMax = Math.max(...data.screen_time.map((s: any) => s.avg_ms || 1), 1);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.replace("/(tabs)/profile")} style={styles.iconBtn} testID="dash-back">
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.onSurface }]}>Dashboard</Text>
          <Text style={[styles.sub, { color: colors.onSurfaceTertiary }]}>Pesquisa de UX • ShopLab</Text>
        </View>
        <Pressable testID="dash-refresh" onPress={load} style={styles.iconBtn}>
          <MaterialCommunityIcons name="refresh" size={22} color={colors.brand} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100, gap: spacing.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
      >
        {/* KPIs */}
        <View style={styles.kpiRow}>
          <KPI icon="account-group" label="Sessões" value={data.kpis.total_sessions} color={colors.brand} colors={colors} testID="kpi-sessions" />
          <KPI icon="pulse" label="Eventos" value={data.kpis.total_events} color={colors.info} colors={colors} testID="kpi-events" />
        </View>
        <View style={styles.kpiRow}>
          <KPI icon="cart-check" label="Pedidos" value={data.kpis.total_orders} color={colors.success} colors={colors} testID="kpi-orders" />
          <KPI icon="percent" label="Conversão" value={`${data.kpis.conversion_rate}%`} color={colors.brandSecondary} colors={colors} testID="kpi-conv" />
        </View>

        {/* Funnel */}
        <Section title="Funil de Conversão" icon="filter-variant" colors={colors}>
          {data.funnel.map((f: any, i: number) => {
            const pct = (f.count / funnelMax) * 100;
            return (
              <View key={i} style={styles.funnelRow}>
                <View style={styles.funnelLabels}>
                  <Text style={{ color: colors.onSurface, fontSize: 13, fontWeight: "600" }}>{f.stage}</Text>
                  <Text style={{ color: colors.brand, fontSize: 13, fontWeight: "800" }}>{f.count}</Text>
                </View>
                <View style={[styles.bar, { backgroundColor: colors.surfaceTertiary }]}>
                  <View style={[styles.barFill, { width: `${Math.max(pct, 2)}%`, backgroundColor: i === 0 ? colors.brand : i === data.funnel.length - 1 ? colors.success : colors.brandSecondary }]} />
                </View>
              </View>
            );
          })}
        </Section>

        {/* Engagement */}
        <Section title="Engajamento" icon="chart-bar" colors={colors}>
          <View style={styles.pillGrid}>
            <Pill label="Cliques em banners" value={data.engagement.banner_clicks} colors={colors} />
            <Pill label="Cupons aplicados" value={data.engagement.coupon_applied} colors={colors} />
            <Pill label="Removidos do carrinho" value={data.engagement.remove_from_cart} colors={colors} />
            <Pill label="Carrinhos abandonados" value={data.engagement.carts_abandoned} colors={colors} tone="warning" />
          </View>
        </Section>

        {/* Screen time */}
        <Section title="Tempo Médio por Tela" icon="clock-outline" colors={colors}>
          {data.screen_time.length === 0 ? (
            <Empty text="Sem dados de navegação ainda" colors={colors} />
          ) : (
            data.screen_time.map((s: any, i: number) => {
              const pct = (s.avg_ms / screenMax) * 100;
              const seconds = (s.avg_ms / 1000).toFixed(1);
              const name = screenLabels[s.screen?.split(":")[0] || ""] || s.screen || "N/A";
              return (
                <View key={i} style={styles.funnelRow}>
                  <View style={styles.funnelLabels}>
                    <Text style={{ color: colors.onSurface, fontSize: 13, fontWeight: "600" }} numberOfLines={1}>{name}</Text>
                    <Text style={{ color: colors.brand, fontSize: 12, fontWeight: "700" }}>{seconds}s ({s.count})</Text>
                  </View>
                  <View style={[styles.bar, { backgroundColor: colors.surfaceTertiary }]}>
                    <View style={[styles.barFill, { width: `${Math.max(pct, 2)}%`, backgroundColor: colors.brand }]} />
                  </View>
                </View>
              );
            })
          )}
        </Section>

        {/* Top products */}
        <Section title="Produtos Mais Visualizados" icon="star-outline" colors={colors}>
          {data.top_products.length === 0 ? (
            <Empty text="Nenhuma visualização registrada" colors={colors} />
          ) : (
            data.top_products.slice(0, 5).map((p: any, i: number) => (
              <View key={i} style={styles.tpRow}>
                <View style={[styles.tpRank, { backgroundColor: colors.brandTertiary }]}>
                  <Text style={{ color: colors.brand, fontWeight: "900", fontSize: 12 }}>#{i + 1}</Text>
                </View>
                <Text style={{ flex: 1, color: colors.onSurface, fontSize: 13 }} numberOfLines={2}>{p.title}</Text>
                <Text style={{ color: colors.brand, fontWeight: "800" }}>{p.views}</Text>
              </View>
            ))
          )}
        </Section>

        {/* Shipping & Payment prefs */}
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Section title="Frete Escolhido" icon="truck-outline" colors={colors}>
              {data.shipping_pref.length === 0 ? (
                <Empty text="Sem dados" colors={colors} small />
              ) : (
                data.shipping_pref.map((s: any, i: number) => (
                  <View key={i} style={styles.miniRow}>
                    <Text style={{ color: colors.onSurface, fontSize: 12 }}>{shippingLabels[s.shipping_id] || s.shipping_id}</Text>
                    <Text style={{ color: colors.brand, fontWeight: "800", fontSize: 12 }}>{s.count}</Text>
                  </View>
                ))
              )}
            </Section>
          </View>
          <View style={{ flex: 1 }}>
            <Section title="Pagamento" icon="credit-card-outline" colors={colors}>
              {data.payment_pref.length === 0 ? (
                <Empty text="Sem dados" colors={colors} small />
              ) : (
                data.payment_pref.map((p: any, i: number) => (
                  <View key={i} style={styles.miniRow}>
                    <Text style={{ color: colors.onSurface, fontSize: 12 }}>{paymentLabels[p.payment_method] || p.payment_method}</Text>
                    <Text style={{ color: colors.brand, fontWeight: "800", fontSize: 12 }}>{p.count}</Text>
                  </View>
                ))
              )}
            </Section>
          </View>
        </View>

        {/* Heatmap */}
        <Section title="Mapa de Calor de Cliques" icon="fire" colors={colors}>
          <View style={[styles.heatmap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {data.heatmap.length === 0 ? (
              <Empty text="Nenhum clique registrado ainda" colors={colors} />
            ) : (
              data.heatmap.slice(0, 120).map((h: any, i: number) => (
                <View
                  key={i}
                  style={[
                    styles.heatDot,
                    { left: `${Math.min(95, Math.max(0, h.x || 0))}%`, top: `${Math.min(95, Math.max(0, ((h.y || 0) / 800) * 100))}%`, backgroundColor: colors.brand },
                  ]}
                />
              ))
            )}
          </View>
          <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, textAlign: "center", marginTop: spacing.xs }}>
            {data.heatmap.length} cliques mapeados
          </Text>
        </Section>

        {/* Actions */}
        <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
          <Pressable testID="export-csv" onPress={onExport} style={[styles.cta, { backgroundColor: colors.brand }]}>
            <MaterialCommunityIcons name="download-outline" size={20} color={colors.onBrandPrimary} />
            <Text style={[styles.ctaText, { color: colors.onBrandPrimary }]}>Exportar Relatório CSV</Text>
          </Pressable>
          <Pressable testID="reset-data" onPress={onReset} style={[styles.ctaSec, { borderColor: colors.error }]}>
            <MaterialCommunityIcons name="delete-outline" size={20} color={colors.error} />
            <Text style={[styles.ctaText, { color: colors.error }]}>Reiniciar dados de pesquisa</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const KPI = ({ icon, label, value, color, colors, testID }: any) => (
  <View testID={testID} style={[kStyles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
    <View style={[kStyles.iconBox, { backgroundColor: color + "20" }]}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
    </View>
    <Text style={[kStyles.value, { color: colors.onSurface }]}>{value}</Text>
    <Text style={[kStyles.label, { color: colors.onSurfaceTertiary }]}>{label}</Text>
  </View>
);

const Section = ({ title, icon, children, colors }: any) => (
  <View style={[styles.section, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
    <View style={styles.sectionHeader}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.brand} />
      <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>{title}</Text>
    </View>
    {children}
  </View>
);

const Pill = ({ label, value, colors, tone }: any) => (
  <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <Text style={{ color: tone === "warning" ? colors.warning : colors.brand, fontSize: 22, fontWeight: "900" }}>{value}</Text>
    <Text style={{ color: colors.onSurfaceTertiary, fontSize: 11, textAlign: "center" }}>{label}</Text>
  </View>
);

const Empty = ({ text, colors, small }: any) => (
  <Text style={{ color: colors.onSurfaceTertiary, fontSize: small ? 11 : 13, fontStyle: "italic", textAlign: "center", padding: spacing.md }}>{text}</Text>
);

const kStyles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.lg, borderWidth: 1, padding: spacing.md, gap: 4 },
  iconBox: { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center", marginBottom: spacing.sm },
  value: { fontSize: 22, fontWeight: "900" },
  label: { fontSize: 11, fontWeight: "600" },
});

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingBottom: spacing.md, borderBottomWidth: 1, paddingHorizontal: spacing.md, gap: spacing.sm },
  iconBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 18, fontWeight: "800" },
  sub: { fontSize: 11 },
  kpiRow: { flexDirection: "row", gap: spacing.md },
  section: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.md },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "800" },
  funnelRow: { gap: 4 },
  funnelLabels: { flexDirection: "row", justifyContent: "space-between" },
  bar: { height: 10, borderRadius: 5, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 5 },
  pillGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  pill: { width: "48%", alignItems: "center", padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: 4 },
  tpRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 4 },
  tpRank: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  miniRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  heatmap: { height: 200, borderRadius: radius.md, borderWidth: 1, overflow: "hidden", position: "relative" },
  heatDot: { position: "absolute", width: 12, height: 12, borderRadius: 6, opacity: 0.4 },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.md, borderRadius: radius.pill, minHeight: 50 },
  ctaSec: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.md, borderRadius: radius.pill, minHeight: 50, borderWidth: 2 },
  ctaText: { fontSize: 14, fontWeight: "700" },
});
