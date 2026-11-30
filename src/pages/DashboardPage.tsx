import { useMemo, useState } from 'react';
import { Icon, Input, Text } from 'ic-kit';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { FolderCard } from '@/components/docs/FolderCard';
import { DashboardProfile } from '@/components/home/DashboardProfile';
import { MixedItemsRow } from '@/components/home/MixedItemsRow';
import { SectionTitleLink } from '@/components/home/SectionTitleLink';
import { matchesNameQuery } from '@/components/home/SectionQuickSearch';
import {
  folderStatsForRole,
  frequentItemsForRole,
  getDocument,
  recentDocumentsForRole,
  recentFoldersForRole,
  uploadedItemsForRole,
  type FrequentEntry,
} from '@/lib/corpus';
import { CURRENT_USER } from '@/lib/currentUser';
import { useApp } from '@/state/AppContext';

export function DashboardPage() {
  const { role, favoriteDocIds, favoriteFolderIds } = useApp();
  const [query, setQuery] = useState('');
  const q = query.trim();

  const frequent = useMemo(() => frequentItemsForRole(role), [role]);
  const recentFolders = useMemo(() => recentFoldersForRole(role), [role]);
  const recent = useMemo(() => recentDocumentsForRole(role), [role]);
  const uploaded = useMemo(() => uploadedItemsForRole(role), [role]);
  const favorites = useMemo(() => {
    const folders: FrequentEntry[] = favoriteFolderIds
      .map((id) => folderStatsForRole(id, role))
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .map((folder) => ({ kind: 'folder' as const, folder }));
    const docs: FrequentEntry[] = favoriteDocIds
      .map((id) => getDocument(id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((document) => ({ kind: 'document' as const, document }));
    return [...folders, ...docs];
  }, [favoriteDocIds, favoriteFolderIds, role]);

  const filteredFolders = useMemo(
    () => recentFolders.filter((folder) => matchesNameQuery(folder.name, q)).slice(0, 4),
    [recentFolders, q],
  );

  const filteredUploaded = useMemo(
    () =>
      uploaded
        .filter((item) =>
          matchesNameQuery(item.kind === 'folder' ? item.folder.name : item.document.title, q),
        )
        .slice(0, 4),
    [uploaded, q],
  );

  const filteredRecent = useMemo(
    () => recent.filter((doc) => matchesNameQuery(doc.title, q)).slice(0, 8),
    [recent, q],
  );

  const filteredFrequent = useMemo(
    () =>
      frequent
        .filter((item) =>
          matchesNameQuery(item.kind === 'folder' ? item.folder.name : item.document.title, q),
        )
        .slice(0, 4),
    [frequent, q],
  );

  const filteredFavorites = useMemo(
    () =>
      favorites
        .filter((item) =>
          matchesNameQuery(item.kind === 'folder' ? item.folder.name : item.document.title, q),
        )
        .slice(0, 4),
    [favorites, q],
  );

  const firstName = CURRENT_USER.fullName.split(' ')[0] ?? 'Константин';

  return (
    <div className="kb-page kb-page--dashboard">
      <div className="kb-dashboard">
        <div className="kb-dashboard__main">
          <div className="kb-dashboard__intro">
            <Text as="h1" variant="heading-h4" className="kb-dashboard__title">
              Привет, {firstName}!
            </Text>
            <Text as="p" variant="body-lg" color="secondary" className="kb-dashboard__lead">
              Это ваш дашборд в Базе знаний. Ищите по названию и просматривайте актуальные файлы с
              помощью превью.
            </Text>
          </div>

          <div className="kb-dashboard-search">
            <Input
              size="md"
              fullWidth
              placeholder="Поиск по названию файла"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              startIcon={
                <Icon path="System Devices/MagnifyingGlass" size={18} weight="regular" aria-hidden />
              }
              aria-label="Поиск по названию файла"
            />
          </div>

          <section className="kb-section">
            <SectionTitleLink title="Недавние файлы" to="/library/recent-files" />
            <div className="kb-section-preview">
              {filteredRecent.length === 0 ? (
                <Text as="p" variant="body-md" color="secondary">
                  Ничего не найдено
                </Text>
              ) : (
                <div className="kb-file-grid kb-file-grid--rows-2">
                  {filteredRecent.map((doc) => (
                    <DocumentFileCard
                      key={doc.id}
                      doc={doc}
                      openedAt={doc.openedAt}
                      previewQueue={filteredRecent}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="kb-section">
            <SectionTitleLink title="Недавние папки" to="/library/recent-folders" />
            <div className="kb-section-preview">
              {filteredFolders.length === 0 ? (
                <Text as="p" variant="body-md" color="secondary">
                  Ничего не найдено
                </Text>
              ) : (
                <div className="kb-folder-grid kb-folder-grid--row">
                  {filteredFolders.map((folder) => (
                    <FolderCard key={folder.id} folder={folder} />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="kb-section">
            <SectionTitleLink title="Ваши файлы и папки" to="/library/uploaded" />
            <div className="kb-section-preview">
              <MixedItemsRow items={filteredUploaded} wrap emptyLabel="Ничего не найдено" />
            </div>
          </section>

          <section className="kb-section">
            <SectionTitleLink title="Мои файлы и папки" to="/favorites" />
            <div className="kb-section-preview">
              <MixedItemsRow
                items={filteredFavorites}
                wrap
                emptyLabel={q ? 'Ничего не найдено' : 'Пока пусто — добавьте файлы звёздочкой'}
              />
            </div>
          </section>

          <section className="kb-section">
            <SectionTitleLink title="Популярные" to="/popular" />
            <div className="kb-section-preview">
              <MixedItemsRow items={filteredFrequent} wrap emptyLabel="Ничего не найдено" />
            </div>
          </section>
        </div>

        <aside className="kb-dashboard__aside" aria-label="Профиль">
          <DashboardProfile />
        </aside>
      </div>
    </div>
  );
}
