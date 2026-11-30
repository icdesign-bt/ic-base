import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, Icon, IconButton, Text } from 'ic-kit';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { DocumentTile } from '@/components/docs/DocumentTile';
import { CreateFolderModal, type CreateFolderMode } from '@/components/docs/CreateFolderModal';
import { EditFolderModal } from '@/components/docs/EditFolderModal';
import { FolderBreadcrumbs } from '@/components/docs/FolderBreadcrumbs';
import { FolderCard } from '@/components/docs/FolderCard';
import { FolderFilters, useFilteredDocs } from '@/components/docs/FolderFilters';
import { ArchivePrepareDialog } from '@/components/docs/ArchivePrepareDialog';
import { FolderSelectionBar } from '@/components/docs/FolderSelectionBar';
import { FolderSortControl } from '@/components/docs/FolderSortControl';
import { FolderToolbar } from '@/components/docs/FolderToolbar';
import { FolderTreeNav } from '@/components/docs/FolderTreeNav';
import { UploadWizard } from '@/components/docs/UploadWizard';
import { ViewModeToggle, type ViewMode } from '@/components/docs/ViewModeToggle';
import { useDocSelection } from '@/hooks/useDocSelection';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import {
  canManageFolder,
  folderCreateActionLabel,
  folderStatsForRole,
  getDocument,
  getFolder,
  hiddenInFolderCounts,
  isOwnedFolder,
  listChildFoldersForRole,
  listDocumentsForRole,
} from '@/lib/corpus';
import { removeOverlayEntities } from '@/lib/corpusOverlay';
import { countLabel } from '@/lib/format';
import {
  DEFAULT_FOLDER_FILTERS,
  type FolderFilterState,
} from '@/lib/folderFilters';
import { useApp } from '@/state/AppContext';

type Props = {
  uploadOpen?: boolean;
};

const FOLDER_COL_MIN = 180;
const FOLDER_GAP = 12;

