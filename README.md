# cofuio

Calm productivity web platform built around **Pomodoro** cycles and the **5-Minute Rule**.

See the full V1 product specification in [docs/v1.md](docs/v1.md) and the database reference (tables, functions, triggers, RLS) in [docs/database.md](docs/database.md).

## Stack
- **Frontend:** Angular 21 (standalone components, signals, SCSS, Calm Studio design system)
- **Backend / Auth / DB:** Supabase (Email/Password + Google OAuth + PostgreSQL with RLS)
- **Hosting:** Hostinger (static SPA build with `public/.htaccess` fallback)
- **Languages:** Bilingual (`en` default, `es` toggle)

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` (git-ignored) and fill in your Supabase **base Project URL** (without `/rest/v1/`) and **publishable/anon key**:
   ```bash
   cp .env.example .env
   ```
   `npm start` and `npm run build` automatically generate the git-ignored `src/environments/environment.local.ts` file via `scripts/generate-env.mjs`. No keys are stored in the repository.
3. Run the database schema in your Supabase SQL Editor:
   - `supabase/schema.sql`
4. In Supabase Auth → Providers, enable **Email** and **Google**, and add your local/production `/app` URLs to Redirect URLs.
5. Start the dev server:
   ```bash
   npm start
   ```

## Production build (Hostinger)

```bash
npm run build
```

Upload the contents of `dist/cofuio/browser/` (including `.htaccess`) to your Hostinger `public_html/` directory.
