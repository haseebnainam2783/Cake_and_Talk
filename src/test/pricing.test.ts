import { describe, expect, it } from "vitest";
import { priceFor, validateSelection, type PricingProduct } from "@/lib/pricing";
import { buildWhatsAppMessage, whatsappUrl } from "@/lib/whatsapp";

const cake: PricingProduct = {
  id: "p",
  name: "Chocolate Cake",
  base_price: 0,
  egg_option: "both",
  eggless_surcharge: 20,
  is_available: true,
  min_quantity: 1,
  sizes: [
    { id: "s1", label: "1 kg", price: 150 },
    { id: "s2", label: "2 kg", price: 290 },
  ],
  flavors: [{ id: "f1", name: "Ferrero Rocher", surcharge: 30 }],
  customizations: [{ id: "c1", name: "Premium custom design", surcharge: 100 }],
};

describe("pricing", () => {
  it("price = size price + flavour + eggless + design extras", () => {
    const r = priceFor(cake, {
      sizeId: "s2",
      flavorId: "f1",
      eggType: "eggless",
      customizationIds: ["c1"],
      quantity: 2,
    });
    expect(r.unit).toBe(440);
    expect(r.lineTotal).toBe(880);
  });
  it("unavailable products cannot be ordered", () => {
    expect(
      validateSelection(
        { ...cake, is_available: false },
        { sizeId: "s1", flavorId: "f1", eggType: "regular", customizationIds: [], quantity: 1 },
      ),
    ).toMatch(/unavailable/);
  });
  it("eggless-only products reject regular", () => {
    expect(
      validateSelection(
        { ...cake, egg_option: "eggless_only" },
        { sizeId: "s1", flavorId: "f1", eggType: "regular", customizationIds: [], quantity: 1 },
      ),
    ).not.toBeNull();
  });
});

describe("whatsapp", () => {
  it("links to the bakery number with the order", () => {
    const msg = buildWhatsAppMessage({
      orderNumber: "CT-ABC123",
      items: [],
      phone: "+971501234567",
      email: "a@b.com",
      fulfilment: "pickup",
      total: 150,
    });
    expect(msg).toContain("Order ID: CT-ABC123");
    expect(
      whatsappUrl("+971 52 728 0698", msg).startsWith("https://wa.me/971527280698?text="),
    ).toBe(true);
  });
});
