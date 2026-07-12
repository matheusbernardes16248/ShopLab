import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Pressable, TextInput } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useScreenTracker } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";
import { api, Product } from "@/src/api/client";
import { ProductCard } from "@/src/ui/ProductCard";

export default function Search() {
  const { q } = useLocalSearchParams<{ q: string }>();
  useScreenTracker("search");
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [query, setQuery] = useState(q || "");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  const run = async (term: string) => {
    if (!term.trim()) { setResults([]); return; }
    setLoading(true);
    try { setResults(await api.products({ q: term })); } finally { setLoading(false); }
  };

  useEffect(() => { run(query); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 8, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => router.back()} testID="search-back"><MaterialCommunityIcons name="arrow-left" size={22} color={colors.onSurface} /></Pressable>
        <View style={[styles.searchBar, { backgroundColor: colors.surfaceTertiary, borderColor: colors.border }]}>
          <MaterialCommunityIcons name="magnify" size={20} color={colors.onSurfaceTertiary} />
          <TextInput
            testID="search-input"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => run(query)}
            placeholder="Buscar..."
            placeholderTextColor={colors.onSurfaceTertiary}
            autoFocus
            returnKeyType="search"
            style={[styles.input, { color: colors.onSurface }]}
          />
        </View>
      </View>
      {loading ? (
        <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator color={colors.brand} /></View>
      ) : results.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="magnify-close" size={70} color={colors.onSurfaceTertiary} />
          <Text style={{ color: colors.onSurface, fontSize: 16, fontWeight: "700" }}>
            {query ? "Nenhum resultado encontrado" : "Digite para buscar"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}
          columnWrapperStyle={{ justifyContent: "space-between", marginBottom: spacing.md }}
          ListHeaderComponent={
            <Text style={{ color: colors.onSurfaceTertiary, marginBottom: spacing.md, fontSize: 13 }}>
              {results.length} resultado(s) para &quot;{query}&quot;
            </Text>
          }
          renderItem={({ item }) => <View style={{ width: "48%" }}><ProductCard product={item} /></View>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.md, paddingBottom: spacing.md, borderBottomWidth: 1 },
  searchBar: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, height: 44, borderRadius: radius.pill, borderWidth: 1 },
  input: { flex: 1, fontSize: 14 },
  empty: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.md },
});
