import type { ChangeEvent, MouseEvent } from 'react';
import { Checkbox, Text } from 'ic-kit';
import { FavoriteStar } from '@/components/docs/FavoriteStar';
import { FileTypeGlyph } from '@/components/docs/FileTypeGlyph';
import { SearchHighlight } from '@/components/docs/SearchHighlight';
import { filePreviewSrc } from '@/lib/filePreview';
import { formatDocDate } from '@/lib/format';
import { useApp } from '@/state/AppContext';
import type { Document } from '@/types/knowledge';

export type DocumentTileSize = 'lg' | 'md' | 'sm';

type Props = {
  doc: Document;
  /** lg — папка на десктопе; md — выдача ассистента; sm — плотные сетки */
  size?: DocumentTileSize;
  /** Соседние файлы текущей выдачи / страницы для листания в превью. */
  previewQueue?: Document[];
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string, event: MouseEvent | ChangeEvent) => void;
  /** Подсветить совпадения поискового запроса в названии. */
  highlightQuery?: string;
};

export function DocumentTile({
  doc,
  size = 'lg',
  previewQueue,
  selectable,
  selected,
  onToggleSelect,
  highlightQuery,
}: Props) {
  const { openPreview, isDocFavorite, toggleDocFavorite } = useApp();
  const fav = isDocFavorite(doc.id);
  const compact = size !== 'lg';

  const open = (e: MouseEvent) => {
    if (selectable && (e.metaKey || e.ctrlKey || e.shiftKey)) {
      onToggleSelect?.(doc.id, e);
      return;
    }
    openPreview(doc, previewQueue);
  };

  return (
    <div
      className={`kb-file-tile-wrap${selected ? ' is-selected' : ''}`}
      data-doc-id={selectable ? doc.id : undefined}
    >
      <div
        className={`kb-file-preview-card kb-file-preview-card--${size}${fav ? ' is-favorite' : ''}${selected ? ' is-selected' : ''}`}
      >
        <button type="button" className="kb-file-preview-card__open" onClick={open}>
          <span className="kb-file-preview-card__media" aria-hidden>
            <img
              className="kb-file-preview-card__img"
              src={filePreviewSrc(doc.fileType)}
              alt=""
              loading="lazy"
            />
          </span>
        </button>
        <div className="kb-file-preview-card__body">
          {selectable ? (
            <span
              className="kb-select-check kb-select-check--tile"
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
          <button type="button" className="kb-file-preview-card__meta" onClick={open}>
            <FileTypeGlyph
              fileType={doc.fileType}
              className={compact ? 'kb-file-glyph--sm' : undefined}
            />
            <span className="kb-file-card__text">
              <Text
                as="span"
                variant={compact ? 'body-sm' : 'label-md-bold'}
                className="kb-file-card__title"
                title={doc.title}
              >
                <SearchHighlight text={doc.title} query={highlightQuery} />
              </Text>
              <Text as="span" variant="body-sm" color="secondary" className="kb-file-card__meta">
                {formatDocDate(doc.updatedAt)}
              </Text>
            </span>
          </button>
        </div>
        <FavoriteStar
          active={fav}
          label={fav ? 'Убрать из избранного' : 'Добавить в избранное'}
          onToggle={() => toggleDocFavorite(doc.id)}
        />
      </div>
    </div>
  );
}
