import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export type MarqueeRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type Options = {
  /** Корень, в котором ищем `[data-doc-id]` (обычно страница выдачи). */
  containerRef: RefObject<HTMLElement | null>;
  /** CSS-селектор элементов с data-doc-id */
  itemSelector?: string;
  enabled?: boolean;
  getSelectedIds: () => string[];
  /** Полный новый набор выбранных id */
  onSelect: (ids: string[]) => void;
  /** Клик без рамки вне файлов — обычно снять выделение */
  onEmptyClick?: () => void;
};

const DRAG_THRESHOLD_PX = 4;

/** Клики по UI, с которых рамку не начинаем. */
const IGNORE_CLOSEST =
  'button, a, input, textarea, select, label, [role="checkbox"], [role="button"], [role="dialog"], .kb-select-check, .kb-fav-star, .kb-header, .kb-shell__header, .kb-selection-bar, .kb-archive-prep, .kb-search-page__bar-row, .kb-search-page__head, .kb-section__head, .kb-folder-filters, .kb-folder-toolbar, .kb-folder-tree';

function shouldIgnoreTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return Boolean(target.closest(IGNORE_CLOSEST));
}

function clientRectFromPoints(
  a: { x: number; y: number },
  b: { x: number; y: number },
): DOMRect {
  const left = Math.min(a.x, b.x);
  const top = Math.min(a.y, b.y);
  const width = Math.abs(a.x - b.x);
  const height = Math.abs(a.y - b.y);
  return new DOMRect(left, top, width, height);
}

function intersects(a: DOMRect, b: DOMRect): boolean {
  return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

/** Выделение рамкой мышью (как юнитов в стратегиях). Можно начать с пустого поля страницы. */
export function useMarqueeSelect({
  containerRef,
  itemSelector = '[data-doc-id]',
  enabled = true,
  getSelectedIds,
  onSelect,
  onEmptyClick,
}: Options) {
  const [rect, setRect] = useState<MarqueeRect | null>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    additive: boolean;
    baseline: string[];
    dragging: boolean;
    pointerId: number;
  } | null>(null);
  const getSelectedIdsRef = useRef(getSelectedIds);
  const onSelectRef = useRef(onSelect);
  const onEmptyClickRef = useRef(onEmptyClick);
  getSelectedIdsRef.current = getSelectedIds;
  onSelectRef.current = onSelect;
  onEmptyClickRef.current = onEmptyClick;

  const collectIds = useCallback(
    (box: DOMRect) => {
      const root = containerRef.current;
      if (!root) return [] as string[];
      const ids: string[] = [];
      root.querySelectorAll<HTMLElement>(itemSelector).forEach((el) => {
        const id = el.dataset.docId;
        if (!id) return;
        if (intersects(box, el.getBoundingClientRect())) ids.push(id);
      });
      return ids;
    },
    [containerRef, itemSelector],
  );

  const applyBox = useCallback(
    (box: DOMRect, additive: boolean, baseline: string[]) => {
      const hit = collectIds(box);
      onSelectRef.current(additive ? uniqueIds([...baseline, ...hit]) : hit);
    },
    [collectIds],
  );

  useEffect(() => {
    if (!enabled) return;
    const captureEl = document.documentElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (shouldIgnoreTarget(e.target)) return;
      // Только в зоне основного контента / лендинг-контента — не по оверлеям вне app.
      const inApp = e.target instanceof Element && e.target.closest('.kb-main, .kb-landing-main');
      if (!inApp) return;
      if (!containerRef.current) return;

      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        additive: e.shiftKey || e.metaKey || e.ctrlKey,
        baseline: getSelectedIdsRef.current(),
        dragging: false,
        pointerId: e.pointerId,
      };
      try {
        captureEl.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;

      if (!drag.dragging) {
        drag.dragging = true;
        captureEl.classList.add('is-marquee-selecting');
      }

      e.preventDefault();
      const box = clientRectFromPoints(
        { x: drag.startX, y: drag.startY },
        { x: e.clientX, y: e.clientY },
      );
      setRect({ left: box.left, top: box.top, width: box.width, height: box.height });
      applyBox(box, drag.additive, drag.baseline);
    };

    const finish = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      dragRef.current = null;
      captureEl.classList.remove('is-marquee-selecting');
      try {
        captureEl.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }

      if (drag.dragging) {
        const box = clientRectFromPoints(
          { x: drag.startX, y: drag.startY },
          { x: e.clientX, y: e.clientY },
        );
        applyBox(box, drag.additive, drag.baseline);
      } else {
        // Клик без драга: если не попали в карточку файла — снять выделение
        const onFile =
          e.target instanceof Element && e.target.closest(itemSelector);
        if (!onFile) onEmptyClickRef.current?.();
      }
      setRect(null);
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);

    return () => {
      captureEl.classList.remove('is-marquee-selecting');
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
    };
  }, [applyBox, containerRef, enabled, itemSelector]);

  return { rect };
}
