import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Instagram, Mail, MapPin } from "lucide-react";
import { settingsQuery } from "@/lib/catalog";
import { whatsappUrl } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Cake & Talk Dubai" },
      {
        name: "description",
        content:
          "Message Cake & Talk on WhatsApp or Instagram to order cakes and desserts in Dubai.",
      },
      { property: "og:title", content: "Contact Cake & Talk" },
      { property: "og:description", content: "Order on WhatsApp or say hello on Instagram." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery()),
  component: Contact,
});

function Contact() {
  const { data: s } = useSuspenseQuery(settingsQuery());
  return (
    <div className="container-page max-w-3xl py-12 md:py-20">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-3 text-4xl md:text-5xl">Let's talk cake.</h1>
      <p className="mt-4 text-muted-foreground">
        The quickest way to reach us is WhatsApp. Send us your idea, a picture, or just say hello.
      </p>
      <Button asChild size="lg" variant="whatsapp" className="mt-8">
        <a
          href={whatsappUrl(s.whatsapp_number, "Hello Cake & Talk!")}
          target="_blank"
          rel="noreferrer"
        >
          <WhatsAppIcon /> Message us on WhatsApp
        </a>
      </Button>
      <ul className="mt-12 divide-y border-y">
        <li className="flex items-center gap-4 py-5">
          <WhatsAppIcon className="size-5" />
          <span>{s.contact_phone}</span>
        </li>
        <li className="flex items-center gap-4 py-5">
          <Instagram className="size-5" />
          <a className="hover:text-accent" href={s.instagram_url} target="_blank" rel="noreferrer">
            @{s.instagram_handle}
          </a>
        </li>
        {s.contact_email && (
          <li className="flex items-center gap-4 py-5">
            <Mail className="size-5" />
            <a className="hover:text-accent" href={`mailto:${s.contact_email}`}>
              {s.contact_email}
            </a>
          </li>
        )}
        <li className="flex items-center gap-4 py-5">
          <MapPin className="size-5" />
          <span>{s.address}</span>
        </li>
      </ul>
      <p className="mt-8 text-sm text-muted-foreground">{s.delivery_info}</p>
    </div>
  );
}
