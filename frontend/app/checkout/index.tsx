import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useCart } from "@/src/cart/CartContext";
import { useSession, useScreenTracker } from "@/src/session/SessionContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";
import { api, currency, Shipping } from "@/src/api/client";

type Step = 0 | 1 | 2;
const paymentMethods = [
  { id: "pix", label: "PIX", icon: "qrcode-scan", sub: "Aprovação imediata • 5% OFF" },
  { id: "cartao", label: "Cartão de Crédito", icon: "credit-card-outline", sub: "Em até 10x sem juros" },
  { id: "boleto", label: "Boleto Bancário", icon: "barcode", sub: "Vence em 3 dias úteis" },
  { id: "carteira", label: "Carteira Digital", icon: "wallet-outline", sub: "ShopLab Pay" },
];

export default function Checkout() {
  useScreenTracker("checkout");
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { items, subtotal, discount, coupon, clear } = useCart();
  const { sessionId, track } = useSession();
  const { show } = useToast();

  const [step, setStep] = useState<Step>(0);
  const [address, setAddress] = useState({
    full_name: "Participante Pesquisa", street: "Rua Exemplo", number: "123",
    complement: "", neighborhood: "Centro", city: "São Paulo", state: "SP", zipcode: "01000-000",
  });
  const [shippingOpts, setShippingOpts] = useState<Shipping[]>([]);
  const [shippingId, setShippingId] = useState<string>("");
  const [payment, setPayment] = useState<string>("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    api.shipping().then((s) => { setShippingOpts(s); setShippingId(s[1]?.id || s[0]?.id); });
  }, []);

  const selectedShipping = shippingOpts.find((s) => s.id === shippingId);
  const shippingPrice = selectedShipping?.price ?? 0;
  const pixDiscount = payment === "pix" ? (subtotal - discount) * 0.05 : 0;
  const total = subtotal - discount - pixDiscount + shippingPrice;

  const canContinue = step === 0 ? !!address.zipcode && !!address.city : step === 1 ? !!shippingId : !!payment;

  const onContinue = () => {
    if (step === 1 && selectedShipping) {
      track("shipping_selected", { shipping_id: selectedShipping.id, price: selectedShipping.price, days: selectedShipping.delivery_days });
    }
    if (step < 2) setStep((s) => (s + 1) as Step);
    else onFinish();
  };

  const onFinish = async () => {
    if (!payment || !selectedShipping) return;
    setProcessing(true);
    track("payment_method_selected", { payment_method: payment });
    try {
      // Simulated payment delay
      await new Promise((r) => setTimeout(r, 1400));
      const order = await api.createOrder({
        session_id: sessionId,
        items,
        subtotal,
        discount: discount + pixDiscount,
        coupon_code: coupon?.code || null,
        shipping_id: selectedShipping.id,
        shipping_price: shippingPrice,
        total,
        address,
        payment_method: payment,
      });
      track("purchase_completed", {
        order_id: order.id, total, payment_method: payment,
        items_count: items.length, shipping_id: selectedShipping.id,
        coupon: coupon?.code || null,
      });
      clear();
      show("Compra simulada com sucesso!", "success", "check-circle");
      router.replace({ pathname: "/checkout/success", params: { orderId: order.id } });
    } catch (_e) {
      show("Erro ao processar", "error");
    } finally { setProcessing(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Pressable testID="checkout-back" onPress={() => step === 0 ? router.back() : setStep((s) => (s - 1) as Step)} style={styles.iconBtn}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={[styles.title, { color: colors.onSurface }]}>Checkout</Text>
        <View style={styles.iconBtn} />
      </View>

      {/* Step progress */}
      <View style={styles.steps}>
        {["Endereço", "Frete", "Pagamento"].map((label, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", gap: 4 }}>
            <View style={styles.stepRow}>
              <View style={[styles.stepDot, { backgroundColor: i <= step ? colors.brand : colors.border }]}>
                <Text style={{ color: i <= step ? "#fff" : colors.onSurfaceTertiary, fontSize: 12, fontWeight: "800" }}>{i + 1}</Text>
              </View>
              {i < 2 && <View style={[styles.stepLine, { backgroundColor: i < step ? colors.brand : colors.border }]} />}
            </View>
            <Text style={{ color: i <= step ? colors.brand : colors.onSurfaceTertiary, fontSize: 11, fontWeight: "700" }}>{label}</Text>
          </View>
        ))}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 200 }} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={{ gap: spacing.md }}>
              <Text style={[styles.section, { color: colors.onSurface }]}>Endereço de entrega</Text>
              <Input label="Nome completo" testID="addr-name" value={address.full_name} onChangeText={(v) => setAddress({ ...address, full_name: v })} colors={colors} />
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ flex: 2 }}><Input label="CEP" testID="addr-zip" value={address.zipcode} onChangeText={(v) => setAddress({ ...address, zipcode: v })} colors={colors} /></View>
                <View style={{ flex: 1 }}><Input label="Nº" testID="addr-num" value={address.number} onChangeText={(v) => setAddress({ ...address, number: v })} colors={colors} /></View>
              </View>
              <Input label="Rua" testID="addr-street" value={address.street} onChangeText={(v) => setAddress({ ...address, street: v })} colors={colors} />
              <Input label="Complemento (opcional)" testID="addr-comp" value={address.complement} onChangeText={(v) => setAddress({ ...address, complement: v })} colors={colors} />
              <Input label="Bairro" testID="addr-neigh" value={address.neighborhood} onChangeText={(v) => setAddress({ ...address, neighborhood: v })} colors={colors} />
              <View style={{ flexDirection: "row", gap: spacing.md }}>
                <View style={{ flex: 2 }}><Input label="Cidade" testID="addr-city" value={address.city} onChangeText={(v) => setAddress({ ...address, city: v })} colors={colors} /></View>
                <View style={{ flex: 1 }}><Input label="UF" testID="addr-state" value={address.state} onChangeText={(v) => setAddress({ ...address, state: v })} colors={colors} /></View>
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={{ gap: spacing.md }}>
              <Text style={[styles.section, { color: colors.onSurface }]}>Escolha o frete</Text>
              {shippingOpts.map((s) => (
                <Pressable
                  key={s.id}
                  testID={`shipping-${s.id}`}
                  onPress={() => setShippingId(s.id)}
                  style={[styles.shipCard, { backgroundColor: colors.surfaceSecondary, borderColor: shippingId === s.id ? colors.brand : colors.border }]}
                >
                  <MaterialCommunityIcons name={s.price === 0 ? "truck-check-outline" : s.delivery_days <= 2 ? "truck-fast-outline" : "truck-outline"} size={28} color={s.price === 0 ? colors.success : colors.brand} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.shipName, { color: colors.onSurface }]}>{s.name}</Text>
                    <Text style={[styles.shipDesc, { color: colors.onSurfaceTertiary }]}>{s.description}</Text>
                  </View>
                  <Text style={[styles.shipPrice, { color: s.price === 0 ? colors.success : colors.onSurface }]}>
                    {s.price === 0 ? "Grátis" : currency(s.price)}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {step === 2 && (
            <View style={{ gap: spacing.md }}>
              <Text style={[styles.section, { color: colors.onSurface }]}>Método de pagamento</Text>
              {paymentMethods.map((m) => (
                <Pressable
                  key={m.id}
                  testID={`payment-${m.id}`}
                  onPress={() => setPayment(m.id)}
                  style={[styles.payCard, { backgroundColor: colors.surfaceSecondary, borderColor: payment === m.id ? colors.brand : colors.border }]}
                >
                  <View style={[styles.payIcon, { backgroundColor: colors.brandTertiary }]}>
                    <MaterialCommunityIcons name={m.icon as any} size={22} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.payName, { color: colors.onSurface }]}>{m.label}</Text>
                    <Text style={[styles.paySub, { color: colors.onSurfaceTertiary }]}>{m.sub}</Text>
                  </View>
                  <View style={[styles.radio, { borderColor: payment === m.id ? colors.brand : colors.border }]}>
                    {payment === m.id && <View style={[styles.radioInner, { backgroundColor: colors.brand }]} />}
                  </View>
                </Pressable>
              ))}
              <View style={[styles.notice, { backgroundColor: colors.surfaceTertiary }]}>
                <MaterialCommunityIcons name="shield-check-outline" size={18} color={colors.info} />
                <Text style={[styles.noticeText, { color: colors.onSurfaceSecondary }]}>
                  Simulação: nenhum dado bancário real é solicitado ou enviado.
                </Text>
              </View>
            </View>
          )}

          {/* Summary */}
          <View style={[styles.summary, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
            <Row label="Subtotal" value={currency(subtotal)} colors={colors} />
            {discount > 0 && <Row label={`Cupom ${coupon?.code || ""}`} value={`- ${currency(discount)}`} colors={colors} valueColor={colors.success} />}
            {pixDiscount > 0 && <Row label="Desconto PIX (5%)" value={`- ${currency(pixDiscount)}`} colors={colors} valueColor={colors.success} />}
            <Row label="Frete" value={shippingPrice === 0 ? "Grátis" : currency(shippingPrice)} colors={colors} />
            <View style={[styles.divider, { backgroundColor: colors.divider }]} />
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: colors.onSurface }]}>Total</Text>
              <Text style={[styles.totalValue, { color: colors.brand }]}>{currency(total)}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={[styles.ctaBar, { backgroundColor: colors.surfaceSecondary, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
        <Pressable
          testID="checkout-continue"
          onPress={onContinue}
          disabled={!canContinue || processing}
          style={[styles.cta, { backgroundColor: canContinue ? colors.brand : colors.borderStrong }]}
        >
          {processing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={[styles.ctaText, { color: colors.onBrandPrimary }]}>
                {step < 2 ? "Continuar" : `Finalizar compra ${currency(total)}`}
              </Text>
              <MaterialCommunityIcons name={step < 2 ? "arrow-right" : "check"} size={20} color={colors.onBrandPrimary} />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const Input = ({ label, colors, testID, ...rest }: any) => (
  <View>
    <Text style={{ color: colors.onSurfaceTertiary, fontSize: 12, marginBottom: 4, fontWeight: "600" }}>{label}</Text>
    <TextInput
      testID={testID}
      placeholderTextColor={colors.onSurfaceTertiary}
      style={{
        borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
        paddingHorizontal: spacing.md, height: 46, color: colors.onSurface,
        backgroundColor: colors.surfaceSecondary, fontSize: 14,
      }}
      {...rest}
    />
  </View>
);

const Row = ({ label, value, colors, valueColor }: any) => (
  <View style={styles.row}>
    <Text style={{ color: colors.onSurfaceSecondary, fontSize: 14 }}>{label}</Text>
    <Text style={{ color: valueColor || colors.onSurface, fontSize: 14, fontWeight: "600" }}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingBottom: spacing.md, borderBottomWidth: 1, paddingHorizontal: spacing.md },
  iconBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { flex: 1, textAlign: "center", fontSize: 18, fontWeight: "800" },
  steps: { flexDirection: "row", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  stepRow: { flexDirection: "row", alignItems: "center", width: "100%", justifyContent: "center" },
  stepDot: { width: 26, height: 26, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  stepLine: { height: 2, flex: 1, marginHorizontal: 4 },
  section: { fontSize: 17, fontWeight: "800", marginBottom: 4 },
  shipCard: { flexDirection: "row", gap: spacing.md, alignItems: "center", padding: spacing.lg, borderRadius: radius.lg, borderWidth: 2 },
  shipName: { fontSize: 15, fontWeight: "700" },
  shipDesc: { fontSize: 12, marginTop: 2 },
  shipPrice: { fontSize: 15, fontWeight: "800" },
  payCard: { flexDirection: "row", gap: spacing.md, alignItems: "center", padding: spacing.md, borderRadius: radius.lg, borderWidth: 2 },
  payIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: "center", alignItems: "center" },
  payName: { fontSize: 15, fontWeight: "700" },
  paySub: { fontSize: 12 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, justifyContent: "center", alignItems: "center" },
  radioInner: { width: 12, height: 12, borderRadius: 6 },
  notice: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, marginTop: spacing.sm },
  noticeText: { flex: 1, fontSize: 12 },
  summary: { marginTop: spacing.xl, borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between" },
  divider: { height: 1, marginVertical: spacing.sm },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { fontSize: 16, fontWeight: "700" },
  totalValue: { fontSize: 24, fontWeight: "900" },
  ctaBar: { position: "absolute", bottom: 0, left: 0, right: 0, padding: spacing.lg, borderTopWidth: 1 },
  cta: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, paddingVertical: spacing.md + 2, borderRadius: radius.pill, minHeight: 52 },
  ctaText: { fontSize: 15, fontWeight: "700" },
});
