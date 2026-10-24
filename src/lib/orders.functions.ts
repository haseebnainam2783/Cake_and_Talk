import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { checkoutSchema } from "./validation";
import { priceFor, validateSelection, type PricingProduct } from "./pricing";
import { buildWhatsAppMessage, whatsappUrl } from "./whatsapp";

const itemSchema = z.object({
  productId: z.string().uuid(),
  sizeId: z.string().uuid().nullable(),
  flavorId: z.string().uuid().nullable(),
  eggType: z.enum(["regular", "eggless"]),
  customizationIds: z.array(z.string().uuid()).max(10),
  quantity: z.number().int().min(1).max(500),
  message: z.string().trim().max(120).default(""),
  designNotes: z.string().trim().max(500).default(""),
  referencePath: z
    .string()
    .regex(/^uploads\/[a-zA-Z0-9-]+\.(jpg|jpeg|png|webp|gif)$/)
    .nullable(),
});
const inputSchema = z.object({
  customer: checkoutSchema,
  items: z.array(itemSchema).min(1, "Your cart is empty.").max(50),
  clientRequestId: z.string().uuid(),
  website: z.string().max(0).default(""),
});
export type CreateOrderInput = z.input<typeof inputSchema>;
export interface CreateOrderResult {
  ok: true;
  orderNumber: string;
  total: number;
  whatsappUrl: string;
  message: string;
  email: string;
  fulfilment: "delivery" | "pickup";
  items: { name: string; quantity: number; lineTotal: number; details: string }[];
}
function newOrderNumber() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return "CT-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}
const recentOrders = new Map<string, number>();

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }): Promise<CreateOrderResult> => {
    if (data.website) throw new Error("Unable to submit this order.");
    const throttleKey = `${data.customer.email.toLowerCase()}|${data.customer.phone.replace(/\D/g, "")}`;
    const previous = recentOrders.get(throttleKey) ?? 0;
    if (Date.now() - previous < 15_000)
      throw new Error("Please wait a few seconds before submitting again.");
    recentOrders.set(throttleKey, Date.now());

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = [...new Set(data.items.map((i) => i.productId))];
    const { data: products, error: pErr } = await supabaseAdmin
      .from("products")
      .select(
        "*, sizes:product_sizes(*), flavors:product_flavors(*), customizations:product_customizations(*)",
      )
      .in("id", ids)
      .eq("is_active", true);
    if (pErr) throw new Error("We couldn't load the products. Please try again.");
    const { data: settings } = await supabaseAdmin
      .from("website_settings")
      .select("whatsapp_number")
      .eq("id", 1)
      .single();
    const waNumber = settings?.whatsapp_number;
    if (!waNumber) throw new Error("The bakery WhatsApp number is not configured yet.");

    let referenceCount = 0;
    const priced = data.items.map((item) => {
      const row = products?.find((p) => p.id === item.productId);
      if (!row || !row.is_available)
        throw new Error("One of the items is no longer available. Please remove it and try again.");
      if (item.referencePath) referenceCount++;
      const p: PricingProduct = {
        id: row.id,
        name: row.name,
        base_price: Number(row.base_price),
        egg_option: row.egg_option as PricingProduct["egg_option"],
        eggless_surcharge: Number(row.eggless_surcharge),
        is_available: row.is_available,
        min_quantity: row.min_quantity,
        sizes: row.sizes.map((s) => ({ id: s.id, label: s.label, price: Number(s.price) })),
        flavors: row.flavors.map((f) => ({
          id: f.id,
          name: f.name,
          surcharge: Number(f.surcharge),
          is_available: f.is_available,
        })),
        customizations: row.customizations.map((c) => ({
          id: c.id,
          name: c.name,
          surcharge: Number(c.surcharge),
        })),
      };
      const err = validateSelection(p, item);
      if (err) throw new Error(`${row.name}: ${err}`);
      return { item, row, price: priceFor(p, item) };
    });
    if (referenceCount > 10)
      throw new Error("Please attach no more than 10 reference images per order.");
    const subtotal = Math.round(priced.reduce((n, x) => n + x.price.lineTotal, 0) * 100) / 100;
    const c = data.customer;
    const address =
      c.fulfilment === "delivery" ? [c.address, c.area, "Dubai"].filter(Boolean).join(", ") : null;
    const orderNumber = newOrderNumber();
    const message = buildWhatsAppMessage({
      orderNumber,
      items: priced.map(({ item, row, price }) => ({
        name: row.name,
        size: price.sizeLabel,
        flavor: price.flavorName,
        eggType: item.eggType,
        quantity: item.quantity,
        message: item.message,
        customizations: price.customizationNames,
        designNotes: item.designNotes,
        hasReference: !!item.referencePath,
        lineTotal: price.lineTotal,
      })),
      phone: c.phone,
      email: c.email,
      fulfilment: c.fulfilment,
      address,
      total: subtotal,
    });
    const items = priced.map(({ item, row, price }) => ({
      product_id: row.id,
      product_name: row.name,
      size_label: price.sizeLabel,
      flavor_name: price.flavorName,
      egg_type: item.eggType,
      customizations: price.customizationNames,
      cake_message: item.message,
      design_notes: item.designNotes,
      reference_image_path: item.referencePath,
      quantity: item.quantity,
      base_unit_price: price.base,
      additional_charges: price.extras,
      unit_price: price.unit,
      line_total: price.lineTotal,
    }));
    // The generated Supabase types predate migration 0002; keep this isolated until types are regenerated.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: saved, error } = await (supabaseAdmin as any).rpc("create_order_transaction", {
      p_order_number: orderNumber,
      p_client_request_id: data.clientRequestId,
      p_customer: { email: c.email, phone: c.phone },
      p_order: {
        fulfilment: c.fulfilment,
        delivery_info: c.fulfilment === "delivery" ? { area: c.area, address: c.address } : null,
        notes: c.notes || null,
        subtotal,
        total: subtotal,
        whatsapp_message: message,
      },
      p_items: items,
    });
    if (error || !saved) throw new Error("We couldn't save your order. Please try again.");
    return {
      ok: true,
      orderNumber: saved.order_number ?? orderNumber,
      total: subtotal,
      whatsappUrl: whatsappUrl(waNumber, message),
      message,
      email: c.email,
      fulfilment: c.fulfilment,
      items: priced.map(({ item, row, price }) => ({
        name: row.name,
        quantity: item.quantity,
        lineTotal: price.lineTotal,
        details: [price.sizeLabel, price.flavorName, item.eggType === "eggless" ? "Eggless" : null]
          .filter(Boolean)
          .join(" · "),
      })),
    };
  });
