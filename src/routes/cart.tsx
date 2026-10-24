import { createFileRoute, Link } from "@tanstack/react-router";
import { ImageIcon, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatAED } from "@/lib/pricing";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — Cake & Talk" },
      { name: "description", content: "Review your Cake & Talk order before checkout." },
      { property: "og:title", content: "Your Cart — Cake & Talk" },
      { property: "og:description", content: "Review your order before checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, ready, setQuantity, remove, subtotal } = useCart();

  if (!ready)
    return (
      <div className="container-page py-24 text-center text-muted-foreground">
        Loading your cart…
      </div>
    );

  if (items.length === 0)
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-muted-foreground">Find something sweet to start your order.</p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/shop">Browse the shop</Link>
        </Button>
      </div>
    );

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-4xl md:text-5xl">Your cart</h1>
      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
        <ul className="divide-y border-y">
          {items.map((it) => (
            <li key={it.key} className="flex gap-4 py-6">
              <Link to="/shop/$slug" params={{ slug: it.slug }} className="shrink-0">
                <img
                  src={it.image}
                  alt={it.name}
                  className="h-28 w-24 object-cover md:h-32 md:w-28"
                  loading="lazy"
                />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl">{it.name}</h2>
                  <p className="shrink-0 font-semibold">{formatAED(it.unitPrice * it.quantity)}</p>
                </div>
                <dl className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                  {it.sizeLabel && (
                    <div>
                      <dt className="inline">Size: </dt>
                      <dd className="inline">{it.sizeLabel}</dd>
                    </div>
                  )}
                  {it.flavorName && (
                    <div>
                      <dt className="inline">Flavour: </dt>
                      <dd className="inline">{it.flavorName}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="inline">Type: </dt>
                    <dd className="inline">{it.eggType === "eggless" ? "Eggless" : "Regular"}</dd>
                  </div>
                  {it.customizationNames.length > 0 && (
                    <div>
                      <dt className="inline">Design: </dt>
                      <dd className="inline">{it.customizationNames.join(", ")}</dd>
                    </div>
                  )}
                  {it.message && (
                    <div>
                      <dt className="inline">Message: </dt>
                      <dd className="inline">“{it.message}”</dd>
                    </div>
                  )}
                  {it.referencePath && (
                    <div className="flex items-center gap-1">
                      <ImageIcon className="size-3.5" /> Reference image attached
                    </div>
                  )}
                  <div>{formatAED(it.unitPrice)} each</div>
                </dl>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="inline-flex items-center border">
                    <button
                      aria-label={`Decrease ${it.name}`}
                      className="flex h-10 w-10 items-center justify-center disabled:opacity-30"
                      disabled={it.quantity <= (it.minQuantity || 1)}
                      onClick={() => setQuantity(it.key, it.quantity - 1)}
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="w-8 text-center text-sm font-semibold">{it.quantity}</span>
                    <button
                      aria-label={`Increase ${it.name}`}
                      className="flex h-10 w-10 items-center justify-center"
                      onClick={() => setQuantity(it.key, it.quantity + 1)}
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <button
                    onClick={() => remove(it.key)}
                    className="flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit border bg-card p-6 lg:sticky lg:top-24">
          <h2 className="text-2xl">Summary</h2>
          <div className="mt-6 flex justify-between text-sm">
            <span>Subtotal</span>
            <span className="font-semibold">{formatAED(subtotal)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Final details are confirmed with you on WhatsApp.
          </p>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link to="/checkout">Checkout</Link>
          </Button>
          <Link to="/shop" className="mt-4 block text-center text-sm underline underline-offset-4">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
