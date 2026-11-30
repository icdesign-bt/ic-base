import type { RoleId } from '@/types/knowledge';

export type RoleOption = {
  id: RoleId;
  label: string;
  description: string;
};

export const ROLES: RoleOption[] = [
  {
    id: 'admin',
    label: 'Администратор',
    description: 'Полный доступ: файлы, папки и администрирование',
  },
  {
    id: 'dept_head',
    label: 'Руководитель управления',
    description: 'Видит всё; управляет только «Цифровое развитие»',
  },
  {
    id: 'user',
    label: 'Пользователь',
    description: 'Только папки и файлы, к которым выдан доступ',
  },
];

export const DEFAULT_ROLE: RoleId = 'admin';

/** Корень управления, где руководитель может создавать/удалять/редактировать. */
export const DEPT_HEAD_MANAGE_ROOT_ID = 'fld-design';
