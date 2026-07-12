import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSession } from "@/src/session/SessionContext";

export interface CartItem {
  product_id: string;
  title: string;
  price: float;
  image: string;
  quantity: number;
}
type float = number;

interface CartCtx {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  removeItem: (product_id: string) => void;
  updateQty: (product_id: string, qty: number) => void;
  clear: () => void;
  coupon: { code: string; percent_off: number } | null;
  applyCoupon: (c: { code: string; percent_off: number } | null) => void;
  discount: number;
}

const Ctx = createContext<CartCtx | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<{ code: string; percent_off: number } | null>(null);
  const [ready, setReady] = useState(false);
  const { track } = useSession();

  useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem("shoplab_cart");
      if (raw) setItems(JSON.parse(raw));
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem("shoplab_cart", JSON.stringify(items));
  }, [items, ready]);

  const addItem = useCallback((item: Omit<CartItem, "quantity">, qty: number = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.product_id === item.product_id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [...prev, { ...item, quantity: qty }];
    });
    track("add_to_cart", { product_id: item.product_id, title: item.title, price: item.price, quantity: qty });
  }, [track]);

  const removeItem = useCallback((product_id: string) => {
    setItems((prev) => prev.filter((p) => p.product_id !== product_id));
    track("remove_from_cart", { product_id });
  }, [track]);

  const updateQty = useCallback((product_id: string, qty: number) => {
    setItems((prev) => prev.map((p) => (p.product_id === product_id ? { ...p, quantity: Math.max(1, qty) } : p)));
    track("update_cart_qty", { product_id, quantity: qty });
  }, [track]);

  const clear = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const applyCoupon = useCallback((c: { code: string; percent_off: number } | null) => {
    setCoupon(c);
    if (c) track("coupon_applied", { code: c.code, percent_off: c.percent_off });
  }, [track]);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.quantity, 0), [items]);
  const discount = useMemo(() => (coupon ? subtotal * (coupon.percent_off / 100) : 0), [coupon, subtotal]);
  const count = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);

  const value = useMemo<CartCtx>(() => ({
    items,
    count,
    subtotal,
    addItem,
    removeItem,
    updateQty,
    clear,
    coupon,
    applyCoupon,
    discount,
  }), [items, count, subtotal, addItem, removeItem, updateQty, clear, coupon, applyCoupon, discount]);

  if (!ready) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be inside CartProvider");
  return c;
};
