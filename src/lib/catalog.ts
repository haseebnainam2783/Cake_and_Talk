import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Category = Tables<"categories">;
export type Settings = Tables<"website_settings">;
export type ProductRow = Tables<"products">;
export type ProductFull = ProductRow & {
  category: Pick<Category, "id" | "name" | "slug"> | null;
  sizes: Tables<"product_sizes">[];
  flavors: Tables<"product_flavors">[];
  customizations: Tables<"product_customizations">[];
  images: Tables<"product_images">[];
};

const FULL =
  "*, category:categories(id,name,slug), sizes:product_sizes(*), flavors:product_flavors(*), customizations:product_customizations(*), images:product_images(*)";

function sortChildren(p: ProductFull): ProductFull {
  const by = <T extends { display_order: number }>(a: T, b: T) => a.display_order - b.display_order;
  return {
    ...p,
    sizes: [...(p.sizes ?? [])].sort(by),
    flavors: [...(p.flavors ?? [])].sort(by),
    customizations: [...(p.customizations ?? [])].sort(by),
    images: [...(p.images ?? [])].sort(by),
  };
}

export const settingsQuery = () =>
  queryOptions({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("website_settings")
        .select("*")
        .eq("id", 1)
        .single();
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

export const categoriesQuery = () =>
  queryOptions({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("display_order");
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });

export const productsQuery = () =>
  queryOptions({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(FULL)
        .order("display_order")
        .order("name");
      if (error) throw error;
      return (data as unknown as ProductFull[]).map(sortChildren);
    },
    staleTime: 30_000,
  });

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(FULL)
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data ? sortChildren(data as unknown as ProductFull) : null;
    },
    staleTime: 30_000,
  });

export function toPricing(p: ProductFull) {
  return {
    id: p.id,
    name: p.name,
    base_price: Number(p.base_price),
    egg_option: p.egg_option as "both" | "regular_only" | "eggless_only",
    eggless_surcharge: Number(p.eggless_surcharge),
    is_available: p.is_available,
    min_quantity: p.min_quantity,
    sizes: p.sizes.map((s) => ({ id: s.id, label: s.label, price: Number(s.price) })),
    flavors: p.flavors.map((f) => ({
      id: f.id,
      name: f.name,
      surcharge: Number(f.surcharge),
      is_available: f.is_available,
    })),
    customizations: p.customizations.map((c) => ({
      id: c.id,
      name: c.name,
      surcharge: Number(c.surcharge),
    })),
  };
}

export function productImage(p: Pick<ProductFull, "main_image_url" | "images">): string {
  return p.main_image_url || p.images?.[0]?.url || "/images/cat-cakes.jpg";
}
