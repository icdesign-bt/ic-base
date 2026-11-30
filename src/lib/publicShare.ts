/** Публичные ссылки на документы (мок, localStorage). Макс. срок — 90 дней. */

export const PUBLIC_SHARE_MAX_DAYS = 90;

export type PublicShareSettings = {
  docId: string;
  enabled: boolean;
  token: string;
  /** YYYY-MM-DD, конец дня по локали. */
  expiresAt: string | null;
};

const STORAGE_KEY = 'kb.publicShare.v1';

type Store = Record<string, PublicShareSettings>;

function readStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Store;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store: Store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* ignore quota */
  }
}

function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysKey(from: Date, days: number): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return todayKey(d);
}

export function publicShareMinDate(): string {
  return todayKey();
}

export function publicShareMaxDate(): string {
  return addDaysKey(new Date(), PUBLIC_SHARE_MAX_DAYS);
}

export function defaultPublicExpiryDate(): string {
  return addDaysKey(new Date(), 30);
}

export function clampPublicExpiryDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const min = publicShareMinDate();
  const max = publicShareMaxDate();
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function isPublicShareExpired(expiresAt: string | null, now = new Date()): boolean {
  if (!expiresAt) return true;
  const end = new Date(`${expiresAt}T23:59:59`);
  return Number.isNaN(end.getTime()) || end.getTime() < now.getTime();
}

function makeToken(docId: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  const slug = docId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'doc';
  return `${slug}-${rand}`;
}

export function getPublicShare(docId: string): PublicShareSettings | null {
  return readStore()[docId] ?? null;
}

export function getPublicShareByToken(token: string): PublicShareSettings | null {
  const store = readStore();
  return Object.values(store).find((s) => s.token === token) ?? null;
}

export function upsertPublicShare(
  docId: string,
  patch: Partial<Pick<PublicShareSettings, 'enabled' | 'expiresAt'>>,
): PublicShareSettings {
  const store = readStore();
  const prev = store[docId];
  const next: PublicShareSettings = {
    docId,
    enabled: patch.enabled ?? prev?.enabled ?? false,
    token: prev?.token ?? makeToken(docId),
    expiresAt:
      patch.expiresAt !== undefined
        ? clampPublicExpiryDate(patch.expiresAt)
        : (prev?.expiresAt ?? defaultPublicExpiryDate()),
  };
  if (next.enabled && !next.expiresAt) {
    next.expiresAt = defaultPublicExpiryDate();
  }
  store[docId] = next;
  writeStore(store);
  return next;
}

export function documentShareUrl(docId: string): string {
  if (typeof window === 'undefined') return `/share/${docId}`;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${window.location.origin}${base}/share/${docId}`;
}

export function publicShareUrl(token: string): string {
  if (typeof window === 'undefined') return `/public/${token}`;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${window.location.origin}${base}/public/${token}`;
}

export function daysLeftLabel(expiresAt: string | null, now = new Date()): string | null {
  if (!expiresAt) return null;
  const end = new Date(`${expiresAt}T23:59:59`);
  if (Number.isNaN(end.getTime())) return null;
  const ms = end.getTime() - now.getTime();
  if (ms < 0) return 'срок истёк';
  const days = Math.ceil(ms / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'сегодня';
  if (days === 1) return '1 день';
  if (days >= 2 && days <= 4) return `${days} дня`;
  return `${days} дней`;
}
