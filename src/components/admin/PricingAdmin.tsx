import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Panel } from "./shared";

type Table = "product_sizes" | "product_flavors" | "product_customizations" | "products";

/** Quick price editing across all products. Changes never affect past orders. */
export function PricingAdmin() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [bulk, setBulk] = useState({ label: "", price: "" });
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "pricing"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, base_price, unit_label, egg_option, eggless_surcharge, sizes:product_sizes(id,label,price,display_order), flavors:product_flavors(id,name,surcharge,display_order), customizations:product_customizations(id,name,surcharge,display_order)",
        )
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });
  const list = useMemo(
    () => (data ?? []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase())),
    [data, q],
  );
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };

  async function setPrice(table: Table, id: string, column: string, value: string) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return toast.error("Please enter a valid amount.");
    const { error } = await supabase
      .from(table)
      .update({ [column]: n } as never)
      .eq("id", id);
    if (error) return toast.error("Couldn't save the price.");
    toast.success("Price updated");
    refresh();
  }

  async function applyBulk() {
    const n = Number(bulk.price);
    if (!bulk.label || !Number.isFinite(n) || n < 0)
      return toast.error("Enter a size label and a price.");
    const ids = list.flatMap((p) =>
      p.sizes
        .filter((s) => s.label.trim().toLowerCase() === bulk.label.trim().toLowerCase())
        .map((s) => s.id),
    );
    if (ids.length === 0) return toast.error("No matching sizes in the products shown.");
    const { error } = await supabase.from("product_sizes").update({ price: n }).in("id", ids);
    if (error) return toast.error("Couldn't update prices.");
    toast.success(`Updated ${ids.length} prices`);
    refresh();
  }

  if (isLoading) return <Loader2 className="animate-spin" />;
  const cell = (table: Table, id: string, column: string, value: number) => (
    <Input
      type="number"
      min={0}
      step="0.5"
      defaultValue={Number(value)}
      key={`${id}-${value}`}
      className="h-9 w-24"
      aria-label="Price in AED"
      onBlur={(e) =>
        Number(e.target.value) !== Number(value) && setPrice(table, id, column, e.target.value)
      }
    />
  );

  return (
    <div className="space-y-6">
      <Panel
        title="Pricing"
        actions={
          <Input
            placeholder="Filter products"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-60"
          />
        }
      >
        <p className="mb-4 text-sm text-muted-foreground">
          Edit any price and click away to save. All amounts are AED. Past orders keep the price
          they were placed at.
        </p>
        <div className="flex flex-wrap items-end gap-2 border bg-secondary/50 p-3 text-sm">
          <span className="font-semibold">Set every</span>
          <Input
            placeholder="1 kg"
            value={bulk.label}
            onChange={(e) => setBulk({ ...bulk, label: e.target.value })}
            className="h-9 w-24"
            aria-label="Size label"
          />
          <span>size in the products shown to AED</span>
          <Input
            type="number"
            value={bulk.price}
            onChange={(e) => setBulk({ ...bulk, price: e.target.value })}
            className="h-9 w-24"
            aria-label="New price"
          />
          <Button size="sm" onClick={applyBulk}>
            Apply
          </Button>
        </div>
      </Panel>
      {list.map((p) => (
        <Panel key={p.id} title={p.name}>
          <div className="grid gap-6 text-sm md:grid-cols-3">
            <div>
              <p className="eyebrow mb-2">
                {p.sizes.length ? "Size prices" : `Price ${p.unit_label ?? ""}`}
              </p>
              {p.sizes.length === 0 && cell("products", p.id, "base_price", Number(p.base_price))}
              <ul className="space-y-1.5">
                {[...p.sizes]
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2">
                      <span>{s.label}</span>
                      {cell("product_sizes", s.id, "price", Number(s.price))}
                    </li>
                  ))}
              </ul>
            </div>
            <div>
              <p className="eyebrow mb-2">Flavour extras</p>
              {p.flavors.length === 0 && (
                <p className="text-muted-foreground">No flavour choices</p>
              )}
              <ul className="space-y-1.5">
                {p.flavors.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-2">
                    <span>{f.name}</span>
                    {cell("product_flavors", f.id, "surcharge", Number(f.surcharge))}
                  </li>
                ))}
              </ul>
              {p.egg_option === "both" && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
                  <span>Eggless extra</span>
                  {cell("products", p.id, "eggless_surcharge", Number(p.eggless_surcharge))}
                </div>
              )}
            </div>
            <div>
              <p className="eyebrow mb-2">Design extras</p>
              {p.customizations.length === 0 && (
                <p className="text-muted-foreground">No design options</p>
              )}
              <ul className="space-y-1.5">
                {p.customizations.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2">
                    <span>{c.name}</span>
                    {cell("product_customizations", c.id, "surcharge", Number(c.surcharge))}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>
      ))}
    </div>
  );
}
