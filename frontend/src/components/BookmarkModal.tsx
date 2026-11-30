import type { Bookmark, BookmarksFile, Section } from '@compiler/shared';
import { Modal } from '@mantine/core';

import BookmarkForm from './BookmarkForm';

export default function BookmarkModal({
  opened,
  bookmark,
  sectionTags,
  defaultSection,
  onClose,
  onSaved,
}: {
  opened: boolean;
  bookmark?: Bookmark;
  /** Tags already used in each section, offered as suggestions. */
  sectionTags: Record<Section, string[]>;
  defaultSection?: Section;
  onClose: () => void;
  onSaved: (file: BookmarksFile, saved: Bookmark) => void;
}) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={bookmark ? 'Edit link' : 'Add link'}
      size="lg"
    >
      {opened && (
        <BookmarkForm
          key={bookmark?.id ?? 'new'}
          bookmark={bookmark}
          sectionTags={sectionTags}
          defaultSection={defaultSection}
          onSaved={onSaved}
          onCancel={onClose}
        />
      )}
    </Modal>
  );
}
