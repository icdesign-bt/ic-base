import { useEffect, useMemo, useState } from 'react';
import { Breadcrumbs, Dialog, Icon, Input, Select, Text } from 'ic-kit';
import {
  folderBreadcrumbTrail,
  getFolder,
  listChildFoldersForRole,
  listDocumentsForRole,
  listFoldersForRole,
} from '@/lib/corpus';
import { removeOverlayEntities, upsertOverlayFolder } from '@/lib/corpusOverlay';
import { ACCESS_GROUPS } from '@/mocks/accessGroups';
import { useApp } from '@/state/AppContext';
import type { AccessGrant, Acl, Folder } from '@/types/knowledge';

type Props = {
  open: boolean;
  folder: Folder;
  onClose: () => void;
  onSaved: (folderId: string) => void;
  onDeleted: (navigateToId: string) => void;
  /** Стартовый таб при открытии. */
  initialTab?: 'settings' | 'access';
};

type TabId = 'settings' | 'access';

function isDescendantOf(candidateId: string, ancestorId: string, folders: Folder[]): boolean {
  let cur = folders.find((f) => f.id === candidateId);
  while (cur?.parentId) {
    if (cur.parentId === ancestorId) return true;
    cur = folders.find((f) => f.id === cur!.parentId);
  }
  return false;
}

function grantToAcl(grant: AccessGrant): Acl {
  if (grant.mode === 'everyone') return [];
  if (grant.mode === 'group' || grant.mode === 'user') return ['admin', 'dept_head', 'user'];
  return [];
}

function initialGrant(acl: Acl): AccessGrant {
  if (acl.length === 0) return { mode: 'everyone' };
  return { mode: 'group', groupId: ACCESS_GROUPS[0]?.id };
}

const SCOPE_LABEL = {
  management: 'Папки управлений',
  shared: 'Общие файлы и папки',
} as const;

const SCOPE_OPTIONS = [
  { value: 'management', label: SCOPE_LABEL.management },
  { value: 'shared', label: SCOPE_LABEL.shared },
] as const;

