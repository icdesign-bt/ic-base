import { Link } from 'react-router-dom';
import { Icon, IconButton, Text } from 'ic-kit';
import { getFolder } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';
import type { Folder } from '@/types/knowledge';

type Props = {
  title?: string;
  folders?: Folder[];
  emptyLabel?: string;
  ariaLabel?: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
};

/** Левое дерево: список папок раздела (избранное / популярные) без дубля заголовка. */
export function FavoritesTreeNav({
  title = 'Избранное',
  folders: foldersProp,
  emptyLabel = 'Нет избранных папок',
  ariaLabel,
  mobileOpen = false,
  onCloseMobile,
}: Props) {
  const { favoriteFolderIds } = useApp();
  const folders =
    foldersProp ??
    favoriteFolderIds
      .map((id) => getFolder(id))
      .filter((f): f is NonNullable<typeof f> => Boolean(f));

  return (
    <aside
      className={`kb-folder-tree${mobileOpen ? ' is-mobile-open' : ''}`}
      aria-label={ariaLabel ?? title}
    >
      <div className="kb-folder-tree__head">
        <Text as="p" variant="label-md-bold" className="kb-folder-tree__title">
          {title}
        </Text>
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
      {folders.length === 0 ? (
        <Text as="p" variant="body-sm" color="secondary" className="kb-favorites-tree__empty">
          {emptyLabel}
        </Text>
      ) : (
        <ul className="kb-folder-tree__list">
          {folders.map((folder) => (
            <li key={folder.id} className="kb-folder-tree__node">
              <div className="kb-folder-tree__row" style={{ paddingLeft: 8 }}>
                <span className="kb-folder-tree__chevron-spacer" />
                <Link to={`/folder/${folder.id}`} className="kb-folder-tree__link">
                  <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
                  <span className="kb-folder-tree__name">{folder.name}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
