import { useEffect, useMemo, useState } from 'react';
import { Breadcrumbs, Button, Dialog, Icon, Input, Text } from 'ic-kit';
import {
  folderBreadcrumbTrail,
  getFolder,
  listChildFoldersForRole,
  listDocumentsForRole,
  listFoldersForRole,
} from '@/lib/corpus';
import { removeOverlayEntities, upsertOverlayFolder } from '@/lib/corpusOverlay';
import { useApp } from '@/state/AppContext';
import type { Folder } from '@/types/knowledge';

type Props = {
  open: boolean;
  folder: Folder;
  onClose: () => void;
  onSaved: (folderId: string) => void;
  onDeleted: (navigateToId: string) => void;
};

function isDescendantOf(candidateId: string, ancestorId: string, folders: Folder[]): boolean {
  let cur = folders.find((f) => f.id === candidateId);
  while (cur?.parentId) {
    if (cur.parentId === ancestorId) return true;
    cur = folders.find((f) => f.id === cur!.parentId);
  }
  return false;
}

const SCOPE_LABEL = {
  management: 'Папки управлений',
  shared: 'Общие файлы и папки',
} as const;

export function EditFolderModal({ open, folder, onClose, onSaved, onDeleted }: Props) {
  const { role, showToast, bumpCorpus } = useApp();
  const [name, setName] = useState(folder.name);
  const [parentId, setParentId] = useState(folder.parentId ?? 'fld-root');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmOpen(false);
      return;
    }
    setName(folder.name);
    setParentId(folder.parentId ?? 'fld-root');
    setPickerOpen(false);
    setConfirmOpen(false);
  }, [open, folder.id, folder.name, folder.parentId]);

  const allFolders = useMemo(() => listFoldersForRole(role), [role, open]);
  const parent = getFolder(parentId);

  const displayTrail = useMemo(() => {
    if (parentId === 'fld-root' || !parent) {
      return [{ id: `scope-${folder.scope}`, label: SCOPE_LABEL[folder.scope] }];
    }
    return folderBreadcrumbTrail(parentId);
  }, [parentId, parent, folder.scope]);

  const pickerFolders = useMemo(() => {
    const kids = listChildFoldersForRole(parentId === 'fld-root' ? 'fld-root' : parentId, role);
    return kids.filter(
      (f) =>
        f.id !== folder.id &&
        !isDescendantOf(f.id, folder.id, allFolders) &&
        (parentId !== 'fld-root' || f.scope === folder.scope),
    );
  }, [parentId, role, folder.id, folder.scope, allFolders]);

  const canSubmit =
    name.trim().length > 0 &&
    parentId !== folder.id &&
    !isDescendantOf(parentId, folder.id, allFolders);

  const save = () => {
    if (!canSubmit) return;
    const nextParent =
      parentId === 'fld-root' || !getFolder(parentId) ? 'fld-root' : parentId;
    const dest = getFolder(nextParent);
    const updated: Folder = {
      ...folder,
      name: name.trim(),
      parentId: nextParent,
      scope: dest && nextParent !== 'fld-root' ? dest.scope : folder.scope,
    };
    upsertOverlayFolder(updated);
    bumpCorpus();
    showToast(`Папка «${updated.name}» сохранена`);
    onSaved(updated.id);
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

  return (
    <>
      <Dialog
        open={open && !confirmOpen}
        onClose={onClose}
        width="md"
        title="Редактирование папки"
        icon={false}
        textButtonLabel="Удалить"
        onTextButton={() => setConfirmOpen(true)}
        secondaryButtonLabel="Отмена"
        onSecondaryButton={onClose}
        mainButtonLabel="Сохранить"
        mainButtonStartIcon={false}
        onMainButton={save}
        className="kb-create-folder-dialog kb-edit-folder-dialog"
      >
        <div className="kb-create-folder">
          <Input
            size="md"
            fullWidth
            label="Название папки"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="kb-create-folder__place">
            <Text as="p" variant="label-md" color="secondary" className="kb-create-folder__place-label">
              Расположение
            </Text>
            <div className="kb-upload-review__dest">
              <div className="kb-upload-review__dest-main">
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
                    {pickerFolders.map((f) => (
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
