import { Button, Icon, Text } from 'ic-kit';

type Props = {
  count: number;
  onDownloadArchive: () => void;
  onMove: () => void;
  onDelete: () => void;
  onClear: () => void;
};

export function FolderSelectionBar({
  count,
  onDownloadArchive,
  onMove,
  onDelete,
  onClear,
}: Props) {
  return (
    <div className="kb-selection-bar kb-selection-bar--fixed" role="toolbar" aria-label="Действия с выбранными">
      <Text as="span" variant="label-md-bold" className="kb-selection-bar__count">
        Выбрано: {count}
      </Text>
      <div className="kb-selection-bar__actions">
        <Button
          size="md"
          color="primary"
          variant="contained"
          startIcon={<Icon path="System Devices/DownloadSimple" size={18} weight="regular" />}
          onClick={onDownloadArchive}
        >
          Скачать архивом
        </Button>
        <Button
          size="md"
          color="neutral"
          variant="outlined"
          startIcon={<Icon path="Office & Editing/FolderSimple" size={18} weight="regular" />}
          onClick={onMove}
        >
          Переместить
        </Button>
        <Button
          size="md"
          color="neutral"
          variant="outlined"
          startIcon={<Icon path="System Devices/Trash" size={18} weight="regular" />}
          onClick={onDelete}
        >
          Удалить
        </Button>
        <Button
          size="md"
          color="neutral"
          variant="text"
          startIcon={<Icon path="System Devices/X" size={18} weight="regular" />}
          onClick={onClear}
        >
          Снять
        </Button>
      </div>
    </div>
  );
}
