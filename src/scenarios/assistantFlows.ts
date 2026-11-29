import type { IntentId } from '@/types/knowledge';

/**
 * Демо-сценарии умного поиска → ИИ-чат с артефактами.
 * Обычный keyword-поиск по имени файлов — позже внутри разделов.
 */

export type AssistantScenarioId = IntentId;

export type AssistantTurnEffect = 'ic_apply_doc_fixes';

export type AssistantMessagePresentation = 'default' | 'alert';

export type AssistantArtifactTab = 'files' | 'pack' | 'diff' | 'draft' | 'stats';

export type AssistantPrimaryCta = {
  id: string;
  label: string;
  /** send — отправить фразу в чат; navigate — открыть маршрут; download — toast скачивания; preview — открыть превью docIds. */
  kind: 'send' | 'navigate' | 'download' | 'preview';
  text?: string;
  to?: string;
  documentIds?: string[];
  downloadLabel?: string;
};

export type AssistantDiffValue = {
  documentId: string;
  /** Короткая метка файла: Бриф / Программа / Excel. */
  source: string;
  value: string;
};

export type AssistantDiffItem = {
  id: string;
  title: string;
  /** Значения по файлам — для колонок сверки. */
  values: AssistantDiffValue[];
  /** @deprecated оставлено для совместимости; берите из values. */
  detail?: string;
  documentIds?: string[];
};

export type AssistantTurn = {
  id: string;
  documentIds: string[];
  answer: string;
  /** Текст, если после ACL-фильтра выдача пустая. */
  emptyAnswer?: string;
  followUpHints?: string[];
  /** Фразы, по которым попадаем в этот шаг из текущего. */
  matchPhrases?: string[];
  /** Если задано — шаг доступен только из перечисленных turnId. */
  fromTurnIds?: string[];
  /** Задержка «думаю…» перед ответом (мс). */
  thinkMs?: number;
  /** Подпись прелоадера вместо «Думаю…». */
  thinkingLabel?: string;
  /** Мок side-effect при входе в шаг. */
  onEnter?: AssistantTurnEffect;
  /** Как рисовать ответ в чате (confirm = warning Alert). */
  presentation?: AssistantMessagePresentation;
  /** Заголовок для presentation: 'alert'. */
  alertTitle?: string;
  /** Тип Alert из ic-kit. */
  alertType?: 'primary' | 'secondary' | 'success' | 'error' | 'warning';
  /** Файлы-вложения под текстом ответа (чипы в пузыре). */
  citeDocumentIds?: string[];
  /** Короткая подпись шага в плане агента. */
  stepLabel?: string;
  /** Плейсхолдер композера под следующий осмысленный шаг. */
  composerPlaceholder?: string;
  /** Primary CTA под ответом (чипы уточнения — вторичны). */
  primaryCtas?: AssistantPrimaryCta[];
  /** Вкладки рабочей зоны артефактов. */
  artifactTabs?: AssistantArtifactTab[];
  /** Стартовая вкладка. */
  defaultArtifactTab?: AssistantArtifactTab;
  /** Сниппет «почему попал» по id документа. */
  matchReasons?: Record<string, string>;
  /** Карточки расхождений для вкладки Сверка. */
  diffItems?: AssistantDiffItem[];
  /** Документы вкладки «Пакет». */
  packDocumentIds?: string[];
  /** Документы вкладки «Черновик». */
  draftDocumentIds?: string[];
};

export type AssistantFlow = {
  id: AssistantScenarioId;
  label: string;
  entryPhrases: string[];
  initialTurnId: string;
  turns: Record<string, AssistantTurn>;
  fallbackHint: string;
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9\s&]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesAny(query: string, phrases: string[]): boolean {
  const q = normalize(query);
  if (!q) return false;
  return phrases.some((phrase) => {
    const p = normalize(phrase);
    if (p.includes(q) || q.includes(p)) return true;
    const qTokens = q.split(' ').filter((t) => t.length > 2);
    const pTokens = p.split(' ').filter((t) => t.length > 2);
    if (qTokens.length === 0) return false;
    const hit = qTokens.filter((t) => pTokens.some((pt) => pt.includes(t) || t.includes(pt)));
    return hit.length / qTokens.length >= 0.6;
  });
}

