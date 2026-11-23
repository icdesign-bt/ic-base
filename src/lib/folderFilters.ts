import { getDocumentAttribution } from '@/lib/documentMeta';
import type { Document, FileType } from '@/types/knowledge';

export type SizePreset = 'lt1' | '1to10' | 'gt10';
export type DatePreset = 'today' | 'd7' | 'd30' | 'd90' | 'y1' | 'custom';
export type SortKey = 'date' | 'name' | 'size';
export type SortDir = 'desc' | 'asc';

export type FolderFilterState = {
  fileTypes: FileType[];
  sizePresets: SizePreset[];
  datePreset: DatePreset | null;
  /** Дата из DatePicker (ДД.ММ.ГГГГ) при datePreset === 'custom' */
  dateExact: string | null;
  authorIds: string[];
  tags: string[];
  sortKey: SortKey;
  sortDir: SortDir;
};

export const DEFAULT_FOLDER_FILTERS: FolderFilterState = {
  fileTypes: [],
  sizePresets: [],
  datePreset: null,
  dateExact: null,
  authorIds: [],
  tags: [],
  sortKey: 'date',
  sortDir: 'desc',
};

/** Сброс только фильтров, сортировку оставляем. */
export function resetFolderFilters(state: FolderFilterState): FolderFilterState {
  return {
    ...DEFAULT_FOLDER_FILTERS,
    sortKey: state.sortKey,
    sortDir: state.sortDir,
  };
}

export function parseSizeBytes(doc: Document): number {
  if (typeof doc.sizeBytes === 'number' && Number.isFinite(doc.sizeBytes)) return doc.sizeBytes;
  const n = Number.parseFloat(doc.sizeLabel.replace(',', '.').replace(/[^\d.]/g, ''));
  if (Number.isNaN(n)) return 0;
  if (/мб/i.test(doc.sizeLabel)) return Math.round(n * 1024 * 1024);
  if (/кб/i.test(doc.sizeLabel)) return Math.round(n * 1024);
  return Math.round(n);
}

export function countActiveFilters(state: FolderFilterState): number {
  let n = 0;
  if (state.fileTypes.length) n += 1;
  if (state.sizePresets.length) n += 1;
  if (state.datePreset === 'custom') {
    if (state.dateExact) n += 1;
  } else if (state.datePreset) {
    n += 1;
  }
  if (state.authorIds.length) n += 1;
  if (state.tags.length) n += 1;
  return n;
}

function matchesSize(bytes: number, presets: SizePreset[]): boolean {
  if (presets.length === 0) return true;
  const mb = bytes / (1024 * 1024);
  return presets.some((p) => {
    if (p === 'lt1') return mb < 1;
    if (p === '1to10') return mb >= 1 && mb <= 10;
    return mb > 10;
  });
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDocDate(iso: string): Date | null {
  const d = new Date(`${iso.includes('T') ? iso : `${iso}T12:00:00`}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Нормализует ISO / ДД.ММ.ГГГГ → YYYY-MM-DD. */
function normalizeDayKey(value: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const dotted = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dotted) {
    const day = dotted[1].padStart(2, '0');
    const month = dotted[2].padStart(2, '0');
    return `${dotted[3]}-${month}-${day}`;
  }
  const d = parseDocDate(value);
  return d ? toDayKey(d) : null;
}

function matchesDate(
  iso: string,
  preset: DatePreset | null,
  exact: string | null,
  now = new Date('2026-11-23T12:00:00'),
): boolean {
  if (!preset) return true;
  const d = parseDocDate(iso);
  if (!d) return true;

  if (preset === 'today') return toDayKey(d) === toDayKey(now);

  if (preset === 'custom') {
    if (!exact) return true;
    const exactKey = normalizeDayKey(exact);
    return Boolean(exactKey) && toDayKey(d) === exactKey;
  }

  const days = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (preset === 'd7') return days <= 7;
  if (preset === 'd30') return days <= 30;
  if (preset === 'd90') return days <= 90;
  return days <= 365;
}

export function applyFolderFilters(docs: Document[], state: FolderFilterState): Document[] {
  const filtered = docs.filter((doc) => {
    if (state.fileTypes.length && !state.fileTypes.includes(doc.fileType)) return false;
    if (!matchesSize(parseSizeBytes(doc), state.sizePresets)) return false;
    const meta = getDocumentAttribution(doc);
    if (!matchesDate(meta.uploadedAt, state.datePreset, state.dateExact)) return false;
    if (state.authorIds.length) {
      const authorId = doc.createdById ?? meta.createdBy?.id;
      if (!authorId || !state.authorIds.includes(authorId)) return false;
    }
    if (state.tags.length && !state.tags.some((t) => doc.tags.includes(t))) return false;
    return true;
  });

  const dir = state.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    if (state.sortKey === 'name') return a.title.localeCompare(b.title, 'ru') * dir;
    if (state.sortKey === 'size') return (parseSizeBytes(a) - parseSizeBytes(b)) * dir;
    const da = getDocumentAttribution(a).uploadedAt;
    const db = getDocumentAttribution(b).uploadedAt;
    return da.localeCompare(db) * dir;
  });
}

export const SIZE_PRESET_LABELS: Record<SizePreset, string> = {
  lt1: '< 1 МБ',
  '1to10': '1–10 МБ',
  gt10: '> 10 МБ',
};

export const DATE_PRESET_LABELS: Record<Exclude<DatePreset, 'custom'>, string> = {
  today: 'Сегодня',
  d7: 'За 7 дней',
  d30: 'За 30 дней',
  d90: 'За 90 дней',
  y1: 'За год',
};

export const DATE_PRESET_ORDER: Exclude<DatePreset, 'custom'>[] = [
  'today',
  'd7',
  'd30',
  'd90',
  'y1',
];

export const SORT_KEY_LABELS: Record<SortKey, string> = {
  date: 'По дате',
  name: 'По имени',
  size: 'По размеру',
};

export const FILE_TYPE_LABELS: Record<FileType, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  xlsx: 'XLSX',
  pptx: 'PPTX',
  image: 'Изображения',
  txt: 'TXT',
  md: 'MD',
  zip: 'ZIP',
};

export function formatFilterDateLabel(value: string): string {
  const key = normalizeDayKey(value);
  if (!key) return value;
  const d = parseDocDate(key);
  if (!d) return value;
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}
