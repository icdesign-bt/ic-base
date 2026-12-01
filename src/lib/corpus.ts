import { canManageInFolder, canView } from '@/lib/acl';
import { getCorpusOverlay } from '@/lib/corpusOverlay';
import { formatSizeFromKb } from '@/lib/format';
import { DOCUMENTS as BASE_DOCUMENTS, FOLDERS as BASE_FOLDERS } from '@/mocks/corpusData';
import { FREQUENT_ITEMS, type FrequentItem } from '@/mocks/frequent';
import { MY_FOLDERS_ROOT_ID } from '@/mocks/folders';
import { getLastMeeting, MEETINGS } from '@/mocks/meetings';
import { RECENT_DOCUMENTS, RECENT_QUERIES } from '@/mocks/recent';
import { USER_UPLOADED_ITEMS } from '@/mocks/uploaded';
import {
  documentMatchesInnovacapitalYear,
  extractQueryYear,
  matchIntent,
} from '@/scenarios/intents';
import type {
  Document,
  Folder,
  FolderScope,
  Meeting,
  RecentQuery,
  RoleId,
  SearchHit,
  SearchResult,
} from '@/types/knowledge';

function allFolders(): Folder[] {
  const overlay = getCorpusOverlay();
  const removed = new Set(overlay.removedFolderIds);
  const overrides = new Map(overlay.folders.map((f) => [f.id, f]));
  const baseIds = new Set(BASE_FOLDERS.map((f) => f.id));
  const mergedBase = BASE_FOLDERS.map((f) => overrides.get(f.id) ?? f).filter(
    (f) => !removed.has(f.id),
  );
  const created = overlay.folders.filter((f) => !baseIds.has(f.id) && !removed.has(f.id));
  return [...mergedBase, ...created];
}

function allDocuments(): Document[] {
  const overlay = getCorpusOverlay();
  const removed = new Set(overlay.removedDocIds);
  const overrides = new Map(overlay.documents.map((d) => [d.id, d]));
  const baseIds = new Set(BASE_DOCUMENTS.map((d) => d.id));
  const mergedBase = BASE_DOCUMENTS.map((d) => overrides.get(d.id) ?? d).filter(
    (d) => !removed.has(d.id),
  );
  const created = overlay.documents.filter((d) => !baseIds.has(d.id) && !removed.has(d.id));
  return [...mergedBase, ...created];
}

const FOLDER_SCOPE_TITLES: Record<FolderScope, string> = {
  management: 'Папки управлений',
  shared: 'Общие файлы и папки',
};

export type FolderBreadcrumbItem = {
  id: string;
  label: string;
  /** Нет `to` у текущего пункта. */
  to?: string;
};

/** Цепочка: раздел scope → предки → текущая папка (без `fld-root`). */
export function folderBreadcrumbTrail(folderId: string): FolderBreadcrumbItem[] {
  const folder = getFolder(folderId);
  if (!folder) return [];

  const chain: Folder[] = [];
  let cur: Folder | undefined = folder;
  while (cur) {
    chain.unshift(cur);
    cur = cur.parentId ? getFolder(cur.parentId) : undefined;
  }

  const withoutRoot = chain.filter((f) => f.id !== 'fld-root');
  const personal = withoutRoot.some((f) => f.id === MY_FOLDERS_ROOT_ID);

  const items: FolderBreadcrumbItem[] = personal
    ? [
        {
          id: 'scope-my-files',
          label: 'Избранное',
          to: '/favorites',
        },
      ]
    : [
        {
          id: `scope-${folder.scope}`,
          label: FOLDER_SCOPE_TITLES[folder.scope],
          to: `/folders/${folder.scope}`,
        },
      ];

  withoutRoot.forEach((f, index) => {
    const isCurrent = index === withoutRoot.length - 1;
    items.push({
      id: f.id,
      label: f.name,
      to: isCurrent ? undefined : `/folder/${f.id}`,
    });
  });

  return items;
}

export type FolderStats = Folder & {
  fileCount: number;
  folderCount: number;
  sizeLabel: string;
};

export type FrequentEntry =
  | { kind: 'folder'; folder: FolderStats }
  | { kind: 'document'; document: Document };

/** Документы из смешанного списка (для очереди превью). */
export function documentsFromMixed(items: FrequentEntry[]): Document[] {
  return items
    .filter((item): item is { kind: 'document'; document: Document } => item.kind === 'document')
    .map((item) => item.document);
}