/** Настройки папки: переименование / перенос + доступы (табы). */
export function EditFolderModal({
  open,
  folder,
  onClose,
  onSaved,
  onDeleted,
  initialTab = 'settings',
}: Props) {
  const { role, showToast, bumpCorpus } = useApp();
  const [tab, setTab] = useState<TabId>(initialTab);
  const [name, setName] = useState(folder.name);
  const [parentId, setParentId] = useState(folder.parentId ?? 'fld-root');
  const [scopeFilter, setScopeFilter] = useState(folder.scope);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mode, setMode] = useState<AccessGrant['mode']>('everyone');
  const [groupId, setGroupId] = useState(ACCESS_GROUPS[0]?.id ?? '');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (!open) {
      setConfirmOpen(false);
      return;
    }
    setTab(initialTab);
    setName(folder.name);
    setParentId(folder.parentId ?? 'fld-root');
    setScopeFilter(folder.scope);
    setConfirmOpen(false);
    const grant = initialGrant(folder.acl ?? []);
    setMode(grant.mode);
    setGroupId(grant.groupId ?? ACCESS_GROUPS[0]?.id ?? '');
    setEmail(grant.email ?? '');
  }, [open, folder.id, folder.name, folder.parentId, folder.scope, folder.acl, initialTab]);

  const allFolders = useMemo(() => listFoldersForRole(role), [role, open]);
  const parent = getFolder(parentId);

  const sectionRoots = useMemo(
    () =>
      listChildFoldersForRole('fld-root', role).filter((f) => f.scope === scopeFilter),
    [role, scopeFilter, open],
  );

  const pickerFolders = useMemo(() => {
    const kids = listChildFoldersForRole(parentId === 'fld-root' ? 'fld-root' : parentId, role);
    return kids.filter(
      (f) =>
        f.id !== folder.id &&
        !isDescendantOf(f.id, folder.id, allFolders) &&
        (parentId !== 'fld-root' || f.scope === scopeFilter),
    );
  }, [parentId, role, folder.id, scopeFilter, allFolders]);

  const selectedLabel =
    parentId === 'fld-root' || !parent
      ? SCOPE_LABEL[scopeFilter]
      : parent.name;

  const displayTrail = useMemo(() => {
    if (parentId === 'fld-root' || !parent) {
      return [{ id: `scope-${scopeFilter}`, label: SCOPE_LABEL[scopeFilter] }];
    }
    return folderBreadcrumbTrail(parentId);
  }, [parentId, parent, scopeFilter]);

  const canSubmitSettings =
    name.trim().length > 0 &&
    parentId !== folder.id &&
    !isDescendantOf(parentId, folder.id, allFolders);

  const canSubmitAccess =
    mode === 'everyone' ||
    (mode === 'group' && Boolean(groupId)) ||
    (mode === 'user' && email.trim().includes('@'));

  const canSubmit = tab === 'settings' ? canSubmitSettings : canSubmitAccess;

  const save = () => {
    if (tab === 'settings') {
      if (!canSubmitSettings) return;
      const nextParent =
        parentId === 'fld-root' || !getFolder(parentId) ? 'fld-root' : parentId;
      const dest = getFolder(nextParent);
      const updated: Folder = {
        ...folder,
        name: name.trim(),
        parentId: nextParent,
        scope:
          dest && nextParent !== 'fld-root'
            ? dest.scope
            : scopeFilter,
      };
      upsertOverlayFolder(updated);
      bumpCorpus();
      showToast(`Папка «${updated.name}» сохранена`);
      onSaved(updated.id);
      onClose();
      return;
    }

    if (!canSubmitAccess) return;
    const grant: AccessGrant = {
      mode,
      groupId: mode === 'group' ? groupId : undefined,
      email: mode === 'user' ? email.trim() : undefined,
    };
    const acl = grantToAcl(grant);
    const current = getFolder(folder.id) ?? folder;
    upsertOverlayFolder({ ...current, acl });
    bumpCorpus();
    const who =
      mode === 'everyone'
        ? 'всем'
        : mode === 'group'
          ? `группе «${ACCESS_GROUPS.find((g) => g.id === groupId)?.label ?? groupId}»`
          : `пользователю ${email.trim()}`;
    showToast(`Доступ к «${current.name}»: ${who}`);
    onClose();
  };

  const remove = () => {
    const folders = listFoldersForRole(role);
    const toRemove = new Set<string>([folder.id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const f of folders) {
        if (f.parentId && toRemove.has(f.parentId) && !toRemove.has(f.id)) {
          toRemove.add(f.id);
          grew = true;
        }
      }
    }
    const docs = listDocumentsForRole(role)
      .filter((d) => toRemove.has(d.folderId))
      .map((d) => d.id);
    removeOverlayEntities(docs, [...toRemove]);
    bumpCorpus();
    showToast(`Папка «${folder.name}» удалена`);
    setConfirmOpen(false);
    onDeleted(folder.parentId && folder.parentId !== 'fld-root' ? folder.parentId : 'fld-root');
    onClose();
  };

  const onScopeChange = (value: string) => {
    const next = value === 'management' || value === 'shared' ? value : folder.scope;
    setScopeFilter(next);
    setParentId('fld-root');
  };

  return (
    <>
      <Dialog
        open={open && !confirmOpen}
        onClose={onClose}
        width="lg"
        title="Настройки"
        icon={false}
        textButtonLabel={tab === 'settings' ? 'Удалить' : undefined}
        onTextButton={tab === 'settings' ? () => setConfirmOpen(true) : undefined}
        secondaryButtonLabel="Отмена"
        onSecondaryButton={onClose}
        mainButtonLabel="Сохранить"
        mainButtonStartIcon={false}
        onMainButton={save}
        className="kb-create-folder-dialog kb-edit-folder-dialog kb-folder-settings-dialog"
      >
        <div className="kb-folder-settings">
          <div className="kb-folder-settings__tabs" role="tablist" aria-label="Разделы настроек">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'settings'}
              className={`kb-folder-settings__tab${tab === 'settings' ? ' is-active' : ''}`}
              onClick={() => setTab('settings')}
            >
              Настройки
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'access'}
              className={`kb-folder-settings__tab${tab === 'access' ? ' is-active' : ''}`}
              onClick={() => setTab('access')}
            >
              Доступы
            </button>
          </div>

          {tab === 'settings' ? (
            <div className="kb-create-folder kb-folder-settings__panel" role="tabpanel">
              <Input
                size="md"
                fullWidth
                label="Название папки"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <div className="kb-create-folder__place">
                <Text
                  as="p"
                  variant="label-md"
                  color="secondary"
                  className="kb-create-folder__place-label"
                >
                  Перенос папки
                </Text>

                <Select
                  size="md"
                  label="Раздел"
                  value={scopeFilter}
                  options={[...SCOPE_OPTIONS]}
                  onChange={onScopeChange}
                />

                <Text
                  as="p"
                  variant="label-md"
                  color="secondary"
                  className="kb-create-folder__place-label"
                >
                  Выбор папки
                </Text>

                <div className="kb-upload-picker kb-folder-settings__picker">
                  <button
                    type="button"
                    className="kb-upload-picker__up"
                    disabled={parentId === 'fld-root'}
                    onClick={() => {
                      if (parentId === 'fld-root') return;
                      if (parent?.parentId) setParentId(parent.parentId);
                      else setParentId('fld-root');
                    }}
                  >
                    ← На уровень выше
                  </button>
                  <ul>
                    {(parentId === 'fld-root' ? sectionRoots : pickerFolders).map((f) => (
                      <li key={f.id}>
                        <button type="button" onClick={() => setParentId(f.id)}>
                          <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
                          <span>{f.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="kb-folder-settings__create-link"
                    onClick={() => showToast('Мок: создание папки из настроек')}
                  >
                    + Создать новую папку
                  </button>
                </div>

                <div className="kb-folder-settings__selected">
                  <Text as="p" variant="label-md-bold">
                    Выбрано: {selectedLabel}
                  </Text>
                  <Breadcrumbs
                    className="kb-folder-breadcrumbs kb-upload-review__breadcrumbs"
                    items={displayTrail.map((item, index) => {
                      const current = index === displayTrail.length - 1;
                      const canNavigate = !item.id.startsWith('scope-') && item.id !== folder.id;
                      return {
                        label: item.label,
                        current,
                        onClick:
                          current || !canNavigate ? undefined : () => setParentId(item.id),
                      };
                    })}
                  />
                  <Text as="p" variant="body-sm" color="secondary">
                    После завершения действия папка будет располагаться в выбранном месте.
                  </Text>
                </div>
              </div>
            </div>
          ) : (
            <div className="kb-access-modal kb-folder-settings__panel" role="tabpanel">
              <Text as="p" variant="body-md" color="secondary">
                Кто может видеть «{folder.name}»
              </Text>

              <div className="kb-access-modal__modes" role="radiogroup" aria-label="Кому доступен">
                <label className="kb-access-modal__mode">
                  <input
                    type="radio"
                    name="kb-folder-access-mode"
                    checked={mode === 'everyone'}
                    onChange={() => setMode('everyone')}
                  />
                  <span>
                    <strong>Всем</strong>
                    <span className="kb-access-modal__hint">Любой авторизованный сотрудник</span>
                  </span>
                </label>
                <label className="kb-access-modal__mode">
                  <input
                    type="radio"
                    name="kb-folder-access-mode"
                    checked={mode === 'group'}
                    onChange={() => setMode('group')}
                  />
                  <span>
                    <strong>Определённой группе</strong>
                    <span className="kb-access-modal__hint">Управление / подразделение</span>
                  </span>
                </label>
                <label className="kb-access-modal__mode">
                  <input
                    type="radio"
                    name="kb-folder-access-mode"
                    checked={mode === 'user'}
                    onChange={() => setMode('user')}
                  />
                  <span>
                    <strong>Определённому пользователю</strong>
                    <span className="kb-access-modal__hint">По корпоративной почте</span>
                  </span>
                </label>
              </div>

              {mode === 'group' ? (
                <Select
                  size="md"
                  label="Управление"
                  value={groupId}
                  options={ACCESS_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
                  onChange={(v) => setGroupId(v)}
                />
              ) : null}

              {mode === 'user' ? (
                <Input
                  size="md"
                  fullWidth
                  type="email"
                  label="Email"
                  placeholder="name@transport.mos.ru"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              ) : null}
            </div>
          )}
        </div>
      </Dialog>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        width="sm"
        title="Удалить папку?"
        subtitle={`Папка «${folder.name}» будет удалена вместе с вложенными файлами и папками. Это действие нельзя отменить.`}
        icon={false}
        secondaryButtonLabel="Отмена"
        onSecondaryButton={() => setConfirmOpen(false)}
        mainButtonLabel="Удалить"
        mainButtonStartIcon={false}
        onMainButton={remove}
        className="kb-create-folder-dialog kb-edit-folder-dialog kb-edit-folder-dialog--confirm"
      />
    </>
  );
}
