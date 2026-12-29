import type { ChangeEvent, MouseEvent } from 'react';
import { Checkbox, Text } from 'ic-kit';
import { FavoriteStar } from '@/components/docs/FavoriteStar';
import { FileTypeGlyph } from '@/components/docs/FileTypeGlyph';
import { SearchHighlight } from '@/components/docs/SearchHighlight';
import {
  fileTypeExtension,
  formatDownloadCount,
  getDocumentDownloadCount,
} from '@/lib/documentMeta';
import { formatDocDate, formatOpenedAt } from '@/lib/format';
import { useApp } from '@/state/AppContext';
import type { Document } from '@/types/knowledge';

type Props = {
  doc: Document;
  /** Если задано — показываем «когда открывали», иначе дату обновления файла. */
  openedAt?: string;
  /** Соседние файлы текущей выдачи / страницы для листания в превью. */
  previewQueue?: Document[];
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string, event: MouseEvent | ChangeEvent) => void;
  /** Подсветить совпадения поискового запроса в названии. */
  highlightQuery?: string;
};

export function DocumentFileCard({
  doc,
  openedAt,
  previewQueue,
  selectable,
  selected,
  onToggleSelect,
  highlightQuery,
}: Props) {
  const { openPreview, isDocFavorite, toggleDocFavorite } = useApp();
  const fav = isDocFavorite(doc.id);
  const dateLabel = openedAt ? formatOpenedAt(openedAt) : formatDocDate(doc.updatedAt);
  const downloads = formatDownloadCount(getDocumentDownloadCount(doc));

  return (
    <div
      className={`kb-file-card-wrap kb-file-card-wrap--list${selected ? ' is-selected' : ''}`}
      data-doc-id={selectable ? doc.id : undefined}
    >
      {selectable ? (
        <span
          className="kb-select-check kb-select-check--inline"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Checkbox
            size="sm"
            checked={Boolean(selected)}
            onChange={(e) => onToggleSelect?.(doc.id, e)}
            aria-label={`Выбрать ${doc.title}`}
          />
        </span>
      ) : null}
      <button
        type="button"
        className={`kb-file-card${fav ? ' is-favorite' : ''}${selected ? ' is-selected' : ''}`}
        onClick={(e) => {
          if (selectable && (e.metaKey || e.ctrlKey || e.shiftKey)) {
            onToggleSelect?.(doc.id, e);
            return;
          }
          openPreview(doc, previewQueue);
        }}
      >
        <FileTypeGlyph fileType={doc.fileType} />
        <span className="kb-file-card__text">
          <Text as="span" variant="label-md-bold" className="kb-file-card__title">
            <span className="kb-file-card__name">
              <SearchHighlight text={doc.title} query={highlightQuery} />
            </span>
            <span className="kb-file-card__facts">
              {' '}
              · {fileTypeExtension(doc.fileType)} · {doc.sizeLabel}
            </span>
          </Text>
          <Text as="span" variant="body-sm" color="secondary" className="kb-file-card__meta">
            {dateLabel} · {downloads}
          </Text>
        </span>
        <FavoriteStar
          active={fav}
          label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
          onToggle={() => toggleDocFavorite(doc.id)}
        />
      </button>
    </div>
  );
}
