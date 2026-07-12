import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useCart } from "@/src/cart/CartContext";
import { useSession } from "@/src/session/SessionContext";
import { useToast } from "@/src/ui/Toast";
import { spacing, radius } from "@/src/theme/colors";
import { currency, Product } from "@/src/api/client";

export const ProductCard = ({ product, style, testID }: { product: Product; style?: any; testID?: string }) => {
  const { colors } = useTheme();
  const { addItem } = useCart();
  const { track } = useSession();
  const { show } = useToast();

  const openProduct = () => {
    track("product_view", { product_id: product.id, title: product.title, price: product.price });
    router.push(`/product/${product.id}`);
  };

  const onAdd = (e: any) => {
    e.stopPropagation?.();
    addItem({ product_id: product.id, title: product.title, price: product.price, image: product.images[0] }, 1);
    show("Adicionado ao carrinho", "success", "cart-plus");
  };

  return (
    <Pressable
      testID={testID || `product-card-${product.id}`}
      onPress={openProduct}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
        style,
      ]}
    >
      <View style={styles.imgWrap}>
        <Image source={product.images[0]} style={styles.img} contentFit="cover" transition={200} />
        {product.discount_percent > 0 && (
          <View style={[styles.discountBadge, { backgroundColor: colors.brand }]}>
            <Text style={styles.discountText}>-{product.discount_percent}%</Text>
          </View>
        )}
      </View>
      <View style={styles.info}>
        <Text numberOfLines={2} style={[styles.title, { color: colors.onSurface }]}>{product.title}</Text>
        <View style={styles.ratingRow}>
          <MaterialCommunityIcons name="star" size={12} color={colors.brandSecondary} />
          <Text style={[styles.rating, { color: colors.onSurfaceTertiary }]}>
            {product.rating.toFixed(1)} ({product.reviews_count})
          </Text>
        </View>
        {product.original_price > product.price && (
          <Text style={[styles.oldPrice, { color: colors.onSurfaceTertiary }]}>{currency(product.original_price)}</Text>
        )}
        <Text style={[styles.price, { color: colors.onSurface }]}>{currency(product.price)}</Text>
        {product.free_shipping && (
          <Text style={[styles.freeShip, { color: colors.success }]}>Frete grátis</Text>
        )}
      </View>
      <Pressable
        testID={`add-cart-${product.id}`}
        onPress={onAdd}
        style={({ pressed }) => [styles.fab, { backgroundColor: colors.brand, opacity: pressed ? 0.8 : 1 }]}
      >
        <MaterialCommunityIcons name="plus" size={20} color={colors.onBrandPrimary} />
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  imgWrap: { width: "100%", aspectRatio: 1, backgroundColor: "#F0F0F0" },
  img: { width: "100%", height: "100%" },
  discountBadge: {
    position: "absolute", top: 8, left: 8,
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: radius.pill,
  },
  discountText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  info: { padding: spacing.md, gap: 2 },
  title: { fontSize: 13, fontWeight: "500", minHeight: 34 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  rating: { fontSize: 11 },
  oldPrice: { fontSize: 11, textDecorationLine: "line-through", marginTop: 2 },
  price: { fontSize: 17, fontWeight: "800" },
  freeShip: { fontSize: 11, fontWeight: "700", marginTop: 2 },
  fab: {
    position: "absolute", right: 10, bottom: 10,
    width: 34, height: 34, borderRadius: 17,
    justifyContent: "center", alignItems: "center",
    shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
});
