import { useMemo, useState } from 'react';
import { Button, EmptyState, Icon, IconButton, Text } from 'ic-kit';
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
  const { role, favoriteDocIds, favoriteFolderIds } = useApp();
  const isNarrow = useMediaQuery('(max-width: 960px)');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [searchOpen, setSearchOpen] = useState(false);
  const [treeOpen, setTreeOpen] = useState(false);
  const [filesView, setFilesView] = useState<ViewMode>('list');

  const folders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return favoriteFolderIds
      .map((id) => folderStatsForRole(id, role))
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .filter((f) => !q || f.name.toLowerCase().includes(q));
  }, [favoriteFolderIds, role, query]);

  const docsAll = useMemo(
    () =>
      favoriteDocIds
        .map((id) => getDocument(id))
        .filter((d): d is NonNullable<typeof d> => Boolean(d)),
    [favoriteDocIds],
  );

  const docsFiltered = useFilteredDocs(docsAll, filters);
  const docs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docsFiltered;
    return docsFiltered.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [docsFiltered, query]);

  const emptyBase = favoriteFolderIds.length === 0 && favoriteDocIds.length === 0;
  const emptyFiltered = folders.length === 0 && docs.length === 0;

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
          {searchOpen ? (
            <input
              className="kb-favorites-search"
              value={query}
              placeholder="Поиск в избранном"
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => {
                if (!query.trim()) setSearchOpen(false);
              }}
              autoFocus
            />
          ) : (
            <Button
              className="kb-folder-toolbar__btn"
              size="md"
              color="primary"
              variant="outlined"
              startIcon={<Icon path="System Devices/MagnifyingGlass" size={18} weight="regular" />}
              onClick={() => setSearchOpen(true)}
            >
              <span className="kb-folder-toolbar__label">Поиск</span>
            </Button>
          )}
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
          {emptyBase ? (
            <EmptyState
              title="Пока пусто"
              description="Наведите на папку или файл и нажмите звёздочку, чтобы добавить в избранное."
            />
          ) : emptyFiltered ? (
            <EmptyState
              title="Ничего не найдено"
              description="Измените поиск или сбросьте фильтры."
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
