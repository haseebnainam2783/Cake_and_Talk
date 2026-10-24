import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import type { CreateOrderResult } from "@/lib/orders.functions";
import { formatAED } from "@/lib/pricing";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export const Route = createFileRoute("/order-confirmed")({
  validateSearch: z.object({ opened: z.number().optional() }),
  head: () => ({
    meta: [
      { title: "Order Received — Cake & Talk" },
      { name: "description", content: "Your Cake & Talk order has been received." },
      { property: "og:title", content: "Order Received — Cake & Talk" },
      { property: "og:description", content: "Thank you for your order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Confirmed,
});

function Confirmed() {
  const { opened } = Route.useSearch();
  const [order, setOrder] = useState<CreateOrderResult | null | undefined>(undefined);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ct-last-order");
      setOrder(raw ? JSON.parse(raw) : null);
    } catch {
      setOrder(null);
    }
  }, []);

  if (order === undefined)
    return <div className="container-page py-24 text-center text-muted-foreground">Loading…</div>;
  if (!order)
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl">No recent order found</h1>
        <Button asChild className="mt-6">
          <Link to="/shop">Browse the shop</Link>
        </Button>
      </div>
    );

  return (
    <div className="container-page max-w-2xl py-14 md:py-20">
      <CheckCircle2 className="size-10 text-success" aria-hidden />
      <h1 className="mt-4 text-4xl md:text-5xl">Your order has been received</h1>
      <p className="mt-3 text-muted-foreground">
        {opened
          ? "WhatsApp should have opened in a new tab with your order ready to send. If it didn't, use the button below."
          : "Tap the button below to send your order to us on WhatsApp — every detail is already filled in."}
      </p>

      <Button asChild size="lg" variant="whatsapp" className="mt-8 w-full sm:w-auto">
        <a href={order.whatsappUrl} target="_blank" rel="noreferrer">
          <WhatsAppIcon /> Continue to WhatsApp
        </a>
      </Button>

      <dl className="mt-10 grid grid-cols-2 gap-6 border-y py-6 text-sm">
        <div>
          <dt className="eyebrow">Order ID</dt>
          <dd className="mt-1 font-display text-2xl">{order.orderNumber}</dd>
        </div>
        <div>
          <dt className="eyebrow">Total</dt>
          <dd className="mt-1 font-display text-2xl">{formatAED(order.total)}</dd>
        </div>
        <div>
          <dt className="eyebrow">Email</dt>
          <dd className="mt-1 break-all">{order.email}</dd>
        </div>
        <div>
          <dt className="eyebrow">Fulfilment</dt>
          <dd className="mt-1">{order.fulfilment === "delivery" ? "Dubai Delivery" : "Pickup"}</dd>
        </div>
      </dl>

      <h2 className="mt-8 text-2xl">Summary</h2>
      <ul className="mt-4 space-y-3 text-sm">
        {order.items.map((it, i) => (
          <li key={i} className="flex justify-between gap-4">
            <span>
              <span className="font-semibold">
                {it.quantity} × {it.name}
              </span>
              {it.details && (
                <span className="block text-xs text-muted-foreground">{it.details}</span>
              )}
            </span>
            <span>{formatAED(it.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <Link to="/shop" className="mt-10 inline-block text-sm underline underline-offset-4">
        Continue shopping
      </Link>
    </div>
  );
}
