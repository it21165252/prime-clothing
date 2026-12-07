# Prime Clothing

Customer storefront for **primeclothing.lk**, the biker-focused clothing line from the Prime Racing family.
Built with Vite, React 19, TypeScript, Tailwind CSS v4 and Framer Motion. Started from the Prime Racing web app as a template, stripped down to the customer side only.

## Run locally

```bash
npm install
npm run dev -- --port 5174
```

## Routes

| Path | Page |
| --- | --- |
| `/` | Home: hero, category tiles, new arrivals, "Built for the ride" banner, best sellers, newsletter |
| `/collections/:handle` | Collection with filter and sort (`all`, `new-in`, `best-sellers`, `tees`, `hoodies`, `jackets`, `pants`, `riding-gear`, `accessories`) |
| `/search?q=` | Search results (same grid and filters) |
| `/products/:slug` | Product page: gallery, colour, size, size guide, add to bag, accordions, related products |
| `/cart` | Bag page (the bag drawer opens from the header) |
| `/checkout` | Checkout (cash on delivery or bank transfer) |
| `/order-confirmation/:id` | Order confirmation |
| `/account/login` | Sign in / join |
| `/account` | Profile with order history and details |
| `/pages/:slug` | Info pages (`delivery`, `returns`, `size-guide`, `contact`, `about`, `terms`, `privacy`) |

## Data and backend (Supabase)

The store runs on the **dedicated Supabase project `wlhqutqfpblnbacowfdf`** (ap-southeast-1).
Every Prime Clothing object is still prefixed `pc_`. The public project URL and anon key are built into the app, so Vercel env vars are not required; `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` can still override them.

