import type { BookmarksFile } from '@compiler/shared';
import { publicView } from '@compiler/shared';
import { useCallback, useEffect, useState } from 'react';

import { fetchBookmarks } from '@api/bookmarks';
import { errorMessage } from '@api/client';

import { useSession } from './session';

export function useBookmarks() {
  const { session, canEdit } = useSession();
  const [file, setFile] = useState<BookmarksFile>();
  const [error, setError] = useState<string>();

  const ready = session.status !== 'loading';

  /** Loads the list; resolves to it (or undefined on failure). */
  const load = useCallback(async () => {
    try {
      const next = await fetchBookmarks();
      setFile(next);
      setError(undefined);
      return next;
    } catch (err) {
      setError(errorMessage(err));
      return undefined;
    }
  }, []);

  // Reloads when you sign in or out. On sign-out, private links are dropped
  // right away rather than waiting for the server's (filtered) answer.
  useEffect(() => {
    if (!canEdit) setFile((current) => current && publicView(current));
    if (ready) void load();
  }, [ready, canEdit, load]);

  return { file, setFile, error, reload: load };
}
