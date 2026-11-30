import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, IconButton, Text } from 'ic-kit';
import { FileTypeGlyph } from '@/components/docs/FileTypeGlyph';
import { buildDocumentPages } from '@/lib/documentPages';
import { pptxSlidePreviewSrc } from '@/lib/filePreview';
import {
  countArchiveFolders,
  flattenArchiveFiles,
  resolveArchivePreset,
  type ArchiveTreeNode,
} from '@/mocks/archiveImport';
import type { Document } from '@/types/knowledge';

type Props = {
  doc: Document;
  /** stack — все слайды сверху вниз (страница файла); carousel — листалка (модалка). */
  layout?: 'carousel' | 'stack';
};

const SWIPE_MIN_PX = 56;

type MockSheet = {
  name: string;
  columns: string[];
  rows: string[][];
};

function mockSheets(doc: Document): MockSheet[] {
  const titleHint = doc.title.toLowerCase();
  const seed = [...doc.id].reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  if (titleHint.includes('иде')) {
    return [
      {
        name: 'Идеи 2027',
        columns: ['ID', 'Идея', 'Зона', 'Формат', 'Овнер', 'Приоритет', 'Статус', 'Срок'],
        rows: [
          ['IC-01', 'Зона AI-хаба', 'Витрина', 'Питчи 5 мин', 'Егорова', 'Высокий', 'В работе', 'фев 2027'],
          ['IC-02', 'Демо Базы знаний 2.0', 'Киоск', 'Экран + ноут', 'Курылев', 'Высокий', 'В работе', 'янв 2027'],
          ['IC-03', 'Партнёрский трек', 'Партнёры', 'Стенд + воркшоп', 'Фатеева', 'Средний', 'Согласование', 'дек 2026'],
          ['IC-04', 'Карта стендов интерактив', 'Навигация', 'Тач-экран', 'Курылев', 'Средний', 'Концепт', 'янв 2027'],
          ['IC-05', 'Гостевой чек-ин QR', 'Регистрация', 'Мобильный', 'Пенский', 'Низкий', 'Идея', '—'],
          ['IC-06', 'Лайв-трансляция питчей', 'Сцена', 'Стрим', 'Егорова', 'Средний', 'Оценка', 'фев 2027'],
          ['IC-07', 'Уголок RnD-инициатив', 'RnD', 'Постеры + демо', 'Курылев', 'Высокий', 'В работе', 'янв 2027'],
          ['IC-08', 'VR-тур по ИЦ', 'Иммерсив', 'Headset', 'Фатеева', 'Низкий', 'Отложено', '—'],
          ['IC-09', 'Стенд «Умный поиск»', 'Поиск', 'Киоск', 'Егорова', 'Высокий', 'Пилот', 'дек 2026'],
          ['IC-10', 'Мастер-класс по ЕДИ', 'Обучение', 'Воркшоп 40 мин', 'Пенский', 'Средний', 'В работе', 'фев 2027'],
          ['IC-11', 'Фотозона «Ядро»', 'Активация', 'Инсталл', 'Фатеева', 'Низкий', 'Идея', '—'],
          ['IC-12', 'Дашборд готовности стендов', 'Оргкомитет', 'Таблица live', 'Курылев', 'Высокий', 'В работе', 'ноя 2026'],
          ['IC-13', 'Биржа контактов гостей', 'Нетворкинг', 'Приложение', 'Егорова', 'Средний', 'Концепт', 'янв 2027'],
          ['IC-14', 'Архив ИС 2025–26 на киоске', 'Архив', 'Галерея', 'Курылев', 'Низкий', 'Готово', 'окт 2026'],
        ],
      },
      {
        name: 'Приоритеты',
        columns: ['Ранг', 'Идея', 'Обоснование', 'Решение', 'Дата'],
        rows: [
          ['1', 'Демо Базы знаний 2.0', 'Ключевой питч образа', 'Берём', '03.11.2026'],
          ['2', 'Зона AI-хаба', 'Витрина сценариев', 'Берём', '03.11.2026'],
          ['3', 'Стенд «Умный поиск»', 'Связка с БЗ', 'Берём', '03.11.2026'],
          ['4', 'Уголок RnD-инициатив', 'Воронка идей', 'Берём', '04.11.2026'],
          ['5', 'Дашборд готовности', 'Операционка оргкомитета', 'Берём', '05.11.2026'],
          ['6', 'Партнёрский трек', 'Нужно согласование', 'Отложить', '05.11.2026'],
          ['7', 'VR-тур по ИЦ', 'Дорого / мало времени', 'Отклонить', '05.11.2026'],
          ['8', 'Фотозона «Ядро»', 'Nice-to-have', 'Отложить', '05.11.2026'],
        ],
      },
      {
        name: 'Архив',
        columns: ['Год', 'Предложение', 'Автор', 'Итог'],
        rows: [
          ['2025', 'Интерактивная карта', 'Фатеева', 'Реализовано'],
          ['2025', 'Стенд HR-витрины', 'HR', 'Частично'],
          ['2026', 'AI-питчи на сцене', 'Егорова', 'Реализовано'],
          ['2026', 'Киоск умного поиска', 'Егорова', 'Пилот'],
          ['2026', 'VR-зона', 'Дизайн', 'Не взяли'],
          ['2026', 'Чек-ин по QR', 'Оргкомитет', 'Реализовано'],
        ],
      },
    ];
  }

  if (titleHint.includes('стенд') || titleHint.includes('roadmap') || titleHint.includes('дорожн')) {
    return [
      {
        name: 'Стенды 2027',
        columns: ['#', 'Стенд', 'Продукт', 'Овнер', 'Оборудование', 'Статус', 'Готовность', 'Комментарий'],
        rows: [
          ['A1', 'База знаний 2.0', 'S-011', 'Курылев', 'Экран 55" + ноут', 'В работе', '70%', 'Сценарий демо готов'],
          ['A2', 'Умный поиск', 'S-044', 'Егорова', 'Киоск', 'Пилот', '55%', 'Нужен корпус запросов'],
          ['B1', 'AI-хаб', 'S-052', 'Егорова', 'Демо-стенд', 'Концепт', '35%', 'Сценарии follow-up'],
          ['B2', 'RnD-витрина', 'Инициативы', 'Курылев', 'Постеры + планшет', 'В работе', '60%', 'Шаблон питча'],
          ['C1', 'Транскрибатор', 'S-045', 'Пенский', 'Ноут', 'Сопровождение', '80%', 'To-be: развивать'],
          ['C2', 'Аналитика', 'Витрины', 'Аналитика', 'Экран', 'Готово', '90%', 'Только просмотр'],
          ['D1', 'Дизайн / СРЕДА', 'СРЕДА', 'Дизайн', 'Мокапы', 'В работе', '50%', 'Материалы СРЕДЫ'],
          ['D2', 'Онбординг HR', 'HR', 'HR', 'Планшет', 'Ограничено', '40%', 'ACL по ролям'],
          ['E1', 'Партнёры', '—', 'Фатеева', 'Стойка', 'Согласование', '25%', 'Ждём брендбук'],
          ['E2', 'Навигация', 'Карта', 'Фатеева', 'Тач 43"', 'Концепт', '30%', 'Черновик схемы'],
          ['F1', 'Регистрация', 'Чек-ин', 'Оргкомитет', 'Планшеты ×2', 'В работе', '65%', 'QR + бейджи'],
          ['F2', 'Сцена питчей', 'Сцена', 'Егорова', 'Проектор', 'Готово', '85%', 'Тайминг 5 мин'],
        ],
      },
      {
        name: 'Идеи',
        columns: ['Идея', 'Источник', 'Статус'],
        rows: [
          ['Доп. розетка у A1', 'Курылев', 'Принято'],
          ['Дубль киоска у входа', 'Фатеева', 'Оценка'],
          ['Тихий угол для звонков', 'Гость 2026', 'Отложено'],
          ['Запасной ноут на B1', 'Егорова', 'Принято'],
          ['Указатели к F2', 'Оргкомитет', 'В работе'],
        ],
      },
      {
        name: 'Архив',
        columns: ['Год', 'Стенд', 'Статус'],
        rows: [
          ['2025', 'База знаний', 'Закрыт'],
          ['2025', 'Аналитика', 'Закрыт'],
          ['2026', 'Умный поиск', 'Архив'],
          ['2026', 'AI-хаб', 'Архив'],
          ['2026', 'Сцена питчей', 'Архив'],
        ],
      },
    ];
  }

  const shortTitle = doc.title.replace(/\.(xlsx|xls)$/i, '').slice(0, 42);
  const hints =
    doc.preview.pages.length > 0
      ? doc.preview.pages
      : [`${shortTitle} · строка`, 'Черновик', 'На проверке'];
  const owners = ['Курылев', 'Егорова', 'Фатеева', 'Пенский', 'Аналитика', 'Дизайн'];
  const rows = Array.from({ length: 12 }, (_, r) => {
    const hint = hints[r % hints.length] ?? `${shortTitle} ${r + 1}`;
    return [
      String(r + 1),
      `${hint}`.slice(0, 64),
      owners[(seed + r) % owners.length]!,
      ['В работе', 'Готово', 'Пилот', 'Концепт', 'На паузе'][(seed + r * 3) % 5]!,
      ['Высокий', 'Средний', 'Низкий'][(seed + r) % 3]!,
      doc.updatedAt,
      `Комментарий к «${shortTitle}» #${r + 1}`,
    ];
  });

  return [
    {
      name: shortTitle.slice(0, 18) || 'Лист 1',
      columns: ['#', 'Название', 'Овнер', 'Статус', 'Приоритет', 'Срок', 'Комментарий'],
      rows,
    },
    {
      name: 'Сводка',
      columns: ['Метрика', 'Значение', 'Дата'],
      rows: [
        ['Документ', shortTitle, doc.updatedAt],
        ['Строк на листе', String(rows.length), doc.updatedAt],
        ['Теги', doc.tags.join(', ') || '—', doc.updatedAt],
        ['Размер', doc.sizeLabel, '—'],
      ],
    },
  ];
}