export function getFolder(id: string): Folder | undefined {
  return allFolders().find((f) => f.id === id);
}

/** Папка лежит в поддереве rootId (включая сам root). */
export function isFolderUnder(folderId: string, rootId: string): boolean {
  let cur: Folder | undefined = getFolder(folderId);
  while (cur) {
    if (cur.id === rootId) return true;
    cur = cur.parentId ? getFolder(cur.parentId) : undefined;
  }
  return false;
}

/** Личная папка пользователя (раздел «Мои файлы и папки» / загруженные). */
export function isOwnedFolder(folderId: string): boolean {
  if (isFolderUnder(folderId, MY_FOLDERS_ROOT_ID)) return true;
  return USER_UPLOADED_ITEMS.some(
    (item) => item.kind === 'folder' && item.folderId === folderId,
  );
}

/** Подпапки в «Мои папки» для сайдбара раздела. */
export function listMyFolders(role: RoleId): Folder[] {
  return listChildFoldersForRole(MY_FOLDERS_ROOT_ID, role);
}

/** Можно ли загружать / создавать / удалять / редактировать в папке. */
export function canManageFolder(folder: Folder, role: RoleId): boolean {
  if (!canView(folder.acl, role)) return false;
  return canManageInFolder(folder.id, role, isFolderUnder);
}

/** Сколько сущностей в папке скрыто ACL от роли (для баннера пользователю). */
export function hiddenInFolderCounts(
  folderId: string,
  role: RoleId,
): { hiddenFiles: number; hiddenFolders: number } {
  if (role !== 'user') return { hiddenFiles: 0, hiddenFolders: 0 };

  const allChildFolders = allFolders().filter((f) => f.parentId === folderId);
  const allChildDocs = allDocuments().filter((d) => d.folderId === folderId);

  const visibleFolders = allChildFolders.filter((f) => canView(f.acl, role));
  const visibleDocs = allChildDocs.filter(
    (d) => canView(d.acl, role) && canView(getFolder(d.folderId)?.acl ?? [], role),
  );

  return {
    hiddenFiles: Math.max(0, allChildDocs.length - visibleDocs.length),
    hiddenFolders: Math.max(0, allChildFolders.length - visibleFolders.length),
  };
}

/**
 * Подпись действия создания: в корне — раздел, внутри раздела — папка.
 */
export function folderCreateActionLabel(folder: Folder): string {
  if (!folder.parentId || folder.id === 'fld-root') return 'Создать раздел';
  return 'Создать папку';
}

export function getDocument(id: string): Document | undefined {
  return allDocuments().find((d) => d.id === id);
}

export function listDocumentsForRole(role: RoleId): Document[] {
  return allDocuments().filter(
    (d) => canView(d.acl, role) && canView(getFolder(d.folderId)?.acl ?? [], role),
  );
}

export function listFoldersForRole(role: RoleId): Folder[] {
  return allFolders().filter((f) => canView(f.acl, role));
}

/** Папки верхнего уровня в сайдбаре. */
export function listRootFoldersForRole(role: RoleId): Folder[] {
  return listFoldersForRole(role).filter(
    (f) => f.parentId === 'fld-root' && f.id !== MY_FOLDERS_ROOT_ID,
  );
}

/** Подпапки внутри папки (с учётом ACL). */
export function listChildFoldersForRole(parentId: string, role: RoleId): Folder[] {
  return listFoldersForRole(role).filter((f) => f.parentId === parentId);
}

export function folderStatsForRole(folderId: string, role: RoleId): FolderStats | null {
  return folderStats(folderId, role);
}

export function listMeetingsForRole(role: RoleId): Meeting[] {
  return MEETINGS.filter((m) => canView(m.acl, role));
}

export type RecentDocumentEntry = Document & { openedAt: string };

export type RecentFolderEntry = FolderStats & {
  openedAt: string;
};

export function recentDocumentsForRole(role: RoleId): RecentDocumentEntry[] {
  return RECENT_DOCUMENTS.map((r) => {
    const doc = getDocument(r.documentId);
    if (!doc) return null;
    if (!canView(doc.acl, role) || !canView(getFolder(doc.folderId)?.acl ?? [], role)) return null;
    return { ...doc, openedAt: r.openedAt };
  })
    .filter((d): d is RecentDocumentEntry => Boolean(d))
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}