export function FolderPage({ uploadOpen = false }: Props) {
  const { folderId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    role,
    showToast,
    bumpCorpus,
    corpusRevision,
    isFolderFavorite,
    toggleFolderFavorite,
    openPreview,
  } = useApp();
  const isNarrow = useMediaQuery('(max-width: 960px)');
  const [filesView, setFilesView] = useState<ViewMode>('grid');
  const [filters, setFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [archiveJob, setArchiveJob] = useState<{ fileName: string; count: number } | null>(
    null,
  );
  const [wizardOpen, setWizardOpen] = useState(uploadOpen);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [treeOpen, setTreeOpen] = useState(false);
  const [showAllFolders, setShowAllFolders] = useState(false);
  const [folderCols, setFolderCols] = useState(4);
  const pageRef = useRef<HTMLDivElement>(null);
  const folderGridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFilters(DEFAULT_FOLDER_FILTERS);
    setTreeOpen(false);
    setShowAllFolders(false);
    setEditOpen(false);
  }, [folderId]);

  useEffect(() => {
    setWizardOpen(uploadOpen);
  }, [uploadOpen, folderId]);

  const folder = getFolder(folderId);
  const childFolders = useMemo(
    () =>
      listChildFoldersForRole(folderId, role)
        .map((f) => folderStatsForRole(f.id, role))
        .filter((f): f is NonNullable<typeof f> => Boolean(f)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- corpusRevision refreshes overlay
    [folderId, role, corpusRevision],
  );

  const docs = useMemo(
    () => listDocumentsForRole(role).filter((d) => d.folderId === folderId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [folderId, role, corpusRevision],
  );

  /** Deep-link из уведомлений: /folder/:id?doc=doc-… */
  useEffect(() => {
    const docId = searchParams.get('doc');
    if (!docId || !folder) return;
    const doc = getDocument(docId);
    if (!doc || doc.folderId !== folderId) return;
    openPreview(doc, docs);
    const next = new URLSearchParams(searchParams);
    next.delete('doc');
    setSearchParams(next, { replace: true });
  }, [folderId, folder, searchParams, setSearchParams, openPreview, docs]);

  useEffect(() => {
    const el = folderGridRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const cols = Math.max(1, Math.floor((w + FOLDER_GAP) / (FOLDER_COL_MIN + FOLDER_GAP)));
      setFolderCols(cols);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [folderId, childFolders.length]);

  const filteredDocs = useFilteredDocs(docs, filters);
  const empty = childFolders.length === 0 && docs.length === 0;
  const visibleDocIds = useMemo(() => filteredDocs.map((d) => d.id), [filteredDocs]);

  const {
    selectedDocIds,
    selectionCount,
    marqueeRect,
    isSelected,
    allSelected: allFilteredSelected,
    toggleDoc,
    clearSelection,
    toggleSelectAll,
  } = useDocSelection({
    visibleIds: visibleDocIds,
    containerRef: pageRef,
    enabled: filteredDocs.length > 0 && !archiveJob,
  });

  const folderLimit = folderCols * 2;
  const visibleFolders = showAllFolders ? childFolders : childFolders.slice(0, folderLimit);
  const hasMoreFolders = childFolders.length > folderLimit;

  const openUpload = () => {
    setWizardOpen(true);
    if (!uploadOpen) navigate(`/folder/${folderId}/upload`, { replace: true });
  };

  const closeUpload = () => {
    setWizardOpen(false);
    if (uploadOpen || window.location.pathname.endsWith('/upload')) {
      navigate(`/folder/${folderId}`, { replace: true });
    }
  };

  if (!folder) {
    return (
      <div className="kb-page">
        <EmptyState title="Папка не найдена" description="Проверьте адрес или доступы." />
      </div>
    );
  }

  const fav = isFolderFavorite(folder.id);
  const favLabel = fav ? 'Убрать из избранного' : 'Добавить в избранное';
  const createMode: CreateFolderMode =
    folderCreateActionLabel(folder) === 'Создать раздел' ? 'section' : 'folder';
  const canManage = canManageFolder(folder, role);
  const privateFolder = isOwnedFolder(folder.id);
  const hidden = hiddenInFolderCounts(folder.id, role);
  const hiddenTotal = hidden.hiddenFiles + hidden.hiddenFolders;

  return (
    <div
      ref={pageRef}
      className={`kb-page kb-page--folder${marqueeRect ? ' is-marquee-selecting' : ''}`}
    >
      <div className="kb-page__heading kb-page__heading--folder">
        <FolderBreadcrumbs folderId={folder.id} />
        <Text as="h1" variant="heading-h4" className="kb-page__title">
          <span className="kb-page__title-text">{folder.name}</span>
          <span className="kb-page__title-actions">
            <IconButton
              className={`kb-folder-toolbar__icon-btn kb-folder-toolbar__fav kb-page__title-fav${fav ? ' is-active' : ''}`}
              aria-label={favLabel}
              aria-pressed={fav}
              size="md"
              color="neutral"
              variant="text"
              icon={<Icon path="Communication/Star" size={18} weight={fav ? 'fill' : 'regular'} />}
              onClick={() => toggleFolderFavorite(folder.id)}
            />
            {canManage ? (
              <IconButton
                className="kb-folder-toolbar__icon-btn kb-page__title-edit"
                aria-label="Редактировать папку"
                size="md"
                color="neutral"
                variant="text"
                icon={<Icon path="Design/PencilSimple" size={18} weight="regular" />}
                onClick={() => setEditOpen(true)}
              />
            ) : null}
          </span>
        </Text>
        {privateFolder ? (
          <div className="kb-acl-banner kb-acl-banner--private" role="status">
            <Text as="p" variant="body-sm">
              Все файлы внутри этой папки доступны только вам.
            </Text>
          </div>
        ) : null}
        {hiddenTotal > 0 ? (
          <div className="kb-acl-banner" role="status">
            <Text as="p" variant="body-sm">
              Вам доступно содержимое частично: скрыто{' '}
              {[
                hidden.hiddenFiles > 0
                  ? countLabel(hidden.hiddenFiles, 'файл', 'файла', 'файлов')
                  : null,
                hidden.hiddenFolders > 0
                  ? countLabel(hidden.hiddenFolders, 'папка', 'папки', 'папок')
                  : null,
              ]
                .filter(Boolean)
                .join(' и ')}
              .
            </Text>
          </div>
        ) : null}
        <FolderToolbar
          folder={folder}
          onUpload={openUpload}
          onCreate={() => setCreateOpen(true)}
          onDownloadFolderArchive={() => {
            const n = Math.max(1, docs.length + childFolders.length);
            setArchiveJob({ fileName: `${folder.name}.zip`, count: n });
          }}
          filtersSlot={
            <FolderFilters docs={docs} value={filters} onChange={setFilters} variant="button" />
          }
          treeToggle={
            isNarrow ? (
              <IconButton
                className="kb-folder-toolbar__icon-btn"
                aria-label="Дерево папок"
                size="md"
                color="primary"
                variant="outlined"
                icon={<Icon path="Office & Editing/ListBullets" size={18} weight="regular" />}
                onClick={() => setTreeOpen(true)}
              />
            ) : null
          }
        />
        <FolderFilters docs={docs} value={filters} onChange={setFilters} variant="chips" />
      </div>

      <div className="kb-folder-body">
        {!isNarrow ? <FolderTreeNav currentFolderId={folder.id} /> : null}

        {isNarrow && treeOpen ? (
          <>
            <button
              type="button"
              className="kb-folder-tree__backdrop"
              aria-label="Закрыть дерево"
              onClick={() => setTreeOpen(false)}
            />
            <FolderTreeNav
              currentFolderId={folder.id}
              mobileOpen
              onCloseMobile={() => setTreeOpen(false)}
            />
          </>
        ) : null}

        <div className="kb-folder-main">
          {empty ? (
            <EmptyState
              title="Пусто или нет доступа"
              description="Для этой роли материалы в папке не отображаются."
            />
          ) : (
            <>
              {childFolders.length > 0 ? (
                <section className="kb-section">
                  <Text as="h2" variant="subtitle-md-bold">
                    Папки
                  </Text>
                  <div ref={folderGridRef} className="kb-folder-grid">
                    {visibleFolders.map((child) => (
                      <FolderCard key={child.id} folder={child} />
                    ))}
                  </div>
                  {hasMoreFolders ? (
                    <div className="kb-folder-grid__more">
                      <Button
                        className="kb-show-all"
                        size="sm"
                        color="neutral"
                        variant="text"
                        onClick={() => setShowAllFolders((v) => !v)}
                      >
                        {showAllFolders ? 'Свернуть' : 'Показать все'}
                      </Button>
                    </div>
                  ) : null}
                </section>
              ) : null}

              {docs.length > 0 ? (
                <section className="kb-section">
                  <div className="kb-section__head">
                    <div className="kb-section__title-row">
                      <Text as="h2" variant="subtitle-md-bold" className="kb-section__title">
                        Файлы
                        {filteredDocs.length !== docs.length
                          ? ` · ${filteredDocs.length} из ${docs.length}`
                          : ''}
                      </Text>
                      <FolderSortControl value={filters} onChange={setFilters} />
                    </div>
                    <div className="kb-section__head-actions">
                      <button
                        type="button"
                        className="kb-linkish"
                        onClick={toggleSelectAll}
                        disabled={filteredDocs.length === 0}
                      >
                        {allFilteredSelected ? 'Снять все' : 'Выбрать все'}
                      </button>
                      <ViewModeToggle value={filesView} onChange={setFilesView} />
                    </div>
                  </div>
                  {filteredDocs.length === 0 ? (
                    <EmptyState
                      title="Нет файлов по фильтрам"
                      description="Сбросьте фильтры или измените условия."
                    />
                  ) : filesView === 'list' ? (
                    <div className="kb-file-grid kb-file-grid--list">
                      {filteredDocs.map((doc) => (
                        <DocumentFileCard
                          key={doc.id}
                          doc={doc}
                          previewQueue={filteredDocs}
                          selectable
                          selected={isSelected(doc.id)}
                          onToggleSelect={toggleDoc}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="kb-file-preview-grid">
                      {filteredDocs.map((doc) => (
                        <DocumentTile
                          key={doc.id}
                          doc={doc}
                          previewQueue={filteredDocs}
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
              fileName: `${folder.name}-${selectionCount}.zip`,
              count: selectionCount,
            });
          }}
          onDelete={
            canManage
              ? () => {
                  if (!window.confirm(`Удалить выбранные файлы (${selectionCount})?`)) return;
                  removeOverlayEntities(selectedDocIds, []);
                  bumpCorpus();
                  showToast(`Удалено: ${selectionCount}`);
                  clearSelection();
                }
              : undefined
          }
          onClear={clearSelection}
        />
      ) : null}

      <ArchivePrepareDialog
        open={Boolean(archiveJob)}
        fileName={archiveJob?.fileName ?? `${folder.name}.zip`}
        fileCount={archiveJob?.count ?? 0}
        onDone={() => {
          const name = archiveJob?.fileName ?? `${folder.name}.zip`;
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

      <UploadWizard
        folderId={folder.id}
        open={wizardOpen}
        onClose={closeUpload}
        onImported={(destinationFolderId) => {
          bumpCorpus();
          setWizardOpen(false);
          navigate(`/folder/${destinationFolderId}`, { replace: true });
        }}
      />

      <CreateFolderModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        mode={createMode}
        defaultParentId={createMode === 'section' ? 'fld-root' : folder.id}
        onCreated={(id) => navigate(`/folder/${id}`)}
      />

      <EditFolderModal
        open={editOpen}
        folder={folder}
        onClose={() => setEditOpen(false)}
        onSaved={() => {
          /* corpusRevision already bumped — title/breadcrumbs refresh */
        }}
        onDeleted={(navigateToId) => {
          if (navigateToId === 'fld-root') {
            navigate(`/folders/${folder.scope}`);
          } else {
            navigate(`/folder/${navigateToId}`);
          }
        }}
      />
    </div>
  );
}