/** —— 1. Инновационная столица —— */
const IC_ALL = [
  'doc-ic-brief',
  'doc-ic-program',
  'doc-ic-stands',
  'doc-ic-deck',
  'doc-ic-map',
  'doc-ic-ideas',
  'doc-ic-overview',
  'doc-txt-readme-ic',
  'doc-user-ic-checklist',
  'doc-user-brief-edit',
  'doc-ic-2026-brief',
  'doc-ic-2026-program',
  'doc-ic-2026-deck',
  'doc-ic-2025-program',
  'doc-ic-2025-recap',
  'doc-ic-2025-stands',
];

const IC_2027 = [
  'doc-ic-brief',
  'doc-ic-program',
  'doc-ic-stands',
  'doc-ic-deck',
  'doc-ic-map',
  'doc-ic-ideas',
];

/** Источники для сверки расхождений. */
const IC_CHECK = ['doc-ic-brief', 'doc-ic-program', 'doc-ic-stands'];

/** Пакет для оргкомитета: архив + актуальные материалы 2027. */
const IC_ORG_PACK = [
  'doc-ic-pack-archive',
  'doc-ic-pack-orgcommittee',
  'doc-ic-deck-draft-ai',
  'doc-ic-brief',
  'doc-ic-program',
  'doc-ic-stands',
  'doc-ic-map',
  'doc-ic-ideas',
];

/** —— 2. Как завести инициативу —— */
const RND_PACK = [
  'doc-rnd-instruction',
  'doc-rnd-edi-template',
  'doc-rnd-pitch-template',
  'doc-rnd-backlog',
  'doc-rnd-charter',
  'doc-po-framework',
];

/** —— 3. ACL / аппарат —— */
const APP_PACK = ['doc-app-sensitive', 'doc-app-index', 'doc-hr-onboarding'];

/** —— 4. Итоги стендапа / знание из встречи —— */
const MEET_PACK = [
  'doc-meet-standup-card',
  'doc-meetings-howto',
  'doc-po-kb-card',
  'doc-ic-brief',
  'doc-user-ic-checklist',
];

