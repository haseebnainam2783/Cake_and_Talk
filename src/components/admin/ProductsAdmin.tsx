import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { ProductFull } from "@/lib/catalog";
import { formatAED, startingPrice } from "@/lib/pricing";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Confirm, ImageUpload, Panel, slugify } from "./shared";

const FULL =
  "*, category:categories(id,name,slug), sizes:product_sizes(*), flavors:product_flavors(*), customizations:product_customizations(*), images:product_images(*)";

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };
}

export function ProductsAdmin() {
  const refresh = useRefresh();
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(FULL)
        .order("display_order")
        .order("name");
      if (error) throw error;
      return data as unknown as ProductFull[];
    },
  });
  const cats = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () =>
      (await supabase.from("categories").select("*").order("display_order")).data ?? [],
  });
  const list = useMemo(
    () => (data ?? []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase())),
    [data, q],
  );

  async function add() {
    const { data: p, error } = await supabase
      .from("products")
      .insert({
        name: "New product",
        slug: `new-product-${Date.now().toString(36)}`,
        is_active: false,
        category_id: cats.data?.[0]?.id ?? null,
      })
      .select("id")
      .single();
    if (error) return toast.error(error.message);
    refresh();
    setOpenId(p.id);
  }

  if (isLoading) return <Loader2 className="animate-spin" />;
  if (error) return <p className="text-destructive">Couldn't load products.</p>;
  const open = data?.find((p) => p.id === openId);
  if (open)
    return (
      <ProductEditor key={open.id} p={open} cats={cats.data ?? []} onBack={() => setOpenId(null)} />
    );

  return (
    <Panel
      title="Products"
      actions={
        <div className="flex gap-2">
          <Input
            placeholder="Search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-56"
          />
          <Button onClick={add}>
            <Plus /> Add product
          </Button>
        </div>
      }
    >
      <ul className="divide-y">
        {list.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => setOpenId(p.id)}
              className="flex w-full items-center gap-4 py-3 text-left hover:bg-secondary/50"
            >
              <img
                src={p.main_image_url || p.images[0]?.url || "/images/cat-cakes.jpg"}
                alt=""
                className="h-14 w-12 object-cover"
              />
              <span className="flex-1">
                <span className="block font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground">
                  {p.category?.name ?? "No category"} · from{" "}
                  {formatAED(
                    startingPrice({
                      base_price: Number(p.base_price),
                      sizes: p.sizes.map((s) => ({ ...s, price: Number(s.price) })),
                    }),
                  )}
                </span>
              </span>
              <span className="flex flex-wrap justify-end gap-1 text-xs">
                {!p.is_active && <span className="bg-muted px-2 py-0.5">Hidden</span>}
                {!p.is_available && (
                  <span className="bg-destructive/10 px-2 py-0.5 text-destructive">
                    Unavailable
                  </span>
                )}
                {p.is_featured && <span className="bg-secondary px-2 py-0.5">Featured</span>}
                {p.is_best_seller && <span className="bg-secondary px-2 py-0.5">Best seller</span>}
                {p.is_new && <span className="bg-secondary px-2 py-0.5">New</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

type Opt = {
  id?: string | undefined;
  label?: string;
  name?: string;
  price?: number;
  surcharge?: number;
  description?: string | null;
  is_available?: boolean;
};

function ProductEditor({
  p,
  cats,
  onBack,
}: {
  p: ProductFull;
  cats: { id: string; name: string }[];
  onBack: () => void;
}) {
  const refresh = useRefresh();
  const [v, setV] = useState({ ...p });
  const [sizes, setSizes] = useState<Opt[]>(
    p.sizes.map((s) => ({ id: s.id, label: s.label, price: Number(s.price) })),
  );
  const [flavors, setFlavors] = useState<Opt[]>(
    p.flavors.map((f) => ({
      id: f.id,
      name: f.name,
      surcharge: Number(f.surcharge),
      is_available: f.is_available,
    })),
  );
  const [customs, setCustoms] = useState<Opt[]>(
    p.customizations.map((c) => ({
      id: c.id,
      name: c.name,
      surcharge: Number(c.surcharge),
      description: c.description,
    })),
  );
  const [images, setImages] = useState(p.images.map((i) => i.url));
  const [busy, setBusy] = useState(false);

  async function syncChildren<T extends Record<string, unknown>>(
    table: "product_sizes" | "product_flavors" | "product_customizations",
    existing: { id: string }[],
    rows: (T & { id?: string | undefined })[],
  ) {
    const keep = rows.filter((r) => r.id).map((r) => r.id!);
    const remove = existing.map((e) => e.id).filter((id) => !keep.includes(id));
    if (remove.length) {
      const { error } = await supabase.from(table).delete().in("id", remove);
      if (error) throw error;
    }
    for (const [i, r] of rows.entries()) {
      const { id, ...rest } = r;
      const row = { ...rest, display_order: i + 1, product_id: p.id };
      const { error } = id
        ? await supabase
            .from(table)
            .update(row as never)
            .eq("id", id)
        : await supabase.from(table).insert(row as never);
      if (error) throw error;
    }
  }

  async function save() {
    if (!v.name.trim()) return toast.error("Please enter a product name.");
    if (sizes.some((s) => !s.label?.trim())) return toast.error("Every size needs a label.");
    if (flavors.some((s) => !s.name?.trim()) || customs.some((s) => !s.name?.trim()))
      return toast.error("Every option needs a name.");
    setBusy(true);
    try {
      const { error } = await supabase
        .from("products")
        .update({
          name: v.name.trim(),
          slug: slugify(v.slug || v.name),
          description: v.description,
          category_id: v.category_id,
          main_image_url: v.main_image_url,
          base_price: Number(v.base_price),
          unit_label: v.unit_label || null,
          egg_option: v.egg_option,
          eggless_surcharge: Number(v.eggless_surcharge),
          allow_message: v.allow_message,
          allow_reference_image: v.allow_reference_image,
          min_quantity: Math.max(1, Number(v.min_quantity)),
          is_featured: v.is_featured,
          is_best_seller: v.is_best_seller,
          is_new: v.is_new,
          is_available: v.is_available,
          is_active: v.is_active,
          display_order: Number(v.display_order),
        })
        .eq("id", p.id);
      if (error)
        throw new Error(
          error.message.includes("duplicate")
            ? "That web address is already used by another product."
            : error.message,
        );
      await syncChildren(
        "product_sizes",
        p.sizes,
        sizes.map((s) => ({ id: s.id, label: s.label!.trim(), price: Number(s.price) || 0 })),
      );
      await syncChildren(
        "product_flavors",
        p.flavors,
        flavors.map((s) => ({
          id: s.id,
          name: s.name!.trim(),
          surcharge: Number(s.surcharge) || 0,
          is_available: s.is_available ?? true,
        })),
      );
      await syncChildren(
        "product_customizations",
        p.customizations,
        customs.map((s) => ({
          id: s.id,
          name: s.name!.trim(),
          surcharge: Number(s.surcharge) || 0,
          description: s.description || null,
        })),
      );
      await supabase.from("product_images").delete().eq("product_id", p.id);
      if (images.length)
        await supabase
          .from("product_images")
          .insert(
            images.map((url, i) => ({ product_id: p.id, url, display_order: i + 1, alt: v.name })),
          );
      toast.success("Product saved");
      refresh();
    } catch (e) {
      toast.error((e as Error).message || "Couldn't save the product.");
    } finally {
      setBusy(false);
    }
  }

  async function del() {
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return toast.error("Couldn't delete. Try hiding it instead.");
    toast.success("Product deleted");
    refresh();
    onBack();
  }

  const toggle = (
    k:
      | "is_active"
      | "is_available"
      | "is_featured"
      | "is_best_seller"
      | "is_new"
      | "allow_message"
      | "allow_reference_image",
    label: string,
  ) => (
    <label className="flex items-center gap-2 text-sm">
      <Switch checked={v[k]} onCheckedChange={(x) => setV({ ...v, [k]: x })} /> {label}
    </label>
  );

  const optList = (
    title: string,
    rows: Opt[],
    set: (r: Opt[]) => void,
    kind: "size" | "flavor" | "custom",
  ) => (
    <Panel
      title={title}
      actions={
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            set([
              ...rows,
              kind === "size"
                ? { label: "", price: 0 }
                : { name: "", surcharge: 0, is_available: true },
            ])
          }
        >
          <Plus /> Add
        </Button>
      }
    >
      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          None. {kind === "size" ? "The base price below is used." : ""}
        </p>
      )}
      <div className="space-y-2">
        {rows.map((r, i) => {
          const up = (patch: Opt) => set(rows.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Input
                className="min-w-40 flex-1"
                placeholder={kind === "size" ? "e.g. 1.5 kg" : "Name"}
                value={(kind === "size" ? r.label : r.name) ?? ""}
                onChange={(e) =>
                  up(kind === "size" ? { label: e.target.value } : { name: e.target.value })
                }
                aria-label="Name"
              />
              {kind === "custom" && (
                <Input
                  className="min-w-40 flex-1"
                  placeholder="Short description"
                  value={r.description ?? ""}
                  onChange={(e) => up({ description: e.target.value })}
                  aria-label="Description"
                />
              )}
              <span className="text-xs text-muted-foreground">
                {kind === "size" ? "AED" : "+AED"}
              </span>
              <Input
                type="number"
                min={0}
                className="w-24"
                value={(kind === "size" ? r.price : r.surcharge) ?? 0}
                onChange={(e) =>
                  up(
                    kind === "size"
                      ? { price: Number(e.target.value) }
                      : { surcharge: Number(e.target.value) },
                  )
                }
                aria-label="Amount"
              />
              {kind === "flavor" && (
                <label className="flex items-center gap-1 text-xs">
                  <Switch
                    checked={r.is_available ?? true}
                    onCheckedChange={(x) => up({ is_available: x })}
                  />{" "}
                  Available
                </label>
              )}
              <Button
                size="icon"
                variant="ghost"
                aria-label="Remove"
                onClick={() => set(rows.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </div>
          );
        })}
      </div>
    </Panel>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> All products
        </button>
        <div className="flex gap-2">
          <Confirm
            title={`Delete ${p.name}?`}
            description="This removes the product from the shop permanently. Past orders are kept. To hide it temporarily, switch off 'Visible in shop' instead."
            onConfirm={del}
            trigger={
              <Button variant="outline">
                <Trash2 /> Delete
              </Button>
            }
          />
          <Button onClick={save} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />} Save product
          </Button>
        </div>
      </div>

      <Panel title="Details">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Name</label>
            <Input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Web address (/shop/…)</label>
            <Input value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value })} />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Category</label>
            <select
              className="h-10 w-full border bg-background px-3 text-sm"
              value={v.category_id ?? ""}
              onChange={(e) => setV({ ...v, category_id: e.target.value || null })}
            >
              <option value="">No category</option>
              {cats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Display order</label>
            <Input
              type="number"
              value={v.display_order}
              onChange={(e) => setV({ ...v, display_order: Number(e.target.value) })}
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm font-medium">Description</label>
            <Textarea
              rows={3}
              value={v.description ?? ""}
              onChange={(e) => setV({ ...v, description: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-5">
          {toggle("is_active", "Visible in shop")}
          {toggle("is_available", "Available to order")}
          {toggle("is_featured", "Featured")}
          {toggle("is_best_seller", "Best seller")}
          {toggle("is_new", "New")}
          {toggle("allow_message", "Allow message")}
          {toggle("allow_reference_image", "Allow reference image")}
        </div>
      </Panel>

      <Panel
        title="Photos"
        actions={
          <ImageUpload
            folder="products"
            label="Add photo"
            onUploaded={(url) => {
              setImages((x) => [...x, url]);
              if (!v.main_image_url) setV((s) => ({ ...s, main_image_url: url }));
            }}
          />
        }
      >
        <div className="flex flex-wrap gap-3">
          {[v.main_image_url, ...images.filter((u) => u !== v.main_image_url)]
            .filter(Boolean)
            .map((u) => (
              <div key={u!} className="w-28">
                <img src={u!} alt="" className="h-32 w-28 object-cover" />
                <div className="mt-1 flex justify-between text-xs">
                  {u === v.main_image_url ? (
                    <span className="font-semibold">Main</span>
                  ) : (
                    <button className="underline" onClick={() => setV({ ...v, main_image_url: u })}>
                      Make main
                    </button>
                  )}
                  <button
                    className="text-destructive underline"
                    onClick={() => {
                      setImages((x) => x.filter((y) => y !== u));
                      if (u === v.main_image_url)
                        setV({ ...v, main_image_url: images.find((y) => y !== u) ?? null });
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
        </div>
      </Panel>

      <Panel title="Pricing & ordering">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Base price (AED)</label>
            <Input
              type="number"
              min={0}
              value={Number(v.base_price)}
              onChange={(e) => setV({ ...v, base_price: Number(e.target.value) })}
            />
            <p className="mt-1 text-xs text-muted-foreground">Used when there are no sizes.</p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Price unit</label>
            <Input
              placeholder="per piece"
              value={v.unit_label ?? ""}
              onChange={(e) => setV({ ...v, unit_label: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Minimum quantity</label>
            <Input
              type="number"
              min={1}
              value={v.min_quantity}
              onChange={(e) => setV({ ...v, min_quantity: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Egg options</label>
            <select
              className="h-10 w-full border bg-background px-3 text-sm"
              value={v.egg_option}
              onChange={(e) => setV({ ...v, egg_option: e.target.value })}
            >
              <option value="both">Regular or eggless</option>
              <option value="regular_only">Regular only</option>
              <option value="eggless_only">Eggless only</option>
            </select>
          </div>
          {v.egg_option === "both" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium">Eggless extra (AED)</label>
              <Input
                type="number"
                min={0}
                value={Number(v.eggless_surcharge)}
                onChange={(e) => setV({ ...v, eggless_surcharge: Number(e.target.value) })}
              />
            </div>
          )}
        </div>
      </Panel>

      {optList("Sizes & prices", sizes, setSizes, "size")}
      {optList("Flavours", flavors, setFlavors, "flavor")}
      {optList("Design options", customs, setCustoms, "custom")}
    </div>
  );
}
