# SmartGrocer — Deployment Guide

Backend is Supabase only (Postgres + Auth + Edge Functions). There is no separate
API server; the React client talks to Postgres through PostgREST with RLS enforcing
every access rule, and to one Edge Function for payments.

Production project: **`qnrcvsfkupfjogbdixhs`**

---

## 1. Local development

```bash
npm run install:all          # installs frontend deps
npm run supabase:start       # boots Postgres, Auth, PostgREST, Edge Runtime in Docker
npm run supabase:reset       # applies all migrations + seeds the catalogue
npm run dev                  # Vite on http://localhost:3000
```

`frontend/.env.local` already points at the local stack and takes priority over
`.env`, so `npm run dev` uses local Supabase. Delete it to develop against the
cloud project instead.

Useful local URLs: Studio `http://127.0.0.1:54323`, inbox (confirmation emails)
`http://127.0.0.1:54324`.

---

## 2. One-time production setup

### 2a. Authenticate and link the project

```bash
npx --prefix frontend supabase login
npx --prefix frontend supabase link --project-ref qnrcvsfkupfjogbdixhs
```

`link` prompts for the database password (Dashboard → Settings → Database).

### 2b. Fill in the frontend env

Get the anon key:

```bash
npx --prefix frontend supabase projects api-keys --project-ref qnrcvsfkupfjogbdixhs
```

Put it in `frontend/.env`:

```
VITE_SUPABASE_URL=https://qnrcvsfkupfjogbdixhs.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>
```

Only `VITE_`-prefixed vars reach the browser. Never put the service role key there.

---

## 3. Push the schema

Review first, then apply:

```bash
npx --prefix frontend supabase db diff --linked      # what would change
npm run supabase:push                                 # supabase db push
```

`db push` applies everything in `supabase/migrations/` in filename order. It does
**not** run `supabase/seed.sql`.

### Load the product catalogue into production

`seed.sql` is idempotent (`on conflict do nothing`), so it is safe to run against
the live database and safe to re-run:

```bash
psql "postgresql://postgres.qnrcvsfkupfjogbdixhs:<DB_PASSWORD>@aws-0-<region>.pooler.supabase.com:5432/postgres" \
  -f supabase/seed.sql
```

The exact connection string is in Dashboard → Settings → Database → Connection string.
Without psql installed, paste the file into the SQL Editor instead — but note it is
~4 MB, so psql is the practical route.

---

## 4. Deploy the payment Edge Function

```bash
npx --prefix frontend supabase functions deploy process-payment --project-ref qnrcvsfkupfjogbdixhs
```

Set its secrets (server-side only, never in the frontend bundle):

```bash
npx --prefix frontend supabase secrets set \
  STRIPE_SECRET_KEY=sk_live_xxx \
  ALLOWED_ORIGIN=https://your-domain.com \
  CURRENCY=inr \
  --project-ref qnrcvsfkupfjogbdixhs
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are injected
automatically. **If `STRIPE_SECRET_KEY` is unset the function simulates a
successful payment** — fine for a demo, not for real money.

---

## 5. Configure Auth

Dashboard → Authentication:

- **URL Configuration** → Site URL = your production domain; add redirect URLs for
  `https://your-domain.com/**` (password reset and OAuth need this).
- **Providers → Email**: decide on "Confirm email". With it on, `signup()` returns
  no session and the UI shows a "check your email" state — that path is handled.
- **Providers → Google**: only needed if you use the Google sign-in button.

---

## 6. Build and host the frontend

```bash
cd frontend && npm run build      # emits dist/
```

`dist/` is a static SPA. On any host, set these build-time env vars:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://qnrcvsfkupfjogbdixhs.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | project anon key |
| `VITE_STRIPE_PUBLISHABLE_KEY` | optional |

**Vercel / Netlify**: root directory `frontend`, build `npm run build`, output `dist`.
Both need an SPA rewrite so client-side routes don't 404 on refresh — Vercel:
`{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}` in `vercel.json`;
Netlify: `/* /index.html 200` in `_redirects`. The included `frontend/nginx.conf`
already does this if you deploy the Docker image instead.

---

## 7. Automated deploys

`.github/workflows/ci.yml` lints and builds every push, verifies migrations apply
to a clean database, and on `main` pushes migrations, deploys the Edge Function and
ships the frontend. Required repository secrets:

```
SUPABASE_ACCESS_TOKEN     # supabase login --token, or Dashboard → Account → Access Tokens
SUPABASE_PROJECT_REF      # qnrcvsfkupfjogbdixhs
SUPABASE_DB_PASSWORD
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
VERCEL_TOKEN / VERCEL_ORG_ID / VERCEL_PROJECT_ID    # only for the Vercel step
```

---

## 8. Post-deploy verification

1. Dashboard → Table Editor: 19 tables, each with the shield icon (RLS on).
2. Dashboard → Advisors → Security: should report no "RLS disabled" findings.
3. Sign up in the live app, then check `profiles` — the signup trigger should have
   created a row automatically.
4. Place an order and confirm `orders`, `order_items` and `order_tracking_events`
   all populate and `products.stock` drops.

### Promoting an admin

Every new user is a `customer`. There is no self-service path to `admin` — by
design, the client cannot write its own `role` column. Promote from the SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Roles: `customer` (default), `seller` (manages own products), `admin` (manages
catalogue, offers, promo codes, all orders).

---

## Rollback

Migrations are forward-only. To undo, write a new migration that reverses the
change and push again:

```bash
npx --prefix frontend supabase migration new revert_whatever
# edit the generated file, then
npm run supabase:push
```

Take a backup first (Dashboard → Database → Backups) before anything destructive.