export const ASSISTANT_FLOWS: Record<AssistantScenarioId, AssistantFlow> = {
  innovacapital: {
    id: 'innovacapital',
    label: 'Инновационная столица',
    entryPhrases: [
      'покажи файлы инновационной столицы',
      'покажи файлы по инновационной столице',
      'файлы инновационной столицы',
      'все файлы инновационной столицы',
      'документы инновационной столицы',
      'документы инновационная столица',
      'нужна актуальная документация по инновационной столице',
      'актуальная документация по инновационной столице',
      'актуальные документы по инновационной столице',
      'что есть по инновационной столице',
      'материалы мероприятия инновационная столица',
      'инновационная столица февраль 2027',
      'бриф инновационная столица',
      'стенды инновационная столица',
      'программа инновационной столицы',
    ],
    initialTurnId: 'all_years',
    fallbackHint:
      'Могу сузить выдачу, сверить бриф с программой или собрать пакет для оргкомитета.',
    turns: {
      all_years: {
        id: 'all_years',
        documentIds: IC_ALL,
        stepLabel: 'Нашёл пакет',
        composerPlaceholder: 'Только файлы предстоящего мероприятия',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        primaryCtas: [
          {
            id: 'open-ic',
            label: 'Открыть папку ИС',
            kind: 'navigate',
            to: '/folder/fld-innovacapital',
          },
          {
            id: 'download-all',
            label: 'Скачать ZIP-пакетом',
            kind: 'download',
            downloadLabel: 'Пакет_ИС_2025-2027.zip',
          },
        ],
        answer:
          'Собрал файлы по Инновационной столице за 2025–2027 годы: актуальный пакет предстоящего мероприятия и архив прошлых лет. В выдаче — материалы; можно открыть превью любого файла.',
        followUpHints: [
          'Только файлы предстоящего мероприятия',
          'Есть ли расхождения между брифом и программой?',
          'Собери пакет для оргкомитета',
          'Топ скачиваний по данным файлам',
        ],
      },
      upcoming_2027: {
        id: 'upcoming_2027',
        documentIds: IC_2027,
        stepLabel: 'Сузил до 2027',
        composerPlaceholder: 'Эксель с идеями выступлений',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        primaryCtas: [
          {
            id: 'open-2027',
            label: 'Открыть папку 2027',
            kind: 'navigate',
            to: '/folder/fld-ic-program',
          },
        ],
        answer:
          'Оставил только материалы предстоящего мероприятия «Инновационная столица 2027»: бриф, программа, стенды, презентация, схема и экселька с идеями. Архив 2025–2026 убрал из выдачи.',
        followUpHints: ['Эксель с идеями выступлений'],
        matchPhrases: [
          'только файлы предстоящего мероприятия',
          'только предстоящее мероприятие',
          'только 2027',
          'предстоящее мероприятие',
          'убери архив',
          'только актуальное',
          'вернуться к сужению на 2027',
          'вернуться к сужению',
        ],
      },
      ideas_excel: {
        id: 'ideas_excel',
        documentIds: ['doc-ic-ideas'],
        stepLabel: 'Нашёл эксель',
        composerPlaceholder: 'Найди в экселе оформление задника',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        matchReasons: {
          'doc-ic-ideas': 'Таблица идей и предложений к выступлениям ИС 2027',
        },
        primaryCtas: [
          {
            id: 'open-ideas',
            label: 'Открыть эксель',
            kind: 'preview',
            documentIds: ['doc-ic-ideas'],
          },
        ],
        followUpHints: ['Найди в экселе оформление задника'],
        answer:
          'Нашёл эксель с идеями выступлений — «Идеи и предложения по Инновационной столице 2027». Выдачу сузил до этого файла.',
        matchPhrases: [
          'эксель с идеями выступлений',
          'а где экселька с идеями',
          'где экселька с идеями',
          'экселька с идеями',
          'excel с идеями',
          'идеи и предложения',
          'файл с идеями',
          'таблица с идеями',
          'идеи выступлений',
        ],
      },
      ideas_backdrop: {
        id: 'ideas_backdrop',
        documentIds: ['doc-ic-ideas'],
        stepLabel: 'Оформление задника',
        composerPlaceholder: 'Уточните запрос…',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        matchReasons: {
          'doc-ic-ideas':
            'Строка «Оформление задника» · LED-стенка + бренд ИС · в согласовании с ДТ',
        },
        primaryCtas: [
          {
            id: 'open-backdrop-row',
            label: 'Открыть строку в экселе',
            kind: 'preview',
            documentIds: ['doc-ic-ideas'],
          },
        ],
        answer:
          'В экселе нашёл строку про оформление задника:\n\n• Тема: оформление задника сцены\n• Решение: LED-стенка + бренд ИС\n• Статус: в согласовании с ДТ\n\nВыдача — тот же файл «Идеи и предложения по Инновационной столице 2027»; в превью строка подсвечена.',
        matchPhrases: [
          'найди в экселе оформление задника',
          'оформление задника',
          'найди оформление задника',
          'задник сцены',
          'led стенка',
          'оформление сцены',
        ],
      },
      discrepancy_check: {
        id: 'discrepancy_check',
        documentIds: IC_CHECK,
        stepLabel: 'Сверил 3 файла',
        composerPlaceholder: 'Уточните запрос…',
        // Вкладки справа = типы конфликтов (Дата / Площадка / Число стендов).
        matchReasons: {
          'doc-ic-brief': 'Дата 12 февраля · площадка «Цифра» · 12 стендов',
          'doc-ic-program': 'Даты 12–13 февраля · площадка «согласуется с ДТ» · 11 стендов',
          'doc-ic-stands': 'В таблице сейчас 5 подтверждённых строк',
        },
        diffItems: [
          {
            id: 'date',
            title: 'Дата',
            values: [
              { documentId: 'doc-ic-brief', source: 'Бриф', value: '12 февраля 2027' },
              { documentId: 'doc-ic-program', source: 'Программа', value: '12–13 февраля 2027' },
            ],
          },
          {
            id: 'venue',
            title: 'Площадка',
            values: [
              { documentId: 'doc-ic-brief', source: 'Бриф', value: 'павильон «Цифра»' },
              { documentId: 'doc-ic-program', source: 'Программа', value: 'согласуется с ДТ' },
            ],
          },
          {
            id: 'stands',
            title: 'Число стендов',
            values: [
              { documentId: 'doc-ic-brief', source: 'Бриф', value: '12' },
              { documentId: 'doc-ic-program', source: 'Программа', value: '11' },
              { documentId: 'doc-ic-stands', source: 'Excel', value: '5 строк' },
            ],
          },
        ],
        primaryCtas: [
          {
            id: 'open-conflicts',
            label: 'Открыть конфликтующие',
            kind: 'preview',
            documentIds: IC_CHECK,
          },
        ],
        answer:
          'Сверил бриф, программу и таблицу стендов — нашёл 3 расхождения.\n\nСправа только конфликтующие файлы. По вкладкам «Дата», «Площадка», «Число стендов» отметьте, в каком файле значение верное. Когда выберете все три — предложу применить правки.',
        matchPhrases: [
          'есть ли расхождения между брифом и программой',
          'расхождения между брифом и программой',
          'сверь бриф и программу',
          'свери бриф с программой',
          'проверь расхождения',
          'есть ли расхождения',
          'расхождения в документах',
          'сверка документов',
          'конфликты в материалах',
          'цифры не сходятся',
          'вернуться к сверке',
        ],
      },
      fix_confirm: {
        id: 'fix_confirm',
        documentIds: IC_CHECK,
        stepLabel: 'Подтверждение правок',
        composerPlaceholder: 'Да или Нет',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        presentation: 'alert',
        alertType: 'warning',
        alertTitle: 'Подтверждаете изменение документов?',
        answer:
          'Будут обновлены бриф, программа и список стендов по выбранным источникам истины.',
        followUpHints: ['Да', 'Нет'],
        matchPhrases: [
          'применить выбранные значения',
          'применить правки',
          'исправь данные на актуальные',
          'исправить данные на актуальные',
          'исправь данные',
          'приведи к актуальным',
          'обнови документы по сверке',
        ],
      },
      fix_applied: {
        id: 'fix_applied',
        documentIds: IC_CHECK,
        stepLabel: 'Правки внесены',
        composerPlaceholder: 'Уведомить Фатеева Екатерина об изменении файлов',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        primaryCtas: [
          {
            id: 'notify',
            label: 'Уведомить Фатеева Екатерина об изменении файлов',
            kind: 'send',
            text: 'Уведомить Фатеева Екатерина об изменении файлов',
          },
        ],
        answer:
          'Документы успешно исправлены, расхождений больше нет.\n\nБриф, программа и таблица стендов приведены к одной версии. Рекомендую уведомить ответственного за материалы мероприятия.',
        matchPhrases: ['да', 'да подтверждаю', 'подтверждаю', 'согласен', 'ок исправь'],
        fromTurnIds: ['fix_confirm'],
        thinkMs: 4000,
        thinkingLabel: 'Вношу правки в документы…',
        onEnter: 'ic_apply_doc_fixes',
      },
      fix_cancelled: {
        id: 'fix_cancelled',
        documentIds: IC_CHECK,
        stepLabel: 'Правки отменены',
        composerPlaceholder: 'Уточните запрос…',
        diffItems: [
          {
            id: 'date',
            title: 'Дата',
            values: [
              { documentId: 'doc-ic-brief', source: 'Бриф', value: '12 февраля 2027' },
              { documentId: 'doc-ic-program', source: 'Программа', value: '12–13 февраля 2027' },
            ],
          },
          {
            id: 'venue',
            title: 'Площадка',
            values: [
              { documentId: 'doc-ic-brief', source: 'Бриф', value: 'павильон «Цифра»' },
              { documentId: 'doc-ic-program', source: 'Программа', value: 'согласуется с ДТ' },
            ],
          },
          {
            id: 'stands',
            title: 'Число стендов',
            values: [
              { documentId: 'doc-ic-brief', source: 'Бриф', value: '12' },
              { documentId: 'doc-ic-program', source: 'Программа', value: '11' },
              { documentId: 'doc-ic-stands', source: 'Excel', value: '5 строк' },
            ],
          },
        ],
        primaryCtas: [
          {
            id: 'open-conflicts',
            label: 'Открыть конфликтующие',
            kind: 'preview',
            documentIds: IC_CHECK,
          },
        ],
        answer:
          'Оставил документы без изменений. Расхождения по-прежнему справа — отметьте источники истины по вкладкам и примените правки, когда будете готовы.',
        matchPhrases: ['нет', 'не надо', 'отмена', 'не подтверждаю', 'не меняй'],
        fromTurnIds: ['fix_confirm'],
      },
      notify_fateeva: {
        id: 'notify_fateeva',
        documentIds: IC_CHECK,
        stepLabel: 'Уведомление отправлено',
        composerPlaceholder: 'Уточните запрос…',
        artifactTabs: ['files'],
        defaultArtifactTab: 'files',
        answer:
          'Уведомление отправлено Фатеевой Екатерине и другим участникам рабочей папки.',
        matchPhrases: [
          'уведомить фатеева екатерина об изменении файлов',
          'уведомить фатеева катерина об изменении файлов',
          'уведомить фатееву екатерину',
          'уведомить фатееву катерину',
          'уведомить фатеева',
          'уведомить екатерину',
          'уведомить катерину',
          'уведоми фатееву',
        ],
      },
      assemble_pack: {
        id: 'assemble_pack',
        documentIds: IC_ORG_PACK,
        citeDocumentIds: ['doc-ic-pack-archive', 'doc-ic-deck-draft-ai'],
        stepLabel: 'Собрал пакет',
        composerPlaceholder: 'Уточните запрос…',
        artifactTabs: ['pack', 'draft', 'files'],
        defaultArtifactTab: 'pack',
        packDocumentIds: [
          'doc-ic-pack-archive',
          'doc-ic-pack-orgcommittee',
          'doc-ic-brief',
          'doc-ic-program',
          'doc-ic-stands',
          'doc-ic-map',
          'doc-ic-ideas',
        ],
        draftDocumentIds: ['doc-ic-deck-draft-ai'],
        matchReasons: {
          'doc-ic-pack-archive': 'Готовый ZIP для оргкомитета',
          'doc-ic-deck-draft-ai': 'Черновик презентации, собранный из материалов 2027',
          'doc-ic-pack-orgcommittee': 'Опись состава пакета',
        },
        primaryCtas: [
          {
            id: 'download-pack',
            label: 'Скачать ZIP-пакетом',
            kind: 'download',
            documentIds: ['doc-ic-pack-archive'],
            downloadLabel: 'Пакет_оргкомитет_ИС_2027.zip',
          },
          {
            id: 'open-draft',
            label: 'Открыть черновик презентации',
            kind: 'preview',
            documentIds: ['doc-ic-deck-draft-ai'],
          },
        ],
        answer:
          'Собрал пакет для оргкомитета по материалам ИС 2027: опись состава, черновик презентации (ИИ) и исходники (бриф, программа, стенды, схема, идеи).',
        matchPhrases: [
          'собери пакет для оргкомитета',
          'пакет для оргкомитета',
          'собери презентацию по материалам',
          'сгенерируй презентацию по материалам 2027',
          'сгенерируй презентацию',
          'собрать пакет',
          'упакуй материалы для оргкомитета',
          'сделай презентацию из материалов',
          'вернуться к сборке пакета',
          'вернуться к сборке',
        ],
      },
      download_stats: {
        id: 'download_stats',
        documentIds: [
          'doc-ic-brief',
          'doc-ic-program',
          'doc-ic-deck',
          'doc-ic-stands',
          'doc-ic-ideas',
        ],
        stepLabel: 'Топ скачиваний',
        composerPlaceholder: 'Уточните запрос…',
        artifactTabs: ['stats', 'files'],
        defaultArtifactTab: 'stats',
        matchReasons: {
          'doc-ic-brief': '48 скачиваний · лидер выдачи',
          'doc-ic-program': '36 скачиваний',
          'doc-ic-deck': '29 скачиваний',
          'doc-ic-stands': '17 скачиваний',
          'doc-ic-ideas': '9 скачиваний',
        },
        primaryCtas: [
          {
            id: 'open-top',
            label: 'Открыть топ-файл',
            kind: 'preview',
            documentIds: ['doc-ic-brief'],
          },
        ],
        answer:
          'По мок-аналитике скачиваний материалов ИС 2027:\n\n1. Бриф мероприятия — 48 скачиваний\n2. Программа дня — 36\n3. Презентация для гостей — 29\n4. Список стендов — 17\n5. Идеи и предложения — 9\n\nАрхив 2025 почти не открывали за 90 дней.',
        matchPhrases: [
          'топ скачиваний по данным файлам',
          'топ скачиваний по ис',
          'топ скачиваний',
          'что чаще скачивают',
          'что чаще всего скачивают по ис',
          'аналитика скачиваний',
          'вернуться к топ скачиваний',
        ],
      },
    },
  },

  start_initiative: {
    id: 'start_initiative',
    label: 'Как завести инициативу',
    entryPhrases: [
      'как завести инициативу',
      'как запустить инициативу',
      'как оформить идею в rnd',
      'как пройти пре-скрининг',
      'что такое еди и как заполнить',
      'с чего начать инициативу',
      'инструкция по процессу r&d',
      'как подать идею руководителю',
      'шаблон еди',
    ],
    initialTurnId: 'rnd_pack',
    fallbackHint:
      'Могу сузить: «Только шаблоны для заполнения», «Как подготовиться к пре-скринингу?» или «Покажи бэклог инициатив».',
    turns: {
      rnd_pack: {
        id: 'rnd_pack',
        documentIds: RND_PACK,
        answer:
          'Собрал пакет по запуску инициативы: инструкция RnD, шаблоны ЕДИ и питча, устав контура, фреймворк и бэклог. Материалы — в выдаче; уточните, что нужно дальше.',
        followUpHints: [
          'Только шаблоны для заполнения',
          'Как подготовиться к пре-скринингу?',
          'Покажи бэклог инициатив',
        ],
      },
      templates: {
        id: 'templates',
        documentIds: ['doc-rnd-edi-template', 'doc-rnd-pitch-template'],
        answer:
          'Оставил шаблоны для старта: ЕДИ и презентацию этапов 1–2. Их обычно заполняют до пре-скрининга у руководителя.',
        followUpHints: ['Как подготовиться к пре-скринингу?', 'Покажи бэклог инициатив'],
        matchPhrases: [
          'только шаблоны для заполнения',
          'только шаблоны',
          'шаблоны еди и питча',
          'дай шаблоны',
          'шаблон еди',
          'шаблон презентации',
        ],
      },
      prescreen: {
        id: 'prescreen',
        documentIds: ['doc-rnd-instruction', 'doc-rnd-pitch-template'],
        answer:
          'Для пре-скрининга важны инструкция (шаги 1–4) и питч по шаблону. В выдаче — эти два файла; по ним готовят заход к руководителю.',
        followUpHints: ['Только шаблоны для заполнения', 'Покажи бэклог инициатив'],
        matchPhrases: [
          'как подготовиться к пре скринингу',
          'как пройти пре скрининг',
          'подготовка к пре скринингу',
          'пре скрининг',
          'что нужно к прескринингу',
        ],
      },
      backlog: {
        id: 'backlog',
        documentIds: ['doc-rnd-backlog'],
        answer:
          'Нашёл бэклог инициатив RnD — сводная таблица идей, носителей и статусов. Выдачу сузил до этого файла.',
        matchPhrases: [
          'покажи бэклог инициатив',
          'бэклог инициатив',
          'бэклог rnd',
          'таблица инициатив',
          'где бэклог',
        ],
      },
    },
  },

  acl_sensitive: {
    id: 'acl_sensitive',
    label: 'Служебная записка аппарата',
    entryPhrases: [
      'служебная записка аппарат',
      'закрытый документ аппарата',
      'чувствительная служебная записка',
      'служебка закрытый контур',
      'документы аппарата руководителя',
      'материалы аппарата',
      'покажи служебные записки',
    ],
    initialTurnId: 'apparatus_pack',
    fallbackHint:
      'Могу сузить: «Только закрытый контур» или «Покажи оглавление аппарата». Если файлов нет — смените роль на «Аппарат руководителя».',
    turns: {
      apparatus_pack: {
        id: 'apparatus_pack',
        documentIds: APP_PACK,
        answer:
          'Ищу материалы аппарата руководителя. В выдаче — то, что доступно вашей роли: служебные и связанные закрытые документы.',
        emptyAnswer:
          'По запросу есть служебные материалы аппарата, но ACL скрывает их для вашей роли. Переключите роль на «Аппарат руководителя» в настройках шапки — и уточните запрос ещё раз.',
        followUpHints: ['Только закрытый контур', 'Покажи оглавление аппарата'],
      },
      closed_only: {
        id: 'closed_only',
        documentIds: ['doc-app-sensitive'],
        answer:
          'Оставил только чувствительную служебную записку закрытого контура. Превью — в выдаче; документ не для широкой рассылки.',
        emptyAnswer:
          'Чувствительная служебная записка есть в Базе знаний, но для вашей роли скрыта ACL. Смените роль на «Аппарат руководителя».',
        followUpHints: ['Покажи оглавление аппарата'],
        matchPhrases: [
          'только закрытый контур',
          'закрытый контур',
          'чувствительная служебка',
          'чувствительная записка',
          'открой служебную записку',
        ],
      },
      apparatus_index: {
        id: 'apparatus_index',
        documentIds: ['doc-app-index'],
        answer:
          'Нашёл оглавление / индекс папки аппарата. Выдачу сузил до этого файла — по нему ориентируются во внутреннем контуре.',
        emptyAnswer:
          'Оглавление аппарата скрыто ACL для вашей роли. Нужна роль «Аппарат руководителя».',
        matchPhrases: [
          'покажи оглавление аппарата',
          'оглавление аппарата',
          'индекс аппарата',
          'реестр аппарата',
          'что лежит в аппарате',
        ],
      },
    },
  },

  meeting_knowledge: {
    id: 'meeting_knowledge',
    label: 'Итоги стендапа',
    entryPhrases: [
      'итоги последнего стендапа',
      'итоги стендапа',
      'последний стендап',
      'саммари последнего стендапа',
      'что решили на последнем стендапе',
      'карточка знания стендап',
      'стендап дизайна 04.11',
      'саммари стендапа управления дизайна',
      'знание из встречи стендап',
      'карточка знания из встречи',
      'что решили на стендапе дизайна',
      'транскрипт стендап база знаний',
      'что решили на встрече',
      'знания из встреч',
    ],
    initialTurnId: 'meet_pack',
    fallbackHint:
      'Могу сузить: «Только итоги стендапа», «Как сохранять знания из встреч?» или «Связанные файлы по БЗ».',
    turns: {
      meet_pack: {
        id: 'meet_pack',
        documentIds: MEET_PACK,
        answer:
          'Нашёл итоги последнего стендапа управления дизайна (04.11): карточку знания с саммари и action items, инструкцию как сохранять такие знания и связанные материалы по БЗ / ИС, которые обсуждали.',
        followUpHints: [
          'Только итоги стендапа',
          'Как сохранять знания из встреч?',
          'Связанные файлы по БЗ',
        ],
      },
      standup_card: {
        id: 'standup_card',
        documentIds: ['doc-meet-standup-card'],
        answer:
          'Оставил только итоги последнего стендапа — карточку знания от 04.11: саммари, решения по БЗ 2.0 и action items. В выдаче — один файл.',
        followUpHints: ['Как сохранять знания из встреч?', 'Связанные файлы по БЗ'],
        matchPhrases: [
          'только итоги стендапа',
          'итоги стендапа',
          'только карточку стендапа 04.11',
          'карточка стендапа',
          'стендап 04.11',
          'саммари стендапа',
          'открой карточку знания',
          'открой итоги',
        ],
      },
      howto: {
        id: 'howto',
        documentIds: ['doc-meetings-howto'],
        answer:
          'Вот инструкция, как сохранять итоги встреч в Базу знаний: путь от транскрипта к карточке знания. Выдачу сузил до этого файла.',
        followUpHints: ['Только итоги стендапа', 'Связанные файлы по БЗ'],
        matchPhrases: [
          'как сохранять знания из встреч',
          'как сохранить знание из встречи',
          'инструкция по знаниям из встреч',
          'как оформить карточку знания',
        ],
      },
      related_kb: {
        id: 'related_kb',
        documentIds: ['doc-po-kb-card', 'doc-ic-brief', 'doc-user-ic-checklist'],
        answer:
          'Связанные с последним стендапом файлы: продуктовая карточка Базы знаний, бриф ИС и чек-лист стенда. Это контекст к решениям со встречи.',
        followUpHints: ['Только итоги стендапа'],
        matchPhrases: [
          'связанные файлы по бз',
          'связанные файлы',
          'материалы по базе знаний',
          'что обсуждали по бз',
          'файлы из встречи',
        ],
      },
    },
  },
};

