export type KbNotificationKind = 'favorite_file_updated' | 'favorite_folder_files';

export type KbNotificationBase = {
  id: string;
  title: string;
  href: string;
  createdAt: string;
  /** По умолчанию при первом запуске. */
  defaultUnread: boolean;
};

export type KbNotificationFileUpdated = KbNotificationBase & {
  kind: 'favorite_file_updated';
  documentId: string;
};

export type KbNotificationFolderFiles = KbNotificationBase & {
  kind: 'favorite_folder_files';
  folderId: string;
  body: string;
};

export type KbNotification = KbNotificationFileUpdated | KbNotificationFolderFiles;

/** Моки уведомлений по избранным файлам/папкам.
 *  href ведёт в реальную папку корпуса; для файлов — с ?doc= для превью. */
export const MOCK_NOTIFICATIONS: KbNotification[] = [
  {
    id: 'notif-fav-file-roadmap',
    kind: 'favorite_file_updated',
    title: 'Обновлён файл из избранного',
    documentId: 'doc-po-roadmap',
    href: '/folder/fld-po-roadmaps?doc=doc-po-roadmap',
    createdAt: '2026-11-06T13:40:00+03:00',
    defaultUnread: true,
  },
  {
    id: 'notif-fav-folder-ic',
    kind: 'favorite_folder_files',
    title: 'Новые материалы в избранной папке',
    folderId: 'fld-innovacapital',
    body: 'Добавились новые файлы.',
    href: '/folder/fld-innovacapital',
    createdAt: '2026-11-06T11:15:00+03:00',
    defaultUnread: false,
  },
];
