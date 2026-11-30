/** Управления (группы) для модалки «Настройки доступа». */
export type AccessGroup = {
  id: string;
  label: string;
};

export const ACCESS_GROUPS: AccessGroup[] = [
  { id: 'fld-design', label: 'Цифровое развитие' },
  { id: 'fld-bigdata', label: 'Большие данные' },
  { id: 'fld-analytics', label: 'Аналитика' },
  { id: 'fld-modeling', label: 'Моделирование' },
  { id: 'fld-consulting', label: 'Стратегический консалтинг' },
  { id: 'fld-dev', label: 'Разработка' },
  { id: 'fld-orgdev', label: 'Организационное развитие' },
  { id: 'fld-po', label: 'Продуктовый офис' },
  { id: 'fld-rnd', label: 'RnD и инициативы' },
];

/** Для роли user: считается состоящим в этих группах (мок). */
export const DEMO_USER_GROUP_IDS = ['fld-design', 'fld-po', 'fld-rnd'] as const;
