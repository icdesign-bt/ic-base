import { useState, type ReactNode } from 'react';
import { Button, Icon, IconButton } from 'ic-kit';
import { AccessSettingsModal } from '@/components/docs/AccessSettingsModal';
import { FolderPlusIcon } from '@/components/icons/FolderPlusIcon';
import { FolderSearch } from '@/components/docs/FolderSearch';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { canEditAccess } from '@/lib/acl';
import {
  canManageFolder,
  folderCreateActionLabel,
} from '@/lib/corpus';
import { useApp } from '@/state/AppContext';
import type { Folder } from '@/types/knowledge';

type Props = {
  folder: Folder;
  onUpload: () => void;
  onCreate: () => void;
  onDownloadFolderArchive: () => void;
  filtersSlot?: ReactNode;
  treeToggle?: ReactNode;
};

export function FolderToolbar({
  folder,
  onUpload,
  onCreate,
  onDownloadFolderArchive,
  filtersSlot,
  treeToggle,
}: Props) {
  const { role } = useApp();
  const iconOnly = useMediaQuery('(max-width: 720px)');
  const canManage = canManageFolder(folder, role);
  const showAccess = canEditAccess(role) && canManage;
  const [accessOpen, setAccessOpen] = useState(false);
  const createLabel = folderCreateActionLabel(folder);

  return (
    <div className="kb-folder-toolbar" role="toolbar" aria-label="Действия с папкой">
      {treeToggle}
      <FolderSearch folderId={folder.id} />
      {filtersSlot}

      {canManage ? (
        iconOnly ? (
          <>
            <IconButton
              className="kb-folder-toolbar__icon-btn"
              aria-label="Загрузить"
              size="md"
              color="primary"
              variant="contained"
              icon={<Icon path="System Devices/UploadSimple" size={18} weight="regular" />}
              onClick={onUpload}
            />
            <IconButton
              className="kb-folder-toolbar__icon-btn"
              aria-label={createLabel}
              size="md"
              color="primary"
              variant="tonal"
              icon={<FolderPlusIcon size={18} />}
              onClick={onCreate}
            />
          </>
        ) : (
          <>
            <Button
              className="kb-folder-toolbar__btn"
              size="md"
              color="primary"
              variant="contained"
              startIcon={<Icon path="System Devices/UploadSimple" size={18} weight="regular" />}
              onClick={onUpload}
            >
              <span className="kb-folder-toolbar__label">Загрузить</span>
            </Button>
            <Button
              className="kb-folder-toolbar__btn"
              size="md"
              color="primary"
              variant="tonal"
              startIcon={<FolderPlusIcon size={18} />}
              onClick={onCreate}
            >
              <span className="kb-folder-toolbar__label">{createLabel}</span>
            </Button>
          </>
        )
      ) : null}

      {showAccess ? (
        iconOnly ? (
          <IconButton
            className="kb-folder-toolbar__icon-btn"
            aria-label="Настройки доступа"
            size="md"
            color="neutral"
            variant="outlined"
            icon={<Icon path="System Devices/GearSix" size={18} weight="regular" />}
            onClick={() => setAccessOpen(true)}
          />
        ) : (
          <Button
            className="kb-folder-toolbar__btn"
            size="md"
            color="neutral"
            variant="outlined"
            startIcon={<Icon path="System Devices/GearSix" size={18} weight="regular" />}
            onClick={() => setAccessOpen(true)}
          >
            <span className="kb-folder-toolbar__label">Настройки доступа</span>
          </Button>
        )
      ) : null}

      {iconOnly ? (
        <IconButton
          className="kb-folder-toolbar__icon-btn"
          aria-label="Скачать папку архивом"
          size="md"
          color="neutral"
          variant="text"
          icon={<Icon path="System Devices/DownloadSimple" size={18} weight="regular" />}
          onClick={onDownloadFolderArchive}
        />
      ) : (
        <Button
          className="kb-folder-toolbar__btn"
          size="md"
          color="neutral"
          variant="text"
          startIcon={<Icon path="System Devices/DownloadSimple" size={18} weight="regular" />}
          onClick={onDownloadFolderArchive}
        >
          <span className="kb-folder-toolbar__label">Скачать архивом</span>
        </Button>
      )}

      <AccessSettingsModal
        open={accessOpen}
        target={{ kind: 'folder', id: folder.id, title: folder.name }}
        onClose={() => setAccessOpen(false)}
      />
    </div>
  );
}
