import { getDocument, getFolder } from '@/lib/corpus';
import { MEETINGS } from '@/mocks/meetings';
import type { KbNotification } from '@/mocks/notifications';
import type { Document } from '@/types/knowledge';

export type NotificationNavTarget = {
  /** Куда вести в роутере. */
  pathname: string;
  /** Документ для открытия превью (если есть). */
  document: Document | null;
};

/** Резолвит уведомление в существующую папку/файл мок-корпуса. */
export function resolveNotificationNav(item: KbNotification): NotificationNavTarget {
  if (item.kind === 'favorite_file_updated' || item.kind === 'favorite_file_comment') {
    const document = getDocument(item.documentId) ?? null;
    if (document && getFolder(document.folderId)) {
      return {
        pathname: `/folder/${document.folderId}`,
        document,
      };
    }
    return { pathname: '/favorites', document: null };
  }

  if (item.kind === 'favorite_folder_files') {
    const folder = getFolder(item.folderId);
    if (folder) {
      return { pathname: `/folder/${folder.id}`, document: null };
    }
    return { pathname: '/favorites', document: null };
  }

  const meeting = MEETINGS.find((m) => m.id === item.meetingId);
  const knowledgeId = meeting?.knowledgeDocId;
  const document = knowledgeId ? getDocument(knowledgeId) ?? null : null;
  if (document && getFolder(document.folderId)) {
    return {
      pathname: `/folder/${document.folderId}`,
      document,
    };
  }

  return { pathname: '/', document: null };
}

export function notificationHref(item: KbNotification): string {
  const { pathname, document } = resolveNotificationNav(item);
  if (document) return `${pathname}?doc=${encodeURIComponent(document.id)}`;
  return pathname;
}