/** PPTX: слайд-превью 16:9 — carousel в модалке, stack на странице файла. */
export function PptxViewer({ doc, layout = 'carousel' }: Props) {
  const slideLabels = useMemo(() => {
    const fromPreview = doc.preview.pages.filter(Boolean);
    if (fromPreview.length > 0) return fromPreview;
    return buildDocumentPages(doc).map((p) => p.heading);
  }, [doc]);
  const [index, setIndex] = useState(0);
  const total = Math.max(slideLabels.length, 1);
  const currentLabel = slideLabels[index] ?? slideLabels[0] ?? doc.title;
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setIndex(0);
  }, [doc.id]);

  const onTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.changedTouches[0];
    if (!t) return;
    swipeStart.current = { x: t.clientX, y: t.clientY };
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const start = swipeStart.current;
      swipeStart.current = null;
      if (!start) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) <= Math.abs(dy)) return;
      setIndex((i) => {
        if (dx < 0) return Math.min(total - 1, i + 1);
        return Math.max(0, i - 1);
      });
    },
    [total],
  );

  if (layout === 'stack') {
    return (
      <div className="kb-preview-viewer kb-preview-viewer--pptx kb-preview-viewer--pptx-stack">
        {slideLabels.map((label, i) => {
          const caption = label.replace(/^Слайд\s+\d+\s*[—–-]\s*/i, '');
          return (
            <article key={`${label}-${i}`} className="kb-preview-viewer__pptx-sheet">
              <header className="kb-preview-viewer__pptx-sheet-head">
                <Text as="span" variant="label-sm-bold" color="secondary">
                  Слайд {i + 1} из {total}
                </Text>
                {caption ? (
                  <Text as="span" variant="label-sm" color="secondary">
                    {caption}
                  </Text>
                ) : null}
              </header>
              <div className="kb-preview-viewer__canvas kb-preview-viewer__canvas--slide kb-preview-viewer__canvas--stack">
                <img
                  className="kb-preview-viewer__slide-img"
                  src={pptxSlidePreviewSrc(i)}
                  alt={`${doc.title} — слайд ${i + 1}`}
                  draggable={false}
                />
              </div>
            </article>
          );
        })}
        <Text as="p" variant="body-sm" color="secondary" className="kb-preview-viewer__readonly">
          Только просмотр · редактирование недоступно
        </Text>
      </div>
    );
  }

  return (
    <div className="kb-preview-viewer kb-preview-viewer--pptx" data-preview-swipe-self>
      <div className="kb-preview-viewer__slide-area">
        <div
          className="kb-preview-viewer__canvas kb-preview-viewer__canvas--slide"
          aria-live="polite"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <img
            className="kb-preview-viewer__slide-img"
            src={pptxSlidePreviewSrc(index)}
            alt={`${doc.title} — слайд ${index + 1}`}
            draggable={false}
          />
        </div>
      </div>
      <div className="kb-preview-viewer__pptx-chrome">
        <Text as="p" variant="body-sm" color="secondary" className="kb-preview-viewer__slide-caption">
          Слайд {index + 1} из {total}
          {currentLabel ? ` · ${currentLabel.replace(/^Слайд\s+\d+\s*[—–-]\s*/i, '')}` : ''}
        </Text>
        <div className="kb-preview-viewer__nav">
          <IconButton
            className="kb-preview-viewer__nav-arrow"
            aria-label="Предыдущий слайд"
            size="sm"
            variant="tonal"
            color="neutral"
            disabled={index === 0}
            type="button"
            icon={<Icon path="Arrows & Directions/CaretLeft" size={18} weight="bold" />}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          />
          <div className="kb-preview-viewer__dots" role="tablist" aria-label="Слайды">
            {slideLabels.map((label, i) => (
              <button
                key={`${label}-${i}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Слайд ${i + 1}`}
                className={`kb-preview-viewer__dot${i === index ? ' is-active' : ''}`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <IconButton
            className="kb-preview-viewer__nav-arrow"
            aria-label="Следующий слайд"
            size="sm"
            variant="tonal"
            color="neutral"
            disabled={index >= total - 1}
            type="button"
            icon={<Icon path="Arrows & Directions/CaretRight" size={18} weight="bold" />}
            onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
          />
        </div>
      </div>
    </div>
  );
}

/** XLSX: вкладки листов + таблица только для чтения. */
export function XlsxViewer({ doc }: Props) {
  const sheets = useMemo(() => mockSheets(doc), [doc]);
  const [tab, setTab] = useState(0);
  const active = sheets[tab] ?? sheets[0]!;

  return (
    <div className="kb-preview-viewer kb-preview-viewer--xlsx">
      <div className="kb-preview-viewer__tabs" role="tablist" aria-label="Листы таблицы">
        {sheets.map((sheet, i) => (
          <button
            key={sheet.name}
            type="button"
            role="tab"
            aria-selected={i === tab}
            className={`kb-preview-viewer__tab${i === tab ? ' is-active' : ''}`}
            onClick={() => setTab(i)}
          >
            {sheet.name}
          </button>
        ))}
      </div>
      <div className="kb-preview-viewer__sheet" role="tabpanel">
        <div className="kb-preview-viewer__sheet-scroll">
          <table className="kb-preview-viewer__table">
            <thead>
              <tr>
                {active.columns.map((col) => (
                  <th key={col} scope="col">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {active.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={`${i}-${j}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Text as="p" variant="body-sm" color="secondary" className="kb-preview-viewer__readonly">
          Только просмотр · ячейки недоступны для редактирования
        </Text>
      </div>
    </div>
  );
}

/** DOCX / PDF / MD: целые страницы (форм-фактор листа) со скроллом. */
export function PagesViewer({ doc }: Props) {
  const kind = doc.preview.kind;
  const pages = useMemo(() => buildDocumentPages(doc), [doc]);

  return (
    <div className="kb-preview-viewer kb-preview-viewer--pages">
      {pages.map((page) => (
        <article
          key={page.index}
          className={`kb-preview-viewer__page kb-preview-viewer__page--sheet kb-preview-viewer__page--${kind}`}
          style={{ ['--kb-page-hue' as string]: String(page.hue) }}
        >
          <div className="kb-preview-viewer__page-inner">
            <header className="kb-preview-viewer__page-head">
              <Text as="span" variant="label-sm-bold" color="secondary">
                Стр. {page.index} из {pages.length}
              </Text>
              {page.kicker ? (
                <Text
                  as="span"
                  variant="label-sm"
                  color="secondary"
                  className="kb-preview-viewer__page-kicker"
                >
                  {page.kicker}
                </Text>
              ) : null}
            </header>
            <div
              className="kb-preview-viewer__page-banner"
              style={{
                background: `linear-gradient(120deg, hsl(${page.hue} 55% 92%), hsl(${(page.hue + 28) % 360} 40% 97%))`,
              }}
              aria-hidden
            />
            <Text as="h3" variant="subtitle-md-bold" className="kb-preview-viewer__page-heading">
              {page.heading}
            </Text>
            {page.paragraphs.map((para) => (
              <Text
                as="p"
                key={para.slice(0, 48)}
                variant="body-md"
                className="kb-preview-viewer__page-text"
              >
                {para}
              </Text>
            ))}
            {page.bullets.length > 0 ? (
              <ul className="kb-preview-viewer__page-bullets">
                {page.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            <Text as="p" variant="label-sm" color="secondary" className="kb-preview-viewer__page-footer">
              {page.footer}
            </Text>
          </div>
        </article>
      ))}
      <Text as="p" variant="body-sm" color="secondary" className="kb-preview-viewer__readonly">
        Только просмотр · редактирование недоступно
      </Text>
    </div>
  );
}

/** TXT: сплошной поток текста с серой каймой, без разбиения на страницы. */
export function TxtViewer({ doc }: Props) {
  const pages = useMemo(() => buildDocumentPages(doc), [doc]);
  const hue = pages[0]?.hue ?? 220;

  return (
    <div className="kb-preview-viewer kb-preview-viewer--txt">
      <article className="kb-preview-viewer__txt-sheet">
        <header className="kb-preview-viewer__txt-head">
          <Text as="h3" variant="subtitle-md-bold" className="kb-preview-viewer__page-heading">
            {doc.title}
          </Text>
          <Text as="p" variant="label-sm" color="secondary">
            TXT · {doc.sizeLabel} · обновлено {doc.updatedAt}
          </Text>
        </header>
        <div
          className="kb-preview-viewer__page-banner"
          style={{
            background: `linear-gradient(120deg, hsl(${hue} 20% 88%), hsl(${(hue + 20) % 360} 12% 94%))`,
          }}
          aria-hidden
        />
        <div className="kb-preview-viewer__txt-body">
          {pages.map((page) => (
            <section key={page.index} className="kb-preview-viewer__txt-section">
              {page.index > 1 ? (
                <Text as="h4" variant="label-md-bold" className="kb-preview-viewer__txt-section-title">
                  {page.heading}
                </Text>
              ) : null}
              {page.paragraphs.map((para) => (
                <Text
                  as="p"
                  key={`${page.index}-${para.slice(0, 40)}`}
                  variant="body-md"
                  className="kb-preview-viewer__page-text"
                >
                  {para}
                </Text>
              ))}
              {page.bullets.length > 0 ? (
                <ul className="kb-preview-viewer__page-bullets">
                  {page.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>
      </article>
      <Text as="p" variant="body-sm" color="secondary" className="kb-preview-viewer__readonly">
        Только просмотр · редактирование недоступно
      </Text>
    </div>
  );
}

/** Изображение: уникальная заглушка по документу (без общего JPG). */
export function ImageViewer({ doc }: Props) {
  const page = useMemo(() => buildDocumentPages(doc)[0]!, [doc]);
  const label = doc.preview.imageLabel ?? doc.title;

  return (
    <div className="kb-preview-viewer kb-preview-viewer--image">
      <div
        className="kb-preview-viewer__image-mock"
        style={{
          background: `linear-gradient(160deg, hsl(${page.hue} 52% 46%), hsl(${(page.hue + 50) % 360} 40% 24%))`,
        }}
        role="img"
        aria-label={label}
      >
        <FileTypeGlyph fileType="image" className="kb-preview-viewer__image-glyph" />
        <Text as="p" variant="subtitle-md-bold" className="kb-preview-viewer__image-title">
          {label}
        </Text>
        <Text as="p" variant="body-sm" className="kb-preview-viewer__image-meta">
          {doc.sizeLabel} · обновлено {doc.updatedAt}
        </Text>
      </div>
      <Text as="p" variant="body-sm" color="secondary">
        {page.paragraphs[0]}
      </Text>
    </div>
  );
}

function ZipTreeRows({
  nodes,
  expanded,
  onToggle,
  depth = 0,
}: {
  nodes: ArchiveTreeNode[];
  expanded: Set<string>;
  onToggle: (id: string) => void;
  depth?: number;
}) {
  return (
    <ul className="kb-zip-tree" style={{ ['--depth' as string]: depth }}>
      {nodes.map((node) => {
        const isFolder = node.kind === 'folder';
        const open = isFolder && expanded.has(node.id);
        return (
          <li key={node.id} className="kb-zip-tree__item">
            <div
              className={`kb-zip-tree__row${isFolder ? ' is-folder' : ''}${open ? ' is-open' : ''}`}
              style={{ paddingLeft: 8 + depth * 16 }}
            >
              {isFolder ? (
                <button
                  type="button"
                  className="kb-zip-tree__twist"
                  aria-expanded={open}
                  aria-label={open ? 'Свернуть' : 'Развернуть'}
                  onClick={() => onToggle(node.id)}
                >
                  <Icon
                    path={
                      open
                        ? 'Arrows & Directions/CaretDown'
                        : 'Arrows & Directions/CaretRight'
                    }
                    size={14}
                    weight="bold"
                  />
                </button>
              ) : (
                <span className="kb-zip-tree__twist kb-zip-tree__twist--spacer" aria-hidden />
              )}
              {isFolder ? (
                <button
                  type="button"
                  className="kb-zip-tree__main"
                  onClick={() => onToggle(node.id)}
                >
                  <Icon path="Office & Editing/FolderSimple" size={18} weight={open ? 'fill' : 'regular'} />
                  <span className="kb-zip-tree__name">{node.name}</span>
                </button>
              ) : (
                <span className="kb-zip-tree__main">
                  <FileTypeGlyph fileType={node.fileType} className="kb-file-glyph--sm" />
                  <span className="kb-zip-tree__name">{node.name}</span>
                  <span className="kb-zip-tree__meta">{node.sizeLabel}</span>
                </span>
              )}
            </div>
            {isFolder && open ? (
              <ZipTreeRows
                nodes={node.children}
                expanded={expanded}
                onToggle={onToggle}
                depth={depth + 1}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** ZIP: дерево содержимого в стиле проводника. */
export function ZipExplorerViewer({ doc }: Props) {
  const preset = useMemo(() => resolveArchivePreset(doc.title), [doc.title]);
  const fileCount = useMemo(() => flattenArchiveFiles(preset.tree).length, [preset.tree]);
  const folderCount = useMemo(() => countArchiveFolders(preset.tree), [preset.tree]);

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setExpanded(new Set());
  }, [doc.id]);

  const onToggle = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return (
    <div className="kb-preview-viewer kb-preview-viewer--zip">
      <div className="kb-zip-explorer">
        <header className="kb-zip-explorer__head">
          <div className="kb-zip-explorer__title">
            <Icon path="Office & Editing/FileArchive" size={18} weight="regular" />
            <Text as="span" variant="label-md-bold">
              {preset.zipName}
            </Text>
          </div>
          <Text as="span" variant="body-sm" color="secondary">
            {fileCount} файлов · {folderCount} папок
            {doc.sizeLabel ? ` · ${doc.sizeLabel}` : ''}
          </Text>
        </header>
        <div className="kb-zip-explorer__pane" role="tree" aria-label="Содержимое архива">
          <ZipTreeRows nodes={preset.tree} expanded={expanded} onToggle={onToggle} />
        </div>
        <Text as="p" variant="body-sm" color="secondary" className="kb-preview-viewer__readonly">
          Мок-просмотр · распаковка недоступна
        </Text>
      </div>
    </div>
  );
}

export function DocumentViewer({ doc, layout }: Props) {
  switch (doc.fileType) {
    case 'pptx':
      return <PptxViewer doc={doc} layout={layout} />;
    case 'xlsx':
      return <XlsxViewer doc={doc} />;
    case 'image':
      return <ImageViewer doc={doc} />;
    case 'zip':
      return <ZipExplorerViewer doc={doc} />;
    case 'txt':
      return <TxtViewer doc={doc} />;
    default:
      return <PagesViewer doc={doc} />;
  }
}
