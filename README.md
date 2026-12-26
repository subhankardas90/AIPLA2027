# AIPLA 2027 Auction

React + Vite + Supabase auction application. The bundled player import data in
`src/players.seed.json` was generated from the supplied
`AIPLA_2027_Player_Register_252_Updated_Base_Prices(1).xlsx` workbook.

## Player register import

- The supplied workbook's **Player Register** sheet contains 249 player rows.
- The workbook's **Data Notes** sheet says 252 total (184 retained + 68 bought), so there is a 3-player discrepancy. The current import follows the actual 249 rows in Player Register; the three names present in the older seed but absent from this workbook are not re-imported.
- `AIPLA Base Price (₹ Cr)` maps to `base_price_cr` and is used as the AIPLA opening bid.
- `Retention Salary (₹ Cr)` maps separately to `retention_salary_cr`; it is never used as the opening bid.
- `IPL 2027 Sold Price (₹ Cr)` maps to `source_sold_price_cr` for reference only.
- `AIPLA Team` and `AIPLA Sold Price (₹ Cr)` are blank in the supplied workbook, so AIPLA sale results are populated by the auction application.
- Nationality is imported into the `nationality` column.
- Re-importing updates player-register attributes but preserves existing auction status, bids, AIPLA sold team and AIPLA sold price. Pending players absent from the new workbook are marked inactive instead of being deleted, preserving auction history.

## Requirements

- Node.js 20+
- A Supabase project

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Run `supabase/schema.sql` in the Supabase SQL Editor. This includes a backward-compatible `nationality` column migration.
5. Create the admin and franchise owner accounts in Supabase Authentication (disable public signups), then add each account UUID to the matching table:

   ```sql
   insert into public.admin_users(user_id) values ('ADMIN-USER-UUID');
   insert into public.franchise_users(user_id) values ('FRANCHISE-OWNER-UUID');
   ```

   Add the UUIDs from **Authentication → Users**. An account not listed in either table cannot access the application data.
6. Ensure `players`, `bids`, `auction_state`, and `teams` are enabled in `supabase_realtime`.
7. Run `npm run dev`.
8. Sign in as admin and click **Import 249 players**.

## Roles and access

- Admin accounts see Auction, Sold / Unsold, and Franchises, and can control/reset/import the auction.
- Franchise owner accounts see Sold / Unsold and Franchises. They have read-only access.
- Supabase Auth handles sign-in. PostgreSQL row level security restricts data reads to authenticated users and all writes to admins.
- Keep public signups disabled in Supabase. Create each owner account yourself, then assign its UUID to `franchise_users`.

## Free-tier deployment

This is a static Vite app, so Cloudflare Pages can host the frontend; Supabase provides Auth and the database. Both offer free plans, subject to their current limits and inactivity policies. Create the Supabase project and apply the SQL above first, then deploy this project through Cloudflare Pages with:

- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the project URL and public anon/publishable key only)

After deployment, add the Cloudflare Pages site URL to **Supabase → Authentication → URL Configuration → Site URL** and to the allowed redirect URLs. Since password sign-in is used, configure the Supabase Auth email/password provider and create user accounts in the dashboard. The deployment itself needs access to your Cloudflare and Supabase accounts; do not put the Supabase service role key in this frontend.

Cloudflare Pages setup and current limits: [Pages documentation](https://developers.cloudflare.com/pages/) and [Pages limits](https://developers.cloudflare.com/pages/platform/limits/). Supabase plans: [Supabase pricing](https://supabase.com/pricing).

## Existing auction behaviour

- Authenticated live dashboard; allow-listed admin can control auction and franchise owners have read-only result views.
- Player selection prioritises base-price bands and rotates roles.
- Opening bid equals `base_price_cr`.
- Bid increments: below ₹1 Cr +₹5 L; ₹1 Cr to below ₹2 Cr +₹10 L; ₹2 Cr to below ₹5 Cr +₹20 L; ₹5 Cr+ +₹25 L.
- Admin records bids and marks players sold/unsold; franchise purse and results update.
- Supabase Realtime refreshes connected viewers.

## Security

Keep the Supabase `service_role` key private. Never put it in frontend code or in a `VITE_` environment variable.
