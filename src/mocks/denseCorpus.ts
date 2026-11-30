import type { Acl, Document, FileType, Folder, FolderScope } from '@/types/knowledge';

const AUTHORS = [
  'pers-kostya',
  'pers-maria',
  'pers-gleb',
  'pers-yulia',
  'pers-anna',
  'pers-elena',
  'pers-timofey',
] as const;

const TYPES: FileType[] = ['pdf', 'docx', 'xlsx', 'pptx', 'image', 'txt', 'md'];

type SizeBucket = 'sm' | 'md' | 'lg';

type EnrichSpec = {
  parentId: string;
  scope: FolderScope;
  acl?: Acl;
  /** Новые подпапки (2–4). */
  childNames: string[];
  /** Сколько файлов в корне родителя (добиваем до этого, если меньше). */
  rootFiles: number;
  /** Файлов в каждой новой подпапке. */
  childFiles: number;
  tag: string;
  titleStem: string;
};

const SPECS: EnrichSpec[] = [
  {
    parentId: 'fld-bigdata',
    scope: 'management',
    childNames: ['Витрины данных', 'ML-пайплайны', 'Отчёты ДИТ', 'Пилоты'],
    rootFiles: 11,
    childFiles: 11,
    tag: 'bigdata',
    titleStem: 'Большие данные',
  },
  {
    parentId: 'fld-analytics',
    scope: 'management',
    childNames: ['Дашборды', 'Исследования', 'Методики'],
    rootFiles: 11,
    childFiles: 11,
    tag: 'analytics',
    titleStem: 'Аналитика',
  },
  {
    parentId: 'fld-modeling',
    scope: 'management',
    childNames: ['Транспортные модели', 'Сценарный анализ', 'Валидация'],
    rootFiles: 11,
    childFiles: 11,
    tag: 'modeling',
    titleStem: 'Моделирование',
  },
  {
    parentId: 'fld-consulting',
    scope: 'management',
    childNames: ['Стратегии', 'Исследования рынка', 'Презентации заказчику'],
    rootFiles: 11,
    childFiles: 11,
    tag: 'consulting',
    titleStem: 'Консалтинг',
  },
  {
    parentId: 'fld-dev',
    scope: 'management',
    childNames: ['Архитектура', 'Релизы', 'Техдолг', 'API-контракты'],
    rootFiles: 11,
    childFiles: 11,
    tag: 'dev',
    titleStem: 'Разработка',
  },
  {
    parentId: 'fld-design',
    scope: 'management',
    childNames: ['Бренд-кит 2026', 'UI-киты продуктов', 'Исследования UX'],
    rootFiles: 12,
    childFiles: 11,
    tag: 'design',
    titleStem: 'Дизайн',
  },
  {
    parentId: 'fld-design-events',
    scope: 'management',
    childNames: ['Unity Day', 'Хакатоны', 'Внутренние демо'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'design-events',
    titleStem: 'Мероприятие',
  },
  {
    parentId: 'fld-design-sources',
    scope: 'management',
    childNames: ['Иконки', 'Фотобанк', 'Мокапы Figma'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'design-sources',
    titleStem: 'Исходник',
  },
  {
    parentId: 'fld-design-presentations',
    scope: 'management',
    childNames: ['Шаблон ИЦ', 'Пичи продуктов', 'Для руководства'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'design-pptx',
    titleStem: 'Презентация',
  },
  {
    parentId: 'fld-design-training',
    scope: 'management',
    childNames: ['Онбординг дизайнеров', 'Воркшопы', 'Записи'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'design-training',
    titleStem: 'Обучение',
  },
  {
    parentId: 'fld-design-archive',
    scope: 'management',
    childNames: ['2024', '2025', 'Устаревшие макеты'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'design-archive',
    titleStem: 'Архив',
  },
  {
    parentId: 'fld-design-slides',
    scope: 'management',
    childNames: ['Титулы', 'Диаграммы', 'Люди и фото'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'design-slides',
    titleStem: 'Слайд',
  },
  {
    parentId: 'fld-design-ipr',
    scope: 'management',
    childNames: ['Шаблоны ИПР', 'Примеры', 'Методичка'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'design-ipr',
    titleStem: 'ИПР',
  },
  {
    parentId: 'fld-design-razborka',
    scope: 'management',
    childNames: ['Разборы продуктов', 'Референсы', 'Заметки'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'design-razborka',
    titleStem: 'Разборка',
  },
  {
    parentId: 'fld-design-sreda-ai',
    scope: 'management',
    childNames: ['Промпты', 'Сетапы Motion', 'Экспорты'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'sreda-ai',
    titleStem: 'AI Motion',
  },
  {
    parentId: 'fld-afanasiev',
    scope: 'management',
    childNames: ['Поручения', 'Материалы к совещаниям', 'Стратегия'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'afanasiev',
    titleStem: 'Аппарат АЕА',
  },
  {
    parentId: 'fld-initiatives',
    scope: 'management',
    childNames: ['Поданные', 'В работе', 'Архив инициатив', 'Шаблоны заявок'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'initiatives',
    titleStem: 'Инициатива',
  },
  {
    parentId: 'fld-hr-policies',
    scope: 'management',
    acl: ['admin', 'dept_head'],
    childNames: ['Трудовой распорядок', 'Отпуска', 'Охрана труда'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'hr-policies',
    titleStem: 'Политика HR',
  },
  {
    parentId: 'fld-hr',
    scope: 'management',
    acl: ['admin', 'dept_head'],
    childNames: ['Вакансии', 'Опросы пульса', 'Коммуникации'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'dept_head',
    titleStem: 'HR',
  },
  {
    parentId: 'fld-apparatus-protocols',
    scope: 'management',
    acl: ['admin', 'dept_head'],
    childNames: ['2025', '2026', 'Черновики'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'protocols',
    titleStem: 'Протокол',
  },
  {
    parentId: 'fld-apparatus',
    scope: 'management',
    acl: ['admin', 'dept_head'],
    childNames: ['Поручения', 'Контроль исполнения'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'admin',
    titleStem: 'Аппарат',
  },
  {
    parentId: 'fld-po',
    scope: 'shared',
    childNames: ['Метрики продукта', 'Discovery', 'Ретро'],
    rootFiles: 11,
    childFiles: 10,
    tag: 'po',
    titleStem: 'Продуктовый офис',
  },
  {
    parentId: 'fld-rnd',
    scope: 'shared',
    childNames: ['Исследования', 'Пилоты RnD', 'Отчёты'],
    rootFiles: 10,
    childFiles: 10,
    tag: 'rnd',
    titleStem: 'RnD',
  },
];

function hash(s: string): number {
  return [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
}

function sizeFor(bucket: SizeBucket, h: number): { sizeBytes: number; sizeLabel: string } {
  if (bucket === 'sm') {
    const kb = 80 + (h % 700);
    return { sizeBytes: kb * 1024, sizeLabel: `${kb} КБ` };
  }
  if (bucket === 'md') {
    const mb = 1 + (h % 9);
    const frac = (h % 10) / 10;
    const bytes = Math.round((mb + frac) * 1024 * 1024);
    return {
      sizeBytes: bytes,
      sizeLabel: `${(mb + frac).toFixed(1).replace('.0', '').replace('.', ',')} МБ`,
    };
  }
  const mb = 12 + (h % 40);
  return { sizeBytes: mb * 1024 * 1024, sizeLabel: `${mb} МБ` };
}

function dateFor(h: number): string {
  // Demo "today" aligned with project mocks around Nov 2026
  const base = new Date('2026-11-23T12:00:00');
  const daysBack = h % 320;
  base.setDate(base.getDate() - daysBack);
  return base.toISOString().slice(0, 10);
}

function extTitle(type: FileType, base: string): string {
  switch (type) {
    case 'pdf':
      return `${base}.pdf`;
    case 'docx':
      return `${base}.docx`;
    case 'xlsx':
      return `${base}.xlsx`;
    case 'pptx':
      return `${base}.pptx`;
    case 'image':
      return `${base}.png`;
    case 'txt':
      return `${base}.txt`;
    case 'md':
      return `${base}.md`;
    case 'zip':
      return `${base}.zip`;
  }
}

function makeDoc(opts: {
  id: string;
  folderId: string;
  titleStem: string;
  index: number;
  tag: string;
  acl: Acl;
}): Document {
  const h = hash(opts.id);
  const fileType = TYPES[h % TYPES.length]!;
  const bucket: SizeBucket = h % 5 === 0 ? 'lg' : h % 3 === 0 ? 'sm' : 'md';
  const { sizeBytes, sizeLabel } = sizeFor(bucket, h);
  const updatedAt = dateFor(h);
  const uploadedAt = dateFor(h + 3);
  const createdById = AUTHORS[h % AUTHORS.length]!;
  const baseName = `${opts.titleStem} · материал ${opts.index}`;
  const title = extTitle(fileType, baseName);
  const pages = [
    `${opts.titleStem} · материал ${opts.index} — обложка`,
    `Раздел ${opts.index}: ${opts.titleStem}. Рабочие договорённости и ссылки для демо-превью.`,
    `Содержание: тег «${opts.tag}», папка ${opts.folderId}, обновлено ${updatedAt}.`,
    `Приложение: чек-лист готовности материала ${opts.index} и связанные шаблоны.`,
  ];

  return {
    id: opts.id,
    title,
    folderId: opts.folderId,
    fileType,
    updatedAt,
    sizeLabel,
    sizeBytes,
    tags: [opts.tag, fileType, h % 2 === 0 ? 'актуальное' : 'черновик'],
    acl: opts.acl,
    body: `${opts.titleStem}. Файл ${opts.index} в папке ${opts.folderId}. ${opts.tag}.`,
    preview: {
      kind: fileType,
      pages,
      imageLabel: fileType === 'image' ? baseName : undefined,
    },
    createdById,
    createdAt: uploadedAt,
    uploadedAt,
  };
}

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function buildDenseCorpus(existingDocFolderCounts: Map<string, number>): {
  folders: Folder[];
  documents: Document[];
} {
  const folders: Folder[] = [];
  const documents: Document[] = [];

  for (const spec of SPECS) {
    const acl = spec.acl ?? [];
    const childFolders = spec.childNames.map((name, i) => {
      const id = `fld-dense-${spec.parentId.replace(/^fld-/, '')}-${i + 1}-${slug(name)}`;
      const folder: Folder = {
        id,
        name,
        parentId: spec.parentId,
        acl,
        scope: spec.scope,
      };
      folders.push(folder);
      return folder;
    });

    const existingRoot = existingDocFolderCounts.get(spec.parentId) ?? 0;
    const needRoot = Math.max(0, spec.rootFiles - existingRoot);
    for (let i = 1; i <= needRoot; i++) {
      documents.push(
        makeDoc({
          id: `doc-dense-${spec.parentId}-root-${i}`,
          folderId: spec.parentId,
          titleStem: spec.titleStem,
          index: i,
          tag: spec.tag,
          acl,
        }),
      );
    }

    for (const child of childFolders) {
      for (let i = 1; i <= spec.childFiles; i++) {
        documents.push(
          makeDoc({
            id: `doc-dense-${child.id}-${i}`,
            folderId: child.id,
            titleStem: child.name,
            index: i,
            tag: spec.tag,
            acl,
          }),
        );
      }
    }
  }

  return { folders, documents };
}
