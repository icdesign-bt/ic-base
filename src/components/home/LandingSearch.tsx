import { useMemo } from 'react';
import { Text } from 'ic-kit';
import { FrequentPreview } from '@/components/home/FrequentPreview';
import { KbSearchBar } from '@/components/home/KbSearchBar';
import { MixedItemsRow } from '@/components/home/MixedItemsRow';
import { SectionTitleLink } from '@/components/home/SectionTitleLink';
import {
  folderStatsForRole,
  frequentItemsForRole,
  getDocument,
  type FrequentEntry,
} from '@/lib/corpus';
import { useApp } from '@/state/AppContext';

/** Поиск на лендинге. */
export function LandingSearch() {
  return (
    <div className="kb-landing-search-wrap">
      <KbSearchBar />
    </div>
  );
}

/** Блок избранного (если есть) и популярных под поиском. */
export function LandingFrequent() {
  const { role, favoriteDocIds, favoriteFolderIds } = useApp();
  const frequent = useMemo(() => frequentItemsForRole(role), [role]);

  const favoriteItems = useMemo(() => {
    const folders: FrequentEntry[] = favoriteFolderIds
      .map((id) => folderStatsForRole(id, role))
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .map((folder) => ({ kind: 'folder' as const, folder }));
    const docs: FrequentEntry[] = favoriteDocIds
      .map((id) => getDocument(id))
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
      .map((document) => ({ kind: 'document' as const, document }));
    return [...folders, ...docs].slice(0, 8);
  }, [favoriteDocIds, favoriteFolderIds, role]);

  return (
    <div className="kb-landing-search__frequent-stack">
      {favoriteItems.length > 0 ? (
        <section className="kb-landing-search__frequent" aria-label="Избранное">
          <SectionTitleLink title="Избранное" to="/favorites" />
          <MixedItemsRow items={favoriteItems} />
        </section>
      ) : null}
      <section className="kb-landing-search__frequent" aria-label="Популярные">
        <Text as="h2" variant="subtitle-md-bold">
          Популярные
        </Text>
        <FrequentPreview items={frequent} />
      </section>
    </div>
  );
}
