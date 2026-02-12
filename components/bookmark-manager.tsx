'use client';

import { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { formatDistanceToNow } from 'date-fns';
import { createBrowserClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database';

type Bookmark = Database['public']['Tables']['bookmarks']['Row'];

const bookmarkSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(150, 'Title is too long'),
  url: z
    .string()
    .trim()
    .min(1, 'URL is required')
    .url('Please enter a valid URL including http:// or https://')
});

interface BookmarkManagerProps {
  initialBookmarks: Bookmark[];
  userId: string;
}

export function BookmarkManager({ initialBookmarks, userId }: BookmarkManagerProps) {
  const supabase = useMemo(() => createBrowserClient(), []);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(initialBookmarks);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [pendingCreate, setPendingCreate] = useState(false);

  useEffect(() => {
    const channel = supabase
      .channel(`bookmarks-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookmarks',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          setSyncError(null);

          if (payload.eventType === 'INSERT') {
            const inserted = payload.new as Bookmark;
            setBookmarks((prev) => {
              const filtered = prev.filter((bookmark) => bookmark.id !== inserted.id);
              return [inserted, ...filtered].sort(
                (a, b) => +new Date(b.created_at) - +new Date(a.created_at)
              );
            });
          }

          if (payload.eventType === 'DELETE') {
            const removed = payload.old as Bookmark;
            setBookmarks((prev) => prev.filter((bookmark) => bookmark.id !== removed.id));
          }
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setSyncError('Realtime connection lost. Attempting to reconnect…');
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, userId]);

  const onCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const parsed = bookmarkSchema.safeParse({ title, url });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message ?? 'Invalid bookmark data.');
      return;
    }

    const optimisticBookmark: Bookmark = {
      id: crypto.randomUUID(),
      user_id: userId,
      title: parsed.data.title,
      url: parsed.data.url,
      created_at: new Date().toISOString()
    };

    setPendingCreate(true);
    setBookmarks((prev) => [optimisticBookmark, ...prev]);
    setTitle('');
    setUrl('');

    const { data, error: insertError } = await supabase
      .from('bookmarks')
      .insert({ user_id: userId, title: parsed.data.title, url: parsed.data.url })
      .select()
      .single();

    if (insertError || !data) {
      setBookmarks((prev) => prev.filter((bookmark) => bookmark.id !== optimisticBookmark.id));
      setError(insertError?.message ?? 'Unable to create bookmark.');
      setPendingCreate(false);
      return;
    }

    setBookmarks((prev) => {
      const withoutOptimistic = prev.filter((bookmark) => bookmark.id !== optimisticBookmark.id);
      return [data, ...withoutOptimistic].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    });

    setPendingCreate(false);
  };

  const onDelete = async (bookmarkId: string) => {
    const confirmed = window.confirm('Delete this bookmark? This action cannot be undone.');
    if (!confirmed) {
      return;
    }

    const current = bookmarks;
    setBookmarks((prev) => prev.filter((bookmark) => bookmark.id !== bookmarkId));

    const { error: deleteError } = await supabase.from('bookmarks').delete().eq('id', bookmarkId);

    if (deleteError) {
      setBookmarks(current);
      setError(deleteError.message);
    }
  };

  return (
    <section className="mt-8 space-y-6">
      <form onSubmit={onCreate} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Add bookmark</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              name="title"
              type="text"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-900/10 focus:ring"
              placeholder="Awesome article"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            URL
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              name="url"
              type="url"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none ring-slate-900/10 focus:ring"
              placeholder="https://example.com"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={pendingCreate}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {pendingCreate ? 'Saving…' : 'Save Bookmark'}
        </button>

        {error ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
        {syncError ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">{syncError}</p>
        ) : null}
      </form>

      {bookmarks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-600">
          No bookmarks yet. Add your first link above.
        </div>
      ) : (
        <ul className="space-y-3">
          {bookmarks.map((bookmark) => (
            <li key={bookmark.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{bookmark.title}</p>
                  <a
                    href={bookmark.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-sm text-blue-600 underline-offset-2 hover:underline"
                  >
                    {bookmark.url}
                  </a>
                  <p className="mt-1 text-xs text-slate-500">
                    Added {formatDistanceToNow(new Date(bookmark.created_at), { addSuffix: true })}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onDelete(bookmark.id)}
                  className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
