import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Animated, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useScreenTracker } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";
import { api, currency } from "@/src/api/client";

export default function OrderTimeline() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useScreenTracker(`order:${id}`);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [order, setOrder] = useState<any>(null);

  const load = async () => { try { const o = await api.getOrder(id!); setOrder(o); } catch { /* noop */ } };

  useEffect(() => {
    load();
    const iv = setInterval(load, 4000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!order) return <View style={{ flex: 1, backgroundColor: colors.surface, justifyContent: "center" }}><ActivityIndicator color={colors.brand} /></View>;

  const stage = order.current_stage || 0;
  const stages = order.stages || [];
  const progress = ((stage + 1) / 8) * 100;
  const delivered = stage >= 7;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}><MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} /></Pressable>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={[styles.title, { color: colors.onSurface }]}>Rastreamento</Text>
          <Text style={[styles.orderId, { color: colors.onSurfaceTertiary }]}>#{order.id}</Text>
        </View>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: delivered ? colors.success : colors.brand }]}>
          <MaterialCommunityIcons name={delivered ? "check-circle-outline" : "truck-fast-outline"} size={54} color="#fff" />
          <Text style={styles.heroTitle}>{stages[stage]?.label || "Processando"}</Text>
          <Text style={styles.heroSub}>Previsão de entrega: 5 dias úteis</Text>
          <View style={styles.progressWrap}>
            <View style={styles.progressBg}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{stage + 1}/8 etapas</Text>
          </View>
        </View>

        {/* Timeline */}
        <View style={{ padding: spacing.lg }}>
          <Text style={[styles.section, { color: colors.onSurface }]}>Linha do tempo</Text>
          {stages.map((s: any, i: number) => (
            <TimelineStep
              key={s.key}
              stage={s}
              index={i}
              current={stage}
              isLast={i === stages.length - 1}
              colors={colors}
            />
          ))}
        </View>

        {/* Order items */}
        <View style={{ padding: spacing.lg, paddingTop: 0 }}>
          <Text style={[styles.section, { color: colors.onSurface }]}>Itens do pedido</Text>
          {order.items.map((it: any, i: number) => (
            <View key={i} style={[styles.itemRow, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
              <Image source={it.image} style={styles.itemImg} contentFit="cover" />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={{ color: colors.onSurface, fontSize: 13, fontWeight: "600" }}>{it.title}</Text>
                <Text style={{ color: colors.onSurfaceTertiary, fontSize: 12, marginTop: 2 }}>Qtd: {it.quantity}</Text>
              </View>
              <Text style={{ color: colors.brand, fontWeight: "800" }}>{currency(it.price * it.quantity)}</Text>
            </View>
          ))}
        </View>

        {/* Summary */}
        <View style={{ padding: spacing.lg, paddingTop: 0 }}>
          <View style={[styles.summary, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <SummaryRow label="Endereço" value={`${order.address.street}, ${order.address.number} - ${order.address.city}/${order.address.state}`} colors={colors} />
            <SummaryRow label="Pagamento" value={order.payment_method.toUpperCase()} colors={colors} />
            <SummaryRow label="Subtotal" value={currency(order.subtotal)} colors={colors} />
            {order.discount > 0 && <SummaryRow label="Descontos" value={`- ${currency(order.discount)}`} colors={colors} valueColor={colors.success} />}
            <SummaryRow label="Frete" value={order.shipping_price === 0 ? "Grátis" : currency(order.shipping_price)} colors={colors} />
            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            <View style={styles.totalRow}>
              <Text style={{ color: colors.onSurface, fontWeight: "800", fontSize: 16 }}>Total</Text>
              <Text style={{ color: colors.brand, fontWeight: "900", fontSize: 20 }}>{currency(order.total)}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.warnCard, { backgroundColor: colors.brandTertiary, marginHorizontal: spacing.lg }]}>
          <MaterialCommunityIcons name="flask-outline" size={18} color={colors.onBrandTertiary} />
          <Text style={[styles.warnText, { color: colors.onBrandTertiary }]}>
            Pedido simulado para pesquisa. Nenhuma entrega real será feita.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const TimelineStep = ({ stage, index, current, isLast, colors }: any) => {
  const completed = index < current;
  const active = index === current;
  const scale = useRef(new Animated.Value(active ? 0.8 : 1)).current;

  useEffect(() => {
    if (active) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.1, duration: 800, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 0.9, duration: 800, useNativeDriver: true }),
        ])
      ).start();
    } else {
      scale.setValue(1);
    }
  }, [active, scale]);

  const dotColor = completed ? colors.success : active ? colors.brand : colors.border;
  const iconColor = completed || active ? "#fff" : colors.onSurfaceTertiary;
  const lineColor = completed ? colors.success : colors.border;

  return (
    <View style={{ flexDirection: "row", gap: spacing.md, minHeight: 60 }}>
      <View style={{ alignItems: "center" }}>
        <Animated.View style={[stStyles.dot, { backgroundColor: dotColor, transform: [{ scale }] }]}>
          <MaterialCommunityIcons name={stage.icon} size={20} color={iconColor} />
        </Animated.View>
        {!isLast && <View style={[stStyles.line, { backgroundColor: lineColor }]} />}
      </View>
      <View style={{ flex: 1, paddingTop: 4, paddingBottom: spacing.md }}>
        <Text style={{ color: completed || active ? colors.onSurface : colors.onSurfaceTertiary, fontSize: 14, fontWeight: active ? "800" : completed ? "600" : "500" }}>
          {stage.label}
        </Text>
        {active && <Text style={{ color: colors.brand, fontSize: 12, marginTop: 2, fontWeight: "700" }}>Em andamento…</Text>}
        {completed && <Text style={{ color: colors.success, fontSize: 12, marginTop: 2, fontWeight: "600" }}>Concluído</Text>}
      </View>
    </View>
  );
};

const SummaryRow = ({ label, value, colors, valueColor }: any) => (
  <View style={styles.sRow}>
    <Text style={{ color: colors.onSurfaceTertiary, fontSize: 12, flex: 1 }}>{label}</Text>
    <Text style={{ color: valueColor || colors.onSurface, fontSize: 13, fontWeight: "600", flex: 2, textAlign: "right" }} numberOfLines={2}>{value}</Text>
  </View>
);

const stStyles = StyleSheet.create({
  dot: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  line: { width: 2, flex: 1, marginTop: 2 },
});

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingBottom: spacing.md, borderBottomWidth: 1, paddingHorizontal: spacing.md },
  iconBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "800" },
  orderId: { fontSize: 11, fontFamily: "monospace", marginTop: 2 },
  hero: { padding: spacing.xl, alignItems: "center", gap: 6 },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "900", marginTop: spacing.sm },
  heroSub: { color: "#fff", fontSize: 13, opacity: 0.95 },
  progressWrap: { width: "100%", marginTop: spacing.lg, gap: 4 },
  progressBg: { height: 8, backgroundColor: "rgba(255,255,255,0.3)", borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#fff", borderRadius: 4 },
  progressText: { color: "#fff", fontSize: 12, fontWeight: "700", textAlign: "right" },
  section: { fontSize: 17, fontWeight: "800", marginBottom: spacing.md },
  itemRow: { flexDirection: "row", gap: spacing.md, alignItems: "center", padding: spacing.md, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing.sm },
  itemImg: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: "#F0F0F0" },
  summary: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  sRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  divider: { height: 1, marginVertical: spacing.sm },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  warnCard: { flexDirection: "row", gap: spacing.sm, alignItems: "center", padding: spacing.md, borderRadius: radius.md },
  warnText: { flex: 1, fontSize: 12, fontWeight: "500" },
});
