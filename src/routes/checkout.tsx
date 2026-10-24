import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatAED } from "@/lib/pricing";
import { checkoutSchema } from "@/lib/validation";
import { createOrder } from "@/lib/orders.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Cake & Talk" },
      { name: "description", content: "Send your Cake & Talk order on WhatsApp." },
      { property: "og:title", content: "Checkout — Cake & Talk" },
      { property: "og:description", content: "Complete your order on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Checkout,
});

type Errors = Partial<Record<"email" | "phone" | "area" | "address" | "form", string>>;

function Checkout() {
  const { items, ready, subtotal, clear } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    phone: "",
    fulfilment: "delivery" as "delivery" | "pickup",
    area: "",
    address: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  if (!ready)
    return <div className="container-page py-24 text-center text-muted-foreground">Loading…</div>;
  if (items.length === 0)
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-4xl">Your cart is empty</h1>
        <Button asChild size="lg" className="mt-8">
          <Link to="/shop">Browse the shop</Link>
        </Button>
      </div>
    );

  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Errors = {};
      for (const i of parsed.error.issues) errs[String(i.path[0]) as keyof Errors] ??= i.message;
      setErrors(errs);
      document.getElementById(Object.keys(errs)[0] ?? "")?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    // Open a tab synchronously so pop-up blockers allow it; we point it at WhatsApp once the order is saved.
    const waWindow = window.open("", "_blank");
    try {
      const result = await createOrder({
        data: {
          customer: parsed.data,
          clientRequestId: crypto.randomUUID(),
          website: "",
          items: items.map((it) => ({
            productId: it.productId,
            sizeId: it.sizeId,
            flavorId: it.flavorId,
            eggType: it.eggType,
            customizationIds: it.customizationIds,
            quantity: it.quantity,
            message: it.message,
            designNotes: it.designNotes,
            referencePath: it.referencePath,
          })),
        },
      });
      sessionStorage.setItem("ct-last-order", JSON.stringify(result));
      let opened = false;
      if (waWindow && !waWindow.closed) {
        try {
          waWindow.location.href = result.whatsappUrl;
          opened = true;
        } catch {
          opened = false;
        }
      }
      clear();
      navigate({ to: "/order-confirmed", search: { opened: opened ? 1 : 0 } });
    } catch (err) {
      waWindow?.close();
      setErrors({
        form: (err as Error).message || "We couldn't create your order. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const field = (id: "email" | "phone" | "area" | "address") =>
    errors[id] ? { "aria-invalid": true, "aria-describedby": `${id}-err` } : {};

  return (
    <div className="container-page py-10 md:py-14">
      <h1 className="text-4xl md:text-5xl">Checkout</h1>
      <p className="mt-2 text-muted-foreground">
        No account needed. We'll confirm everything with you on WhatsApp.
      </p>

      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <fieldset className="space-y-4">
            <legend className="eyebrow mb-2">Your details</legend>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={form.email}
                onChange={set("email")}
                className="h-12"
                {...field("email")}
              />
              {errors.email && (
                <p id="email-err" role="alert" className="mt-1 text-sm text-destructive">
                  {errors.email}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium">
                Phone (WhatsApp)
              </label>
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="+971 50 123 4567"
                value={form.phone}
                onChange={set("phone")}
                className="h-12"
                {...field("phone")}
              />
              {errors.phone && (
                <p id="phone-err" role="alert" className="mt-1 text-sm text-destructive">
                  {errors.phone}
                </p>
              )}
            </div>
          </fieldset>

          <fieldset>
            <legend className="eyebrow mb-3">Fulfilment</legend>
            <div className="grid grid-cols-2 gap-3" role="radiogroup">
              {(["delivery", "pickup"] as const).map((f) => (
                <label
                  key={f}
                  className={`flex min-h-14 cursor-pointer items-center justify-center border text-sm font-semibold ${form.fulfilment === f ? "border-foreground bg-foreground text-background" : "hover:border-foreground"}`}
                >
                  <input
                    type="radio"
                    name="fulfilment"
                    value={f}
                    checked={form.fulfilment === f}
                    onChange={() => setForm((x) => ({ ...x, fulfilment: f }))}
                    className="sr-only"
                  />
                  {f === "delivery" ? "Dubai Delivery" : "Pickup"}
                </label>
              ))}
            </div>
            {form.fulfilment === "delivery" ? (
              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="area" className="mb-1.5 block text-sm font-medium">
                    Area
                  </label>
                  <Input
                    id="area"
                    placeholder="e.g. Dubai Marina"
                    value={form.area}
                    onChange={set("area")}
                    className="h-12"
                    autoComplete="address-level2"
                    {...field("area")}
                  />
                  {errors.area && (
                    <p id="area-err" role="alert" className="mt-1 text-sm text-destructive">
                      {errors.area}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="address" className="mb-1.5 block text-sm font-medium">
                    Building / street / villa
                  </label>
                  <Input
                    id="address"
                    placeholder="Building name, flat number, street"
                    value={form.address}
                    onChange={set("address")}
                    className="h-12"
                    autoComplete="street-address"
                    {...field("address")}
                  />
                  {errors.address && (
                    <p id="address-err" role="alert" className="mt-1 text-sm text-destructive">
                      {errors.address}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                We'll share pickup details when we confirm your order.
              </p>
            )}
          </fieldset>

          <div>
            <label htmlFor="notes" className="mb-1.5 block text-sm font-medium">
              Anything else? <span className="text-muted-foreground">(optional)</span>
            </label>
            <Textarea id="notes" maxLength={500} value={form.notes} onChange={set("notes")} />
          </div>
        </div>

        <aside className="h-fit border bg-card p-6 lg:sticky lg:top-24">
          <h2 className="text-2xl">Review order</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {items.map((it) => (
              <li key={it.key} className="flex justify-between gap-3">
                <span>
                  <span className="font-semibold">
                    {it.quantity} × {it.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {[it.sizeLabel, it.flavorName, it.eggType === "eggless" ? "Eggless" : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="shrink-0">{formatAED(it.unitPrice * it.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-between border-t pt-4 text-base font-semibold">
            <span>Total</span>
            <span>{formatAED(subtotal)}</span>
          </div>
          {errors.form && (
            <p
              role="alert"
              className="mt-4 border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {errors.form}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            variant="whatsapp"
            className="mt-6 w-full"
            disabled={busy}
          >
            {busy ? <Loader2 className="animate-spin" /> : <WhatsAppIcon />}{" "}
            {busy ? "Saving your order…" : "Order on WhatsApp"}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Your order is saved first, then WhatsApp opens with every detail filled in.
          </p>
        </aside>
      </form>
    </div>
  );
}
