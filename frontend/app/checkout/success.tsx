import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Pressable, Animated, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useScreenTracker } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";

export default function Success() {
  useScreenTracker("checkout_success");
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5 }),
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [scale, opacity]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <LinearGradient colors={[colors.success, "#008a42"]} style={[styles.hero, { paddingTop: insets.top + 40 }]}>
        <Animated.View style={[styles.checkCircle, { transform: [{ scale }] }]}>
          <MaterialCommunityIcons name="check" size={70} color={colors.success} />
        </Animated.View>
        <Animated.Text style={[styles.title, { opacity }]}>Pedido Confirmado!</Animated.Text>
        <Animated.Text style={[styles.subtitle, { opacity }]}>Compra simulada realizada com sucesso</Animated.Text>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
        <View style={[styles.card, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <MaterialCommunityIcons name="receipt-text-outline" size={26} color={colors.brand} />
          <Text style={[styles.orderIdLabel, { color: colors.onSurfaceTertiary }]}>Número do pedido</Text>
          <Text testID="order-id-display" style={[styles.orderId, { color: colors.onSurface }]}>#{orderId}</Text>
        </View>

        <View style={[styles.emailCard, { backgroundColor: colors.brandTertiary }]}>
          <MaterialCommunityIcons name="email-check-outline" size={22} color={colors.onBrandTertiary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.emailTitle, { color: colors.onBrandTertiary }]}>E-mail de confirmação enviado</Text>
            <Text style={[styles.emailBody, { color: colors.onBrandTertiary }]}>
              (Simulação) Você receberia um e-mail com o resumo do seu pedido.
            </Text>
          </View>
        </View>

        <View style={[styles.warnCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.warning }]}>
          <MaterialCommunityIcons name="flask-outline" size={22} color={colors.warning} />
          <Text style={[styles.warnText, { color: colors.onSurface }]}>
            <Text style={{ fontWeight: "800" }}>Lembrete de pesquisa: </Text>
            Este pedido faz parte de uma simulação. Nenhuma compra real foi efetuada e nenhum valor foi cobrado.
          </Text>
        </View>

        <Pressable
          testID="track-order-btn"
          onPress={() => router.replace({ pathname: "/order/[id]", params: { id: orderId! } })}
          style={[styles.primary, { backgroundColor: colors.brand }]}
        >
          <MaterialCommunityIcons name="truck-fast-outline" size={20} color={colors.onBrandPrimary} />
          <Text style={[styles.primaryText, { color: colors.onBrandPrimary }]}>Acompanhar pedido</Text>
        </Pressable>

        <Pressable
          testID="continue-shopping"
          onPress={() => router.replace("/(tabs)")}
          style={[styles.secondary, { borderColor: colors.border }]}
        >
          <Text style={[styles.secondaryText, { color: colors.onSurface }]}>Continuar comprando</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: "center", paddingBottom: spacing.xl, gap: spacing.sm },
  checkCircle: {
    width: 110, height: 110, borderRadius: 55, backgroundColor: "#fff",
    justifyContent: "center", alignItems: "center",
    shadowColor: "#000", shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginTop: spacing.md },
  subtitle: { color: "#fff", fontSize: 14, opacity: 0.95 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.xl, alignItems: "center", gap: 6, marginTop: -20 },
  orderIdLabel: { fontSize: 12, marginTop: 4 },
  orderId: { fontSize: 22, fontWeight: "900", fontFamily: "monospace" },
  emailCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, marginTop: spacing.md },
  emailTitle: { fontSize: 14, fontWeight: "700" },
  emailBody: { fontSize: 12, marginTop: 2 },
  warnCard: { flexDirection: "row", gap: spacing.md, alignItems: "center", padding: spacing.lg, borderRadius: radius.lg, borderWidth: 2, marginTop: spacing.md },
  warnText: { flex: 1, fontSize: 13, lineHeight: 19 },
  primary: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.md + 2, borderRadius: radius.pill, marginTop: spacing.xl, minHeight: 52 },
  primaryText: { fontSize: 15, fontWeight: "700" },
  secondary: { paddingVertical: spacing.md, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", marginTop: spacing.sm, minHeight: 48, justifyContent: "center" },
  secondaryText: { fontSize: 14, fontWeight: "700" },
});
