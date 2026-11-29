import { getDocument } from '@/lib/corpus';
import { upsertOverlayDocuments } from '@/lib/corpusOverlay';
import type { Document } from '@/types/knowledge';

function preview(kind: Document['fileType'], pages: string[], imageLabel?: string) {
  return { kind, pages, imageLabel };
}

/** Актуальная «истина» после мок-правки расхождений ИС. */
const FIXED: Record<'doc-ic-brief' | 'doc-ic-program' | 'doc-ic-stands', Partial<Document>> = {
  'doc-ic-brief': {
    updatedAt: '2026-11-23',
    body: 'Мероприятие Инновационная столица пройдёт 12 февраля 2027 года. Цель — витрина цифровых продуктов ИЦ и партнёров. Аудитория: ДТ, ЦОДД, гости города. Формат: выставка + короткие питчи. Площадка: павильон «Цифра». Подтверждено 5 стендов (актуальный список в таблице).',
    preview: preview('docx', [
      'Бриф · Инновационная столица · 12 февраля 2027',
      'Цель: показать цифровые продукты ИЦ «Безопасный транспорт» и смежных команд.',
      'Формат: выставка + короткие питчи. Площадка: павильон «Цифра».',
      'Стенды: 5 подтверждённых (см. таблицу). Ответственный: оргкомитет + ПО.',
    ]),
  },
  'doc-ic-program': {
    updatedAt: '2026-11-23',
    body: 'Программа Инновационной столицы на 12 февраля 2027: регистрация, открытие, блок из 5 подтверждённых стендов, закрытие. Площадка: павильон «Цифра». Согласовано с брифом и таблицей стендов.',
    preview: preview('pdf', [
      'Страница 1 — Расписание (12 февраля 2027)',
      '10:00 Регистрация · 11:00 Открытие',
      '11:30–14:00 Блок стендов · 5 позиций',
      '15:00 Итоги и нетворкинг · павильон «Цифра»',
    ]),
  },
  'doc-ic-stands': {
    updatedAt: '2026-11-23',
    body: 'Актуальная таблица стендов Инновационной столицы 2027 — 5 подтверждённых позиций: База знаний 2.0, Умный поиск, AI-хаб, Перекрытия, ПРОмобильность.',
    preview: preview('xlsx', [
      'Лист «Стенды» · 5 подтверждённых',
      'База знаний 2.0 | Курылев | экран + ноут | в работе',
      'Умный поиск | Егорова | киоск | пилот',
      'AI-хаб | Егорова | демо-стенд | концепт',
      'Перекрытия · ПРОмобильность | черновик → подтверждено',
    ]),
  },
};

/** Применяет согласованные правки к брифу / программе / стендам (мок через overlay). */
export function applyInnovacapitalDocFixes(): Document[] {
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
