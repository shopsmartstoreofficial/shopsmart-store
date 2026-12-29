# ShopSmart Store (TLjFx · Thatho · Lesotho)
## Deploy
1. Create a Postgres database (Neon or Supabase) and copy its connection string (Supabase: use the session pooler).
2. GitHub: open the empty shopsmart-store repo > "uploading an existing file" > drag in everything INSIDE the unzipped folder > Commit.
3. Netlify: Add new project > Import from GitHub > shopsmart-store.
4. Add every variable in .env.example under Environment variables, then deploy.
5. Flutterwave webhook: https://YOUR-SITE.netlify.app/api/webhooks/flutterwave (set the same secret hash).
6. TeemDrop: Stores > Add Store > WooCommerce. Site URL = your Netlify URL, Client Key = WC_KEY, Client Secret = WC_SECRET. Authorize with ADMIN_PASSWORD.
7. Open /admin (user "admin") and enter each product's cost. Products stay hidden until you do.
