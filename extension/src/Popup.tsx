import type { Bookmark, BookmarksFile, Section } from '@compiler/shared';
import {
  displayTitle,
  sameUrl,
  SECTION_INFO,
  SECTIONS,
  tagsBySection,
} from '@compiler/shared';
import {
  Anchor,
  Box,
  Button,
  Group,
  Loader,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FaCheck } from 'react-icons/fa';

import { getMe } from '@api/auth';
import { fetchBookmarks } from '@api/bookmarks';
import { errorMessage } from '@api/client';
import BookmarkForm from '@components/BookmarkForm';

import type { Tab } from './browser';
import { currentTab, hasApiAccess, openTab, requestApiAccess } from './browser';
import { LOGIN_URL, SITE_URL } from './config';

/** The section picked last time, so the next link starts there. */
const LAST_SECTION_KEY = 'lastSection';

function lastSection() {
  const value = localStorage.getItem(LAST_SECTION_KEY);
  return SECTIONS.find((section) => section === value);
}

type State =
  | { kind: 'loading' }
  | { kind: 'unsupported' }
  | { kind: 'needsAccess' }
  | { kind: 'signedOut' }
  | { kind: 'notEditor'; login: string }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; tab: Tab; file: BookmarksFile; existing?: Bookmark }
  | { kind: 'saved'; bookmark: Bookmark; edited: boolean };

function isHttp(url: string) {
  return url.startsWith('http://') || url.startsWith('https://');
}

async function load(): Promise<State> {
  const tab = await currentTab();
  if (!tab || !isHttp(tab.url)) return { kind: 'unsupported' };
  if (!(await hasApiAccess())) return { kind: 'needsAccess' };

  const me = await getMe();
  if (me.status === 'anonymous') return { kind: 'signedOut' };
  if (me.status === 'offline') {
    return { kind: 'error', message: "Can't reach The Compiler right now." };
  }
  if (!me.me.canEdit) return { kind: 'notEditor', login: me.me.login };

  const file = await fetchBookmarks();
  const existing = file.bookmarks.find((b) => sameUrl(b.url, tab.url));
  return { kind: 'ready', tab, file, existing };
}

function Message({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Stack gap="sm" py="xs">
      <Text size="sm">{children}</Text>
      {action && <Group>{action}</Group>}
    </Stack>
  );
}

function Ready({
  tab,
  file,
  existing,
  onSaved,
}: {
  tab: Tab;
  file: BookmarksFile;
  existing?: Bookmark;
  onSaved: (bookmark: Bookmark) => void;
}) {
  const sectionTags = useMemo(
    () => tagsBySection(file.bookmarks),
    [file.bookmarks]
  );
  return (
    <Stack gap="xs">
      {existing && (
        <Text size="sm" c="dimmed">
          Already saved as “{displayTitle(existing)}”. Editing it.
        </Text>
      )}
      <BookmarkForm
        bookmark={existing}
        columns
        initialUrl={tab.url}
        sectionTags={sectionTags}
        defaultSection={lastSection()}
        onSaved={(_, saved) => {
          if (saved.section)
            localStorage.setItem(LAST_SECTION_KEY, saved.section);
          onSaved(saved);
        }}
        onCancel={() => window.close()}
      />
    </Stack>
  );
}

function Saved({ bookmark, edited }: { bookmark: Bookmark; edited: boolean }) {
  const section: Section | undefined = bookmark.section;
  useEffect(() => {
    const timer = window.setTimeout(() => window.close(), 1500);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <Group gap="sm" py="xs" wrap="nowrap">
      <ThemeIcon radius="xl" color="green">
        <FaCheck size={12} />
      </ThemeIcon>
      <Text size="sm">
        {edited ? 'Saved changes to' : 'Added'} <b>{displayTitle(bookmark)}</b>
        {section && !edited ? ` to ${SECTION_INFO[section].label}` : ''}.
      </Text>
    </Group>
  );
}

export default function Popup() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const reload = useCallback(() => {
    setState({ kind: 'loading' });
    load()
      .then(setState)
      .catch((error: unknown) =>
        setState({ kind: 'error', message: errorMessage(error) })
      );
  }, []);

  useEffect(reload, [reload]);

  const title =
    state.kind === 'ready'
      ? state.existing
        ? 'Edit link'
        : 'Add link'
      : 'The Compiler';

  return (
    <Box p="md">
      <Group justify="space-between" mb="sm">
        <Title order={4} m={0}>
          {title}
        </Title>
        <Anchor size="sm" href={SITE_URL} target="_blank">
          Open The Compiler ↗
        </Anchor>
      </Group>

      {state.kind === 'loading' && (
        <Group justify="center" py="lg">
          <Loader size="sm" />
        </Group>
      )}

      {state.kind === 'unsupported' && (
        <Message>Only http(s) pages can be saved.</Message>
      )}

      {state.kind === 'needsAccess' && (
        <Message
          action={
            <Button
              onClick={() => {
                void requestApiAccess().then((granted) => {
                  if (granted) reload();
                });
              }}
            >
              Allow access
            </Button>
          }
        >
          The extension needs permission to talk to The Compiler's server.
        </Message>
      )}

      {state.kind === 'signedOut' && (
        <Message
          action={
            <Button onClick={() => void openTab(LOGIN_URL)}>
              Sign in with GitHub
            </Button>
          }
        >
          Sign in to add links. Then click the button again.
        </Message>
      )}

      {state.kind === 'notEditor' && (
        <Message>
          Signed in as {state.login}, who doesn't have edit access.
        </Message>
      )}

      {state.kind === 'error' && (
        <Message action={<Button onClick={reload}>Try again</Button>}>
          {state.message}
        </Message>
      )}

      {state.kind === 'ready' && (
        <Ready
          tab={state.tab}
          file={state.file}
          existing={state.existing}
          onSaved={(bookmark) =>
            setState({
              kind: 'saved',
              bookmark,
              edited: state.existing !== undefined,
            })
          }
        />
      )}

      {state.kind === 'saved' && (
        <Saved bookmark={state.bookmark} edited={state.edited} />
      )}
    </Box>
  );
}
