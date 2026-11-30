import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Icon, IconButton, Input, TextArea } from 'ic-kit';
import { CreateFolderModal } from '@/components/docs/CreateFolderModal';
import { UploadWizard } from '@/components/docs/UploadWizard';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { useApp } from '@/state/AppContext';

const POPULAR = [
  'Покажи файлы инновационной столицы',
  'Как завести инициативу',
  'Итоги последнего стендапа',
  'Актуальная документация по Инновационной столице',
];

type Props = {
  className?: string;
};

/** Поиск + «Загрузить файл» / «Создать раздел» (только лендинг). */
export function KbSearchBar({ className }: Props) {
  const navigate = useNavigate();
  const { setSearchQuery, pushSearchHistory, bumpCorpus } = useApp();
  const [query, setQuery] = useState('');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const mobile = useMediaQuery('(max-width: 599px)');

  /** Корень shared → в крошках мастера: «Общие файлы и папки». */
  const uploadFolderId = 'fld-root';

  const placeholder = useMemo(() => {
    const sample = POPULAR[Math.floor(Math.random() * POPULAR.length)] ?? POPULAR[0];
    return `Например: ${sample}`;
  }, []);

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

  return (
    <div className={['kb-landing-search', className].filter(Boolean).join(' ')}>
      <div className="kb-landing-search__field" ref={wrapRef}>
        {mobile ? (
          <TextArea
            className={fieldClass}
            size="lg"
            fullWidth
            rows={2}
            resizable={false}
            enterKeyHint="search"
            autoComplete="off"
            placeholder={listening ? 'Слушаю…' : placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                find();
              }
            }}
            aria-label="Поиск по базе знаний"
            endIcon={endIcon}
          />
        ) : (
          <Input
            className={fieldClass}
            size="lg"
            fullWidth
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={listening ? 'Слушаю…' : placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                find();
              }
            }}
            aria-label="Поиск по базе знаний"
            endIcon={endIcon}
          />
        )}
      </div>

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
