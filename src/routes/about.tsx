import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/catalog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Cake & Talk Dubai" },
      {
        name: "description",
        content: "Cake & Talk is a Dubai bakery making custom cakes and desserts to order.",
      },
      { property: "og:title", content: "About Cake & Talk" },
      {
        property: "og:description",
        content: "A Dubai bakery making custom cakes and desserts to order.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
  component: About,
});

function About() {
  const { data: s } = useSuspenseQuery(settingsQuery());
  return (
    <div className="container-page grid gap-12 py-12 md:grid-cols-2 md:py-20">
      <img
        src="/images/cat-cakes.jpg"
        alt="Chocolate ganache cake"
        width={912}
        height={1104}
        className="aspect-[4/5] w-full object-cover"
      />
      <div className="md:pt-12">
        <p className="eyebrow">About us</p>
        <h1 className="mt-3 text-4xl md:text-5xl">Baked for your moments.</h1>
        <div className="mt-6 space-y-4 whitespace-pre-line text-muted-foreground">
          {s.about_content}
        </div>
        {s.business_info && <p className="mt-6 text-sm">{s.business_info}</p>}
        <h2 className="mt-10 text-2xl">Delivery & pickup</h2>
        <p className="mt-3 text-muted-foreground">{s.delivery_info}</p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/shop">Start your order</Link>
        </Button>
      </div>
    </div>
  );
}
