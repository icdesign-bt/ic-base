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
import { frequentItemsForRole } from '@/lib/corpus';
import {
  DEFAULT_FOLDER_FILTERS,
  type FolderFilterState,
} from '@/lib/folderFilters';
import { useApp } from '@/state/AppContext';

export function PopularPage() {
  const { role } = useApp();
  const isNarrow = useMediaQuery('(max-width: 960px)');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [searchOpen, setSearchOpen] = useState(false);
  const [treeOpen, setTreeOpen] = useState(false);
  const [filesView, setFilesView] = useState<ViewMode>('grid');

  const items = useMemo(() => frequentItemsForRole(role), [role]);

  const foldersAll = useMemo(
    () =>
      items
        .filter((item): item is Extract<typeof item, { kind: 'folder' }> => item.kind === 'folder')
        .map((item) => item.folder),
    [items],
  );

  const folders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foldersAll.filter((f) => !q || f.name.toLowerCase().includes(q));
  }, [foldersAll, query]);

  const docsAll = useMemo(
    () =>
      items
        .filter((item): item is Extract<typeof item, { kind: 'document' }> => item.kind === 'document')
        .map((item) => item.document),
    [items],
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

  const emptyBase = items.length === 0;
  const emptyFiltered = folders.length === 0 && docs.length === 0;

  return (
    <div className="kb-page kb-page--popular">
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
          {searchOpen ? (
            <input
              className="kb-favorites-search"
              value={query}
              placeholder="Поиск в популярных"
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
                        {docs.length !== docsAll.length
                          ? ` · ${docs.length} из ${docsAll.length}`
                          : ''}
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
