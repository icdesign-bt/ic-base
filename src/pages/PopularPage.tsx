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
import { frequentItemsForRole } from '@/lib/corpus';
import {
  DEFAULT_FOLDER_FILTERS,
  type FolderFilterState,
} from '@/lib/folderFilters';
import { useApp } from '@/state/AppContext';

export function PopularPage() {
  const { role, showToast } = useApp();
  const isNarrow = useMediaQuery('(max-width: 960px)');
  const [filters, setFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [treeOpen, setTreeOpen] = useState(false);
  const [filesView, setFilesView] = useState<ViewMode>('grid');
  const [archiveJob, setArchiveJob] = useState<{ fileName: string; count: number } | null>(
    null,
  );
  const pageRef = useRef<HTMLDivElement>(null);

  const items = useMemo(() => frequentItemsForRole(role), [role]);

  const foldersAll = useMemo(
    () =>
      items
        .filter((item): item is Extract<typeof item, { kind: 'folder' }> => item.kind === 'folder')
        .map((item) => item.folder),
    [items],
  );

  const docsAll = useMemo(
    () =>
      items
        .filter((item): item is Extract<typeof item, { kind: 'document' }> => item.kind === 'document')
        .map((item) => item.document),
    [items],
  );

  const docs = useFilteredDocs(docsAll, filters);
  const visibleDocIds = useMemo(() => docs.map((d) => d.id), [docs]);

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
    enabled: docs.length > 0 && !archiveJob,
  });

  const emptyBase = items.length === 0;
  const emptyFiltered = foldersAll.length === 0 && docs.length === 0;

  return (
    <div
      ref={pageRef}
      className={`kb-page kb-page--popular${marqueeRect ? ' is-marquee-selecting' : ''}`}
    >
      <div className="kb-page__heading kb-page__heading--favorites">
        <Text as="h1" variant="heading-h4" className="kb-page__title">
          Популярные
        </Text>
        <div className="kb-folder-toolbar" role="toolbar" aria-label="Действия в популярных">
          {isNarrow ? (
            <IconButton
              className="kb-folder-toolbar__icon-btn"
              aria-label="Структура популярных"
              size="md"
              color="primary"
              variant="outlined"
              icon={<Icon path="Office & Editing/ListBullets" size={18} weight="regular" />}
              onClick={() => setTreeOpen(true)}
            />
          ) : null}
          <CollectionSearch scope="popular" />
          <FolderFilters docs={docsAll} value={filters} onChange={setFilters} variant="button" />
        </div>
        <FolderFilters docs={docsAll} value={filters} onChange={setFilters} variant="chips" />
      </div>

      <div className="kb-folder-body">
        {!isNarrow ? (
          <FavoritesTreeNav
            title="Популярные"
            folders={foldersAll}
            emptyLabel="Нет популярных папок"
            ariaLabel="Популярные папки"
          />
        ) : null}

        {isNarrow && treeOpen ? (
          <>
            <button
              type="button"
              className="kb-folder-tree__backdrop"
              aria-label="Закрыть дерево"
              onClick={() => setTreeOpen(false)}
            />
            <FavoritesTreeNav
              title="Популярные"
              folders={foldersAll}
              emptyLabel="Нет популярных папок"
              ariaLabel="Популярные папки"
              mobileOpen
              onCloseMobile={() => setTreeOpen(false)}
            />
          </>
        ) : null}

        <div className="kb-folder-main">
          {emptyBase ? (
            <EmptyState
              title="Пока пусто"
              description="Популярные материалы появятся после работы с файлами и папками."
            />
          ) : emptyFiltered ? (
            <EmptyState
              title="Ничего не найдено"
              description="Сбросьте фильтры или измените условия."
            />
          ) : (
            <>
              {foldersAll.length > 0 ? (
                <section className="kb-section">
                  <Text as="h2" variant="subtitle-md-bold">
                    Папки
                  </Text>
                  <div className="kb-folder-grid">
                    {foldersAll.map((folder) => (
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
                        {docs.length !== docsAll.length
                          ? ` · ${docs.length} из ${docsAll.length}`
                          : ''}
                      </Text>
                      <FolderSortControl value={filters} onChange={setFilters} />
                    </div>
                    <div className="kb-section__head-actions">
                      <button
                        type="button"
                        className="kb-linkish"
                        onClick={toggleSelectAll}
                        disabled={docs.length === 0}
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
              fileName: `популярные-${selectionCount}.zip`,
              count: selectionCount,
            });
          }}
          onClear={clearSelection}
        />
      ) : null}

      <ArchivePrepareDialog
        open={Boolean(archiveJob)}
        fileName={archiveJob?.fileName ?? 'популярные.zip'}
        fileCount={archiveJob?.count ?? 0}
        onDone={() => {
          const name = archiveJob?.fileName ?? 'популярные.zip';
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
