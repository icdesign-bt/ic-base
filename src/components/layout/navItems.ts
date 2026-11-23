export const NAV_ITEMS = [
  {
    to: '/folders/management',
    label: 'Папки управлений',
    icon: 'Commerce/Buildings',
    match: (path: string) => path.startsWith('/folders/management'),
  },
  {
    to: '/folders/shared',
    label: 'Общие файлы и папки',
    icon: 'Office & Editing/FolderSimple',
    match: (path: string) => path.startsWith('/folders/shared'),
  },
  {
    to: '/popular',
    label: 'Популярные',
    icon: 'Math & Finances/TrendUp',
    match: (path: string) => path.startsWith('/popular') || path.startsWith('/library/frequent'),
  },
  {
    to: '/favorites',
    label: 'Избранное',
    icon: 'Communication/Star',
    match: (path: string) => path.startsWith('/favorites'),
  },
] as const;
