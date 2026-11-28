# TurboPrint website

Catalogue website for TurboPrint jerseys and merchandise, with an admin page for the owner.
Built with **Next.js 16** + **Supabase** (database, photo storage and admin login).

- **Public site:** Home (hero, categories, featured products), Catalogue (category filter + search), Product page (photo gallery, sizes, "Order via WhatsApp"), Guide (size charts + collar types), Contact (WhatsApp + Facebook)
- **Admin (`/admin`):** add/edit/delete products and photos, show/hide and feature products, manage categories, edit WhatsApp number, Facebook link and home page text
- Anything saved in the admin appears on the website straight away.

---

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com), sign in and click **New project**. Choose the **Singapore** region (closest to Malaysia).
2. Open **SQL Editor > New query**, paste everything in `supabase/schema.sql` and click **Run**.
   This creates the tables, security rules, the `product-images` storage bucket and two starter categories.
3. Create the owner's login: **Authentication > Users > Add user > Create new user**
   (email + password, tick *Auto Confirm User*).
4. Make that user an admin. Back in the SQL Editor, run (with the owner's email):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```
5. Recommended: **Authentication > Sign In / Providers**, turn off **Allow new users to sign up**,
   so nobody else can create an account. (Even if they did, they can't edit anything unless they're in `admins`.)

## 2. Run it on your laptop

```bash
npm install
cp .env.example .env.local     # on Windows: copy .env.example .env.local
```

Fill in `.env.local` with the values from Supabase (**Project Settings > API**, or the **Connect** button):

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...   # or the "anon" key
```

Then:

```bash
npm run dev
```

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin  → log in, then go to **Settings** and add the WhatsApp number and Facebook link first. (Order buttons stay hidden until the WhatsApp number is set.)

## 3. Put it online (Vercel, free)

1. Push the project to GitHub.
2. On [vercel.com](https://vercel.com): **Add New > Project**, import the repo.
3. Under **Environment Variables**, add the same two values from `.env.local`.
4. Click **Deploy**. Add the brand's domain later under **Settings > Domains**.

---

## Notes

- **WhatsApp:** enter the number any normal way (`012-345 6789` or `+60 12-345 6789`). Product pages pre-fill the message with the product name.
- **Photos** are resized to max 1600px and converted to WebP in the browser before upload, so they load fast and stay well inside Supabase's free 1 GB storage. The first photo is the cover; use the arrows to reorder.
- **Hidden products** ("Show" off) stay in the admin but disappear from the website.
- **Deleting a category** doesn't delete its products; they become "No category".
- **Home page highlights** (the short facts under the headline) are edited in **Settings**. If your database was set up before this feature, run `supabase/migrations/2026-11-21-highlights.sql` once in the Supabase SQL Editor. Until then, the site shows example highlights and Settings saves everything else.
- **Customer feedback, team photos and FAQs** are managed in **Admin › Photos** and **Admin › FAQs**. Run `supabase/migrations/2026-11-22-feedback-team-faqs.sql` once in the Supabase SQL Editor to switch them on. Each section stays hidden on the website until it has content.
- **No prices** are shown anywhere on the website. Every order is quoted on WhatsApp.
- **Fonts:** see the licence note in `DESIGN.md` before putting any downloaded font on the live site.
- **Supabase free tier** pauses a project after about a week with no activity. Normal visitor traffic keeps it awake; if the site might go quiet for a while, upgrade to the paid plan or simply open the site now and then.

## Where things are

| What | File |
| --- | --- |
| Design rules (colours, fonts, spacing) | `DESIGN.md` |
| Colours and fonts in code | `src/app/globals.css` |
| Home page (sections, "How ordering works" text) | `src/components/site/HomeView.tsx` |
| Catalogue | `src/app/(site)/catalogue/page.tsx` |
| Product page | `src/app/(site)/products/[slug]/page.tsx` |
| Guide page (size charts, collars) | `src/app/(site)/guide/page.tsx`; numbers and collar list in `src/lib/guide.ts` |
| Navbar / footer | `src/components/site/` |
| Admin pages | `src/app/admin/(panel)/` |
| Saving / deleting (server actions) | `src/app/admin/actions.ts` |
| Database reads for the public site | `src/lib/data.ts` |
| Database setup | `supabase/schema.sql` |