/** Папки, с которыми недавно работали (по recent documents), слева — самые свежие. */
export function recentFoldersForRole(role: RoleId): RecentFolderEntry[] {
  const recent = recentDocumentsForRole(role);
  const firstOpen = new Map<string, string>();
  for (const doc of recent) {
    if (!firstOpen.has(doc.folderId)) firstOpen.set(doc.folderId, doc.openedAt);
  }

  return [...firstOpen.entries()]
    .map(([folderId, openedAt]) => {
      const folder = folderStats(folderId, role);
      if (!folder) return null;
      return { ...folder, openedAt };
    })
    .filter((f): f is RecentFolderEntry => Boolean(f))
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt));
}

export function recentQueries(): RecentQuery[] {
  return RECENT_QUERIES;
}

export function descendantFolderIds(rootId: string): string[] {
  const ids = [rootId];
  const queue = [rootId];
  const folders = allFolders();
  while (queue.length) {
    const id = queue.shift()!;
    for (const f of folders) {
      if (f.parentId === id) {
        ids.push(f.id);
        queue.push(f.id);
      }
    }
  }
  return ids;
}

function folderStats(folderId: string, role: RoleId): FolderStats | null {
  const folder = getFolder(folderId);
  if (!folder || !canView(folder.acl, role)) return null;

  const folderCount = listFoldersForRole(role).filter((f) => f.parentId === folderId).length;
  const treeIds = new Set(descendantFolderIds(folderId));
  const docs = listDocumentsForRole(role).filter((d) => treeIds.has(d.folderId));
  const totalKb = docs.reduce((sum, d) => {
    if (typeof d.sizeBytes === 'number' && Number.isFinite(d.sizeBytes)) {
      return sum + d.sizeBytes / 1024;
    }
    const n = Number.parseFloat(d.sizeLabel.replace(',', '.').replace(/[^\d.]/g, ''));
    if (Number.isNaN(n)) return sum;
    if (/гб/i.test(d.sizeLabel)) return sum + n * 1024 * 1024;
    if (/мб/i.test(d.sizeLabel)) return sum + n * 1024;
    return sum + n;
  }, 0);
  const sizeLabel = formatSizeFromKb(totalKb);
  return { ...folder, fileCount: docs.length, folderCount, sizeLabel };
}

function resolveMixedItems(items: FrequentItem[], role: RoleId): FrequentEntry[] {
  const out: FrequentEntry[] = [];
  for (const item of items) {
    if (item.kind === 'folder') {
      const folder = folderStats(item.folderId, role);
      if (folder) out.push({ kind: 'folder', folder });
      continue;
    }
    const document = getDocument(item.documentId);
    if (
      document &&
      canView(document.acl, role) &&
      canView(getFolder(document.folderId)?.acl ?? [], role)
    ) {
      out.push({ kind: 'document', document });
    }
  }
  return out;
}

/** Часто используемые: папки и файлы в одном ряду (мок-порядок). */
export function frequentItemsForRole(role: RoleId): FrequentEntry[] {
  return resolveMixedItems(FREQUENT_ITEMS, role);
}

/** «Ваши файлы и папки»: созданные / загруженные пользователем папки и файлы. */
export function uploadedItemsForRole(role: RoleId): FrequentEntry[] {
  return resolveMixedItems(USER_UPLOADED_ITEMS, role);
}

export function lastMeetingSummary(role: RoleId): Meeting | null {
  const last = getLastMeeting();
  return canView(last.acl, role) ? last : null;
}

export function mentionsForRole(role: RoleId) {
  return listMeetingsForRole(role).flatMap((m) =>
    m.mentions.map((mention) => ({ ...mention, meetingTitle: m.title })),
  );
}

export type SearchDocumentsOptions = {
  /** Ограничить выдачу деревом папки (сама + подпапки). Без сценариев ассистента. */
  folderId?: string;
  /** Документы из избранного поднимаются в выдаче. */
  boostDocumentIds?: string[];
};

export type SearchFoldersOptions = {
  /** Искать только среди потомков папки (без самой корневой). */
  folderId?: string;
};

