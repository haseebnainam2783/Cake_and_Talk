import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/catalog";
import { whatsappUrl } from "@/lib/whatsapp";
import { Logo } from "./SiteHeader";

export function SiteFooter() {
  const { data: s } = useQuery(settingsQuery());
  const socialLinks = Array.isArray(s?.social_links)
    ? s.social_links.filter(
        (x): x is { label: string; url: string } =>
          !!x &&
          typeof x === "object" &&
          typeof (x as { label?: unknown }).label === "string" &&
          typeof (x as { url?: unknown }).url === "string" &&
          /^https:\/\//i.test((x as { url: string }).url),
      )
    : [];
  return (
    <footer className="mt-24 border-t bg-secondary/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">{s?.delivery_info}</p>
        </div>
        <div>
          <p className="eyebrow mb-4">Explore</p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/shop" className="hover:text-accent">
                Shop
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-accent">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-accent">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4">Say hello</p>
          <ul className="space-y-2 text-sm">
            {s && (
              <li>
                <a
                  href={whatsappUrl(s.whatsapp_number)}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-accent"
                >
                  WhatsApp {s.contact_phone}
                </a>
              </li>
            )}
            {s?.contact_email && (
              <li>
                <a href={`mailto:${s.contact_email}`} className="hover:text-accent">
                  {s.contact_email}
                </a>
              </li>
            )}
            {s?.instagram_url && (
              <li>
                <a
                  href={s.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-accent"
                >
                  @{s.instagram_handle}
                </a>
              </li>
            )}
            {socialLinks.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noreferrer" className="hover:text-accent">
                  {link.label}
                </a>
              </li>
            ))}
            <li className="text-muted-foreground">{s?.address}</li>
          </ul>
        </div>
      </div>
      <div className="container-page border-t py-6 text-xs text-muted-foreground">
        © {new Date().getFullYear()} {s?.bakery_name ?? "Cake & Talk"} · Dubai, UAE
      </div>
    </footer>
  );
}
