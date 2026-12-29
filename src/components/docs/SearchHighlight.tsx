import { highlightParts } from '@/lib/searchHighlight';

type Props = {
  text: string;
  query?: string;
};

/** Подсветка совпавших слов поиска жёлтой заливкой. */
export function SearchHighlight({ text, query }: Props) {
  if (!query?.trim()) return text;

  return highlightParts(text, query).map((part, index) =>
    part.hit ? (
      <mark key={`${part.text}-${index}`} className="kb-search-mark">
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
