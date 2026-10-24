export interface WhatsAppOrderItem {
  name: string;
  size?: string | null;
  flavor?: string | null;
  eggType?: string | null;
  quantity: number;
  message?: string | null;
  customizations: string[];
  designNotes?: string | null;
  hasReference?: boolean;
  lineTotal: number;
}

export interface WhatsAppOrder {
  orderNumber: string;
  items: WhatsAppOrderItem[];
  phone: string;
  email: string;
  fulfilment: "delivery" | "pickup";
  address?: string | null;
  total: number;
}

const aed = (n: number) => `AED ${Number(n).toFixed(2).replace(/\.00$/, "")}`;

export function buildWhatsAppMessage(o: WhatsAppOrder): string {
  const lines: string[] = [];
  lines.push("Hello Cake & Talk! I'd like to place an order.", "");
  lines.push(`Order ID: ${o.orderNumber}`, "", "ITEMS", "");
  o.items.forEach((it, i) => {
    lines.push(`${i + 1}. ${it.name}`);
    if (it.size) lines.push(`Size: ${it.size}`);
    if (it.flavor) lines.push(`Flavor: ${it.flavor}`);
    if (it.eggType) lines.push(`Type: ${it.eggType === "eggless" ? "Eggless" : "Regular"}`);
    lines.push(`Quantity: ${it.quantity}`);
    if (it.message) lines.push(`Cake Message: ${it.message}`);
    if (it.customizations.length) lines.push(`Customization: ${it.customizations.join(", ")}`);
    if (it.designNotes) lines.push(`Design notes: ${it.designNotes}`);
    if (it.hasReference) lines.push("Reference image: uploaded");
    lines.push(`Item total: ${aed(it.lineTotal)}`, "");
  });
  lines.push("CUSTOMER", "", `Phone: ${o.phone}`, `Email: ${o.email}`, "");
  lines.push("FULFILMENT", "", o.fulfilment === "delivery" ? "Dubai Delivery" : "Pickup");
  if (o.fulfilment === "delivery" && o.address) lines.push(`Address: ${o.address}`);
  lines.push("", "ORDER TOTAL", "", aed(o.total), "", "Thank you!");
  return lines.join("\n");
}

export function whatsappUrl(number: string, text?: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
