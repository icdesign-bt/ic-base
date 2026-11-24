import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, Icon, IconButton, Input, Text, Tooltip } from 'ic-kit';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { DocumentTile } from '@/components/docs/DocumentTile';
import { FolderCard } from '@/components/docs/FolderCard';
import { ViewModeToggle, type ViewMode } from '@/components/docs/ViewModeToggle';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import {
  COLLECTION_SEARCH_META,
  isCollectionSearchScope,
  searchFavorites,
  searchPopular,
} from '@/lib/collectionSearch';
import {
  getDocument,
  getFolder,
  searchDocuments,
  searchFolders,
  type FolderStats,
} from '@/lib/corpus';
import { countLabel, filesCountLabel, foldersCountLabel } from '@/lib/format';
import { matchAssistantEntry } from '@/scenarios/assistantFlows';
import { useApp } from '@/state/AppContext';
import { ROLES } from '@/mocks/roles';
import type { Document } from '@/types/knowledge';

type SearchHitDoc = {
  doc: Document;
  scorePct: number;
};

export function SearchPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const folderId = (params.get('folder') ?? '').trim();
  const scopeParam = (params.get('scope') ?? '').trim();
  const collectionScope = isCollectionSearchScope(scopeParam) ? scopeParam : null;
  const collectionMeta = collectionScope ? COLLECTION_SEARCH_META[collectionScope] : null;
  const folder = folderId ? getFolder(folderId) : undefined;
  const scopedToFolder = Boolean(folder);
  const scopedCollection = Boolean(collectionMeta);
  const scopedOverlay = scopedToFolder || scopedCollection;
  const {
    role,
    setSearchQuery,
    pushSearchHistory,
    setFolderSearchDraft,
    favoriteDocIds,
    favoriteFolderIds,
  } = useApp();
  const [draft, setDraft] = useState(q);
  const [view, setView] = useState<ViewMode>('list');

  const draftKey = scopedToFolder
    ? folderId
    : collectionMeta
      ? collectionMeta.draftKey
      : null;

  useEffect(() => {
    setDraft(q);
    if (q) setSearchQuery(q);
  }, [q, setSearchQuery]);

  useEffect(() => {
    if (!draftKey) return;
    setFolderSearchDraft(draftKey, draft);
  }, [draftKey, draft, setFolderSearchDraft]);

  useEffect(() => {
    // Скоуп (папка / избранное / популярные) — только keyword, без ассистента.
    if (scopedOverlay) return;
    if (q && matchAssistantEntry(q)) {
      navigate(`/assistant?q=${encodeURIComponent(q)}`, { replace: true });
    }
  }, [q, navigate, scopedOverlay]);

  const closeScopedSearch = useCallback(() => {
    if (draftKey) setFolderSearchDraft(draftKey, draft);
    if (folder) {
      navigate(`/folder/${folder.id}`);
      return;
    }
    if (collectionMeta) {
      navigate(collectionMeta.backTo);
    }
  }, [folder, collectionMeta, draftKey, draft, setFolderSearchDraft, navigate]);

  useEffect(() => {
    if (!scopedOverlay) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      closeScopedSearch();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scopedOverlay, closeScopedSearch]);

  const collectionHits = useMemo(() => {
    if (!collectionScope || !q.trim()) return { folders: [] as FolderStats[], docs: [] as Document[] };
    if (collectionScope === 'favorites') {
      return searchFavorites(q, role, favoriteFolderIds, favoriteDocIds);
    }
    return searchPopular(q, role);
  }, [collectionScope, q, role, favoriteFolderIds, favoriteDocIds]);

  const result = useMemo(
    () =>
      scopedCollection
        ? {
            hits: collectionHits.docs.map((doc, index) => ({
              documentId: doc.id,
              score: 0.7 - index * 0.01,
              snippet: '',
              reason: 'Совпадение',
            })),
            intentId: null,
            intentLabel: null,
            hiddenByAcl: 0,
          }
        : searchDocuments(q, role, scopedToFolder ? { folderId } : undefined),
    [scopedCollection, collectionHits.docs, q, role, scopedToFolder, folderId],
  );

  const folderHits = useMemo(
    () =>
      scopedCollection
        ? collectionHits.folders
        : searchFolders(q, role, scopedToFolder ? { folderId } : undefined),
    [scopedCollection, collectionHits.folders, q, role, scopedToFolder, folderId],
  );

  const hits = useMemo(() => {
    const out: SearchHitDoc[] = [];
    for (const hit of result.hits) {
      const doc = getDocument(hit.documentId);
      if (!doc) continue;
      out.push({ doc, scorePct: Math.round(hit.score * 100) });
    }
    return out;
  }, [result.hits]);
  const previewQueue = useMemo(() => hits.map((h) => h.doc), [hits]);
  const roleLabel = ROLES.find((r) => r.id === role)?.label ?? role;
  const hasQuery = Boolean(q.trim());
  const totalCount = folderHits.length + hits.length;

  const scopeLabel = folder?.name ?? collectionMeta?.label ?? null;

  const submit = useCallback(
    (value: string) => {
      const next = value.trim();
      if (!next) return;
      setDraft(next);
      setSearchQuery(next);
      pushSearchHistory(next);
      if (scopedToFolder && folderId) {
        navigate(
          `/search?q=${encodeURIComponent(next)}&folder=${encodeURIComponent(folderId)}`,
        );
        return;
      }
      if (collectionScope) {
        navigate(
          `/search?q=${encodeURIComponent(next)}&scope=${encodeURIComponent(collectionScope)}`,
        );
        return;
      }
      if (matchAssistantEntry(next)) {
        navigate(`/assistant?q=${encodeURIComponent(next)}`);
        return;
      }
      navigate(`/search?q=${encodeURIComponent(next)}`);
    },
    [
      setSearchQuery,
      pushSearchHistory,
      scopedToFolder,
      folderId,
      collectionScope,
      navigate,
    ],
  );

  const { listening, toggle: toggleVoice } = useSpeechToText({
    onInterim: (text) => setDraft(text),
    onFinal: (text) => submit(text),
    onError: (message) => window.alert(message),
  });

  function resultsTitle(): string | null {
    if (!hasQuery) return null;
    if (totalCount === 0) {
      return scopeLabel ? `В «${scopeLabel}» ничего не найдено` : 'Ничего не найдено';
    }
    const parts: string[] = [];
    if (folderHits.length > 0) parts.push(foldersCountLabel(folderHits.length));
    if (hits.length > 0) parts.push(filesCountLabel(hits.length));
    const body = parts.join(' · ');
    if (scopeLabel) return `В «${scopeLabel}» найдено: ${body}`;
    return `Найдено: ${body}`;
  }

  const title = resultsTitle();

  return (
    <div className="kb-page kb-page--search">
      <div
        className={
          scopedOverlay
            ? 'kb-search-page__bar-row kb-search-page__bar-row--folder'
            : 'kb-search-page__bar-row'
        }
      >
        {scopedOverlay ? <span className="kb-search-page__bar-side" aria-hidden /> : null}
        <form
          className="kb-search-page__bar"
          onSubmit={(e) => {
            e.preventDefault();
            submit(draft);
          }}
        >
          <Input
            className="kb-search-page__input"
            fullWidth
            size="lg"
            autoFocus={scopedOverlay}
            placeholder={
              listening
                ? 'Слушаю…'
                : scopeLabel
                  ? `Поиск в «${scopeLabel}»`
                  : 'Поиск по Базе знаний'
            }
            value={draft}
            aria-label="Поиск"
            startIcon={<Icon path="System Devices/MagnifyingGlass" size={20} weight="regular" />}
            endIcon={
              <span className="kb-landing-search__end">
                <IconButton
                  className={['kb-mic', listening ? 'kb-mic--listening' : '']
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={listening ? 'Остановить голосовой ввод' : 'Голосовой запрос'}
                  aria-pressed={listening}
                  size="md"
                  color={listening ? 'primary' : 'neutral'}
                  variant="text"
                  icon={<Icon path="Media/Microphone" size={20} weight="regular" />}
                  type="button"
                  onClick={toggleVoice}
                />
                <Button
                  size="md"
                  color="primary"
                  variant="contained"
                  disabled={!draft.trim()}
                  type="submit"
                >
                  Найти
                </Button>
              </span>
            }
            onChange={(e) => setDraft(e.target.value)}
          />
        </form>
        {scopedOverlay ? (
          <div className="kb-search-page__bar-side kb-search-page__bar-side--end">
            <IconButton
              className="kb-search-page__close"
              aria-label="Закрыть поиск"
              size="md"
              variant="text"
              color="neutral"
              icon={<Icon path="Math & Finances/X" size={18} weight="regular" />}
              onClick={closeScopedSearch}
            />
          </div>
        ) : null}
      </div>

      {result.hiddenByAcl > 0 ? (
        <div className="kb-acl-banner" role="status">
          <Text as="p" variant="body-sm">
            {result.hits.length === 0 && folderHits.length === 0
              ? `Для роли «${roleLabel}» документы сценария скрыты ACL (${result.hiddenByAcl}). Переключите роль на «Аппарат руководителя», чтобы увидеть.`
              : `Ещё ${countLabel(result.hiddenByAcl, 'документ', 'документа', 'документов')} сценария скрыто ACL для роли «${roleLabel}».`}
          </Text>
        </div>
      ) : null}

      {title ? (
        <div className="kb-search-page__head">
          <Text as="h1" variant="subtitle-md-bold">
            {title}
          </Text>
        </div>
      ) : null}

      {!hasQuery ? (
        <EmptyState
          title="Начните поиск"
          description={
            scopeLabel
              ? `Введите запрос, чтобы найти папки и файлы в «${scopeLabel}».`
              : 'Введите запрос и нажмите «Найти».'
          }
        />
      ) : totalCount === 0 ? (
        <EmptyState
          title={result.hiddenByAcl > 0 ? 'Нет доступа к выдаче' : 'Ничего не найдено'}
          description={
            result.hiddenByAcl > 0
              ? 'Сработал ACL Базы знаний 2.0 — смена роли меняет видимость.'
              : 'Попробуйте другую формулировку.'
          }
        />
      ) : (
        <div className="kb-search-page__results">
          {folderHits.length > 0 ? (
            <section className="kb-section">
              <Text as="h2" variant="subtitle-md-bold">
                Папки
              </Text>
              <div className="kb-folder-grid">
                {folderHits.map((hit) => (
                  <FolderCard key={hit.id} folder={hit} />
                ))}
              </div>
            </section>
          ) : null}

          {hits.length > 0 ? (
            <section className="kb-section">
              <div className="kb-section__head kb-search-page__files-head">
                <Text as="h2" variant="subtitle-md-bold">
                  Файлы
                </Text>
                <ViewModeToggle value={view} onChange={setView} />
              </div>
              {view === 'list' ? (
                <div className="kb-search-page__list" role="list">
                  {hits.map(({ doc, scorePct }) => (
                    <div key={doc.id} className="kb-search-page__hit" role="listitem">
                      <Tooltip content={`${scorePct}% совпадения`} position="top">
                        <DocumentFileCard doc={doc} previewQueue={previewQueue} />
                      </Tooltip>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="kb-search-page__grid kb-file-preview-grid">
                  {hits.map(({ doc, scorePct }) => (
                    <div key={doc.id} className="kb-search-page__hit">
                      <Tooltip content={`${scorePct}% совпадения`} position="top">
                        <DocumentTile doc={doc} previewQueue={previewQueue} />
                      </Tooltip>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
