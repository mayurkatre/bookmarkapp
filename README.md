# Smart Bookmark Manager

A production-ready **Next.js 14 App Router** app with **Supabase Google OAuth**, **Row Level Security**, and **Realtime bookmark sync** across tabs/windows.

## Tech Stack

- Next.js 14+ (App Router)
- TypeScript
- Tailwind CSS
- Supabase Auth (Google provider)
- Supabase Postgres + RLS
- Supabase Realtime
- Deploy target: Vercel

## Features

- Google OAuth only (no password login)
- Private per-user bookmarks
- Add, list, and delete bookmarks
- URL validation with friendly errors
- Optimistic UI for creation and deletion rollback on failure
- Real-time sync by `user_id` (multi-tab/window/device)
- Middleware route protection and session persistence
- Loading states, empty states, and error messaging

## Architecture

```txt
app/
  (auth)/login/page.tsx            # OAuth entry
  auth/callback/route.ts           # OAuth code exchange
  (dashboard)/dashboard/page.tsx   # Protected dashboard (server component)
  (dashboard)/dashboard/loading.tsx
components/
  bookmark-manager.tsx             # Interactive CRUD + realtime
  sign-out-button.tsx
lib/supabase/
  client.ts                        # Browser client
  server.ts                        # Server client
middleware.ts                      # Session refresh + route protection
types/database.ts                  # Type-safe table definitions
supabase/schema.sql                # DB schema + RLS policies
```

## Setup Instructions

### 1) Install dependencies

```bash
npm install
```

### 2) Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Set values:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (reserved for server-side/admin operations)

### 3) Create Supabase project & DB schema

Run SQL in Supabase SQL editor using `supabase/schema.sql`:

```sql
create extension if not exists "pgcrypto";

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null,
  title text not null,
  created_at timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

create policy "Users can read own bookmarks"
  on public.bookmarks
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own bookmarks"
  on public.bookmarks
  for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own bookmarks"
  on public.bookmarks
  for delete
  using (auth.uid() = user_id);
```

### 4) Configure Google OAuth in Supabase

1. In Google Cloud Console:
   - Create OAuth Client ID (Web application)
   - Add authorized redirect URL:
     - `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
2. In Supabase Dashboard:
   - Auth → Providers → Google → Enable
   - Paste Google Client ID and Client Secret
3. In Supabase Auth URL configuration:
   - Add local site URL: `http://localhost:3000`
   - Add production URL: `https://<your-vercel-domain>`

### 5) Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## Deployment to Vercel

1. Push this repository to GitHub.
2. Import project in Vercel.
3. Set environment variables in Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy.
5. Add your Vercel domain to Supabase Auth allowed URLs.

## Security Notes

- All data access is scoped by RLS policies.
- Client queries only use anon key + user JWT context.
- Middleware checks auth for protected routes and refreshes cookies.
- Unauthenticated users are redirected to `/login`.
- Cross-user read/write/delete blocked by SQL policies.

## Testing Checklist

- [ ] Google login succeeds
- [ ] Session persists after page refresh
- [ ] Unauthenticated users cannot access `/dashboard`
- [ ] Realtime add/delete updates across tabs instantly
- [ ] One user cannot read another user’s rows
- [ ] Add/delete error handling shown in UI
- [ ] Responsive on mobile/desktop
- [ ] No browser console errors

## Problems Faced & Solutions

- **Challenge:** Keeping auth state fresh in App Router.
  - **Solution:** Added SSR Supabase cookie management in `middleware.ts` + server client helper.
- **Challenge:** Duplicate rows during optimistic + realtime inserts.
  - **Solution:** De-duplicated by bookmark `id` before committing realtime payload.
- **Challenge:** Realtime reliability UX.
  - **Solution:** Added channel error/timed out user-facing warning and cleanup on unmount.

## Live URL

- Add your deployed Vercel URL here after deployment: `https://your-app.vercel.app`

## Public GitHub Repository

- Add repository URL here: `https://github.com/<your-account>/<your-repo>`
