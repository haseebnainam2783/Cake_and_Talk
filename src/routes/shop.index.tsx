import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { z } from "zod";
import { useMemo } from "react";
import { categoriesQuery, productsQuery } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { Input } from "@/components/ui/input";

const searchSchema = z.object({
  category: z.string().optional(),
  q: z.string().optional(),
  eggless: z.boolean().optional(),
});

export const Route = createFileRoute("/shop/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Shop Cakes & Desserts — Cake & Talk Dubai" },
      {
        name: "description",
        content:
          "Browse cakes, cupcakes, cakesicles, cake pops, donuts, brownies and jar cakes. Customise and order on WhatsApp.",
      },
      { property: "og:title", content: "Shop — Cake & Talk Dubai" },
      { property: "og:description", content: "Cakes and desserts made to order in Dubai." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery()),
      context.queryClient.ensureQueryData(productsQuery()),
    ]);
  },
  component: Shop,
});

function Shop() {
  const { category, q = "", eggless } = Route.useSearch();
  const navigate = useNavigate({ from: "/shop/" });
  const { data: cats } = useSuspenseQuery(categoriesQuery());
  const { data: products } = useSuspenseQuery(productsQuery());
  const activeCat = cats.find((c) => c.slug === category);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCat && p.category_id !== activeCat.id) return false;
      if (eggless && p.egg_option === "regular_only") return false;
      if (
        term &&
        !`${p.name} ${p.description ?? ""} ${p.flavors.map((f) => f.name).join(" ")}`
          .toLowerCase()
          .includes(term)
      )
        return false;
      return true;
    });
  }, [products, activeCat, q, eggless]);

  const chip = "whitespace-nowrap border px-4 py-2 text-sm transition-colors";
  return (
    <div className="container-page py-10 md:py-14">
      <p className="eyebrow">Shop</p>
      <h1 className="mt-2 text-4xl md:text-5xl">{activeCat?.name ?? "Everything we bake"}</h1>

      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0"
          role="group"
          aria-label="Filter by category"
        >
          <Link
            to="/shop"
            search={{ q: q || undefined, eggless }}
            className={`${chip} ${!activeCat ? "border-foreground bg-foreground text-background" : "hover:border-foreground"}`}
            aria-pressed={!activeCat}
          >
            All
          </Link>
          {cats.map((c) => (
            <Link
              key={c.id}
              to="/shop"
              search={{ category: c.slug, q: q || undefined, eggless }}
              className={`${chip} ${activeCat?.id === c.id ? "border-foreground bg-foreground text-background" : "hover:border-foreground"}`}
              aria-pressed={activeCat?.id === c.id}
            >
              {c.name}
            </Link>
          ))}
          <button
            type="button"
            onClick={() =>
              navigate({ search: (s) => ({ ...s, eggless: eggless ? undefined : true }) })
            }
            className={`${chip} ${eggless ? "border-accent bg-accent text-accent-foreground" : "hover:border-foreground"}`}
            aria-pressed={!!eggless}
          >
            Eggless
          </button>
        </div>
        <label className="relative block md:w-72">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) =>
              navigate({ search: (s) => ({ ...s, q: e.target.value || undefined }), replace: true })
            }
            placeholder="Search flavours, cakes…"
            className="h-11 pl-9"
          />
        </label>
      </div>

      {list.length === 0 ? (
        <div className="mt-16 border border-dashed p-12 text-center">
          <h2 className="text-2xl">Nothing matches that search</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try another flavour, or message us — we may still be able to make it.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-block text-sm font-semibold underline underline-offset-4"
          >
            Clear filters
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
