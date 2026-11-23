import { Icon, IconButton, Select, Tooltip } from 'ic-kit';
import {
  SORT_KEY_LABELS,
  type FolderFilterState,
  type SortDir,
  type SortKey,
} from '@/lib/folderFilters';

type Props = {
  value: FolderFilterState;
  onChange: (next: FolderFilterState) => void;
};

const SORT_OPTIONS = (Object.keys(SORT_KEY_LABELS) as SortKey[]).map((key) => ({
  value: key,
  label: SORT_KEY_LABELS[key],
}));

export function FolderSortControl({ value, onChange }: Props) {
  const dirLabel =
    value.sortDir === 'desc' ? 'По убыванию' : 'По возрастанию';

  return (
    <div className="kb-folder-sort" role="group" aria-label="Сортировка">
      <Select
        className="kb-folder-sort__select"
        size="sm"
        aria-label="Поле сортировки"
        value={value.sortKey}
        options={SORT_OPTIONS}
        onChange={(next) => onChange({ ...value, sortKey: next as SortKey })}
      />
      <Tooltip content={dirLabel} position="bottom">
        <IconButton
          aria-label={dirLabel}
          size="md"
          color="neutral"
          variant="text"
          icon={
            <Icon
              path={
                value.sortDir === 'desc'
                  ? 'Arrows & Directions/ArrowDown'
                  : 'Arrows & Directions/ArrowUp'
              }
              size={18}
              weight="regular"
            />
          }
          type="button"
          onClick={() =>
            onChange({
              ...value,
              sortDir: (value.sortDir === 'desc' ? 'asc' : 'desc') as SortDir,
            })
          }
        />
      </Tooltip>
    </div>
  );
}
