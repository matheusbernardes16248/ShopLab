import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, FlatList, Dimensions, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useSession, useScreenTracker } from "@/src/session/SessionContext";
import { useCart } from "@/src/cart/CartContext";
import { spacing, radius } from "@/src/theme/colors";
import { api, Product, Category, Banner } from "@/src/api/client";
import { ProductCard } from "@/src/ui/ProductCard";

const { width } = Dimensions.get("window");
const BANNER_W = width - spacing.lg * 2;

export default function Home() {
  useScreenTracker("home");
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { track } = useSession();
  const { count } = useCart();

  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [bannerIndex, setBannerIndex] = useState(0);
  const bannerRef = useRef<FlatList>(null);

  useEffect(() => {
    (async () => {
      try {
        const [b, c, p] = await Promise.all([api.banners(), api.categories(), api.products()]);
        setBanners(b); setCategories(c); setProducts(p);
      } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => {
      setBannerIndex((i) => {
        const next = (i + 1) % banners.length;
        bannerRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 4000);
    return () => clearInterval(t);
  }, [banners.length]);

  const onSearch = () => {
    if (!query.trim()) return;
    track("search", { q: query });
    router.push({ pathname: "/search", params: { q: query } });
  };

  const bestsellers = products.filter((p) => p.tags?.includes("mais-vendido"));
  const offers = products.filter((p) => p.discount_percent >= 30).slice(0, 6);
  const recommended = products;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      {/* Sticky header */}
      <View style={[styles.header, { backgroundColor: colors.surfaceSecondary, paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.brand, { color: colors.brand }]} testID="header-brand">ShopLab</Text>
          <Pressable testID="header-cart-icon" onPress={() => router.push("/(tabs)/cart")} style={styles.cartBtn}>
            <MaterialCommunityIcons name="cart-outline" size={26} color={colors.onSurface} />
            {count > 0 && (
              <View style={[styles.miniBadge, { backgroundColor: colors.brand }]}>
                <Text style={styles.miniBadgeText}>{count}</Text>
              </View>
            )}
          </Pressable>
        </View>
        <View style={[styles.searchBar, { backgroundColor: colors.surfaceTertiary, borderColor: colors.border }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.onSurfaceTertiary} />
          <TextInput
            testID="home-search-input"
            placeholder="Buscar produtos, marcas..."
            placeholderTextColor={colors.onSurfaceTertiary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={onSearch}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.onSurface }]}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery("")}>
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.onSurfaceTertiary} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {loading ? (
          <View style={{ padding: spacing.xl, alignItems: "center" }}>
            <ActivityIndicator color={colors.brand} />
          </View>
        ) : (
          <>
            {/* Banner Carousel */}
            <FlatList
              ref={bannerRef}
              data={banners}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              snapToInterval={BANNER_W + spacing.md}
              decelerationRate="fast"
              contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md, paddingVertical: spacing.md }}
              keyExtractor={(b) => b.id}
              onMomentumScrollEnd={(e) => setBannerIndex(Math.round(e.nativeEvent.contentOffset.x / (BANNER_W + spacing.md)))}
              renderItem={({ item }) => (
                <Pressable
                  testID={`banner-${item.id}`}
                  onPress={() => {
                    track("banner_click", { banner_id: item.id, category: item.category });
                    router.push({ pathname: "/category/[id]", params: { id: item.category } });
                  }}
                  style={[styles.banner, { width: BANNER_W, backgroundColor: item.color }]}
                >
                  <Image source={item.image} style={styles.bannerImg} contentFit="cover" />
                  <View style={styles.bannerOverlay} />
                  <View style={styles.bannerContent}>
                    <Text style={styles.bannerTitle}>{item.title}</Text>
                    <Text style={styles.bannerSubtitle}>{item.subtitle}</Text>
                    <View style={styles.bannerCta}>
                      <Text style={styles.bannerCtaText}>{item.cta}</Text>
                      <MaterialCommunityIcons name="arrow-right" size={14} color="#202124" />
                    </View>
                  </View>
                </Pressable>
              )}
            />
            <View style={styles.dots}>
              {banners.map((_, i) => (
                <View key={i} style={[styles.dot, { backgroundColor: i === bannerIndex ? colors.brand : colors.border, width: i === bannerIndex ? 22 : 6 }]} />
              ))}
            </View>

            {/* Categories */}
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Categorias</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
              {categories.map((c) => (
                <Pressable
                  key={c.id}
                  testID={`category-chip-${c.id}`}
                  onPress={() => {
                    track("category_click", { category_id: c.id });
                    router.push({ pathname: "/category/[id]", params: { id: c.id } });
                  }}
                  style={styles.catChip}
                >
                  <View style={[styles.catCircle, { backgroundColor: colors.surfaceSecondary, borderColor: colors.border }]}>
                    <MaterialCommunityIcons name={c.icon as any} size={26} color={colors.brand} />
                  </View>
                  <Text style={[styles.catText, { color: colors.onSurfaceSecondary }]}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Offers */}
            {offers.length > 0 && (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { color: colors.onSurface, marginHorizontal: 0 }]}>Ofertas Relâmpago</Text>
                  <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.brand} />
                </View>
                <FlatList
                  data={offers}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
                  keyExtractor={(p) => p.id}
                  renderItem={({ item }) => <ProductCard product={item} style={{ width: 160 }} testID={`offer-${item.id}`} />}
                />
              </>
            )}

            {/* Bestsellers */}
            {bestsellers.length > 0 && (
              <>
                <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Mais Vendidos</Text>
                <FlatList
                  data={bestsellers}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}
                  keyExtractor={(p) => p.id}
                  renderItem={({ item }) => <ProductCard product={item} style={{ width: 160 }} testID={`best-${item.id}`} />}
                />
              </>
            )}

            {/* Recommended grid */}
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Recomendados para você</Text>
            <View style={styles.grid}>
              {recommended.map((p) => (
                <View key={p.id} style={{ width: "48%", marginBottom: spacing.md }}>
                  <ProductCard product={p} />
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.md,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { fontSize: 26, fontWeight: "800", letterSpacing: -0.5 },
  cartBtn: { padding: 4 },
  miniBadge: {
    position: "absolute", top: -2, right: -4, width: 18, height: 18, borderRadius: 9,
    justifyContent: "center", alignItems: "center",
  },
  miniBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  searchBar: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.md, height: 44,
    borderRadius: radius.pill, borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 14 },
  banner: {
    height: 150, borderRadius: radius.lg, overflow: "hidden",
    justifyContent: "center", padding: spacing.lg,
    position: "relative",
  },
  bannerImg: { ...StyleSheet.absoluteFillObject as any },
  bannerOverlay: { ...StyleSheet.absoluteFillObject as any, backgroundColor: "rgba(0,0,0,0.35)" },
  bannerContent: { gap: 4 },
  bannerTitle: { color: "#fff", fontSize: 22, fontWeight: "900", letterSpacing: -0.5 },
  bannerSubtitle: { color: "#fff", fontSize: 13, fontWeight: "500", opacity: 0.95 },
  bannerCta: {
    marginTop: spacing.sm, alignSelf: "flex-start",
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#fff", paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  bannerCtaText: { color: "#202124", fontSize: 12, fontWeight: "700" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 5, marginBottom: spacing.md },
  dot: { height: 6, borderRadius: 3 },
  sectionTitle: {
    fontSize: 18, fontWeight: "800",
    marginHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginHorizontal: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.md,
  },
  catChip: { alignItems: "center", gap: 6, width: 76 },
  catCircle: {
    width: 64, height: 64, borderRadius: 32, borderWidth: 1,
    justifyContent: "center", alignItems: "center",
  },
  catText: { fontSize: 11, textAlign: "center", fontWeight: "600" },
  grid: {
    flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
  },
});
