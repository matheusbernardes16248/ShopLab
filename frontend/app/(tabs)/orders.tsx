import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useSession, useScreenTracker } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";
import { api, currency } from "@/src/api/client";

export default function Orders() {
  useScreenTracker("orders");
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { sessionId } = useSession();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { const list = await api.listOrders(sessionId); setOrders(list); }
    finally { setLoading(false); setRefreshing(false); }
  }, [sessionId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const stageLabels = ["Pedido recebido", "Pagamento aprovado", "Separando pedido", "Embalando", "Enviado", "Em transporte", "Saiu para entrega", "Entregue"];

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.onSurface }]}>Meus Pedidos</Text>
      </View>
      {loading ? (
        <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.brand} /></View>
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="package-variant" size={80} color={colors.onSurfaceTertiary} />
          <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>Nenhum pedido ainda</Text>
          <Text style={[styles.emptyText, { color: colors.onSurfaceTertiary }]}>Seus pedidos aparecerão aqui</Text>
          <Pressable onPress={() => router.push("/(tabs)")} style={[styles.shopBtn, { backgroundColor: colors.brand }]}>
            <Text style={[styles.shopBtnText, { color: colors.onBrandPrimary }]}>Fazer meu primeiro pedido</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        >
          {orders.map((o) => {
            const stage = o.current_stage || 0;
            const progress = ((stage + 1) / 8) * 100;
            return (
              <Pressable
                key={o.id}
                testID={`order-item-${o.id}`}
                onPress={() => router.push({ pathname: "/order/[id]", params: { id: o.id } })}
                style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.orderId, { color: colors.onSurface }]}>#{o.id}</Text>
                  <Text style={[styles.orderTotal, { color: colors.brand }]}>{currency(o.total)}</Text>
                </View>
                <View style={styles.itemsRow}>
                  {o.items.slice(0, 3).map((it: any, i: number) => (
                    <Image key={i} source={it.image} style={styles.itemMini} contentFit="cover" />
                  ))}
                  {o.items.length > 3 && (
                    <View style={[styles.itemMini, { backgroundColor: colors.surfaceTertiary, justifyContent: "center", alignItems: "center" }]}>
                      <Text style={{ color: colors.onSurface, fontWeight: "700" }}>+{o.items.length - 3}</Text>
                    </View>
                  )}
                </View>
                <View style={styles.progressWrap}>
                  <View style={[styles.progressBg, { backgroundColor: colors.surfaceTertiary }]}>
                    <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: stage >= 7 ? colors.success : colors.brand }]} />
                  </View>
                  <View style={styles.stageRow}>
                    <MaterialCommunityIcons name={stage >= 7 ? "check-circle" : "truck-outline"} size={16} color={stage >= 7 ? colors.success : colors.brand} />
                    <Text style={[styles.stageText, { color: colors.onSurfaceSecondary }]}>{stageLabels[stage]}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1 },
  title: { fontSize: 22, fontWeight: "800" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptyText: { fontSize: 14 },
  shopBtn: { marginTop: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill },
  shopBtnText: { fontSize: 15, fontWeight: "700" },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginBottom: spacing.md, gap: spacing.md },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontSize: 14, fontWeight: "700" },
  orderTotal: { fontSize: 18, fontWeight: "900" },
  itemsRow: { flexDirection: "row", gap: spacing.sm },
  itemMini: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: "#F0F0F0" },
  progressWrap: { gap: spacing.sm },
  progressBg: { height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  stageRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  stageText: { fontSize: 13, fontWeight: "600" },
});
