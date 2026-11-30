import {
  folderStatsForRole,
  frequentItemsForRole,
  getDocument,
  type FolderStats,
} from '@/lib/corpus';
import type { Document, RoleId } from '@/types/knowledge';

export type CollectionSearchScope = 'favorites' | 'popular';

export const COLLECTION_SEARCH_META: Record<
  CollectionSearchScope,
  { label: string; backTo: string; draftKey: string }
> = {
  favorites: {
    label: 'Мои файлы и папки',
    backTo: '/favorites',
    draftKey: 'scope:favorites',
  },
  popular: {
    label: 'Популярные',
    backTo: '/popular',
    draftKey: 'scope:popular',
  },
};

export function isCollectionSearchScope(value: string): value is CollectionSearchScope {
  return value === 'favorites' || value === 'popular';
}

function matchesQuery(haystack: string, query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;
  const first = q.split(/\s+/)[0] ?? q;
  return haystack.toLowerCase().includes(first);
}

/** Keyword-поиск по избранным папкам/файлам. */
export function searchFavorites(
  query: string,
  role: RoleId,
  favoriteFolderIds: string[],
  favoriteDocIds: string[],
): { folders: FolderStats[]; docs: Document[] } {
  const folders = favoriteFolderIds
    .map((id) => folderStatsForRole(id, role))
    .filter((f): f is FolderStats => Boolean(f))
    .filter((f) => matchesQuery(f.name, query));

  const docs = favoriteDocIds
    .map((id) => getDocument(id))
    .filter((d): d is Document => Boolean(d))
    .filter((d) => matchesQuery(`${d.title} ${d.body} ${d.tags.join(' ')}`, query));

  return { folders, docs };
}

/** Keyword-поиск по популярным папкам/файлам. */
export function searchPopular(
  query: string,
  role: RoleId,
): { folders: FolderStats[]; docs: Document[] } {
  const items = frequentItemsForRole(role);
  const folders = items
    .filter((item): item is Extract<typeof item, { kind: 'folder' }> => item.kind === 'folder')
    .map((item) => folderStatsForRole(item.folder.id, role))
    .filter((f): f is FolderStats => Boolean(f))
    .filter((f) => matchesQuery(f.name, query));

  const docs = items
    .filter((item): item is Extract<typeof item, { kind: 'document' }> => item.kind === 'document')
    .map((item) => item.document)
    .filter((d) => matchesQuery(`${d.title} ${d.body} ${d.tags.join(' ')}`, query));

  return { folders, docs };
}
