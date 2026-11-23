export type ThemeMode = 'light' | 'dark' | 'system';

const THEME_STORAGE_KEY = 'ic-base-theme';

function resolveThemeMode(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode;
}

export function getStoredThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  } catch {
    /* ignore */
  }
  return 'light';
}

export function setThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    /* ignore */
  }
}

export function applyThemeMode(mode: ThemeMode): void {
  const resolved = resolveThemeMode(mode);
  document.documentElement.dataset.theme = resolved;
  const themeColor = resolved === 'dark' ? '#100f12' : '#eef2ff';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeColor);
}

export function initAppearance(): void {
  document.documentElement.dataset.brand = 'ic';
  document.documentElement.dataset.skin = 'glass';
  applyThemeMode(getStoredThemeMode());
}
