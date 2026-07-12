const BASE = process.env.EXPO_PUBLIC_BACKEND_URL + "/api";

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const r = await fetch(BASE + path, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error(t || r.statusText);
  }
  return r.json() as Promise<T>;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  category: string;
  price: number;
  original_price: number;
  discount_percent: number;
  rating: number;
  reviews_count: number;
  stock: number;
  description: string;
  images: string[];
  tags: string[];
  free_shipping: boolean;
  related?: Product[];
  reviews?: { user: string; rating: number; comment: string; date: string }[];
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  image: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  image: string;
  color: string;
  category: string;
}

export interface Shipping {
  id: string;
  name: string;
  price: number;
  delivery_days: number;
  description: string;
}

export interface Coupon {
  code: string;
  percent_off: number;
  description: string;
}

export const api = {
  products: (params?: { category?: string; q?: string; tag?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return req<Product[]>("/products" + (qs ? "?" + qs : ""));
  },
  product: (id: string) => req<Product>(`/products/${id}`),
  categories: () => req<Category[]>("/categories"),
  banners: () => req<Banner[]>("/banners"),
  shipping: () => req<Shipping[]>("/shipping"),
  coupon: (code: string) => req<Coupon>(`/coupons/${code}`),
  couponsAll: () => req<Coupon[]>(`/coupons`),
  createOrder: (body: any) => req<any>("/orders", { method: "POST", body: JSON.stringify(body) }),
  getOrder: (id: string) => req<any>(`/orders/${id}`),
  listOrders: (sid: string) => req<any[]>(`/orders?session_id=${sid}`),
  adminLogin: (password: string) => req<any>("/admin/login", { method: "POST", body: JSON.stringify({ password }) }),
  adminDashboard: () => req<any>("/admin/dashboard"),
  adminReset: (password: string) => req<any>("/admin/reset", { method: "POST", body: JSON.stringify({ password }) }),
  exportUrl: () => process.env.EXPO_PUBLIC_BACKEND_URL + "/api/admin/events/export",
};

export const currency = (n: number) => "R$ " + n.toFixed(2).replace(".", ",");
