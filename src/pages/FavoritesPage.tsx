import { useMemo, useState } from 'react';
import { Button, EmptyState, Icon, IconButton, Input, Text } from 'ic-kit';
import { CollectionSearch } from '@/components/docs/CollectionSearch';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { DocumentTile } from '@/components/docs/DocumentTile';
import { FavoritesTreeNav } from '@/components/docs/FavoritesTreeNav';
import { FolderCard } from '@/components/docs/FolderCard';
import { FolderFilters, useFilteredDocs } from '@/components/docs/FolderFilters';
import { FolderSortControl } from '@/components/docs/FolderSortControl';
import { ViewModeToggle, type ViewMode } from '@/components/docs/ViewModeToggle';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { folderStatsForRole, getDocument } from '@/lib/corpus';
import {
  DEFAULT_FOLDER_FILTERS,
  type FolderFilterState,
} from '@/lib/folderFilters';
import { useApp } from '@/state/AppContext';

export function FavoritesPage() {
  const {
    role,
    favoriteDocIds,
    favoriteFolderIds,
    favoriteCollections,
    createFavoriteCollection,
    deleteFavoriteCollection,
    addDocToFavoriteCollection,
    removeDocFromFavoriteCollection,
    showToast,
  } = useApp();
  const isNarrow = useMediaQuery('(max-width: 960px)');
  const [filters, setFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [treeOpen, setTreeOpen] = useState(false);
  const [filesView, setFilesView] = useState<ViewMode>('list');
  const [newFolderName, setNewFolderName] = useState('');
  const [addingTo, setAddingTo] = useState<string | null>(null);

  const folders = useMemo(
    () =>
      favoriteFolderIds
        .map((id) => folderStatsForRole(id, role))
        .filter((f): f is NonNullable<typeof f> => Boolean(f)),
    [favoriteFolderIds, role],
  );

  const docsAll = useMemo(
    () =>
      favoriteDocIds
        .map((id) => getDocument(id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [favoriteDocIds],
  );

  const docs = useFilteredDocs(docsAll, filters);

  const emptyBase =
    favoriteFolderIds.length === 0 &&
    favoriteDocIds.length === 0 &&
    favoriteCollections.length === 0;
  const emptyFiltered =
    folders.length === 0 && docs.length === 0 && favoriteCollections.length === 0;

  function createFolder() {
    const name = newFolderName.trim();
    if (!name) return;
    createFavoriteCollection(name);
    setNewFolderName('');
    showToast(`Папка «${name}» создана в избранном`);
  }

  return (
    <div className="kb-page kb-page--favorites">
      <div className="kb-page__heading kb-page__heading--favorites">
        <Text as="h1" variant="heading-h4" className="kb-page__title">
          Избранное
        </Text>
        <div className="kb-folder-toolbar" role="toolbar" aria-label="Действия в избранном">
          {isNarrow ? (
            <IconButton
              className="kb-folder-toolbar__icon-btn"
              aria-label="Структура избранного"
              size="md"
              color="primary"
              variant="outlined"
              icon={<Icon path="Office & Editing/ListBullets" size={18} weight="regular" />}
              onClick={() => setTreeOpen(true)}
            />
          ) : null}
          <CollectionSearch scope="favorites" />
          <FolderFilters docs={docsAll} value={filters} onChange={setFilters} variant="button" />
        </div>
        <FolderFilters docs={docsAll} value={filters} onChange={setFilters} variant="chips" />
      </div>

      <div className="kb-folder-body">
        {!isNarrow ? <FavoritesTreeNav /> : null}

        {isNarrow && treeOpen ? (
          <>
            <button
              type="button"
              className="kb-folder-tree__backdrop"
              aria-label="Закрыть дерево"
              onClick={() => setTreeOpen(false)}
            />
            <FavoritesTreeNav mobileOpen onCloseMobile={() => setTreeOpen(false)} />
          </>
        ) : null}

        <div className="kb-folder-main">
          <section className="kb-section kb-favorites-create">
            <Text as="h2" variant="subtitle-md-bold">
              Свои папки в избранном
            </Text>
            <form
              className="kb-favorites-create__form"
              onSubmit={(e) => {
                e.preventDefault();
                createFolder();
              }}
            >
              <Input
                size="md"
                fullWidth
                placeholder="Название папки"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                aria-label="Название папки в избранном"
              />
              <Button
                size="md"
                color="primary"
                variant="contained"
                type="submit"
                disabled={!newFolderName.trim()}
              >
                Создать
              </Button>
            </form>
          </section>

          {favoriteCollections.map((collection) => {
            const collectionDocs = collection.docIds
              .map((id) => getDocument(id))
              .filter((d): d is NonNullable<typeof d> => Boolean(d));
            const candidates = docsAll.filter((d) => !collection.docIds.includes(d.id));
            return (
              <section key={collection.id} className="kb-section">
                <div className="kb-section__head">
                  <div className="kb-section__title-row">
                    <Text as="h2" variant="subtitle-md-bold" className="kb-section__title">
                      {collection.name}
                    </Text>
                  </div>
                  <div className="kb-section__head-actions">
                    <button
                      type="button"
                      className="kb-linkish"
                      onClick={() =>
                        setAddingTo((prev) => (prev === collection.id ? null : collection.id))
                      }
                    >
                      {addingTo === collection.id ? 'Скрыть' : 'Добавить файл'}
                    </button>
                    <button
                      type="button"
                      className="kb-linkish"
                      onClick={() => {
                        if (!window.confirm(`Удалить папку «${collection.name}»?`)) return;
                        deleteFavoriteCollection(collection.id);
                        showToast(`Папка «${collection.name}» удалена`);
                      }}
                    >
                      Удалить папку
                    </button>
                  </div>
                </div>
                {addingTo === collection.id ? (
                  <div className="kb-favorites-add">
                    {candidates.length === 0 ? (
                      <Text as="p" variant="body-sm" color="secondary">
                        Сначала добавьте файлы в избранное звёздочкой — затем сюда.
                      </Text>
                    ) : (
                      <ul className="kb-favorites-add__list">
                        {candidates.map((doc) => (
                          <li key={doc.id}>
                            <button
                              type="button"
                              className="kb-linkish"
                              onClick={() => {
                                addDocToFavoriteCollection(collection.id, doc.id);
                                showToast(`«${doc.title}» → ${collection.name}`);
                              }}
                            >
                              + {doc.title}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
                {collectionDocs.length === 0 ? (
                  <Text as="p" variant="body-sm" color="secondary">
                    Папка пуста
                  </Text>
                ) : (
                  <div className="kb-file-grid kb-file-grid--list">
                    {collectionDocs.map((doc) => (
                      <div key={doc.id} className="kb-favorites-collection-item">
                        <DocumentFileCard doc={doc} previewQueue={collectionDocs} />
                        <button
                          type="button"
                          className="kb-linkish"
                          onClick={() => removeDocFromFavoriteCollection(collection.id, doc.id)}
                        >
                          Убрать из папки
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}

          {emptyBase ? (
            <EmptyState
              title="Пока пусто"
              description="Наведите на папку или файл и нажмите звёздочку, чтобы добавить в избранное. Можно создать свою папку выше."
            />
          ) : emptyFiltered ? (
            <EmptyState
              title="Ничего не найдено"
              description="Сбросьте фильтры или измените условия."
            />
          ) : (
            <>
              {folders.length > 0 ? (
                <section className="kb-section">
                  <Text as="h2" variant="subtitle-md-bold">
                    Папки
                  </Text>
                  <div className="kb-folder-grid">
                    {folders.map((folder) => (
                      <FolderCard key={folder.id} folder={folder} />
                    ))}
                  </div>
                </section>
              ) : null}

              {docs.length > 0 ? (
                <section className="kb-section">
                  <div className="kb-section__head">
                    <div className="kb-section__title-row">
                      <Text as="h2" variant="subtitle-md-bold" className="kb-section__title">
                        Файлы
                      </Text>
                      <FolderSortControl value={filters} onChange={setFilters} />
                    </div>
                    <div className="kb-section__head-actions">
                      <ViewModeToggle value={filesView} onChange={setFilesView} />
                    </div>
                  </div>
                  {filesView === 'list' ? (
                    <div className="kb-file-grid kb-file-grid--list">
                      {docs.map((doc) => (
                        <DocumentFileCard key={doc.id} doc={doc} previewQueue={docs} />
                      ))}
                    </div>
                  ) : (
                    <div className="kb-file-preview-grid">
                      {docs.map((doc) => (
                        <DocumentTile key={doc.id} doc={doc} previewQueue={docs} />
                      ))}
                    </div>
                  )}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