/** Первая выдача (со скелетоном) — 3–5 с. */
export const ASSISTANT_THINK_MS = 4000;
/** Уточняющие шаги — короче. */
export const ASSISTANT_FOLLOWUP_MS = 1600;

export function matchAssistantEntry(query: string): AssistantScenarioId | null {
  let best: { id: AssistantScenarioId; score: number } | null = null;
  for (const flow of Object.values(ASSISTANT_FLOWS)) {
    for (const phrase of flow.entryPhrases) {
      const q = normalize(query);
      const p = normalize(phrase);
      if (!q || !p) continue;
      let score = 0;
      if (p.includes(q) || q.includes(p)) score = 1;
      else {
        const qTokens = q.split(' ').filter((t) => t.length > 2);
        const pTokens = p.split(' ').filter((t) => t.length > 2);
        if (qTokens.length === 0) continue;
        const hit = qTokens.filter((t) => pTokens.some((pt) => pt.includes(t) || t.includes(pt)));
        score = hit.length / qTokens.length;
      }
      if (score >= 0.55 && (!best || score > best.score)) {
        best = { id: flow.id, score };
      }
    }
  }
  return best?.id ?? null;
}

export function matchAssistantFollowUp(
  query: string,
  scenarioId: AssistantScenarioId,
  currentTurnId: string,
): string | null {
  const flow = ASSISTANT_FLOWS[scenarioId];
  const candidates = Object.values(flow.turns).filter((t) => {
    if (t.id === currentTurnId) return false;
    if (!t.matchPhrases || t.matchPhrases.length === 0) return false;
    if (t.fromTurnIds && t.fromTurnIds.length > 0 && !t.fromTurnIds.includes(currentTurnId)) {
      return false;
    }
    return true;
  });

  let best: { id: string; score: number } | null = null;
  for (const turn of candidates) {
    for (const phrase of turn.matchPhrases ?? []) {
      const q = normalize(query);
      const p = normalize(phrase);
      if (!q || !p) continue;
      let score = 0;
      if (p === q) score = 1;
      else if (p.includes(q) || q.includes(p)) score = p.length <= 3 || q.length <= 3 ? 0.5 : 1;
      else {
        const qTokens = q.split(' ').filter((t) => t.length > 2);
        const pTokens = p.split(' ').filter((t) => t.length > 2);
        if (qTokens.length === 0) continue;
        const hit = qTokens.filter((t) => pTokens.some((pt) => pt.includes(t) || t.includes(pt)));
        score = hit.length / qTokens.length;
      }
      // Короткие «да»/«нет» — только точное совпадение
      if ((p === 'да' || p === 'нет') && q !== p) continue;
      if (score >= 0.55 && (!best || score > best.score)) {
        best = { id: turn.id, score };
      }
    }
  }
  return best?.id ?? null;
}

export function getAssistantTurn(
  scenarioId: AssistantScenarioId,
  turnId: string,
): AssistantTurn {
  const flow = ASSISTANT_FLOWS[scenarioId];
  return flow.turns[turnId] ?? flow.turns[flow.initialTurnId]!;
}
