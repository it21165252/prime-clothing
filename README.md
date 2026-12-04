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
| `/checkout` | Checkout (cash on delivery, bank transfer, card placeholder) |
| `/order-confirmation/:id` | Order confirmation |
| `/account/login` | Sign in / join |
| `/account` | Profile with order history and details |
| `/pages/:slug` | Info pages (`delivery`, `returns`, `size-guide`, `contact`, `about`, `terms`, `privacy`) |

## Data and backend

The app runs in one of two modes, chosen in `src/services/index.ts`:

- **Demo (default):** `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` empty. Catalogue comes from `src/data/products.ts`; auth, orders and newsletter use a localStorage mock (`src/services/mock.ts`). `/admin` is open and admin edits to products live only in memory for the session.
- **Supabase:** both env vars set. Catalogue, size availability, auth, orders, newsletter and image uploads all use Supabase (`src/services/supabase.ts`, `src/services/catalog.ts`). `/admin` requires a signed-in user whose `user_profiles.role` is `admin`.

### Supabase setup

Use a **dedicated** Prime Clothing project (never the Prime Racing one).

1. In the Supabase SQL editor run `supabase/migrations/001_prime_clothing.sql`, then `supabase/migrations/002_seed_products.sql`.
2. In Authentication settings, turn off "Confirm email" if you want sign-up to log customers in straight away (otherwise they must confirm by email first).
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. Sign up on the site, then promote yourself in the SQL editor:
   `update public.user_profiles set role = 'admin' where email = 'you@example.com';`
5. Open `/admin`. Product images you upload go to the public `product-images` storage bucket.

Notes: stock is a per-size in/out switch (`product_sizes.in_stock`), there are no quantities. Orders are created through the `create_order` RPC, which takes prices from the catalogue and rejects out-of-stock sizes. Admin-added customers get a random password and can use "forgot password" later.

- The cart persists in localStorage with colour and size variants.

## Coming Soon page

`primeclothing.lk` and `www.primeclothing.lk` show only a Coming Soon page (every route, no header or footer).
Everything else (localhost, 127.0.0.1, LAN IPs, `*.vercel.app`) shows the full store. The logic lives in `src/lib/comingSoon.ts` and is applied in `src/main.tsx`; the page is `src/pages/ComingSoonPage.tsx`.

- **Preview locally:** open http://localhost:5174/coming-soon or add `?coming-soon=1` to any URL (works on Vercel previews too).
- **Force on or off:** set `VITE_COMING_SOON=true` (show it everywhere) or `VITE_COMING_SOON=false` (never show it, e.g. on launch day). Leave it empty to use the domain rule.
- Notify-me signups are stored in the browser only (demo newsletter service) until a backend exists.
