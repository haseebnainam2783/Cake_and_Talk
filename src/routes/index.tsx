import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Instagram } from "lucide-react";
import { Button } from "@/components/ui/button";
import { categoriesQuery, productsQuery, settingsQuery } from "@/lib/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { whatsappUrl } from "@/lib/whatsapp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cake & Talk — Custom Cakes & Desserts in Dubai" },
      {
        name: "description",
        content:
          "Cakes, cupcakes, cakesicles, cake pops, brownies and jar cakes, made to order in Dubai. Customise yours and order on WhatsApp.",
      },
      { property: "og:title", content: "Cake & Talk — Custom Cakes & Desserts in Dubai" },
      {
        property: "og:description",
        content:
          "Custom cakes and desserts, made to order in Dubai. Delivery across Dubai or pickup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery()),
      context.queryClient.ensureQueryData(categoriesQuery()),
      context.queryClient.ensureQueryData(productsQuery()),
    ]);
  },
  component: Home,
});

const reasons = [
  { t: "Made to order", d: "Every order is baked for you once it's confirmed." },
  { t: "Yours to design", d: "Pick a size, flavour and finish, or send us a reference picture." },
  { t: "Eggless options", d: "Many of our cakes and desserts can be made eggless." },
  { t: "Dubai delivery or pickup", d: "We deliver across Dubai, or you can collect." },
];

function Home() {
  const { data: s } = useSuspenseQuery(settingsQuery());
  const { data: cats } = useSuspenseQuery(categoriesQuery());
  const { data: products } = useSuspenseQuery(productsQuery());
  const featured = products
    .filter((p) => p.is_featured || p.is_best_seller || p.is_new)
    .slice(0, 8);
  const wa = whatsappUrl(s.whatsapp_number, "Hello Cake & Talk! I'd like to place an order.");

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-8 py-10 md:grid-cols-12 md:py-16">
          <div className="md:col-span-5">
            <p className="eyebrow">Bakery · Dubai</p>
            <h1 className="mt-4 text-4xl leading-[1.05] md:text-6xl">{s.hero_headline}</h1>
            <p className="mt-5 max-w-md text-base text-muted-foreground md:text-lg">
              {s.hero_description}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/shop" search={{ category: "cakes" }}>
                  Shop cakes
                </Link>
              </Button>
              <Button asChild size="lg" variant="whatsapp">
                <a href={wa} target="_blank" rel="noreferrer">
                  <WhatsAppIcon /> Order on WhatsApp
                </a>
              </Button>
            </div>
          </div>
          <div className="md:col-span-7">
            <img
              src="/images/hero.jpg"
              alt="Two-tier cream cake with gold leaf and fresh berries"
              width={1600}
              height={1104}
              className="aspect-[4/3] w-full object-cover md:aspect-[16/11]"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The menu</p>
            <h2 className="mt-2 text-3xl md:text-4xl">Shop by category</h2>
          </div>
          <Link
            to="/shop"
            className="hidden items-center gap-2 text-sm font-semibold hover:text-accent sm:flex"
          >
            View all <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 md:gap-5">
          {cats.map((c, i) => (
            <Link
              key={c.id}
              to="/shop"
              search={{ category: c.slug }}
              className={`group relative block overflow-hidden bg-secondary ${i === 0 ? "col-span-2 row-span-2 sm:col-span-1 lg:col-span-2" : ""}`}
            >
              <img
                src={c.image_url || "/images/cat-cakes.jpg"}
                alt={c.name}
                loading="lazy"
                width={912}
                height={1104}
                className="aspect-[4/5] h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent" />
              <span className="absolute bottom-4 left-4 font-display text-xl text-background md:text-2xl">
                {c.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="container-page py-16">
          <p className="eyebrow">Favourites</p>
          <h2 className="mt-2 text-3xl md:text-4xl">Loved by our customers</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {featured.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      {/* Why */}
      <section className="border-y bg-secondary/60">
        <div className="container-page grid gap-10 py-16 md:grid-cols-4">
          {reasons.map((r, i) => (
            <div key={r.t}>
              <span className="font-display text-sm text-accent">0{i + 1}</span>
              <h3 className="mt-2 text-xl">{r.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{r.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Custom */}
      <section className="container-page grid items-center gap-10 py-20 md:grid-cols-2">
        <img
          src="/images/cat-cakesicles.jpg"
          alt="Chocolate-dipped cakesicles with gold flakes"
          loading="lazy"
          width={912}
          height={1104}
          className="aspect-[4/5] w-full object-cover md:order-2"
        />
        <div>
          <p className="eyebrow">Custom orders</p>
          <h2 className="mt-3 text-4xl md:text-5xl">Have something special in mind?</h2>
          <p className="mt-5 max-w-md text-muted-foreground">
            Choose your size, flavour and design, add a message, and upload a picture for
            inspiration. We'll confirm every detail with you on WhatsApp.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/shop" search={{ category: "cakes" }}>
              Create your order
            </Link>
          </Button>
        </div>
      </section>

      {/* Instagram */}
      <section className="container-page py-16 text-center">
        <p className="eyebrow">Follow along</p>
        <h2 className="mt-2 text-3xl md:text-4xl">@{s.instagram_handle}</h2>
        <div className="mt-8 grid grid-cols-3 gap-2 md:grid-cols-6">
          {[
            "cat-cakes",
            "cat-cupcakes",
            "cat-cakepops",
            "cat-donuts",
            "cat-brownies",
            "cat-jarcakes",
          ].map((img) => (
            <a
              key={img}
              href={s.instagram_url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden"
              aria-label="Open Instagram"
            >
              <img
                src={`/images/${img}.jpg`}
                alt=""
                loading="lazy"
                width={912}
                height={1104}
                className="aspect-square w-full object-cover transition-opacity hover:opacity-80"
              />
            </a>
          ))}
        </div>
        <Button asChild variant="outline" className="mt-8">
          <a href={s.instagram_url} target="_blank" rel="noreferrer">
            <Instagram /> Follow on Instagram
          </a>
        </Button>
      </section>

      {/* Final CTA */}
      <section className="container-page">
        <div className="bg-primary px-6 py-16 text-center text-primary-foreground md:py-24">
          <h2 className="mx-auto max-w-2xl text-4xl md:text-5xl">
            Ready to make it a little sweeter?
          </h2>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary">
              <Link to="/shop">Shop now</Link>
            </Button>
            <Button asChild size="lg" variant="whatsapp">
              <a href={wa} target="_blank" rel="noreferrer">
                <WhatsAppIcon /> Order on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
