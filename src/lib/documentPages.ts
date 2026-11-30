import type { Document, FileType } from '@/types/knowledge';

export type DocumentPageBlock = {
  /** Номер страницы / слайда (1-based). */
  index: number;
  /** Заголовок блока. */
  heading: string;
  /** Короткий подзаголовок / мета. */
  kicker?: string;
  /** Абзацы основного текста. */
  paragraphs: string[];
  /** Маркированный список. */
  bullets: string[];
  /** Нижний колонтитул. */
  footer: string;
  /** Акцент для слайдов/обложек (0–359). */
  hue: number;
};

function hashId(id: string): number {
  return [...id].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
  }
  return out;
}

const SECTION_TEMPLATES = [
  'Контекст и цель',
  'Ключевые договорённости',
  'Структура документа',
  'Ответственные и сроки',
  'Риски и ограничения',
  'Следующие шаги',
  'Связанные материалы',
  'Приложения',
] as const;

const BULLET_TEMPLATES = [
  (doc: Document, i: number) =>
    `Пункт ${i + 1}: зафиксировать статус «${doc.tags[0] ?? 'актуально'}» до ${doc.updatedAt}.`,
  (doc: Document, i: number) =>
    `Согласовать с владельцем раздела · файл «${doc.title}» · итерация ${i + 1}.`,
  (doc: Document, _i: number) =>
    `Проверить актуальность данных (обновлено ${doc.updatedAt}, размер ${doc.sizeLabel}).`,
  (doc: Document, i: number) =>
    `Вынести в бэклог: доработка по тегу «${doc.tags[i % Math.max(doc.tags.length, 1)] ?? 'демо'}».`,
  (_doc: Document, i: number) =>
    `Подготовить краткую выжимку для синхронизации · блок ${i + 1}.`,
  (_doc: Document, i: number) =>
    `Сверить с соседними материалами в папке и обновить ссылки (v${(i % 5) + 1}).`,
] as const;

function paragraphFor(doc: Document, seed: number, pageIndex: number, hint?: string): string {
  const bodyParts = splitSentences(doc.body);
  const body =
    bodyParts[(seed + pageIndex) % Math.max(bodyParts.length, 1)] ??
    (doc.body.slice(0, 160) || `Материал «${doc.title}».`);

  if (hint && hint.length > 40) {
    return `${hint} ${body}`;
  }

  const bridges = [
    `В этом разделе собраны рабочие заметки по теме документа.`,
    `Ниже — опорные формулировки для демо-превью Базы знаний 2.0.`,
    `Текст сгенерирован для уникального превью страницы ${pageIndex + 1}: без «пустых» заглушек.`,
    `Фрагмент отражает содержание файла и связанные теги: ${doc.tags.slice(0, 3).join(', ') || 'без тегов'}.`,
  ];
  const bridge = bridges[(seed + pageIndex * 2) % bridges.length]!;
  const hintLine = hint ? `${hint}. ` : '';
  return `${hintLine}${body} ${bridge}`;
}

function isMetaHint(text: string): boolean {
  const t = text.trim();
  if (t.length < 18) return true;
  return /^(редактор|автор|тег|обновлен|версия|стр\.|слайд)\b/i.test(t);
}

function bulletsFor(doc: Document, seed: number, pageIndex: number, count: number): string[] {
  const fromPages = doc.preview.pages
    .filter((p) => p.length >= 24 && p.length < 120 && !isMetaHint(p))
    .slice(0, 1)
    .map((p) => p.replace(/^Слайд\s+\d+\s*[—–-]\s*/i, '').trim());

  const generated = Array.from({ length: count + 2 }, (_, i) => {
    const fn = BULLET_TEMPLATES[(seed + pageIndex * 3 + i) % BULLET_TEMPLATES.length]!;
    return fn(doc, i + pageIndex * 2);
  });

  return uniqueStrings([...fromPages, ...generated]).slice(0, count);
}

function pageCountFor(doc: Document): number {
  const n = doc.preview.pages.length;
  if (doc.fileType === 'pptx') return Math.max(n, 3);
  if (doc.fileType === 'xlsx') return Math.max(n, 2);
  if (doc.fileType === 'image' || doc.fileType === 'zip') return 1;
  return Math.max(n, 3);
}

function kindLabel(kind: FileType): string {
  switch (kind) {
    case 'pdf':
      return 'PDF';
    case 'docx':
      return 'Документ';
    case 'pptx':
      return 'Презентация';
    case 'xlsx':
      return 'Таблица';
    case 'md':
      return 'Markdown';
    case 'txt':
      return 'Текст';
    case 'image':
      return 'Изображение';
    case 'zip':
      return 'Архив';
    default:
      return 'Файл';
  }
}

/**
 * Уникальные страницы/слайды для превью любого документа.
 * Не опирается на общие JPG — контент строится из title/body/tags/pages + seed(id).
 */
export function buildDocumentPages(doc: Document): DocumentPageBlock[] {
  const seed = hashId(doc.id);
  const hue = seed % 360;
  const total = pageCountFor(doc);
  const hints = doc.preview.pages;
  const sections = SECTION_TEMPLATES;

  return Array.from({ length: total }, (_, i) => {
    const hint = hints[i] ?? hints[i % Math.max(hints.length, 1)];
    const section = sections[(seed + i) % sections.length]!;
    const isCover = i === 0;
    const cleanedHint = hint
      ?.replace(/^Слайд\s+\d+\s*[—–-]\s*/i, '')
      .replace(/^Страница\s+\d+\s*[—–-]\s*/i, '')
      .trim();

    const heading = isCover
      ? doc.title.replace(/\.(pdf|docx|pptx|xlsx|png|jpg|md|txt|zip)$/i, '')
      : cleanedHint && cleanedHint.length < 90 && !isMetaHint(cleanedHint)
        ? cleanedHint
        : section;

    const kicker = isCover
      ? `${kindLabel(doc.fileType)} · ${doc.sizeLabel} · обновлено ${doc.updatedAt}`
      : `${kindLabel(doc.fileType)} · ${section} · стр. ${i + 1} из ${total}`;

    const paragraphs = isCover
      ? [
          paragraphFor(doc, seed, i, cleanedHint && !isMetaHint(cleanedHint) ? cleanedHint : undefined),
          `Документ «${doc.title}» в Базе знаний. Теги: ${doc.tags.join(', ') || '—'}.`,
        ]
      : [
          paragraphFor(
            doc,
            seed + 11,
            i,
            cleanedHint && !isMetaHint(cleanedHint) ? cleanedHint : section,
          ),
          paragraphFor(doc, seed + 29, i + 1),
        ];

    const bullets = bulletsFor(doc, seed, i, isCover ? 3 : 4);

    return {
      index: i + 1,
      heading,
      kicker,
      paragraphs: uniqueStrings(paragraphs),
      bullets,
      footer: `${doc.title} · стр. ${i + 1}/${total}`,
      hue: (hue + i * 23) % 360,
    };
  });
}
