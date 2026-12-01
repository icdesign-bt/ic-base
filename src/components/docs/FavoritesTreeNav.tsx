import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Icon, IconButton, Input, Text } from 'ic-kit';
import { getFolder, listMyFolders } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';
import type { Folder } from '@/types/knowledge';

type Props = {
  title?: string;
  folders?: Folder[];
  emptyLabel?: string;
  ariaLabel?: string;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  /** Контрол создания своего списка + блок «Мои папки». */
  showCreateFolder?: boolean;
};

/** Левое дерево: список папок раздела (мои файлы / популярные) без дубля заголовка. */
export function FavoritesTreeNav({
  title = 'Мои файлы и папки',
  folders: foldersProp,
  emptyLabel = 'Нет избранных папок',
  ariaLabel,
  mobileOpen = false,
  onCloseMobile,
  showCreateFolder = false,
}: Props) {
  const {
    role,
    favoriteFolderIds,
    favoriteCollections,
    createFavoriteCollection,
    deleteFavoriteCollection,
    showToast,
  } = useApp();
  const [creating, setCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const folders =
    foldersProp ??
    favoriteFolderIds
      .map((id) => getFolder(id))
      .filter((f): f is NonNullable<typeof f> => Boolean(f));

  const myFolders = useMemo(
    () => (showCreateFolder ? listMyFolders(role) : []),
    [showCreateFolder, role],
  );

  function createFolder() {
    const name = newFolderName.trim();
    if (!name) return;
    const created = createFavoriteCollection(name);
    setNewFolderName('');
    setCreating(false);
    showToast(`Список «${name}» создан`);
    onCloseMobile?.();
    window.requestAnimationFrame(() => {
      document.getElementById(`favcol-${created.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  }

  function removeCollection(id: string, name: string) {
    if (!window.confirm(`Удалить список «${name}»?`)) return;
    deleteFavoriteCollection(id);
    showToast(`Список «${name}» удалён`);
  }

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
      {folders.length === 0 &&
      !(showCreateFolder && (favoriteCollections.length > 0 || myFolders.length > 0)) ? (
        <Text as="p" variant="body-sm" color="secondary" className="kb-favorites-tree__empty">
          {emptyLabel}
        </Text>
      ) : folders.length > 0 ? (
        <ul className="kb-folder-tree__list">
          {folders.map((folder) => (
            <li key={folder.id} className="kb-folder-tree__node">
              <div className="kb-folder-tree__row" style={{ paddingLeft: 8 }}>
                <span className="kb-folder-tree__chevron-spacer" />
                <Link
                  to={`/folder/${folder.id}`}
                  className="kb-folder-tree__link"
                  onClick={() => onCloseMobile?.()}
                >
                  <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
                  <span className="kb-folder-tree__name">{folder.name}</span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {showCreateFolder && myFolders.length > 0 ? (
        <div className="kb-favorites-tree__my-folders">
          <Text as="p" variant="label-sm-bold" className="kb-favorites-tree__section-label">
            Мои папки
          </Text>
          <Text as="p" variant="body-sm" className="kb-favorites-tree__private-note" role="status">
            Все файлы внутри этой папки доступны только вам.
          </Text>
          <ul className="kb-folder-tree__list" aria-label="Мои папки">
            {myFolders.map((folder) => (
              <li key={folder.id} className="kb-folder-tree__node">
                <div className="kb-folder-tree__row" style={{ paddingLeft: 8 }}>
                  <span className="kb-folder-tree__chevron-spacer" />
                  <Link
                    to={`/folder/${folder.id}`}
                    className="kb-folder-tree__link"
                    onClick={() => onCloseMobile?.()}
                  >
                    <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
                    <span className="kb-folder-tree__name">{folder.name}</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {showCreateFolder ? (
        <div className="kb-favorites-tree__create">
          {favoriteCollections.length > 0 ? (
            <ul className="kb-folder-tree__list kb-favorites-tree__own-list" aria-label="Свои списки">
              {favoriteCollections.map((collection) => (
                <li key={collection.id} className="kb-folder-tree__node kb-favorites-tree__own-node">
                  <div className="kb-folder-tree__row kb-favorites-tree__own-row" style={{ paddingLeft: 8 }}>
                    <span className="kb-folder-tree__chevron-spacer" />
                    <a
                      href={`#favcol-${collection.id}`}
                      className="kb-folder-tree__link"
                      onClick={(e) => {
                        e.preventDefault();
                        onCloseMobile?.();
                        document.getElementById(`favcol-${collection.id}`)?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'start',
                        });
                        window.history.replaceState(
                          null,
                          '',
                          `#favcol-${collection.id}`,
                        );
                      }}
                    >
                      <Icon path="Office & Editing/ListBullets" size={16} weight="regular" />
                      <span className="kb-folder-tree__name">{collection.name}</span>
                    </a>
                    <IconButton
                      className="kb-favorites-tree__own-delete"
                      aria-label={`Удалить список «${collection.name}»`}
                      size="sm"
                      color="error"
                      variant="text"
                      icon={<Icon path="Office & Editing/TrashSimple" size={14} weight="regular" />}
                      onClick={() => removeCollection(collection.id, collection.name)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}

          {creating ? (
            <form
              className="kb-favorites-tree__create-form"
              onSubmit={(e) => {
                e.preventDefault();
                createFolder();
              }}
            >
              <Input
                size="sm"
                fullWidth
                autoFocus
                placeholder="Название списка"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setCreating(false);
                    setNewFolderName('');
                  }
                }}
                aria-label="Название списка"
              />
              <div className="kb-favorites-tree__create-actions">
                <Button
                  size="sm"
                  color="primary"
                  variant="contained"
                  type="submit"
                  disabled={!newFolderName.trim()}
                >
                  Создать
                </Button>
                <Button
                  size="sm"
                  color="neutral"
                  variant="text"
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setNewFolderName('');
                  }}
                >
                  Отмена
                </Button>
              </div>
            </form>
          ) : (
            <Button
              className="kb-favorites-tree__create-btn"
              size="sm"
              color="neutral"
              variant="outlined"
              type="button"
              startIcon={<Icon path="Office & Editing/ListBullets" size={16} weight="regular" />}
              onClick={() => setCreating(true)}
            >
              Создать список
            </Button>
          )}
        </div>
      ) : null}
    </aside>
  );
}
