import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SCROLL_ROOTS = ['.kb-main', '.kb-landing-main'] as const;

function resetScroll() {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  for (const sel of SCROLL_ROOTS) {
    const el = document.querySelector(sel);
    if (el instanceof HTMLElement) el.scrollTop = 0;
  }
}

/** Сбрасывает скролл при смене маршрута (в т.ч. у .kb-main / .kb-landing-main). */
export function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);

  useLayoutEffect(() => {
    resetScroll();
  }, [pathname]);

  return null;
}
