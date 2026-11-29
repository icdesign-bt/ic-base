import { getDocument } from '@/lib/corpus';
import { upsertOverlayDocuments } from '@/lib/corpusOverlay';
import { getDiffTruthPicks } from '@/scenarios/innovacapitalDiffTruth';
import type { Document } from '@/types/knowledge';

function preview(kind: Document['fileType'], pages: string[], imageLabel?: string) {
  return { kind, pages, imageLabel };
}

const DATE_BY_DOC: Record<string, string> = {
  'doc-ic-brief': '12 февраля 2027',
  'doc-ic-program': '12–13 февраля 2027',
};

const VENUE_BY_DOC: Record<string, string> = {
  'doc-ic-brief': 'павильон «Цифра»',
  'doc-ic-program': 'согласуется с ДТ',
};

const STANDS_BY_DOC: Record<string, { label: string; count: number }> = {
  'doc-ic-brief': { label: '12', count: 12 },
  'doc-ic-program': { label: '11', count: 11 },
  'doc-ic-stands': { label: '5 строк', count: 5 },
};

export type ResolvedDiffTruth = {
  date: string;
  venue: string;
  standsLabel: string;
  standsCount: number;
  dateFrom: string;
  venueFrom: string;
  standsFrom: string;
};

/** Собирает итоговые значения из выбранных источников. */
export function resolveDiffTruth(picks = getDiffTruthPicks()): ResolvedDiffTruth | null {
  const dateDoc = picks.date;
  const venueDoc = picks.venue;
  const standsDoc = picks.stands;
  if (!dateDoc || !venueDoc || !standsDoc) return null;

  const date = DATE_BY_DOC[dateDoc];
  const venue = VENUE_BY_DOC[venueDoc];
  const stands = STANDS_BY_DOC[standsDoc];
  if (!date || !venue || !stands) return null;

  const sourceName = (id: string) =>
    id === 'doc-ic-brief' ? 'Бриф' : id === 'doc-ic-program' ? 'Программа' : 'Excel';

  return {
    date,
    venue,
    standsLabel: stands.label,
    standsCount: stands.count,
    dateFrom: sourceName(dateDoc),
    venueFrom: sourceName(venueDoc),
    standsFrom: sourceName(standsDoc),
  };
}

export function buildFixConfirmAnswer(resolved: ResolvedDiffTruth): string {
  return (
    `Будут обновлены:\n` +
    `• Бриф мероприятия «Инновационная столица»\n` +
    `• Программа дня · Инновационная столица · февраль 2027\n` +
    `• Список стендов и ответственных.xlsx\n\n` +
    `Итог по вашему выбору:\n` +
    `• Дата — ${resolved.date} (из: ${resolved.dateFrom})\n` +
    `• Площадка — ${resolved.venue} (из: ${resolved.venueFrom})\n` +
    `• Число стендов — ${resolved.standsLabel} (из: ${resolved.standsFrom})`
  );
}

/** Черновик решения для композера (сценарий «чат = решение»). */
export function buildSolutionDraft(picks = getDiffTruthPicks()): string {
  const lines: string[] = [];
  const dateDoc = picks.date;
  const venueDoc = picks.venue;
  const standsDoc = picks.stands;
  if (dateDoc && DATE_BY_DOC[dateDoc]) {
    const from = dateDoc === 'doc-ic-brief' ? 'Бриф' : 'Программа';
    lines.push(`Дата — ${DATE_BY_DOC[dateDoc]} (как в: ${from})`);
  }
  if (venueDoc && VENUE_BY_DOC[venueDoc]) {
    const from = venueDoc === 'doc-ic-brief' ? 'Бриф' : 'Программа';
    lines.push(`Площадка — ${VENUE_BY_DOC[venueDoc]} (как в: ${from})`);
  }
  if (standsDoc && STANDS_BY_DOC[standsDoc]) {
    const from =
      standsDoc === 'doc-ic-brief'
        ? 'Бриф'
        : standsDoc === 'doc-ic-program'
          ? 'Программа'
          : 'Excel';
    lines.push(`Стенды — ${STANDS_BY_DOC[standsDoc]!.label} (как в: ${from})`);
  }
  if (lines.length === 0) return '';
  return `Решение:\n${lines.map((l) => `• ${l}`).join('\n')}`;
}

/**
 * Разбор фразы из чата вида «дата как в брифе, стенды как в excel».
 * Возвращает частичные picks.
 */
