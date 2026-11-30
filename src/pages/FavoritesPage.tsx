import { useMemo, useRef, useState } from 'react';
import { EmptyState, Icon, IconButton, Text } from 'ic-kit';
import { ArchivePrepareDialog } from '@/components/docs/ArchivePrepareDialog';
import { CollectionSearch } from '@/components/docs/CollectionSearch';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { DocumentTile } from '@/components/docs/DocumentTile';
import { FavoritesTreeNav } from '@/components/docs/FavoritesTreeNav';
import { FolderCard } from '@/components/docs/FolderCard';
import { FolderFilters, useFilteredDocs } from '@/components/docs/FolderFilters';
import { FolderSelectionBar } from '@/components/docs/FolderSelectionBar';
import { FolderSortControl } from '@/components/docs/FolderSortControl';
import { ViewModeToggle, type ViewMode } from '@/components/docs/ViewModeToggle';
import { useDocSelection } from '@/hooks/useDocSelection';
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
    addDocToFavoriteCollection,
    removeDocFromFavoriteCollection,
    showToast,
  } = useApp();
  const isNarrow = useMediaQuery('(max-width: 960px)');
  const [filters, setFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [treeOpen, setTreeOpen] = useState(false);
  const [filesView, setFilesView] = useState<ViewMode>('grid');
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [archiveJob, setArchiveJob] = useState<{ fileName: string; count: number } | null>(
    null,
  );
  const pageRef = useRef<HTMLDivElement>(null);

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

  const collectionDocsById = useMemo(() => {
    return favoriteCollections.map((collection) => ({
      collection,
      docs: collection.docIds
        .map((id) => getDocument(id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    }));
  }, [favoriteCollections]);

  const visibleDocIds = useMemo(() => {
    const ids = new Set<string>();
    for (const { docs: collectionDocs } of collectionDocsById) {
      for (const doc of collectionDocs) ids.add(doc.id);
    }
    for (const doc of docs) ids.add(doc.id);
    return [...ids];
  }, [collectionDocsById, docs]);

  const {
    selectionCount,
    marqueeRect,
    isSelected,
    allSelected,
    toggleDoc,
    clearSelection,
    toggleSelectAll,
  } = useDocSelection({
    visibleIds: visibleDocIds,
    containerRef: pageRef,
    enabled: visibleDocIds.length > 0 && !archiveJob,
  });

  const emptyBase =
    favoriteFolderIds.length === 0 &&
    favoriteDocIds.length === 0 &&
    favoriteCollections.length === 0;
  const emptyFiltered =
    folders.length === 0 && docs.length === 0 && favoriteCollections.length === 0;

  return (
    <div
      ref={pageRef}
      className={`kb-page kb-page--favorites${marqueeRect ? ' is-marquee-selecting' : ''}`}
    >
      <div className="kb-page__heading kb-page__heading--favorites">
        <Text as="h1" variant="heading-h4" className="kb-page__title">
          Мои файлы и папки
        </Text>
        <div className="kb-folder-toolbar" role="toolbar" aria-label="Действия в моих файлах">
          {isNarrow ? (
            <IconButton
              className="kb-folder-toolbar__icon-btn"
              aria-label="Структура раздела"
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
        {!isNarrow ? <FavoritesTreeNav showCreateFolder /> : null}

        {isNarrow && treeOpen ? (
          <>
            <button
              type="button"
              className="kb-folder-tree__backdrop"
              aria-label="Закрыть дерево"
              onClick={() => setTreeOpen(false)}
            />
            <FavoritesTreeNav
              showCreateFolder
              mobileOpen
              onCloseMobile={() => setTreeOpen(false)}
            />
          </>
        ) : null}

        <div className="kb-folder-main">
          {collectionDocsById.map(({ collection, docs: collectionDocs }) => {
            const candidates = docsAll.filter((d) => !collection.docIds.includes(d.id));
            return (
              <section
                key={collection.id}
                id={`favcol-${collection.id}`}
                className="kb-section kb-favorites-collection"
              >
                <div className="kb-section__head">
                  <div className="kb-section__title-row">
                    <Text as="h2" variant="subtitle-md-bold" className="kb-section__title">
                      {collection.name}
                    </Text>
                  </div>
                  <div className="kb-section__head-actions">
                    <ViewModeToggle value={filesView} onChange={setFilesView} />
                    <button
                      type="button"
                      className="kb-linkish"
                      onClick={() =>
                        setAddingTo((prev) => (prev === collection.id ? null : collection.id))
                      }
                    >
                      {addingTo === collection.id ? 'Скрыть' : 'Добавить файл'}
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
                      <div className="kb-file-grid kb-file-grid--list kb-favorites-add__list">
                        {candidates.map((doc) => (
                          <div key={doc.id} className="kb-favorites-add__row">
                            <DocumentFileCard doc={doc} previewQueue={candidates} />
                            <button
                              type="button"
                              className="kb-linkish"
                              onClick={() => {
                                addDocToFavoriteCollection(collection.id, doc.id);
                                showToast(`«${doc.title}» → ${collection.name}`);
                              }}
                            >
                              Добавить
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
                {collectionDocs.length === 0 ? (
                  <Text as="p" variant="body-sm" color="secondary">
                    Список пуст
                  </Text>
                ) : filesView === 'list' ? (
                  <div className="kb-file-grid kb-file-grid--list">
                    {collectionDocs.map((doc) => (
                      <div key={doc.id} className="kb-favorites-collection-item">
                        <DocumentFileCard
                          doc={doc}
                          previewQueue={collectionDocs}
                          selectable
                          selected={isSelected(doc.id)}
                          onToggleSelect={toggleDoc}
                        />
                        <button
                          type="button"
                          className="kb-favorites-collection-item__remove"
                          aria-label={`Убрать «${doc.title}» из списка`}
                          onClick={() => removeDocFromFavoriteCollection(collection.id, doc.id)}
                        >
                          убрать из списка
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="kb-file-preview-grid">
                    {collectionDocs.map((doc) => (
                      <div key={doc.id} className="kb-favorites-collection-item">
                        <DocumentTile
                          doc={doc}
                          previewQueue={collectionDocs}
                          selectable
                          selected={isSelected(doc.id)}
                          onToggleSelect={toggleDoc}
                        />
                        <button
                          type="button"
                          className="kb-favorites-collection-item__remove"
                          aria-label={`Убрать «${doc.title}» из списка`}
                          onClick={() => removeDocFromFavoriteCollection(collection.id, doc.id)}
                        >
                          убрать из списка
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
              description="Наведите на папку или файл и нажмите звёздочку, чтобы добавить в избранное. Можно создать свой список выше."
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
                      <button
                        type="button"
                        className="kb-linkish"
                        onClick={toggleSelectAll}
                        disabled={visibleDocIds.length === 0}
                      >
                        {allSelected ? 'Снять все' : 'Выбрать все'}
                      </button>
                      <ViewModeToggle value={filesView} onChange={setFilesView} />
                    </div>
                  </div>
                  {filesView === 'list' ? (
                    <div className="kb-file-grid kb-file-grid--list">
                      {docs.map((doc) => (
                        <DocumentFileCard
                          key={doc.id}
                          doc={doc}
                          previewQueue={docs}
                          selectable
                          selected={isSelected(doc.id)}
                          onToggleSelect={toggleDoc}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="kb-file-preview-grid">
                      {docs.map((doc) => (
                        <DocumentTile
                          key={doc.id}
                          doc={doc}
                          previewQueue={docs}
                          selectable
                          selected={isSelected(doc.id)}
                          onToggleSelect={toggleDoc}
                        />
                      ))}
                    </div>
                  )}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>

      {selectionCount > 0 && !archiveJob ? (
        <FolderSelectionBar
          count={selectionCount}
          onDownloadArchive={() => {
            setArchiveJob({
              fileName: `мои-файлы-${selectionCount}.zip`,
              count: selectionCount,
            });
          }}
          onClear={clearSelection}
        />
      ) : null}

      <ArchivePrepareDialog
        open={Boolean(archiveJob)}
        fileName={archiveJob?.fileName ?? 'мои-файлы.zip'}
        fileCount={archiveJob?.count ?? 0}
        onDone={() => {
          const name = archiveJob?.fileName ?? 'мои-файлы.zip';
          const count = archiveJob?.count ?? 0;
          setArchiveJob(null);
          clearSelection();
          showToast(`Скачан «${name}» · ${count} файл(ов)`);
        }}
      />

      {marqueeRect ? (
        <div
          className="kb-marquee-rect"
          style={{
            left: marqueeRect.left,
            top: marqueeRect.top,
            width: marqueeRect.width,
            height: marqueeRect.height,
          }}
          aria-hidden
        />
      ) : null}
    </div>
  );
}
