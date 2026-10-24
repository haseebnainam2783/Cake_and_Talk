// Shared pricing rules. Used by the product page (live price) and by the
// server when an order is created (authoritative price). Never trust a
// price sent from the browser.

export type EggOption = "both" | "regular_only" | "eggless_only";
export type EggType = "regular" | "eggless";

export interface PricingProduct {
  id: string;
  name: string;
  base_price: number;
  egg_option: EggOption;
  eggless_surcharge: number;
  is_available: boolean;
  min_quantity: number;
  sizes: { id: string; label: string; price: number }[];
  flavors: { id: string; name: string; surcharge: number; is_available?: boolean }[];
  customizations: { id: string; name: string; surcharge: number }[];
}

export interface Selection {
  sizeId?: string | null;
  flavorId?: string | null;
  eggType: EggType;
  customizationIds: string[];
  quantity: number;
}

export interface PriceBreakdown {
  base: number;
  extras: number;
  unit: number;
  lineTotal: number;
  sizeLabel: string | null;
  flavorName: string | null;
  customizationNames: string[];
}

const money = (n: number) => Math.round(Number(n) * 100) / 100;

export function allowedEggTypes(option: EggOption): EggType[] {
  if (option === "regular_only") return ["regular"];
  if (option === "eggless_only") return ["eggless"];
  return ["regular", "eggless"];
}

export function validateSelection(p: PricingProduct, s: Selection): string | null {
  if (!p.is_available) return `${p.name} is currently unavailable.`;
  if (p.sizes.length > 0 && !p.sizes.some((x) => x.id === s.sizeId)) return "Please choose a size.";
  if (p.flavors.length > 0) {
    const f = p.flavors.find((x) => x.id === s.flavorId);
    if (!f) return "Please choose a flavour.";
    if (f.is_available === false) return `${f.name} is currently unavailable.`;
  }
  if (!allowedEggTypes(p.egg_option).includes(s.eggType))
    return "That option isn't available for this item.";
  for (const id of s.customizationIds) {
    if (!p.customizations.some((c) => c.id === id)) return "Please re-select your design option.";
  }
  if (!Number.isInteger(s.quantity) || s.quantity < 1) return "Quantity must be at least 1.";
  if (s.quantity < (p.min_quantity || 1)) return `Minimum order is ${p.min_quantity}.`;
  if (s.quantity > 500) return "For very large orders, please message us on WhatsApp.";
  return null;
}

export function priceFor(p: PricingProduct, s: Selection): PriceBreakdown {
  const size = p.sizes.find((x) => x.id === s.sizeId) ?? null;
  const flavor = p.flavors.find((x) => x.id === s.flavorId) ?? null;
  const customs = p.customizations.filter((c) => s.customizationIds.includes(c.id));

  const base = money(p.sizes.length > 0 ? (size?.price ?? 0) : p.base_price);
  let extras = flavor ? Number(flavor.surcharge) : 0;
  if (s.eggType === "eggless" && p.egg_option === "both") extras += Number(p.eggless_surcharge);
  for (const c of customs) extras += Number(c.surcharge);
  extras = money(extras);
  const unit = money(base + extras);
  return {
    base,
    extras,
    unit,
    lineTotal: money(unit * Math.max(0, s.quantity)),
    sizeLabel: size?.label ?? null,
    flavorName: flavor?.name ?? null,
    customizationNames: customs.map((c) => c.name),
  };
}

export function startingPrice(p: Pick<PricingProduct, "base_price" | "sizes">): number {
  if (p.sizes.length === 0) return money(p.base_price);
  return money(Math.min(...p.sizes.map((s) => Number(s.price))));
}

export function formatAED(n: number): string {
  return `AED ${Number(n).toLocaleString("en-AE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
