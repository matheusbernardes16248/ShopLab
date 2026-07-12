import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/src/theme/ThemeContext";
import { useScreenTracker, useSession } from "@/src/session/SessionContext";
import { spacing, radius } from "@/src/theme/colors";
import { api, Category } from "@/src/api/client";

export default function Categories() {
  useScreenTracker("categories");
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { track } = useSession();
  const [cats, setCats] = useState<Category[]>([]);

  useEffect(() => { api.categories().then(setCats); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: colors.surfaceSecondary, borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.onSurface }]}>Todas as Categorias</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}>
        <View style={styles.grid}>
          {cats.map((c) => (
            <Pressable
              key={c.id}
              testID={`cat-tile-${c.id}`}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: colors.surfaceSecondary, borderColor: colors.border, opacity: pressed ? 0.9 : 1 },
              ]}
              onPress={() => {
                track("category_click", { category_id: c.id });
                router.push({ pathname: "/category/[id]", params: { id: c.id } });
              }}
            >
              <Image source={c.image} style={styles.tileImg} contentFit="cover" />
              <View style={styles.overlay} />
              <View style={styles.tileFooter}>
                <MaterialCommunityIcons name={c.icon as any} size={20} color="#fff" />
                <Text style={styles.tileText}>{c.name}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg, paddingBottom: spacing.md,
    borderBottomWidth: 1,
  },
  title: { fontSize: 22, fontWeight: "800" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.md },
  tile: {
    width: "48%", aspectRatio: 1,
    borderRadius: radius.lg, overflow: "hidden", borderWidth: 1,
    marginBottom: spacing.md,
  },
  tileImg: { ...StyleSheet.absoluteFillObject as any },
  overlay: { ...StyleSheet.absoluteFillObject as any, backgroundColor: "rgba(0,0,0,0.35)" },
  tileFooter: {
    position: "absolute", bottom: spacing.md, left: spacing.md,
    flexDirection: "row", alignItems: "center", gap: 6,
  },
  tileText: { color: "#fff", fontSize: 15, fontWeight: "700" },
});