/** Keyword-поиск папок по имени (с ACL и опциональным скоупом дерева). */
export function searchFolders(
  query: string,
  role: RoleId,
  options?: SearchFoldersOptions,
): FolderStats[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const scopeId = options?.folderId?.trim() || undefined;
  let folders = listFoldersForRole(role).filter((f) => f.id !== 'fld-root');

  if (scopeId) {
    const treeIds = new Set(descendantFolderIds(scopeId));
    treeIds.delete(scopeId);
    folders = folders.filter((f) => treeIds.has(f.id));
  }

  const first = q.split(/\s+/)[0] ?? q;
  return folders
    .filter((f) => f.name.toLowerCase().includes(first))
    .map((f) => folderStats(f.id, role))
    .filter((f): f is FolderStats => Boolean(f))
    .sort((a, b) => {
      const aFull = a.name.toLowerCase().includes(q) ? 1 : 0;
      const bFull = b.name.toLowerCase().includes(q) ? 1 : 0;
      return bFull - aFull || a.name.localeCompare(b.name, 'ru');
    });
}

/** Поиск: intent → фиксированная выдача + ACL-meta; иначе keyword по body/title. */
export function searchDocuments(
  query: string,
  role: RoleId,
  options?: SearchDocumentsOptions,
): SearchResult {
  const folderId = options?.folderId?.trim() || undefined;
  let visible = listDocumentsForRole(role);
  if (folderId) {
    const treeIds = new Set(descendantFolderIds(folderId));
    visible = visible.filter((d) => treeIds.has(d.folderId));
  }

  // Внутри папки — только keyword, без увода в умные сценарии.
  const intent = folderId ? null : matchIntent(query);
  const boost = new Set(options?.boostDocumentIds ?? []);

  if (intent) {
    const year = intent.id === 'innovacapital' ? extractQueryYear(query) : null;
    const intentIds = year
      ? intent.searchDocumentIds.filter((id) => documentMatchesInnovacapitalYear(id, year))
      : intent.searchDocumentIds;
    const intentLabel = year ? `${intent.label} · ${year}` : intent.label;

    const hits = intentIds
      .map((id, index) => {
        const doc = visible.find((d) => d.id === id);
        if (!doc) return null;
        const snippet = doc.body.slice(0, 160) + (doc.body.length > 160 ? '…' : '');
        const base = 1 - index * 0.08;
        const favored = boost.has(id);
        return {
          documentId: doc.id,
          score: Math.min(1, base + (favored ? 0.12 : 0)),
          snippet,
          reason: favored
            ? `Сценарий: ${intentLabel} · в избранном`
            : `Сценарий: ${intentLabel}`,
        } satisfies SearchHit;
      })
      .filter((h): h is SearchHit => h !== null)
      .sort((a, b) => b.score - a.score);

    const hiddenByAcl = intentIds.filter(
      (id) => !visible.some((d) => d.id === id) && Boolean(getDocument(id)),
    ).length;

    return {
      hits,
      intentId: intent.id,
      intentLabel,
      hiddenByAcl,
    };
  }

  const q = query.toLowerCase().trim();
  const hits = visible
    .map((doc) => {
      const hay = `${doc.title} ${doc.body} ${doc.tags.join(' ')}`.toLowerCase();
      if (!q) return null;
      const first = q.split(/\s+/)[0] ?? q;
      if (!hay.includes(first)) return null;
      const favored = boost.has(doc.id);
      const base = hay.includes(q) ? 0.7 : 0.4;
      return {
        documentId: doc.id,
        score: Math.min(1, base + (favored ? 0.2 : 0)),
        snippet: doc.body.slice(0, 160) + (doc.body.length > 160 ? '…' : ''),
        reason: favored
          ? folderId
            ? 'Совпадение в папке · в избранном'
            : 'В избранном'
          : folderId
            ? 'Совпадение в папке'
            : 'Совпадение по тексту',
      } satisfies SearchHit;
    })
    .filter((h): h is SearchHit => h !== null)
    .sort((a, b) => b.score - a.score);

  return {
    hits,
    intentId: null,
    intentLabel: null,
    hiddenByAcl: 0,
  };
}

export function corpusStats(role: RoleId) {
  return {
    folders: listFoldersForRole(role).length,
    documents: listDocumentsForRole(role).length,
    meetings: listMeetingsForRole(role).length,
    recentDocs: recentDocumentsForRole(role).length,
    recentQueries: recentQueries().length,
    mentions: mentionsForRole(role).length,
    hiddenDocs: allDocuments().length - listDocumentsForRole(role).length,
  };
}
