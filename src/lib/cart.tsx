import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { EggType } from "./pricing";

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  sizeId: string | null;
  sizeLabel: string | null;
  flavorId: string | null;
  flavorName: string | null;
  eggType: EggType;
  customizationIds: string[];
  customizationNames: string[];
  message: string;
  designNotes: string;
  referencePath: string | null;
  quantity: number;
  minQuantity: number;
  unitPrice: number;
}

interface CartCtx {
  items: CartItem[];
  ready: boolean;
  add: (item: Omit<CartItem, "key">) => void;
  setQuantity: (key: string, q: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "cake-talk-cart-v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      /* ignore corrupt cart */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);

  const value = useMemo<CartCtx>(
    () => ({
      items,
      ready,
      add: (item) => setItems((xs) => [...xs, { ...item, key: crypto.randomUUID() }]),
      setQuantity: (key, q) =>
        setItems((xs) =>
          xs.map((x) =>
            x.key === key ? { ...x, quantity: Math.max(x.minQuantity || 1, Math.min(500, q)) } : x,
          ),
        ),
      remove: (key) => setItems((xs) => xs.filter((x) => x.key !== key)),
      clear: () => setItems([]),
      count: items.reduce((n, x) => n + x.quantity, 0),
      subtotal: Math.round(items.reduce((n, x) => n + x.unitPrice * x.quantity, 0) * 100) / 100,
    }),
    [items, ready],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used inside CartProvider");
  return c;
}
