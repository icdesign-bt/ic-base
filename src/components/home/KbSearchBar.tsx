import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Icon, IconButton, Input, TextArea } from 'ic-kit';
import { CreateFolderModal } from '@/components/docs/CreateFolderModal';
import { UploadWizard } from '@/components/docs/UploadWizard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { recentQueries } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';

/** Названия файлов из моков — keyword-поиск по ним находит документ. */
const PLACEHOLDER_FILE_TITLES = [
  'Бриф мероприятия «Инновационная столица»',
  'Программа дня · Инновационная столица · февраль 2027',
  'Список стендов и ответственных.xlsx',
  'Презентация для гостей · Инновационная столица.pptx',
  'Схема площадки (черновик).png',
  'Идеи и предложения по Инновационной столице 2027.xlsx',
  'Дорожная карта продуктов ИЦ Q4–Q1.xlsx',
  'Инструкция по процессу R&D · от идеи до отчёта',
  'ЕДИ — Единый документ идеи (шаблон)',
  'Итоги стендапа дизайна · 04.11.2026',
  'Материалы СРЕДЫ',
  'Гайд: как проводить исследовать',
  'Бэклог инициатив RnD.xlsx',
  'Продуктовая карточка — База знаний',
  'Черновик питча База знаний 2.0.pptx',
  'Индекс портфеля систем ИЦ',
  'Регламент онбординга сотрудников ИЦ',
  'Пакет_оргкомитет_ИС_2027.zip',
  'Как сохранять знания из встреч',
  'Хэндбук разработки.md',
];

/** Для плейсхолдера: без расширений и без текста в скобках. */
function placeholderLabel(title: string): string {
  return title
    .replace(/\.[a-zA-Z0-9]{1,5}$/u, '')
    .replace(/\s*\([^)]*\)/gu, '')
    .replace(/\s{2,}/gu, ' ')
    .trim();
}

type Props = {
  className?: string;
};

/** Поиск + «Загрузить файл» / «Создать раздел» (только лендинг). */
export function KbSearchBar({ className }: Props) {
  const navigate = useNavigate();
  const { setSearchQuery, searchHistory, pushSearchHistory, bumpCorpus, role } = useApp();
  const canMutateRoot = role === 'admin';
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const mobile = useMediaQuery('(max-width: 599px)');

  /** Корень shared → в крошках мастера: «Общие файлы и папки». */
  const uploadFolderId = 'fld-root';

  const placeholder = useMemo(() => {
    const sample =
      PLACEHOLDER_FILE_TITLES[
        Math.floor(Math.random() * PLACEHOLDER_FILE_TITLES.length)
      ] ?? PLACEHOLDER_FILE_TITLES[0];
    return `Например: ${placeholderLabel(sample)}`;
  }, []);

  const recentSuggestions = useMemo(() => {
    const fromMocks = recentQueries().map((q) => q.text);
    const merged = [...searchHistory, ...fromMocks.filter((t) => !searchHistory.includes(t))];
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? merged.filter((t) => t.toLowerCase().includes(needle) && t.toLowerCase() !== needle)
      : merged;
    return filtered.slice(0, 3);
  }, [searchHistory, query]);

  const showSuggest = focused && recentSuggestions.length > 0;

  useLayoutEffect(() => {
    if (!mobile) return;
    const el = wrapRef.current?.querySelector<HTMLTextAreaElement>('textarea');
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [query, mobile, placeholder]);

  const find = useCallback(
    (raw?: string) => {
      const q = (raw ?? query).trim();
      if (!q) return;
      setQuery(q);
      setFocused(false);
      setSearchQuery(q);
      pushSearchHistory(q);
      navigate(`/search?q=${encodeURIComponent(q)}`);
    },
    [query, setSearchQuery, pushSearchHistory, navigate],
  );

  const { listening, toggle: toggleVoice } = useSpeechToText({
    onInterim: (text) => setQuery(text),
    onFinal: (text) => find(text),
    onError: (message) => window.alert(message),
  });

  const endIcon = (
    <span className="kb-landing-search__end">
      <IconButton
        className={[
          'kb-landing-search__mic',
          'kb-mic',
          listening ? 'kb-mic--listening' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label={listening ? 'Остановить голосовой ввод' : 'Голосовой запрос'}
        aria-pressed={listening}
        size="lg"
        color={listening ? 'primary' : 'neutral'}
        variant="text"
        icon={<Icon path="Media/Microphone" size={24} weight="regular" />}
        onClick={toggleVoice}
      />
      <Button
        className="kb-landing-search__find"
        size="lg"
        color="primary"
        variant="contained"
        disabled={!query.trim()}
        onClick={() => find()}
      >
        Найти
      </Button>
    </span>
  );

  const fieldClass = [
    'kb-landing-search__input',
    mobile ? 'kb-landing-search__input--multiline' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const fieldProps = {
    className: fieldClass,
    size: 'lg' as const,
    fullWidth: true,
    enterKeyHint: 'search' as const,
    autoComplete: 'off',
    placeholder: listening ? 'Слушаю…' : placeholder,
    value: query,
    onChange: (e: { target: { value: string } }) => setQuery(e.target.value),
    onFocus: () => setFocused(true),
    onBlur: () => {
      window.setTimeout(() => setFocused(false), 150);
    },
    onKeyDown: (e: { key: string; preventDefault: () => void }) => {
      if (e.key === 'Escape') {
        setFocused(false);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        find();
      }
    },
    'aria-label': 'Поиск по базе знаний',
    'aria-expanded': showSuggest,
    'aria-controls': showSuggest ? 'kb-landing-search-suggest' : undefined,
    endIcon,
  };

  return (
    <div className={['kb-landing-search', className].filter(Boolean).join(' ')}>
      <div className="kb-landing-search__field" ref={wrapRef}>
        {mobile ? (
          <TextArea {...fieldProps} rows={2} resizable={false} />
        ) : (
          <Input {...fieldProps} type="search" />
        )}

        {showSuggest ? (
          <div
            id="kb-landing-search-suggest"
            className="kb-landing-search__dropdown"
            role="listbox"
            aria-label="Последние запросы"
          >
            <p className="kb-landing-search__dropdown-label">Последние запросы</p>
            <ul className="kb-landing-search__suggest-list">
              {recentSuggestions.map((text) => (
                <li key={text}>
                  <button
                    type="button"
                    role="option"
                    className="kb-landing-search__suggest"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => find(text)}
                  >
                    <span className="kb-landing-search__suggest-text">{text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {canMutateRoot ? (
        <div className="kb-landing-search__actions">
          <Button
            size="md"
            color="neutral"
            variant="text"
            startIcon={<Icon path="System Devices/UploadSimple" size={18} weight="regular" />}
            onClick={() => setWizardOpen(true)}
          >
            Загрузить файл
          </Button>
          <Button
            size="md"
            color="neutral"
            variant="text"
            startIcon={<Icon path="Office & Editing/FolderSimple" size={18} weight="regular" />}
            onClick={() => setCreateOpen(true)}
          >
            Создать раздел
          </Button>
        </div>
      ) : null}

      <UploadWizard
        folderId={uploadFolderId}
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onImported={(destinationFolderId) => {
          bumpCorpus();
          setWizardOpen(false);
          navigate(`/folder/${destinationFolderId}`);
        }}
      />

      <CreateFolderModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        mode="section"
        defaultParentId="fld-root"
        onCreated={(id) => navigate(`/folder/${id}`)}
      />
    </div>
  );
}