export function parseDiffTruthFromChat(query: string): Record<string, string> {
  const q = query.toLowerCase().replace(/ё/g, 'е');
  const out: Record<string, string> = {};

  const sourceOf = (chunk: string): string | null => {
    if (chunk.includes('бриф')) return 'doc-ic-brief';
    if (chunk.includes('програм')) return 'doc-ic-program';
    if (chunk.includes('excel') || chunk.includes('эксел') || chunk.includes('таблиц')) {
      return 'doc-ic-stands';
    }
    return null;
  };

  const parts = q.split(/[,;]| и /);

  for (const part of parts) {
    const src = sourceOf(part);
    if (!src) continue;
    if (part.includes('дат')) out.date = src === 'doc-ic-stands' ? 'doc-ic-brief' : src;
    if (part.includes('площад') || part.includes('павильон')) {
      out.venue = src === 'doc-ic-stands' ? 'doc-ic-brief' : src;
    }
    if (part.includes('стенд') || part.includes('строк')) out.stands = src;
  }

  // Фразы «всё как в брифе»
  if ((q.includes('все как') || q.includes('всё как') || q.includes('все из')) && q.includes('бриф')) {
    out.date = 'doc-ic-brief';
    out.venue = 'doc-ic-brief';
    out.stands = 'doc-ic-brief';
  }

  return out;
}

function patchesFor(resolved: ResolvedDiffTruth): Record<
  'doc-ic-brief' | 'doc-ic-program' | 'doc-ic-stands',
  Partial<Document>
> {
  const standsWord =
    resolved.standsCount === 5
      ? '5 подтверждённых'
      : `${resolved.standsCount} стендов`;

  return {
    'doc-ic-brief': {
      updatedAt: '2026-11-23',
      body: `Мероприятие Инновационная столица пройдёт ${resolved.date}. Цель — витрина цифровых продуктов ИЦ и партнёров. Аудитория: ДТ, ЦОДД, гости города. Формат: выставка + короткие питчи. Площадка: ${resolved.venue}. Стенды: ${standsWord} (актуальный список в таблице).`,
      preview: preview('docx', [
        `Бриф · Инновационная столица · ${resolved.date}`,
        'Цель: показать цифровые продукты ИЦ «Безопасный транспорт» и смежных команд.',
        `Формат: выставка + короткие питчи. Площадка: ${resolved.venue}.`,
        `Стенды: ${standsWord}. Ответственный: оргкомитет + ПО.`,
      ]),
    },
    'doc-ic-program': {
      updatedAt: '2026-11-23',
      body: `Программа Инновационной столицы на ${resolved.date}: регистрация, открытие, блок стендов (${standsWord}), закрытие. Площадка: ${resolved.venue}. Согласовано с брифом и таблицей стендов.`,
      preview: preview('pdf', [
        `Страница 1 — Расписание (${resolved.date})`,
        '10:00 Регистрация · 11:00 Открытие',
        `11:30–14:00 Блок стендов · ${resolved.standsCount} позиций`,
        `15:00 Итоги и нетворкинг · ${resolved.venue}`,
      ]),
    },
    'doc-ic-stands': {
      updatedAt: '2026-11-23',
      body: `Актуальная таблица стендов Инновационной столицы 2027 — ${standsWord}: согласовано по сверке (источник истины: ${resolved.standsFrom}).`,
      preview: preview('xlsx', [
        `Лист «Стенды» · ${standsWord}`,
        'База знаний 2.0 | Курылев | экран + ноут | в работе',
        'Умный поиск | Егорова | киоск | пилот',
        'AI-хаб | Егорова | демо-стенд | концепт',
        resolved.standsCount > 3
          ? 'Перекрытия · ПРОмобильность | по сверке'
          : 'Доп. позиции — по выбранному эталону',
      ]),
    },
  };
}

/** Применяет выбранные значения ко всем трём файлам (мок через overlay). */
export function applyInnovacapitalDocFixes(): Document[] {
  const resolved = resolveDiffTruth();
  if (!resolved) return [];
  const FIXED = patchesFor(resolved);
  const ids = Object.keys(FIXED) as Array<keyof typeof FIXED>;
  const next: Document[] = [];
  for (const id of ids) {
    const base = getDocument(id);
    if (!base) continue;
    next.push({ ...base, ...FIXED[id], id });
  }
  upsertOverlayDocuments(next);
  return next;
}
