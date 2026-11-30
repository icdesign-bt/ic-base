import type { Acl, RoleId } from '@/types/knowledge';
import { DEPT_HEAD_MANAGE_ROOT_ID } from '@/mocks/roles';

/** Пустой ACL = доступно всем. Admin и руководитель видят всё. */
export function canView(acl: Acl, role: RoleId): boolean {
  if (role === 'admin' || role === 'dept_head') return true;
  if (acl.length === 0) return true;
  return acl.includes('user') || acl.includes(role);
}

/** Можно ли открывать «Настройки доступа». */
export function canEditAccess(role: RoleId): boolean {
  return role === 'admin' || role === 'dept_head';
}

/** Админ-раздел в навигации. */
export function canAccessAdmin(role: RoleId): boolean {
  return role === 'admin';
}

/**
 * Можно ли создавать/удалять/загружать/редактировать в папке.
 * Admin — везде; руководитель — только в дереве «Цифровое развитие»; пользователь — нет.
 */
export function canManageInFolder(
  folderId: string,
  role: RoleId,
  isUnderManageRoot: (folderId: string, rootId: string) => boolean,
): boolean {
  if (role === 'admin') return true;
  if (role === 'dept_head') {
    return folderId === DEPT_HEAD_MANAGE_ROOT_ID || isUnderManageRoot(folderId, DEPT_HEAD_MANAGE_ROOT_ID);
  }
  return false;
}
