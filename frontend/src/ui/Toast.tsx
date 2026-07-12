import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTheme } from "@/src/theme/ThemeContext";
import { spacing, radius } from "@/src/theme/colors";

interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info";
  icon?: string;
}

interface ToastCtx {
  show: (message: string, type?: Toast["type"], icon?: string) => void;
}

const Ctx = createContext<ToastCtx | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const show = useCallback((message: string, type: Toast["type"] = "success", icon?: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, type, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2400);
  }, []);

  return (
    <Ctx.Provider value={{ show }}>
      {children}
      <View pointerEvents="none" style={[styles.wrap, { top: insets.top + 12 }]} testID="toast-container">
        {toasts.map((t) => {
          const bg =
            t.type === "success" ? colors.success : t.type === "error" ? colors.error : colors.surfaceInverse;
          const fg = t.type === "success" ? colors.onSuccess : t.type === "error" ? colors.onError : colors.onSurfaceInverse;
          return (
            <ToastItem key={t.id} bg={bg} fg={fg} icon={t.icon} message={t.message} type={t.type} />
          );
        })}
      </View>
    </Ctx.Provider>
  );
};

const ToastItem = ({ bg, fg, icon, message, type }: any) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
    ]).start();
  }, [opacity, translateY]);

  const defaultIcon = type === "success" ? "check-circle" : type === "error" ? "alert-circle" : "information";
  return (
    <Animated.View style={[styles.toast, { backgroundColor: bg, opacity, transform: [{ translateY }] }]}>
      <MaterialCommunityIcons name={(icon || defaultIcon) as any} size={20} color={fg} />
      <Text style={[styles.msg, { color: fg }]}>{message}</Text>
    </Animated.View>
  );
};

export const useToast = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast must be inside ToastProvider");
  return c;
};

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    gap: 8,
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    maxWidth: "90%",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  msg: { fontSize: 14, fontWeight: "600", flexShrink: 1 },
});
