import { useEffect, useState } from 'react';
import { Breadcrumbs, Button, Checkbox, Dialog, Icon, Input, Text } from 'ic-kit';
import {
  folderBreadcrumbTrail,
  getFolder,
  listChildFoldersForRole,
} from '@/lib/corpus';
import { addOverlayFolders } from '@/lib/corpusOverlay';
import { ROLES } from '@/mocks/roles';
import { useApp } from '@/state/AppContext';
import type { Acl, Folder, FolderScope, RoleId } from '@/types/knowledge';

export type CreateFolderMode = 'folder' | 'section';

type Props = {
  open: boolean;
  onClose: () => void;
  mode: CreateFolderMode;
  /** Родитель по умолчанию (для раздела обычно fld-root). */
  defaultParentId: string;
  onCreated: (folderId: string) => void;
};

export function CreateFolderModal({
  open,
  onClose,
  mode,
  defaultParentId,
  onCreated,
}: Props) {
  const { role, showToast, bumpCorpus } = useApp();
  const isSection = mode === 'section';
  const defaultName = isSection ? 'Новый раздел' : 'Новая папка';

  const [name, setName] = useState(defaultName);
  const [parentId, setParentId] = useState(defaultParentId);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [everyone, setEveryone] = useState(true);
  const [roleIds, setRoleIds] = useState<RoleId[]>([]);

  useEffect(() => {
    if (!open) return;
    setName(defaultName);
    setParentId(defaultParentId);
    setPickerOpen(false);
    setEveryone(true);
    setRoleIds([]);
  }, [open, defaultName, defaultParentId]);

  const parent = getFolder(parentId);
  const trail = folderBreadcrumbTrail(parentId);
  const childFolders = listChildFoldersForRole(parentId, role);

  const toggleRole = (id: RoleId) => {
    setEveryone(false);
    setRoleIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const canSubmit = name.trim().length > 0 && (everyone || roleIds.length > 0);

  const create = () => {
    if (!canSubmit) return;
    const dest = getFolder(parentId);
    const acl: Acl = everyone ? [] : roleIds;
    const underRoot = !dest?.parentId || dest.id === 'fld-root';
    const scope: FolderScope = underRoot
      ? isSection
        ? 'management'
        : 'shared'
      : (dest?.scope ?? 'shared');
    const id = `fld-created-${Date.now()}`;
    const folder: Folder = {
      id,
      name: name.trim(),
      parentId: underRoot ? 'fld-root' : parentId,
      acl,
      scope,
    };
    addOverlayFolders([folder]);
    bumpCorpus();
    showToast(
      underRoot || isSection ? `Раздел «${folder.name}» создан` : `Папка «${folder.name}» создана`,
    );
    onCreated(id);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="md"
      title={isSection ? 'Создание нового раздела' : 'Создание новой папки'}
      icon={false}
      secondaryButtonLabel="Отмена"
      onSecondaryButton={onClose}
      mainButtonLabel="Создать"
      mainButtonStartIcon={<Icon path="System Devices/Plus" size={18} weight="bold" />}
      onMainButton={create}
      className="kb-create-folder-dialog"
    >
      <div className="kb-create-folder">
        <Input
          size="md"
          fullWidth
          label={isSection ? 'Название раздела' : 'Название папки'}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={defaultName}
        />

        <div className="kb-create-folder__place">
          <Text as="p" variant="label-md" color="secondary" className="kb-create-folder__place-label">
            Где создаём
          </Text>
          <div className="kb-upload-review__dest">
            <div className="kb-upload-review__dest-main">
              <Breadcrumbs
                className="kb-folder-breadcrumbs kb-upload-review__breadcrumbs"
                items={trail.map((item, index) => {
                  const current = index === trail.length - 1;
                  const canNavigate = !item.id.startsWith('scope-');
                  return {
                    label: item.label,
                    current,
                    onClick:
                      current || !canNavigate
                        ? undefined
                        : () => setParentId(item.id),
                  };
                })}
              />
            </div>
            <Button
              size="md"
              color="primary"
              variant="tonal"
              startIcon={<Icon path="Office & Editing/FolderSimple" size={18} weight="regular" />}
              onClick={() => setPickerOpen((v) => !v)}
            >
              Изменить
            </Button>
          </div>

          <div
            className={`kb-ui-collapse${pickerOpen ? ' is-open' : ''}`}
            aria-hidden={!pickerOpen}
          >
            <div className="kb-ui-collapse__inner">
              <div className="kb-upload-picker">
                <button
                  type="button"
                  className="kb-upload-picker__up"
                  disabled={!parent?.parentId || parent.parentId === 'fld-root'}
                  onClick={() => {
                    if (parent?.parentId) setParentId(parent.parentId);
                  }}
                >
                  ← На уровень выше
                </button>
                <ul>
                  {childFolders.map((f) => (
                    <li key={f.id}>
                      <button type="button" onClick={() => setParentId(f.id)}>
                        <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
                        <span>{f.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="kb-create-folder__access">
          <Text as="p" variant="label-md-bold" className="kb-create-folder__access-title">
            Права доступа
          </Text>
          <Text as="p" variant="body-sm" color="secondary">
            Кто сможет видеть {isSection ? 'раздел' : 'папку'}
          </Text>
          <div className="kb-create-folder__access-list">
            <Checkbox
              size="md"
              checked={everyone}
              onChange={(e) => {
                setEveryone(e.target.checked);
                if (e.target.checked) setRoleIds([]);
              }}
              label="Все роли"
            />
            {ROLES.map((r) => (
              <Checkbox
                key={r.id}
                size="md"
                checked={!everyone && roleIds.includes(r.id)}
                onChange={() => toggleRole(r.id)}
                label={r.label}
              />
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
