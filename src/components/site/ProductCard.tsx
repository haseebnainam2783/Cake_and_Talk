import { Link } from "@tanstack/react-router";
import type { ProductFull } from "@/lib/catalog";
import { productImage } from "@/lib/catalog";
import { formatAED, startingPrice } from "@/lib/pricing";

export function Badges({ p }: { p: ProductFull }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {p.is_best_seller && (
        <span className="bg-primary px-2 py-1 text-[0.62rem] font-bold uppercase tracking-widest text-primary-foreground">
          Best seller
        </span>
      )}
      {p.is_new && (
        <span className="bg-accent px-2 py-1 text-[0.62rem] font-bold uppercase tracking-widest text-accent-foreground">
          New
        </span>
      )}
      {p.is_featured && !p.is_best_seller && !p.is_new && (
        <span className="bg-background px-2 py-1 text-[0.62rem] font-bold uppercase tracking-widest">
          Featured
        </span>
      )}
      {(p.egg_option === "both" || p.egg_option === "eggless_only") && (
        <span className="bg-background/90 px-2 py-1 text-[0.62rem] font-bold uppercase tracking-widest">
          {p.egg_option === "eggless_only" ? "Eggless" : "Eggless option"}
        </span>
      )}
    </div>
  );
}

export function ProductCard({ p }: { p: ProductFull }) {
  const from = startingPrice({
    base_price: Number(p.base_price),
    sizes: p.sizes.map((s) => ({ ...s, price: Number(s.price) })),
  });
  return (
    <Link to="/shop/$slug" params={{ slug: p.slug }} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-secondary">
        <img
          src={productImage(p)}
          alt={p.name}
          loading="lazy"
          width={912}
          height={1104}
          className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] ${p.is_available ? "" : "opacity-60 grayscale"}`}
        />
        <div className="absolute left-3 top-3">
          <Badges p={p} />
        </div>
        {!p.is_available && (
          <span className="absolute inset-x-0 bottom-0 bg-foreground/80 py-2 text-center text-xs font-semibold uppercase tracking-widest text-background">
            Currently unavailable
          </span>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg leading-tight">{p.name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{p.category?.name}</p>
        </div>
        <p className="shrink-0 text-sm font-semibold">
          {p.sizes.length > 1 && <span className="font-normal text-muted-foreground">from </span>}
          {formatAED(from)}
          {p.unit_label && (
            <span className="block text-right text-xs font-normal text-muted-foreground">
              {p.unit_label}
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}
