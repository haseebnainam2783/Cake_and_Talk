# Cake & Talk

Production-ready TanStack Start bakery ordering site for Cake & Talk, Dubai. Customers browse the catalogue, customise items, submit an order without creating an account, and continue to WhatsApp. Orders and customers are stored in Supabase before WhatsApp opens.

## Stack

- React 19, TanStack Start/Router/Query, Vite and Nitro
- Tailwind CSS v4 and Radix/shadcn UI
- Supabase Postgres, Auth and Storage
- Cloudflare Workers/Pages deployment target

## Local development

1. Copy `.env.example` to `.env`.
2. Fill in `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only.
3. Install with the repository workaround: `npm install --legacy-peer-deps` (or `bun install`).
4. Run `npm run dev` and open the printed local URL.
5. Validate with `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`.

## Supabase setup

In a new Supabase project, run these files in the SQL Editor in order:

1. `drizzle/migrations/0000_migration.sql`
2. `drizzle/migrations/0001_migration.sql`
3. `drizzle/migrations/0002_hardening.sql`

The third migration creates the `media` (public, 10 MB) and `references` (private, 8 MB) buckets, removes the unsafe first-account-becomes-admin trigger, adds atomic order creation and keeps customer totals consistent after cancellation.

Create the owner safely:

1. Create the owner user in Supabase Dashboard → Authentication → Users → Add user. Use the real owner email and a temporary password.
2. Copy the user UUID.
3. Run `insert into public.user_roles (user_id, role) values ('PASTE_UUID_HERE', 'admin');` once in the SQL Editor.
4. Turn off public sign-ups in Authentication → Providers → Email after the owner account is created.
5. Set the Site URL and redirect URL to `https://YOUR_DOMAIN/admin` and `https://YOUR_DOMAIN/admin/reset-password`.

The website never exposes the service-role key to the browser. The admin page is sign-in only; password recovery is available through the “Forgot password?” link.

## Owner guide

- **Change a price:** Sign in at `/admin`, open Pricing, edit the value, and save. The new price is used immediately for new orders; past orders retain their snapshots.
- **Add a cake:** Open Products → New product, choose a category, add the description, sizes, flavours, design options and a real product photo, then save.
- **Add a size:** Open Pricing and use the bulk size action when available, then set the price for each product. Never rely on the seeded placeholder prices.
- **Hide an item:** Edit the product and switch off Active or Available. Existing carts are rechecked at checkout.
- **Handle an order:** Open Orders, review the customer details and reference image, change the status, and use the WhatsApp link for follow-up.
- **Export data:** Customers and Orders have CSV export controls in their respective admin sections.
- **Change WhatsApp:** Settings → WhatsApp number. Use digits with country code, for example `971527280698`.
- **Reset a password:** Use Forgot password on `/admin`, open the email link, and choose a new password.

## Deployment to Cloudflare

1. Push this repository to GitHub.
2. In Cloudflare Dashboard, choose Workers & Pages → Create application → Pages → Connect to Git.
3. Select the repository and use the build command `npm run build`; use the generated Nitro output as configured by the repository.
4. In the Cloudflare build/deployment environment, add the public build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
5. Add runtime variables `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as dashboard variables, and add `SUPABASE_SERVICE_ROLE_KEY` under **Secrets** only. Never add the service key with a `VITE_` prefix.
6. Keep `wrangler.jsonc` in the repository. Its `keep_vars: true` setting tells Wrangler not to delete dashboard-managed variables when a deployment config is applied. It intentionally contains no `vars` values and no secrets.
7. If using a Pages Git build, keep the two `VITE_*` values in the Cloudflare build-environment settings because Vite embeds them during `npm run build`; `keep_vars` protects runtime Wrangler variables but cannot retroactively change an already-built browser bundle.
8. Deploy, then set the production Supabase Site URL and admin redirect URLs to the deployed domain.
9. Add the custom domain in Cloudflare Pages → Custom domains. After code changes, push to the connected branch to redeploy.

## Launch checklist

- Confirm every seeded AED price with the bakery; the seeded values are placeholders.
- Replace stock catalogue and hero images with real bakery photos.
- Upload the real logo and verify the WhatsApp number and Instagram link.
- Confirm delivery wording, Dubai coverage and pickup instructions.
- Create the owner role explicitly and disable public sign-ups.
- Test a real order end-to-end on mobile, including WhatsApp and `/admin`.
- Configure the production domain, Supabase URLs, email templates and backups.

## Important limitations to verify before launch

The repository can be typechecked, tested and built locally without access to the owner's Supabase project or Cloudflare account. A real order, private-storage RLS test, password reset email, deployed Worker runtime, Lighthouse run and WhatsApp delivery must be verified after those accounts and credentials are provided.
