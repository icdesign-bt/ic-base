import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useMarqueeSelect, type MarqueeRect } from '@/hooks/useMarqueeSelect';

type Options = {
  /** Id файлов, доступных для выбора на текущей выдаче. */
  visibleIds: string[];
  containerRef: RefObject<HTMLElement | null>;
  enabled?: boolean;
};

/** Выделение файлов: чекбоксы / Cmd|Ctrl+A / Esc / рамка мышью / клик вне. */
export function useDocSelection({
  visibleIds,
  containerRef,
  enabled = true,
}: Options): {
  selectedDocIds: string[];
  selectionCount: number;
  marqueeRect: MarqueeRect | null;
  isSelected: (id: string) => boolean;
  allSelected: boolean;
  toggleDoc: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  toggleSelectAll: () => void;
  setSelectedDocIds: (ids: string[] | ((prev: string[]) => string[])) => void;
} {
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const selectedDocIdsRef = useRef(selectedDocIds);
  selectedDocIdsRef.current = selectedDocIds;

  const visibleKey = visibleIds.join('\0');

  useEffect(() => {
    const visible = new Set(visibleIds);
    setSelectedDocIds((prev) => {
      const next = prev.filter((id) => visible.has(id));
      return next.length === prev.length ? prev : next;
    });
    // visibleIds identity via key — avoid resetting on new array refs with same ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  const toggleDoc = useCallback((id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const clearSelection = useCallback(() => setSelectedDocIds([]), []);

  const selectAll = useCallback(() => {
    setSelectedDocIds(visibleIds);
  }, [visibleIds]);

  const allSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedDocIds.includes(id));

  const toggleSelectAll = useCallback(() => {
    if (allSelected) clearSelection();
    else selectAll();
  }, [allSelected, clearSelection, selectAll]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedDocIds([]);
        return;
      }
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'a') return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (visibleIds.length === 0) return;
      e.preventDefault();
      setSelectedDocIds(visibleIds);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [enabled, visibleIds]);

  const { rect: marqueeRect } = useMarqueeSelect({
    containerRef,
    enabled: enabled && visibleIds.length > 0,
    getSelectedIds: () => selectedDocIdsRef.current,
    onSelect: setSelectedDocIds,
    onEmptyClick: clearSelection,
  });

  const isSelected = useCallback(
    (id: string) => selectedDocIds.includes(id),
    [selectedDocIds],
  );

  return {
    selectedDocIds,
    selectionCount: selectedDocIds.length,
    marqueeRect,
    isSelected,
    allSelected,
    toggleDoc,
    selectAll,
    clearSelection,
    toggleSelectAll,
    setSelectedDocIds,
  };
}
