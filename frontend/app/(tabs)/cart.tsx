import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useCart } from "@/src/cart/CartContext";
import { useSession, useScreenTracker } from "@/src/session/SessionContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";
import { api, currency } from "@/src/api/client";

export default function Cart() {
  useScreenTracker("cart");
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { items, subtotal, updateQty, removeItem, coupon, applyCoupon, discount } = useCart();
  const { track } = useSession();
  const { show } = useToast();
  const [couponInput, setCouponInput] = React.useState("");
  const [applying, setApplying] = React.useState(false);

  const applyCode = async () => {
    if (!couponInput.trim()) return;
    setApplying(true);
    try {
      const c = await api.coupon(couponInput.trim());
      applyCoupon({ code: c.code, percent_off: c.percent_off });
      show(`Cupom aplicado: ${c.percent_off}% OFF`, "success", "ticket-percent-outline");
      setCouponInput("");
    } catch {
      show("Cupom inválido", "error");
    } finally { setApplying(false); }
  };

  const total = subtotal - discount;

  const goCheckout = () => {
    track("checkout_started", { subtotal, discount, total, items_count: items.length });
    router.push("/checkout");
  };

  if (items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface, paddingTop: insets.top + 12 }}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.onSurface }]}>Meu Carrinho</Text>
        </View>
        <View style={styles.empty}>
          <MaterialCommunityIcons name="cart-off" size={80} color={colors.onSurfaceTertiary} />
          <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>Seu carrinho está vazio</Text>
          <Text style={[styles.emptyText, { color: colors.onSurfaceTertiary }]}>Adicione produtos para começar</Text>
          <Pressable
            testID="cart-empty-shop-btn"
            onPress={() => router.push("/(tabs)")}
            style={[styles.shopBtn, { backgroundColor: colors.brand }]}
          >
            <Text style={[styles.shopBtnText, { color: colors.onBrandPrimary }]}>Ir às compras</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 12, borderBottomColor: colors.border, backgroundColor: colors.surfaceSecondary }]}>
        <Text style={[styles.title, { color: colors.onSurface }]}>Meu Carrinho ({items.length})</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 200 }}>
        {items.map((it) => (
          <View key={it.product_id} style={[styles.item, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <Image source={it.image} style={styles.itemImg} contentFit="cover" />
            <View style={styles.itemInfo}>
              <Text numberOfLines={2} style={[styles.itemTitle, { color: colors.onSurface }]}>{it.title}</Text>
              <Text style={[styles.itemPrice, { color: colors.brand }]}>{currency(it.price)}</Text>
              <View style={styles.qtyRow}>
                <Pressable testID={`qty-dec-${it.product_id}`} onPress={() => updateQty(it.product_id, it.quantity - 1)} style={[styles.qtyBtn, { borderColor: colors.border }]}>
                  <MaterialCommunityIcons name="minus" size={16} color={colors.onSurface} />
                </Pressable>
                <Text style={[styles.qtyText, { color: colors.onSurface }]}>{it.quantity}</Text>
                <Pressable testID={`qty-inc-${it.product_id}`} onPress={() => updateQty(it.product_id, it.quantity + 1)} style={[styles.qtyBtn, { borderColor: colors.border }]}>
                  <MaterialCommunityIcons name="plus" size={16} color={colors.onSurface} />
                </Pressable>
                <Pressable testID={`remove-${it.product_id}`} onPress={() => { removeItem(it.product_id); show("Removido do carrinho", "info", "trash-can-outline"); }} style={{ marginLeft: "auto", padding: 4 }}>
                  <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.error} />
                </Pressable>
              </View>
            </View>
          </View>
        ))}

        {/* Coupon */}
        <View style={[styles.couponBox, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <View style={styles.couponHeader}>
            <MaterialCommunityIcons name="ticket-percent-outline" size={20} color={colors.brand} />
            <Text style={[styles.couponTitle, { color: colors.onSurface }]}>Cupom de desconto</Text>
          </View>
          {coupon ? (
            <View style={styles.couponApplied}>
              <View>
                <Text style={[styles.couponCode, { color: colors.success }]}>{coupon.code}</Text>
                <Text style={[styles.couponSub, { color: colors.onSurfaceTertiary }]}>-{coupon.percent_off}% aplicado</Text>
              </View>
              <Pressable testID="coupon-remove" onPress={() => applyCoupon(null)}>
                <MaterialCommunityIcons name="close-circle" size={22} color={colors.error} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.couponRow}>
              <TextInput
                testID="coupon-input"
                value={couponInput}
                onChangeText={setCouponInput}
                placeholder="Ex: BEMVINDO10, SHOP20"
                placeholderTextColor={colors.onSurfaceTertiary}
                autoCapitalize="characters"
                style={[styles.couponInput, { color: colors.onSurface, borderColor: colors.border, backgroundColor: colors.surface }]}
              />
              <Pressable testID="coupon-apply" onPress={applyCode} disabled={applying} style={[styles.couponBtn, { backgroundColor: colors.brand }]}>
                <Text style={{ color: colors.onBrandPrimary, fontWeight: "700" }}>Aplicar</Text>
              </Pressable>
            </View>
          )}
          <Text style={[styles.couponHint, { color: colors.onSurfaceTertiary }]}>Dica: experimente BEMVINDO10, SHOP20 ou MEGA30</Text>
        </View>

        {/* Summary */}
        <View style={[styles.summary, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
          <Row label="Subtotal" value={currency(subtotal)} colors={colors} />
          {discount > 0 && <Row label="Desconto" value={`- ${currency(discount)}`} colors={colors} valueColor={colors.success} />}
          <Row label="Frete" value="A calcular" colors={colors} valueColor={colors.onSurfaceTertiary} />
          <View style={[styles.divider, { backgroundColor: colors.divider }]} />
          <View style={styles.rowTotal}>
            <Text style={[styles.totalLabel, { color: colors.onSurface }]}>Total</Text>
            <Text style={[styles.totalValue, { color: colors.brand }]}>{currency(total)}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={[styles.ctaBar, { backgroundColor: colors.surfaceSecondary, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
        <Pressable testID="cart-checkout-btn" onPress={goCheckout} style={[styles.cta, { backgroundColor: colors.brand }]}>
          <Text style={[styles.ctaText, { color: colors.onBrandPrimary }]}>Ir para o Checkout</Text>
          <MaterialCommunityIcons name="arrow-right" size={20} color={colors.onBrandPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const Row = ({ label, value, colors, valueColor }: any) => (
  <View style={styles.row}>
    <Text style={{ color: colors.onSurfaceSecondary, fontSize: 14 }}>{label}</Text>
    <Text style={{ color: valueColor || colors.onSurface, fontSize: 14, fontWeight: "600" }}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1 },
  title: { fontSize: 22, fontWeight: "800" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  emptyTitle: { fontSize: 18, fontWeight: "700" },
  emptyText: { fontSize: 14 },
  shopBtn: { marginTop: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: radius.pill },
  shopBtnText: { fontSize: 15, fontWeight: "700" },
  item: {
    flexDirection: "row", gap: spacing.md, padding: spacing.md,
    borderRadius: radius.lg, borderWidth: 1, marginBottom: spacing.md,
  },
  itemImg: { width: 90, height: 90, borderRadius: radius.md, backgroundColor: "#F0F0F0" },
  itemInfo: { flex: 1, gap: 6 },
  itemTitle: { fontSize: 13, fontWeight: "600" },
  itemPrice: { fontSize: 16, fontWeight: "800" },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 4 },
  qtyBtn: { width: 28, height: 28, borderRadius: 6, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  qtyText: { fontSize: 14, fontWeight: "700", minWidth: 20, textAlign: "center" },
  couponBox: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginTop: spacing.md, gap: spacing.md },
  couponHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  couponTitle: { fontSize: 15, fontWeight: "700" },
  couponRow: { flexDirection: "row", gap: spacing.sm },
  couponInput: { flex: 1, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, fontSize: 14 },
  couponBtn: { paddingHorizontal: spacing.lg, borderRadius: radius.md, justifyContent: "center" },
  couponHint: { fontSize: 11 },
  couponApplied: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    padding: spacing.md, borderRadius: radius.md, backgroundColor: "rgba(0,166,80,0.1)",
  },
  couponCode: { fontSize: 16, fontWeight: "800" },
  couponSub: { fontSize: 12 },
  summary: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, marginTop: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between" },
  divider: { height: 1, marginVertical: spacing.sm },
  rowTotal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { fontSize: 16, fontWeight: "700" },
  totalValue: { fontSize: 22, fontWeight: "900" },
  ctaBar: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1 },
  cta: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm,
    paddingVertical: spacing.md + 2, borderRadius: radius.pill, minHeight: 52,
  },
  ctaText: { fontSize: 16, fontWeight: "700" },
});
