import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { productQuery, productImage, toPricing } from "@/lib/catalog";
import {
  allowedEggTypes,
  formatAED,
  priceFor,
  validateSelection,
  type EggType,
} from "@/lib/pricing";
import { useCart } from "@/lib/cart";
import { uploadReference, checkImage, MAX_REFERENCE_MB } from "@/lib/uploads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badges } from "@/components/site/ProductCard";

export const Route = createFileRoute("/shop/$slug")({
  loader: async ({ context, params }) => {
    const p = await context.queryClient.ensureQueryData(productQuery(params.slug));
    if (!p) throw notFound();
    return {
      name: p.name,
      description: p.description,
      category: p.category?.name,
      image: productImage(p),
      price: Number(p.sizes[0]?.price ?? p.base_price),
      available: p.is_available,
      slug: p.slug,
    };
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} — Cake & Talk Dubai` : "Product — Cake & Talk";
    const desc = loaderData?.description ?? "Made to order in Dubai.";
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env["PUBLIC_SITE_URL"] || "http://localhost:3000";
    const image = loaderData?.image
      ? new URL(loaderData.image, origin).href
      : new URL("/images/hero.jpg", origin).href;
    const url = loaderData ? new URL(`/shop/${loaderData.slug}`, origin).href : origin;
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "product" },
        { property: "og:image", content: image },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: loaderData
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                name: loaderData.name,
                description: desc,
                image: [image],
                offers: {
                  "@type": "Offer",
                  priceCurrency: "AED",
                  price: loaderData.price.toFixed(2),
                  availability: loaderData.available
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
                  url,
                },
              }),
            },
          ]
        : [],
    };
  },
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl">We couldn't find that item</h1>
      <Link to="/shop" className="mt-6 inline-block underline">
        Back to the shop
      </Link>
    </div>
  ),
  component: ProductPage,
});

function OptionButton({
  selected,
  disabled,
  onClick,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={`min-h-11 border px-4 py-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${selected ? "border-foreground bg-foreground text-background" : "hover:border-foreground"}`}
    >
      {children}
    </button>
  );
}

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: p } = useSuspenseQuery(productQuery(slug));
  const cart = useCart();
  const navigate = useNavigate();
  const pricing = useMemo(() => (p ? toPricing(p) : null), [p]);

  const eggTypes = p ? allowedEggTypes(p.egg_option as never) : [];
  const [sizeId, setSizeId] = useState<string | null>(p?.sizes[0]?.id ?? null);
  const [flavorId, setFlavorId] = useState<string | null>(
    p?.flavors.find((f) => f.is_available)?.id ?? null,
  );
  const [eggType, setEggType] = useState<EggType>(eggTypes[0] ?? "regular");
  const [customs, setCustoms] = useState<string[]>(() => {
    const free = p?.customizations.find((c) => Number(c.surcharge) === 0);
    return free ? [free.id] : [];
  });
  const [quantity, setQuantity] = useState(p?.min_quantity ?? 1);
  const [message, setMessage] = useState("");
  const [designNotes, setDesignNotes] = useState("");
  const [refPath, setRefPath] = useState<string | null>(null);
  const [refPreview, setRefPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeImg, setActiveImg] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!p || !pricing) return null;

  const selection = { sizeId, flavorId, eggType, customizationIds: customs, quantity };
  const price = priceFor(pricing, selection);
  const gallery = [
    productImage(p),
    ...p.images.map((i) => i.url).filter((u) => u !== p.main_image_url),
  ];

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    const err = checkImage(file, MAX_REFERENCE_MB);
    if (err) return setUploadError(err);
    setRefPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      setRefPath(await uploadReference(file));
    } catch (e) {
      setUploadError((e as Error).message);
      setRefPreview(null);
      setRefPath(null);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function add(goToCart: boolean) {
    const err = validateSelection(pricing!, selection);
    if (err) return toast.error(err);
    if (uploading) return toast.error("Please wait for your image to finish uploading.");
    cart.add({
      productId: p!.id,
      slug: p!.slug,
      name: p!.name,
      image: productImage(p!),
      sizeId,
      sizeLabel: price.sizeLabel,
      flavorId,
      flavorName: price.flavorName,
      eggType,
      customizationIds: customs,
      customizationNames: price.customizationNames,
      message: message.trim(),
      designNotes: designNotes.trim(),
      referencePath: refPath,
      quantity,
      minQuantity: p!.min_quantity,
      unitPrice: price.unit,
    });
    toast.success(`${p!.name} added to your cart`, {
      action: { label: "View cart", onClick: () => navigate({ to: "/cart" }) },
    });
    if (goToCart) navigate({ to: "/cart" });
  }

  const isCake = p.sizes.length > 0;

  return (
    <div className="container-page py-8 md:py-14">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-muted-foreground">
        <Link to="/shop" className="hover:text-foreground">
          Shop
        </Link>
        {p.category && (
          <>
            {" / "}
            <Link
              to="/shop"
              search={{ category: p.category.slug }}
              className="hover:text-foreground"
            >
              {p.category.name}
            </Link>
          </>
        )}
      </nav>
      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <div>
          <div className="relative overflow-hidden bg-secondary">
            <img
              src={gallery[activeImg]}
              alt={p.name}
              width={912}
              height={1104}
              className="aspect-[4/5] w-full object-cover"
            />
            <div className="absolute left-3 top-3">
              <Badges p={p} />
            </div>
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-2">
              {gallery.map((g, i) => (
                <button
                  key={g + i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  aria-label={`Show image ${i + 1}`}
                  className={`h-20 w-16 overflow-hidden border-2 ${i === activeImg ? "border-foreground" : "border-transparent"}`}
                >
                  <img src={g} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="md:sticky md:top-24 md:self-start">
          <h1 className="text-4xl md:text-5xl">{p.name}</h1>
          <p className="mt-3 text-2xl font-semibold" aria-live="polite">
            {formatAED(price.unit)}
            {p.unit_label && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">{p.unit_label}</span>
            )}
          </p>
          {p.description && <p className="mt-4 text-muted-foreground">{p.description}</p>}

          {!p.is_available && (
            <p
              role="status"
              className="mt-6 border border-destructive/40 bg-destructive/5 p-4 text-sm font-semibold text-destructive"
            >
              Currently unavailable — message us on WhatsApp and we'll let you know when it's back.
            </p>
          )}

          <div className="mt-8 space-y-7">
            {p.sizes.length > 0 && (
              <fieldset>
                <legend className="eyebrow mb-3">Size</legend>
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  {p.sizes.map((s) => (
                    <OptionButton
                      key={s.id}
                      selected={sizeId === s.id}
                      onClick={() => setSizeId(s.id)}
                    >
                      {s.label}{" "}
                      <span className="ml-1 opacity-70">{formatAED(Number(s.price))}</span>
                    </OptionButton>
                  ))}
                </div>
              </fieldset>
            )}

            {p.flavors.length > 0 && (
              <fieldset>
                <legend className="eyebrow mb-3">Flavour</legend>
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  {p.flavors.map((f) => (
                    <OptionButton
                      key={f.id}
                      selected={flavorId === f.id}
                      disabled={!f.is_available}
                      onClick={() => setFlavorId(f.id)}
                    >
                      {f.name}
                      {Number(f.surcharge) > 0 && (
                        <span className="ml-1 opacity-70">+{formatAED(Number(f.surcharge))}</span>
                      )}
                      {!f.is_available && <span className="ml-1">(unavailable)</span>}
                    </OptionButton>
                  ))}
                </div>
              </fieldset>
            )}

            <fieldset>
              <legend className="eyebrow mb-3">Type</legend>
              {eggTypes.length === 1 ? (
                <p className="text-sm">
                  {eggTypes[0] === "eggless" ? "Eggless only" : "Regular (contains egg)"}
                </p>
              ) : (
                <div role="radiogroup" className="flex flex-wrap gap-2">
                  <OptionButton
                    selected={eggType === "regular"}
                    onClick={() => setEggType("regular")}
                  >
                    Regular
                  </OptionButton>
                  <OptionButton
                    selected={eggType === "eggless"}
                    onClick={() => setEggType("eggless")}
                  >
                    Eggless{" "}
                    {Number(p.eggless_surcharge) > 0 && (
                      <span className="ml-1 opacity-70">
                        +{formatAED(Number(p.eggless_surcharge))}
                      </span>
                    )}
                  </OptionButton>
                </div>
              )}
            </fieldset>

            {p.customizations.length > 0 && (
              <fieldset>
                <legend className="eyebrow mb-3">Design</legend>
                <div className="space-y-2">
                  {p.customizations.map((c) => {
                    const on = customs.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer items-start gap-3 border p-3 transition-colors ${on ? "border-foreground" : "hover:border-foreground/50"}`}
                      >
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() =>
                            setCustoms((xs) => (on ? xs.filter((x) => x !== c.id) : [...xs, c.id]))
                          }
                          className="mt-1 size-4 accent-[var(--primary)]"
                        />
                        <span className="flex-1">
                          <span className="block text-sm font-semibold">{c.name}</span>
                          {c.description && (
                            <span className="block text-xs text-muted-foreground">
                              {c.description}
                            </span>
                          )}
                        </span>
                        <span className="text-sm">
                          {Number(c.surcharge) > 0
                            ? `+${formatAED(Number(c.surcharge))}`
                            : "Included"}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {p.allow_message && (
              <div>
                <label htmlFor="msg" className="eyebrow mb-3 block">
                  {isCake ? "Cake message" : "Message"}{" "}
                  <span className="normal-case tracking-normal">(optional)</span>
                </label>
                <Input
                  id="msg"
                  maxLength={120}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Happy Birthday Sara"
                  className="h-11"
                />
              </div>
            )}

            {p.allow_reference_image && (
              <div>
                <p className="eyebrow mb-3">
                  Inspiration <span className="normal-case tracking-normal">(optional)</span>
                </p>
                <Textarea
                  maxLength={500}
                  value={designNotes}
                  onChange={(e) => setDesignNotes(e.target.value)}
                  placeholder="Colours, theme, anything you'd like us to know"
                  aria-label="Design notes"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  id="ref"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
                {refPreview ? (
                  <div className="mt-3 flex items-center gap-4 border p-3">
                    <img src={refPreview} alt="Your reference" className="h-20 w-20 object-cover" />
                    <div className="flex-1 text-sm">
                      {uploading ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="size-4 animate-spin" /> Uploading…
                        </span>
                      ) : (
                        <span>Reference image added</span>
                      )}
                      <div className="mt-2 flex gap-3">
                        <label
                          htmlFor="ref"
                          className="cursor-pointer text-xs font-semibold underline"
                        >
                          Replace
                        </label>
                        <button
                          type="button"
                          className="text-xs font-semibold underline"
                          onClick={() => {
                            setRefPath(null);
                            setRefPreview(null);
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="ref"
                    className="mt-3 flex min-h-14 cursor-pointer items-center justify-center gap-2 border border-dashed text-sm hover:border-foreground"
                  >
                    <ImagePlus className="size-4" /> Upload a reference image
                  </label>
                )}
                {uploadError && (
                  <p role="alert" className="mt-2 text-sm text-destructive">
                    {uploadError}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  JPG, PNG or WEBP, up to {MAX_REFERENCE_MB} MB.
                </p>
              </div>
            )}

            <div>
              <p className="eyebrow mb-3">
                Quantity{" "}
                {p.min_quantity > 1 && (
                  <span className="normal-case tracking-normal">(minimum {p.min_quantity})</span>
                )}
              </p>
              <div className="inline-flex items-center border">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  className="flex h-11 w-11 items-center justify-center disabled:opacity-30"
                  disabled={quantity <= p.min_quantity}
                  onClick={() => setQuantity((q) => Math.max(p.min_quantity, q - 1))}
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-10 text-center font-semibold" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  className="flex h-11 w-11 items-center justify-center"
                  onClick={() => setQuantity((q) => Math.min(500, q + 1))}
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 -mx-5 mt-8 border-t bg-background/95 px-5 py-4 backdrop-blur md:static md:mx-0 md:border-0 md:p-0">
            <div className="mb-3 flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">Total</span>
              <span className="text-xl font-semibold">{formatAED(price.lineTotal)}</span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                size="lg"
                className="flex-1"
                disabled={!p.is_available || uploading}
                onClick={() => add(false)}
              >
                {p.is_available ? "Add to cart" : "Currently unavailable"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="flex-1"
                disabled={!p.is_available || uploading}
                onClick={() => add(true)}
              >
                Add & checkout
              </Button>
            </div>
            {refPreview && !uploading && !refPath && (
              <p className="mt-2 flex items-center gap-1 text-xs text-destructive">
                <X className="size-3" /> Image not uploaded
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
