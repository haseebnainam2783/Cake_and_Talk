import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Confirm, ImageUpload, Panel, slugify } from "./shared";

type Cat = Tables<"categories">;

export function CategoriesAdmin() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("display_order");
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  async function add() {
    const name = "New category";
    const { error } = await supabase.from("categories").insert({
      name,
      slug: `${slugify(name)}-${Date.now().toString(36)}`,
      display_order: (data?.length ?? 0) + 1,
    });
    if (error) return toast.error(error.message);
    refresh();
  }

  if (isLoading) return <Loader2 className="animate-spin" />;
  return (
    <Panel
      title="Categories"
      actions={
        <Button onClick={add}>
          <Plus /> Add category
        </Button>
      }
    >
      <div className="space-y-3">
        {data?.map((c) => (
          <CatRow key={c.id} c={c} onSaved={refresh} />
        ))}
      </div>
    </Panel>
  );
}

function CatRow({ c, onSaved }: { c: Cat; onSaved: () => void }) {
  const [v, setV] = useState(c);
  const dirty = JSON.stringify(v) !== JSON.stringify(c);
  async function save(patch: Partial<Cat> = {}) {
    const next = { ...v, ...patch };
    const { error } = await supabase
      .from("categories")
      .update({
        name: next.name,
        slug: slugify(next.slug),
        image_url: next.image_url,
        display_order: next.display_order,
        is_active: next.is_active,
        description: next.description,
      })
      .eq("id", c.id);
    if (error)
      return toast.error(
        error.message.includes("duplicate") ? "That web address is already used." : error.message,
      );
    toast.success("Category saved");
    onSaved();
  }
  async function del() {
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Category deleted");
    onSaved();
  }
  return (
    <div className="grid items-center gap-3 border p-3 md:grid-cols-[64px_1fr_1fr_80px_auto_auto]">
      <img src={v.image_url || "/images/cat-cakes.jpg"} alt="" className="h-16 w-16 object-cover" />
      <Input
        value={v.name}
        onChange={(e) => setV({ ...v, name: e.target.value })}
        aria-label="Name"
      />
      <Input
        value={v.slug}
        onChange={(e) => setV({ ...v, slug: e.target.value })}
        aria-label="Web address"
      />
      <Input
        type="number"
        value={v.display_order}
        onChange={(e) => setV({ ...v, display_order: Number(e.target.value) })}
        aria-label="Display order"
      />
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={v.is_active}
          onCheckedChange={(x) => {
            setV({ ...v, is_active: x });
            save({ is_active: x });
          }}
        />{" "}
        Active
      </label>
      <div className="flex items-center gap-2">
        <ImageUpload
          folder="categories"
          label="Image"
          onUploaded={(url) => {
            setV({ ...v, image_url: url });
            save({ image_url: url });
          }}
        />
        <Button size="sm" disabled={!dirty} onClick={() => save()}>
          Save
        </Button>
        <Confirm
          title={`Delete ${c.name}?`}
          description="Products in this category will stay, but become uncategorised."
          onConfirm={del}
          trigger={
            <Button size="icon" variant="ghost" aria-label="Delete">
              <Trash2 />
            </Button>
          }
        />
      </div>
    </div>
  );
}
