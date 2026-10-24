import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Menu, ShoppingBag, X, Instagram } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { settingsQuery } from "@/lib/catalog";
import { whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./WhatsAppIcon";

const nav = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function Logo({ className = "" }: { className?: string }) {
  const { data: s } = useQuery(settingsQuery());
  if (s?.logo_url)
    return <img src={s.logo_url} alt={s.bakery_name} className={`h-10 w-auto ${className}`} />;
  return (
    <span className={`font-display text-xl tracking-[0.18em] uppercase ${className}`}>
      Cake <span className="text-accent">&amp;</span> Talk
    </span>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const { data: s } = useQuery(settingsQuery());
  const wa = whatsappUrl(
    s?.whatsapp_number ?? "971527280698",
    "Hello Cake & Talk! I'd like to place an order.",
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <Link to="/" aria-label="Cake & Talk home" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          <a
            href={s?.instagram_url}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground hover:text-foreground"
            aria-label="Instagram"
          >
            <Instagram className="size-4" />
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-secondary"
            aria-label={`Cart, ${count} items`}
          >
            <ShoppingBag className="size-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.65rem] font-bold text-accent-foreground">
                {count}
              </span>
            )}
          </Link>
          <Button asChild variant="whatsapp" className="hidden md:inline-flex">
            <a href={wa} target="_blank" rel="noreferrer">
              <WhatsAppIcon /> Order on WhatsApp
            </a>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <nav aria-label="Mobile" className="border-t bg-background lg:hidden">
          <div className="container-page flex flex-col py-4">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="border-b py-4 font-display text-2xl last:border-0"
              >
                {n.label}
              </Link>
            ))}
            <a
              href={s?.instagram_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 py-4 text-muted-foreground"
            >
              <Instagram className="size-4" /> @{s?.instagram_handle}
            </a>
            <Button asChild variant="whatsapp" size="lg" className="mt-2">
              <a href={wa} target="_blank" rel="noreferrer">
                <WhatsAppIcon /> Order on WhatsApp
              </a>
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
