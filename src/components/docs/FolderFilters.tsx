import { useMemo, useState } from 'react';
import { Button, DatePicker, Dialog, Icon, IconButton, Text } from 'ic-kit';
import { FileTypeGlyph } from '@/components/docs/FileTypeGlyph';
import { PersonAvatar } from '@/components/people/PersonAvatar';
import { getDocumentAttribution } from '@/lib/documentMeta';
import {
  countActiveFilters,
  DATE_PRESET_LABELS,
  DATE_PRESET_ORDER,
  FILE_TYPE_LABELS,
  formatFilterDateLabel,
  resetFolderFilters,
  SIZE_PRESET_LABELS,
  applyFolderFilters,
  type DatePreset,
  type FolderFilterState,
  type SizePreset,
} from '@/lib/folderFilters';
import { getPerson } from '@/mocks/meetings';
import type { Document, FileType } from '@/types/knowledge';

type Props = {
  docs: Document[];
  value: FolderFilterState;
  onChange: (next: FolderFilterState) => void;
  /** button — только кнопка в тулбаре; chips — активные чипы; all — всё */
  variant?: 'button' | 'chips' | 'all';
};

function toggleIn<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function FolderFilters({ docs, value, onChange, variant = 'all' }: Props) {
  const [open, setOpen] = useState(false);
  const active = countActiveFilters(value);
  const showButton = variant === 'button' || variant === 'all';
  const showChips = variant === 'chips' || variant === 'all';

  const authors = useMemo(() => {
    const map = new Map<string, string>();
    for (const doc of docs) {
      const meta = getDocumentAttribution(doc);
      const id = doc.createdById ?? meta.createdBy?.id;
      if (!id) continue;
      const person = getPerson(id);
      map.set(id, person?.name ?? id);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], 'ru'));
  }, [docs]);

  const tags = useMemo(() => {
    const set = new Set<string>();
    for (const doc of docs) doc.tags.forEach((t) => set.add(t));
    return [...set].sort((a, b) => a.localeCompare(b, 'ru'));
  }, [docs]);

  const setDatePreset = (preset: DatePreset | null) => {
    if (preset === null) {
      onChange({ ...value, datePreset: null, dateExact: null });
      return;
    }
    if (value.datePreset === preset && preset !== 'custom') {
      onChange({ ...value, datePreset: null, dateExact: null });
      return;
    }
    onChange({
      ...value,
      datePreset: preset,
      dateExact: preset === 'custom' ? value.dateExact : null,
    });
  };

  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (value.fileTypes.length) {
    chips.push({
      key: 'types',
      label: `Тип: ${value.fileTypes.map((t) => FILE_TYPE_LABELS[t]).join(', ')}`,
      clear: () => onChange({ ...value, fileTypes: [] }),
    });
  }
  if (value.sizePresets.length) {
    chips.push({
      key: 'size',
      label: `Размер: ${value.sizePresets.map((s) => SIZE_PRESET_LABELS[s]).join(', ')}`,
      clear: () => onChange({ ...value, sizePresets: [] }),
    });
  }
  if (value.datePreset === 'custom' && value.dateExact) {
    chips.push({
      key: 'date',
      label: `Дата: ${formatFilterDateLabel(value.dateExact)}`,
      clear: () => onChange({ ...value, datePreset: null, dateExact: null }),
    });
  } else if (value.datePreset && value.datePreset !== 'custom') {
    chips.push({
      key: 'date',
      label: DATE_PRESET_LABELS[value.datePreset],
      clear: () => onChange({ ...value, datePreset: null, dateExact: null }),
    });
  }
  if (value.authorIds.length) {
    chips.push({
      key: 'authors',
      label: `Автор: ${value.authorIds.map((id) => getPerson(id)?.name ?? id).join(', ')}`,
      clear: () => onChange({ ...value, authorIds: [] }),
    });
  }
  if (value.tags.length) {
    chips.push({
      key: 'tags',
      label: `Теги: ${value.tags.join(', ')}`,
      clear: () => onChange({ ...value, tags: [] }),
    });
  }

  return (
    <div className={`kb-folder-filters kb-folder-filters--${variant}`}>
      {showButton ? (
        <>
          <Button
            className="kb-folder-toolbar__btn"
            size="md"
            color="primary"
            variant={active > 0 || open ? 'tonal' : 'outlined'}
            startIcon={<Icon path="Office & Editing/Funnel" size={18} weight="regular" />}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <span className="kb-folder-toolbar__label">Фильтры</span>
            {active > 0 ? <span className="kb-folder-filters__badge">{active}</span> : null}
          </Button>

          <Dialog
            open={open}
            onClose={() => setOpen(false)}
            width="md"
            title="Фильтры"
            icon={false}
            textButtonLabel="Сбросить"
            onTextButton={() => onChange(resetFolderFilters(value))}
            mainButtonLabel="Применить"
            mainButtonStartIcon={false}
            onMainButton={() => setOpen(false)}
            className="kb-folder-filters__dialog"
          >
            <div className="kb-folder-filters__modal">
              <section className="kb-folder-filters__section">
                <Text as="h3" variant="label-md-bold">
                  Тип файла
                </Text>
                <div className="kb-folder-filters__chips">
                  {(Object.keys(FILE_TYPE_LABELS) as FileType[]).map((type) => (
                    <button
                      key={type}
                      type="button"
                      className={`kb-filter-chip kb-filter-chip--icon${value.fileTypes.includes(type) ? ' is-active' : ''}`}
                      onClick={() =>
                        onChange({ ...value, fileTypes: toggleIn(value.fileTypes, type) })
                      }
                    >
                      <FileTypeGlyph fileType={type} className="kb-file-glyph--sm" />
                      {FILE_TYPE_LABELS[type]}
                    </button>
                  ))}
                </div>
              </section>

              <section className="kb-folder-filters__section">
                <Text as="h3" variant="label-md-bold">
                  Размер
                </Text>
                <div className="kb-folder-filters__chips">
                  {(Object.keys(SIZE_PRESET_LABELS) as SizePreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`kb-filter-chip${value.sizePresets.includes(preset) ? ' is-active' : ''}`}
                      onClick={() =>
                        onChange({ ...value, sizePresets: toggleIn(value.sizePresets, preset) })
                      }
                    >
                      {SIZE_PRESET_LABELS[preset]}
                    </button>
                  ))}
                </div>
              </section>

              <section className="kb-folder-filters__section">
                <Text as="h3" variant="label-md-bold">
                  Дата загрузки
                </Text>
                <div className="kb-folder-filters__chips">
                  {DATE_PRESET_ORDER.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`kb-filter-chip${value.datePreset === preset ? ' is-active' : ''}`}
                      onClick={() => setDatePreset(preset)}
                    >
                      {DATE_PRESET_LABELS[preset]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`kb-filter-chip${value.datePreset === 'custom' ? ' is-active' : ''}`}
                    onClick={() => setDatePreset('custom')}
                  >
                    Выберите дату
                  </button>
                </div>
                {value.datePreset === 'custom' ? (
                  <div className="kb-folder-filters__datepicker">
                    <DatePicker
                      size="md"
                      fullWidth
                      label="Дата"
                      placeholder="ДД.ММ.ГГГГ"
                      clearable
                      value={value.dateExact ?? undefined}
                      onChange={(next) =>
                        onChange({
                          ...value,
                          datePreset: 'custom',
                          dateExact: next || null,
                        })
                      }
                    />
                  </div>
                ) : null}
              </section>

              {authors.length > 0 ? (
                <section className="kb-folder-filters__section">
                  <Text as="h3" variant="label-md-bold">
                    Автор
                  </Text>
                  <div className="kb-folder-filters__chips">
                    {authors.map(([id, name]) => {
                      const person = getPerson(id);
                      return (
                        <button
                          key={id}
                          type="button"
                          className={`kb-filter-chip kb-filter-chip--avatar${value.authorIds.includes(id) ? ' is-active' : ''}`}
                          onClick={() =>
                            onChange({ ...value, authorIds: toggleIn(value.authorIds, id) })
                          }
                        >
                          {person ? (
                            <PersonAvatar person={person} size="sm" className="kb-filter-chip__avatar" />
                          ) : null}
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ) : null}

              {tags.length > 0 ? (
                <section className="kb-folder-filters__section">
                  <Text as="h3" variant="label-md-bold">
                    Теги
                  </Text>
                  <div className="kb-folder-filters__chips">
                    {tags.slice(0, 12).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`kb-filter-chip${value.tags.includes(tag) ? ' is-active' : ''}`}
                        onClick={() => onChange({ ...value, tags: toggleIn(value.tags, tag) })}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </Dialog>
        </>
      ) : null}

      {showChips && chips.length > 0 ? (
        <div className="kb-folder-filters__active" aria-label="Активные фильтры">
          {chips.map((chip) => (
            <span key={chip.key} className="kb-filter-active-chip">
              {chip.label}
              <IconButton
                aria-label={`Сбросить: ${chip.label}`}
                size="sm"
                color="neutral"
                variant="text"
                icon={<Icon path="System Devices/X" size={14} weight="regular" />}
                onClick={chip.clear}
              />
            </span>
          ))}
          <button
            type="button"
            className="kb-folder-filters__clear-all"
            onClick={() => onChange(resetFolderFilters(value))}
          >
            Сбросить все
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function useFilteredDocs(docs: Document[], filters: FolderFilterState): Document[] {
  return useMemo(() => applyFolderFilters(docs, filters), [docs, filters]);
}