| Object | Purpose |
| --- | --- |
| `pc_categories` | Product types (tees, hoodies, jackets, ...) |
| `pc_products` | Catalogue (price, colours, copy, flags, `is_active`) |
| `pc_product_images` | Images per product (R2 URLs for uploads), each with a `role`: one `thumbnail` (cards, search, bag, order snapshot) and up to 4 `gallery` images per colour (product page: one large, the rest below; clicking one rotates it to the front). A gallery image's `colour` ties it to one of the product's colours, so picking that colour on the product page shows its images; `colour` null = shared by all colours. Without a thumbnail the first gallery image is used |
| `pc_product_variants` | Sizes, each available or not (`is_available`). Stock is not tracked; the old `stock` and `sku` columns are no longer used |
| `pc_profiles` | Customer name and phone (created lazily by `pc_ensure_profile()`, no auth triggers) |
| `pc_orders`, `pc_order_items` | Orders, created only through `pc_place_order()` (server-side prices and totals, size availability check, cash on delivery or bank transfer) |
| `pc_homepage_sections`, `pc_homepage_section_items` | Admin-curated New Arrivals and Best Sellers rails. An empty rail falls back to newest / most ordered products |
| `pc_admins` | Prime Clothing admins; `pc_is_admin()` is used by RLS and the upload function |
| `pc_newsletter_subscribers` | Coming Soon and footer signups |
| `pc_get_order()` | Order confirmation lookup (owner, admin, or guest order by its random id) |
| `pc_list_profiles()`, `pc_set_admin()` | Admin-only user list and grant/revoke admin |
| Edge Function `pc-r2-upload` | Presigned uploads to the Cloudflare R2 bucket `primeclothing` (https://primeclothing.adastra.lk), admins only |
| Edge Function `pc-admin-create-user` | Admins create customer or admin accounts from User Management (uses the built-in service role key) |

- SQL lives in `supabase/migrations/`. See [Database migrations](#database-migrations) below for how to apply it.
- `src/services/index.ts` is the switch point. The built-in public URL and anon key select `src/services/supabase.ts`.
  Clear both env vars and the defaults only if you need the localStorage demo (`src/services/mock.ts`).
- `src/data/products.ts` is the demo catalogue and the source of the seed (`20261205000300_pc_seed_products.sql`).
- `/admin` (Prime Clothing admins only): dashboard, product CRUD with per-size availability, image upload and reorder via R2,
  orders and status, user management (create users, grant or revoke admin), and homepage rail curation.
- To make someone an admin after they have signed up once, run in the SQL editor:
  `insert into public.pc_admins (user_id) select id from auth.users where lower(email) = 'person@example.com';`
  The first owner account should use `gihansudeeparandimal@gmail.com`.
- R2 upload secrets for the Edge Function: `PC_R2_ACCESS_KEY_ID`, `PC_R2_SECRET_ACCESS_KEY` (an R2 API token with
  Object Read and Write on `primeclothing`). Optional: `PC_R2_ACCOUNT_ID`, `PC_R2_BUCKET`, `PC_R2_PUBLIC_BASE`.
  Set these in the Supabase dashboard under Edge Functions > Secrets, not in the frontend or in git.
  Bucket CORS is in `supabase/r2-cors.json`.
- The cart persists in localStorage with colour and size variants.

## Database migrations

**The live database must have every migration in `supabase/migrations/` applied.** The app code expects them.
A migration that is missing breaks or disables features (for example, without `pc_image_roles` admins cannot save
product thumbnails). Apply new migrations **before** or together with the deploy that needs them.

Apply each file once, in filename order. Every file is safe to re-run (`if not exists`, `create or replace`).
Apply only the new files; do **not** run `supabase db push`, which pushes the whole migration history.

| Migration | What it adds | Live status |
| --- | --- | --- |
| `20261205000100_pc_schema.sql` | Tables, RLS, grants | Applied |
| `20261205000200_pc_functions.sql` | Profile, order and lookup RPCs | Applied |
| `20261205000300_pc_seed_products.sql` | Demo catalogue (upserts by slug) | Applied |
| `20261205000400_pc_tighten_grants.sql` | Drops privileges the storefront does not need | Applied |
| `20261205000500_pc_admin_users.sql` | Admin user list and grant/revoke admin | Applied |
| `20261205000600_pc_homepage_sections.sql` | Curated homepage rails | Applied |
| `20261205000700_pc_size_availability.sql` | Per-size `is_available`, order function without stock | Applied |
| `20261207000800_pc_image_roles.sql` | Image `role` (thumbnail / gallery), max 4 gallery images, thumbnail in orders | Applied |
| `20261207000900_pc_image_colours.sql` | Image `colour`: gallery images per colour (max 4 each), null = shared by all colours | Applied |
| `20261207001000_pc_claim_orders.sql` | `pc_claim_orders`: links guest orders placed on this device to a new account with the same email | **Pending** |

When you apply one, change its status here in the same commit.

**How to apply** (any one of these):

1. **SQL editor (simplest):** Supabase dashboard > project `wlhqutqfpblnbacowfdf` > SQL Editor > paste the file > Run.
2. **psql:** copy the connection string from the dashboard (Connect > Session pooler), then in your own terminal
   `psql "<connection string>" -f supabase/migrations/<file>.sql`. Keep the connection string (it holds the DB password) out of git.
3. **Claude Code:** sign in the Supabase MCP server (`/mcp`) with the account that owns the project and ask Claude to apply the pending files.

Never paste a Supabase access token into chat, an issue or a commit.

**Check it worked:** the storefront loads with no `400` errors in the browser console, and for `pc_image_roles`:
`select column_name from information_schema.columns where table_name = 'pc_product_images' and column_name = 'role';` returns one row.

## Coming Soon page

`primeclothing.lk` and `www.primeclothing.lk` show only a Coming Soon page (every route, no header or footer).
Everything else (localhost, 127.0.0.1, LAN IPs, `*.vercel.app`) shows the full store. The logic lives in `src/lib/comingSoon.ts` and is applied in `src/main.tsx`; the page is `src/pages/ComingSoonPage.tsx`.

- **Preview locally:** open http://localhost:5174/coming-soon or add `?coming-soon=1` to any URL (works on Vercel previews too).
- **Force on or off:** set `VITE_COMING_SOON=true` (show it everywhere) or `VITE_COMING_SOON=false` (never show it, e.g. on launch day). Leave it empty to use the domain rule.
- Notify-me signups are saved to `pc_newsletter_subscribers` (or the browser only in demo mode).
