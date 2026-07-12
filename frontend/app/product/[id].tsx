import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList, Dimensions, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useCart } from "@/src/cart/CartContext";
import { useSession, useScreenTracker } from "@/src/session/SessionContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";
import { api, currency, Product } from "@/src/api/client";
import { ProductCard } from "@/src/ui/ProductCard";

const { width } = Dimensions.get("window");

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useScreenTracker(`product:${id}`);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { addItem } = useCart();
  const { track } = useSession();
  const { show } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const startRef = useRef(Date.now());

  useEffect(() => {
    api.product(id!).then((p) => {
      setProduct(p);
      track("product_view", { product_id: p.id, title: p.title, price: p.price, category: p.category });
    });
    return () => {
      track("product_view_duration", { product_id: id, duration_ms: Date.now() - startRef.current });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!product) {
    return <View style={{ flex: 1, backgroundColor: colors.surface, justifyContent: "center" }}><ActivityIndicator color={colors.brand} /></View>;
  }

  const onAdd = () => {
    addItem({ product_id: product.id, title: product.title, price: product.price, image: product.images[0] }, qty);
    show("Adicionado ao carrinho", "success", "cart-plus");
  };

  const onBuy = () => {
    addItem({ product_id: product.id, title: product.title, price: product.price, image: product.images[0] }, qty);
    track("buy_now", { product_id: product.id });
    router.push("/checkout");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View>
          <FlatList
            data={product.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => String(i)}
            onMomentumScrollEnd={(e) => setImgIdx(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width, aspectRatio: 1, backgroundColor: colors.surfaceSecondary }}>
                <Image source={item} style={{ width: "100%", height: "100%" }} contentFit="cover" />
              </View>
            )}
          />
          <Pressable
            testID="back-btn"
            onPress={() => router.back()}
            style={[styles.backBtn, { top: insets.top + 8, backgroundColor: colors.surfaceSecondary }]}
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          {product.images.length > 1 && (
            <View style={styles.dots}>
              {product.images.map((_, i) => (
                <View key={i} style={[styles.dot, { backgroundColor: i === imgIdx ? colors.brand : "rgba(255,255,255,0.7)" }]} />
              ))}
            </View>
          )}
        </View>

        <View style={{ padding: spacing.lg }}>
          <Text style={[styles.brand, { color: colors.onSurfaceTertiary }]}>{product.brand}</Text>
          <Text style={[styles.title, { color: colors.onSurface }]}>{product.title}</Text>

          <View style={styles.ratingRow}>
            <MaterialCommunityIcons name="star" size={16} color={colors.brandSecondary} />
            <Text style={[styles.rating, { color: colors.onSurface }]}>{product.rating.toFixed(1)}</Text>
            <Text style={[styles.reviews, { color: colors.onSurfaceTertiary }]}>({product.reviews_count} avaliações)</Text>
          </View>

          {product.original_price > product.price && (
            <Text style={[styles.oldPrice, { color: colors.onSurfaceTertiary }]}>{currency(product.original_price)}</Text>
          )}
          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: colors.onSurface }]}>{currency(product.price)}</Text>
            {product.discount_percent > 0 && (
              <View style={[styles.discountPill, { backgroundColor: colors.success }]}>
                <Text style={styles.discountText}>{product.discount_percent}% OFF</Text>
              </View>
            )}
          </View>
          <Text style={[styles.installments, { color: colors.onSurfaceSecondary }]}>
            ou 10x de {currency(product.price / 10)} sem juros
          </Text>

          {product.free_shipping && (
            <View style={[styles.shipBox, { backgroundColor: "rgba(0,166,80,0.1)" }]}>
              <MaterialCommunityIcons name="truck-fast-outline" size={18} color={colors.success} />
              <Text style={[styles.shipText, { color: colors.success }]}>Frete grátis para todo o Brasil</Text>
            </View>
          )}

          <View style={styles.stockRow}>
            <MaterialCommunityIcons name={product.stock > 5 ? "package-variant-closed" : "alert"} size={18} color={product.stock > 5 ? colors.success : colors.warning} />
            <Text style={[styles.stockText, { color: colors.onSurfaceSecondary }]}>
              {product.stock > 5 ? `Em estoque (${product.stock} unidades)` : `Últimas ${product.stock} unidades!`}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Descrição</Text>
          <Text style={[styles.desc, { color: colors.onSurfaceSecondary }]}>{product.description}</Text>

          <View style={[styles.divider, { backgroundColor: colors.divider }]} />

          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Avaliações ({product.reviews_count})</Text>
          {product.reviews?.map((r, i) => (
            <View key={i} style={[styles.reviewCard, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
              <View style={styles.reviewHeader}>
                <Text style={[styles.reviewUser, { color: colors.onSurface }]}>{r.user}</Text>
                <Text style={[styles.reviewDate, { color: colors.onSurfaceTertiary }]}>{r.date}</Text>
              </View>
              <View style={styles.reviewStars}>
                {[0, 1, 2, 3, 4].map((s) => (
                  <MaterialCommunityIcons key={s} name={s < r.rating ? "star" : "star-outline"} size={14} color={colors.brandSecondary} />
                ))}
              </View>
              <Text style={[styles.reviewComment, { color: colors.onSurfaceSecondary }]}>{r.comment}</Text>
            </View>
          ))}

          {product.related && product.related.length > 0 && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.divider }]} />
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Produtos Relacionados</Text>
              <FlatList
                data={product.related}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}
                keyExtractor={(p) => p.id}
                renderItem={({ item }) => <ProductCard product={item} style={{ width: 160 }} testID={`related-${item.id}`} />}
              />
            </>
          )}
        </View>
      </ScrollView>

      {/* Sticky bottom bar */}
      <View style={[styles.ctaBar, { backgroundColor: colors.surfaceSecondary, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.qtySelector}>
          <Pressable testID="detail-qty-dec" onPress={() => setQty((q) => Math.max(1, q - 1))} style={[styles.qtyBtn, { borderColor: colors.border }]}>
            <MaterialCommunityIcons name="minus" size={18} color={colors.onSurface} />
          </Pressable>
          <Text style={[styles.qtyText, { color: colors.onSurface }]}>{qty}</Text>
          <Pressable testID="detail-qty-inc" onPress={() => setQty((q) => q + 1)} style={[styles.qtyBtn, { borderColor: colors.border }]}>
            <MaterialCommunityIcons name="plus" size={18} color={colors.onSurface} />
          </Pressable>
        </View>
        <Pressable testID="add-to-cart-btn" onPress={onAdd} style={[styles.addBtn, { borderColor: colors.brand }]}>
          <Text style={[styles.addBtnText, { color: colors.brand }]}>Adicionar</Text>
        </Pressable>
        <Pressable testID="buy-now-btn" onPress={onBuy} style={[styles.buyBtn, { backgroundColor: colors.brand }]}>
          <Text style={[styles.buyBtnText, { color: colors.onBrandPrimary }]}>Comprar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: {
    position: "absolute", left: spacing.md, width: 40, height: 40, borderRadius: 20,
    justifyContent: "center", alignItems: "center",
    shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  dots: { position: "absolute", bottom: spacing.md, alignSelf: "center", flexDirection: "row", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  brand: { fontSize: 12, fontWeight: "600", letterSpacing: 1, textTransform: "uppercase" },
  title: { fontSize: 20, fontWeight: "700", marginTop: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.sm },
  rating: { fontSize: 14, fontWeight: "700" },
  reviews: { fontSize: 12 },
  oldPrice: { fontSize: 14, textDecorationLine: "line-through", marginTop: spacing.md },
  priceRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: 2 },
  price: { fontSize: 28, fontWeight: "900" },
  discountPill: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm },
  discountText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  installments: { fontSize: 13, marginTop: 4 },
  shipBox: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, marginTop: spacing.md },
  shipText: { fontSize: 13, fontWeight: "700" },
  stockRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  stockText: { fontSize: 13 },
  divider: { height: 1, marginVertical: spacing.lg },
  sectionTitle: { fontSize: 17, fontWeight: "800", marginBottom: spacing.sm },
  desc: { fontSize: 14, lineHeight: 20 },
  reviewCard: { borderRadius: radius.md, borderWidth: 1, padding: spacing.md, marginBottom: spacing.sm, gap: 4 },
  reviewHeader: { flexDirection: "row", justifyContent: "space-between" },
  reviewUser: { fontSize: 13, fontWeight: "700" },
  reviewDate: { fontSize: 11 },
  reviewStars: { flexDirection: "row", gap: 2 },
  reviewComment: { fontSize: 13, marginTop: 2 },
  ctaBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: 1,
  },
  qtySelector: { flexDirection: "row", alignItems: "center", gap: 6 },
  qtyBtn: { width: 32, height: 32, borderRadius: 6, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  qtyText: { fontSize: 15, fontWeight: "700", minWidth: 22, textAlign: "center" },
  addBtn: { flex: 1, height: 48, borderRadius: radius.pill, borderWidth: 2, justifyContent: "center", alignItems: "center" },
  addBtnText: { fontSize: 14, fontWeight: "700" },
  buyBtn: { flex: 1, height: 48, borderRadius: radius.pill, justifyContent: "center", alignItems: "center" },
  buyBtnText: { fontSize: 14, fontWeight: "700" },
});
