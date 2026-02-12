import { redirect } from 'next/navigation';
import { BookmarkManager } from '@/components/bookmark-manager';
import { SignOutButton } from '@/components/sign-out-button';
import { createServerClient } from '@/lib/supabase/server';

export default async function DashboardPage() {
  const supabase = createServerClient();

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/login');
  }

  const { data: bookmarks, error } = await supabase
    .from('bookmarks')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Unable to load bookmarks. Check Supabase policies and connectivity.');
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Your bookmarks</h1>
          <p className="text-sm text-slate-600">Private, synced instantly, and secured with row-level policies.</p>
        </div>
        <SignOutButton />
      </header>

      <BookmarkManager initialBookmarks={bookmarks} userId={user.id} />
    </main>
  );
}
