import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, IconButton, Text } from 'ic-kit';
import { getFolder, listChildFoldersForRole } from '@/lib/corpus';
import { MY_FOLDERS_ROOT_ID } from '@/mocks/folders';
import { useApp } from '@/state/AppContext';
import type { Folder } from '@/types/knowledge';

type Props = {
  currentFolderId: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
};

/** Верхний раздел под fld-root (например «Дизайн»), в ветке которого мы сейчас. */
function sectionRootFolder(folderId: string): Folder | undefined {
  let cur = getFolder(folderId);
  if (!cur) return undefined;
  while (cur.parentId && cur.parentId !== 'fld-root') {
    const parent = getFolder(cur.parentId);
    if (!parent) break;
    cur = parent;
  }
  return cur;
}

function ancestorIds(folderId: string): string[] {
  const ids: string[] = [];
  let cur = getFolder(folderId);
  while (cur?.parentId) {
    ids.push(cur.parentId);
    cur = getFolder(cur.parentId);
  }
  return ids;
}

function TreeNode({
  folder,
  currentFolderId,
  depth,
  expanded,
  onToggle,
}: {
  folder: Folder;
  currentFolderId: string;
  depth: number;
  expanded: Set<string>;
  onToggle: (id: string) => void;
}) {
  const { role } = useApp();
  const children = listChildFoldersForRole(folder.id, role);
  const hasChildren = children.length > 0;
  const isOpen = expanded.has(folder.id);
  const isCurrent = folder.id === currentFolderId;

  return (
    <li className="kb-folder-tree__node">
      <div
        className={`kb-folder-tree__row${isCurrent ? ' is-current' : ''}`}
        style={{ paddingLeft: 8 + depth * 14 }}
      >
        {hasChildren ? (
          <button
            type="button"
            className={`kb-folder-tree__chevron${isOpen ? ' is-open' : ''}`}
            aria-label={isOpen ? 'Свернуть' : 'Развернуть'}
            onClick={() => onToggle(folder.id)}
          >
            <Icon path="Arrows/CaretRight" size={14} weight="bold" />
          </button>
        ) : (
          <span className="kb-folder-tree__chevron-spacer" />
        )}
        <Link to={`/folder/${folder.id}`} className="kb-folder-tree__link">
          <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
          <span className="kb-folder-tree__name">{folder.name}</span>
        </Link>
      </div>
      {hasChildren && isOpen ? (
        <ul className="kb-folder-tree__children">
          {children.map((child) => (
            <TreeNode
              key={child.id}
              folder={child}
              currentFolderId={currentFolderId}
              depth={depth + 1}
              expanded={expanded}
              onToggle={onToggle}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function FolderTreeNav({
  currentFolderId,
  mobileOpen = false,
  onCloseMobile,
}: Props) {
  const root = useMemo(() => sectionRootFolder(currentFolderId), [currentFolderId]);

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(ancestorIds(currentFolderId)));

  useEffect(() => {
    setExpanded((prev) => {
      const next = new Set(prev);
      for (const id of ancestorIds(currentFolderId)) next.add(id);
      const current = getFolder(currentFolderId);
      if (current?.parentId) next.add(current.parentId);
      next.add(currentFolderId);
      if (root) next.add(root.id);
      return next;
    });
  }, [currentFolderId, root]);

  const onToggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const { role, corpusRevision } = useApp();
  const children = useMemo(
    () => (root ? listChildFoldersForRole(root.id, role) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- corpusRevision refreshes overlay
    [root, role, corpusRevision],
  );

  if (!root) return null;

  const rootIsCurrent = root.id === currentFolderId;

  return (
    <aside
      className={`kb-folder-tree${mobileOpen ? ' is-mobile-open' : ''}`}
      aria-label="Дерево папок"
    >
      <div className="kb-folder-tree__head">
        <Link
          to={`/folder/${root.id}`}
          className={`kb-folder-tree__title-link${rootIsCurrent ? ' is-current' : ''}`}
        >
          <Text as="p" variant="label-md-bold" className="kb-folder-tree__title">
            {root.name}
          </Text>
        </Link>
        {onCloseMobile ? (
          <IconButton
            className="kb-folder-tree__close"
            aria-label="Закрыть дерево"
            size="sm"
            color="neutral"
            variant="text"
            icon={<Icon path="System Devices/X" size={16} weight="regular" />}
            onClick={onCloseMobile}
          />
        ) : null}
      </div>
      {root.id === MY_FOLDERS_ROOT_ID ? (
        <Text as="p" variant="body-sm" className="kb-favorites-tree__private-note" role="status">
          Все файлы внутри этой папки доступны только вам.
        </Text>
      ) : null}
      <ul className="kb-folder-tree__list">
        {children.map((child) => (
          <TreeNode
            key={child.id}
            folder={child}
            currentFolderId={currentFolderId}
            depth={0}
            expanded={expanded}
            onToggle={onToggle}
          />
        ))}
      </ul>
    </aside>
  );
}
