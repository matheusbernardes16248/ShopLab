import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useScreenTracker } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";
import { api, Product, Category } from "@/src/api/client";
import { ProductCard } from "@/src/ui/ProductCard";

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useScreenTracker(`category:${id}`);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [cat, setCat] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState<"relevance" | "price_asc" | "price_desc" | "rating">("relevance");

  useEffect(() => {
    (async () => {
      const [prods, cats] = await Promise.all([api.products({ category: id }), api.categories()]);
      setProducts(prods);
      setCat(cats.find((c) => c.id === id) || null);
      setLoading(false);
    })();
  }, [id]);

  const sorted = React.useMemo(() => {
    const arr = [...products];
    if (sort === "price_asc") arr.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") arr.sort((a, b) => b.price - a.price);
    else if (sort === "rating") arr.sort((a, b) => b.rating - a.rating);
    return arr;
  }, [products, sort]);

  const sortOptions: { key: any; label: string }[] = [
    { key: "relevance", label: "Relevância" },
    { key: "price_asc", label: "Menor preço" },
    { key: "price_desc", label: "Maior preço" },
    { key: "rating", label: "Melhor avaliados" },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border, backgroundColor: colors.surfaceSecondary }]}>
        <View style={styles.headerRow}>
          <Pressable testID="cat-back" onPress={() => router.back()} style={styles.iconBtn}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} />
          </Pressable>
          <Text style={[styles.title, { color: colors.onSurface }]}>{cat?.name || "Categoria"}</Text>
          <View style={styles.iconBtn} />
        </View>
        <FlatList
          data={sortOptions}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm, paddingTop: spacing.sm }}
          keyExtractor={(o) => o.key}
          renderItem={({ item }) => {
            const active = sort === item.key;
            return (
              <Pressable
                testID={`sort-${item.key}`}
                onPress={() => setSort(item.key)}
                style={[styles.chip, { flexShrink: 0, borderColor: active ? colors.brand : colors.border, backgroundColor: active ? colors.brandTertiary : colors.surface }]}
              >
                <Text style={{ color: active ? colors.brand : colors.onSurfaceSecondary, fontSize: 12, fontWeight: "700" }}>{item.label}</Text>
              </Pressable>
            );
          }}
        />
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.brand} /></View>
      ) : sorted.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="package-variant" size={70} color={colors.onSurfaceTertiary} />
          <Text style={{ color: colors.onSurface, fontSize: 16, fontWeight: "700" }}>Nenhum produto encontrado</Text>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
          columnWrapperStyle={{ justifyContent: "space-between", marginBottom: spacing.md }}
          renderItem={({ item }) => <View style={{ width: "48%" }}><ProductCard product={item} /></View>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: spacing.md, borderBottomWidth: 1 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md },
  iconBtn: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 18, fontWeight: "800", flex: 1, textAlign: "center" },
  chip: { paddingHorizontal: spacing.md, height: 36, borderRadius: radius.pill, borderWidth: 1, justifyContent: "center", alignItems: "center" },
  empty: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.md },
});
