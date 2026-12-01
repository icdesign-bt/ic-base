import { isOwnedFolder } from '@/lib/corpus';
import type { RoleId } from '@/types/knowledge';

export type NavItem = {
  to: string;
  label: string;
  icon: string;
  match: (path: string) => boolean;
  /** Если задано — пункт виден только этим ролям. */
  roles?: RoleId[];
};

function folderIdFromPath(path: string): string | null {
  const m = path.match(/^\/folder\/([^/]+)/);
  return m?.[1] ?? null;
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/folders/management',
    label: 'Папки управлений',
    icon: 'Commerce/Buildings',
    match: (path) => path.startsWith('/folders/management'),
  },
  {
    to: '/folders/shared',
    label: 'Общие файлы и папки',
    icon: 'Office & Editing/FolderSimple',
    match: (path) => path.startsWith('/folders/shared'),
  },
  {
    to: '/popular',
    label: 'Популярные',
    icon: 'Math & Finances/TrendUp',
    match: (path) => path.startsWith('/popular') || path.startsWith('/library/frequent'),
  },
  {
    to: '/favorites',
    label: 'Мои файлы и папки',
    icon: 'Communication/Star',
    match: (path) => {
      if (path.startsWith('/favorites')) return true;
      const folderId = folderIdFromPath(path);
      return Boolean(folderId && isOwnedFolder(folderId));
    },
  },
];

export function navItemsForRole(role: RoleId): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
}
