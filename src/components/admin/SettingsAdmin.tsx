import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ImageUpload, Panel } from "./shared";

type S = Tables<"website_settings">;
const fields: { k: keyof S; label: string; long?: boolean; hint?: string }[] = [
  { k: "bakery_name", label: "Bakery name" },
  {
    k: "whatsapp_number",
    label: "WhatsApp number",
    hint: "Digits with country code, e.g. 971527280698. Orders are sent here.",
  },
  { k: "instagram_handle", label: "Instagram handle", hint: "Without the @" },
  { k: "instagram_url", label: "Instagram link" },
  { k: "contact_phone", label: "Phone shown on site" },
  { k: "contact_email", label: "Contact email" },
  { k: "address", label: "Location" },
  { k: "hero_headline", label: "Homepage headline" },
  { k: "hero_description", label: "Homepage description", long: true },
  { k: "about_content", label: "About page text", long: true },
  { k: "business_info", label: "Business information", long: true },
  { k: "delivery_info", label: "Delivery information", long: true },
];
type SocialLink = { label: string; url: string };
const readSocial = (value: unknown): SocialLink[] =>
  Array.isArray(value)
    ? value.filter(
        (x): x is SocialLink =>
          !!x &&
          typeof x === "object" &&
          typeof (x as SocialLink).label === "string" &&
          typeof (x as SocialLink).url === "string",
      )
    : [];

export function SettingsAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: async () =>
      (await supabase.from("website_settings").select("*").eq("id", 1).single()).data,
  });
  const [v, setV] = useState<S | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (data) setV(data);
  }, [data]);
  if (!v) return <Loader2 className="animate-spin" />;
  const socials = readSocial(v.social_links);

  async function save(patch: Partial<S> = {}) {
    const next = { ...v!, ...patch };
    if (!/^\d{8,15}$/.test(next.whatsapp_number.replace(/\D/g, "")))
      return toast.error("Please enter a valid WhatsApp number.");
    if (readSocial(next.social_links).some((link) => !/^https:\/\//i.test(link.url)))
      return toast.error("Social links must use HTTPS URLs.");
    setBusy(true);
    const { id: _id, updated_at: _u, ...rest } = next;
    const { error } = await supabase
      .from("website_settings")
      .update({ ...rest, whatsapp_number: next.whatsapp_number.replace(/\D/g, "") })
      .eq("id", 1);
    setBusy(false);
    if (error) return toast.error("Couldn't save settings.");
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["settings"] });
    qc.invalidateQueries({ queryKey: ["admin", "settings"] });
  }

  return (
    <Panel
      title="Website settings"
      actions={
        <Button onClick={() => save()} disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Save changes
        </Button>
      }
    >
      <div className="mb-6 flex items-center gap-4">
        {v.logo_url ? (
          <img src={v.logo_url} alt="Logo" className="h-14 w-auto border p-1" />
        ) : (
          <span className="text-sm text-muted-foreground">
            No logo uploaded — the name is shown instead.
          </span>
        )}
        <ImageUpload
          folder="logo"
          label="Upload logo"
          onUploaded={(url) => {
            setV({ ...v, logo_url: url });
            save({ logo_url: url });
          }}
        />
        {v.logo_url && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setV({ ...v, logo_url: null });
              save({ logo_url: null });
            }}
          >
            Remove
          </Button>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {fields.map((f) => (
          <div key={f.k} className={f.long ? "md:col-span-2" : ""}>
            <label htmlFor={f.k} className="mb-1.5 block text-sm font-medium">
              {f.label}
            </label>
            {f.long ? (
              <Textarea
                id={f.k}
                rows={4}
                value={(v[f.k] as string) ?? ""}
                onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
              />
            ) : (
              <Input
                id={f.k}
                value={(v[f.k] as string) ?? ""}
                onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
              />
            )}
            {f.hint && <p className="mt-1 text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        ))}
      </div>
      <div className="mt-8 border-t pt-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold">Social links</h3>
            <p className="text-xs text-muted-foreground">Only HTTPS links are shown publicly.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setV({ ...v, social_links: [...socials, { label: "", url: "" }] })}
          >
            Add link
          </Button>
        </div>
        <div className="mt-4 space-y-3">
          {socials.map((link, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
              <Input
                aria-label="Social link label"
                placeholder="Instagram"
                value={link.label}
                onChange={(e) => {
                  const next = [...socials];
                  next[i] = { ...link, label: e.target.value };
                  setV({ ...v, social_links: next });
                }}
              />
              <Input
                aria-label="Social link URL"
                placeholder="https://..."
                type="url"
                value={link.url}
                onChange={(e) => {
                  const next = [...socials];
                  next[i] = { ...link, url: e.target.value };
                  setV({ ...v, social_links: next });
                }}
              />
              <Button
                type="button"
                variant="ghost"
                onClick={() => setV({ ...v, social_links: socials.filter((_, n) => n !== i) })}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
