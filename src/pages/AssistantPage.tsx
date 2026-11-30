import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Button,
  Chip,
  EmptyState,
  Icon,
  IconButton,
  Input,
  Tabs,
  Text,
  Tooltip,
} from 'ic-kit';
import { ArtifactSkeleton } from '@/components/docs/ArtifactSkeleton';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { DocumentTile } from '@/components/docs/DocumentTile';
import { EntityChip } from '@/components/docs/EntityChip';
import { ArchivePrepareDialog } from '@/components/docs/ArchivePrepareDialog';
import { FolderSelectionBar } from '@/components/docs/FolderSelectionBar';
import { FolderSortControl } from '@/components/docs/FolderSortControl';
import { ViewModeToggle, type ViewMode } from '@/components/docs/ViewModeToggle';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { canView } from '@/lib/acl';
import { getDocument, getFolder } from '@/lib/corpus';
import {
  applyFolderFilters,
  DEFAULT_FOLDER_FILTERS,
  type FolderFilterState,
} from '@/lib/folderFilters';
import { filesCountLabel } from '@/lib/format';
import { removeOverlayEntities } from '@/lib/corpusOverlay';
import {
  ASSISTANT_FLOWS,
  ASSISTANT_FOLLOWUP_MS,
  ASSISTANT_THINK_MS,
  getAssistantTurn,
  matchAssistantEntry,
  matchAssistantFollowUp,
  type AssistantArtifactTab,
  type AssistantPrimaryCta,
  type AssistantScenarioId,
} from '@/scenarios/assistantFlows';
import {
  clearDiffTruthPicks,
  getDiffTruthPicks,
  hasCompleteDiffTruth,
  setDiffTruthPick,
  type DiffTruthPicks,
} from '@/scenarios/innovacapitalDiffTruth';
import {
  applyInnovacapitalDocFixes,
  buildFixConfirmAnswer,
  resolveDiffTruth,
} from '@/scenarios/innovacapitalFixes';
import { buildAssistantThread } from '@/scenarios/recentAssistantChats';
import { useApp } from '@/state/AppContext';
import type { Document } from '@/types/knowledge';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** Снимок выдачи на этом шаге (для возврата). */
  turnId: string;
};

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const CHAT_RATIO_DEFAULT = 1 / 3;
const CHAT_RATIO_MIN = 0.22;
/** Макс. ширина чата — 50% экрана (не контейнера). */
const CHAT_MAX_VIEWPORT = 0.5;
const CHAT_RATIO_STORAGE_KEY = 'ic-base-assistant-chat-ratio';

function readStoredChatRatio(): number {
  try {
    const raw = sessionStorage.getItem(CHAT_RATIO_STORAGE_KEY);
    if (!raw) return CHAT_RATIO_DEFAULT;
    const value = Number(raw);
    if (!Number.isFinite(value)) return CHAT_RATIO_DEFAULT;
    return Math.min(0.9, Math.max(CHAT_RATIO_MIN, value));
  } catch {
    return CHAT_RATIO_DEFAULT;
  }
}

function writeStoredChatRatio(ratio: number) {
  try {
    sessionStorage.setItem(CHAT_RATIO_STORAGE_KEY, String(ratio));
  } catch {
    /* ignore */
  }
}

function clampChatRatio(ratio: number, layoutWidth: number): number {
  if (layoutWidth <= 0) return CHAT_RATIO_DEFAULT;
  const minPx = CHAT_RATIO_MIN * layoutWidth;
  const maxPx = Math.min(CHAT_MAX_VIEWPORT * window.innerWidth, layoutWidth * 0.85);
  const nextPx = Math.min(maxPx, Math.max(minPx, ratio * layoutWidth));
  return nextPx / layoutWidth;
}

function GripVerticalIcon() {
  return (
    <svg width="14" height="20" viewBox="0 0 14 20" fill="none" aria-hidden="true">
      <circle cx="4" cy="4" r="1.5" fill="currentColor" />
      <circle cx="10" cy="4" r="1.5" fill="currentColor" />
      <circle cx="4" cy="10" r="1.5" fill="currentColor" />
      <circle cx="10" cy="10" r="1.5" fill="currentColor" />
      <circle cx="4" cy="16" r="1.5" fill="currentColor" />
      <circle cx="10" cy="16" r="1.5" fill="currentColor" />
    </svg>
  );
}

function visibleDocs(ids: string[], role: ReturnType<typeof useApp>['role']) {
  return ids
    .map((id) => getDocument(id))
    .filter((d): d is NonNullable<typeof d> => {
      if (!d) return false;
      const folder = getFolder(d.folderId);
      return canView(d.acl, role) && canView(folder?.acl ?? [], role);
    });
}

export function AssistantPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const entryQuery = (params.get('q') ?? '').trim();
  const resumeTurn = (params.get('turn') ?? '').trim();
  const {
    role,
    setSearchQuery,
    pushSearchHistory,
    recentAssistantChats,
    upsertRecentAssistantChat,
    showToast,
    bumpCorpus,
    openPreview,
  } = useApp();

  const scenarioId = useMemo(() => matchAssistantEntry(entryQuery), [entryQuery]);
  const flow = scenarioId ? ASSISTANT_FLOWS[scenarioId] : null;

  const [activeScenario, setActiveScenario] = useState<AssistantScenarioId | null>(scenarioId);
  const [turnId, setTurnId] = useState(flow?.initialTurnId ?? '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [thinkingLabel, setThinkingLabel] = useState('Думаю…');
  /** Первая выдача — скелетон; уточнения — короче + лёгкое затемнение. */
  const [initialThinking, setInitialThinking] = useState(false);
  const [entered, setEntered] = useState(false);
  const stacked = useMediaQuery('(max-width: 900px)');
  const [artifactsView, setArtifactsView] = useState<ViewMode>('grid');
  const [sortFilters, setSortFilters] = useState<FolderFilterState>(DEFAULT_FOLDER_FILTERS);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [archiveJob, setArchiveJob] = useState<{ fileName: string; count: number } | null>(
    null,
  );
  const [artifactTab, setArtifactTab] = useState<string>('files');
  const [diffTruth, setDiffTruth] = useState<DiffTruthPicks>(() => getDiffTruthPicks());
  const threadRef = useRef<HTMLDivElement>(null);
  const layoutRef = useRef<HTMLDivElement>(null);
  const thinkTimer = useRef<number | null>(null);
  const turnPathRef = useRef<string[]>([]);
  const sendRef = useRef<(raw: string) => void>(() => {});
  const [chatRatio, setChatRatio] = useState(readStoredChatRatio);
  const [resizing, setResizing] = useState(false);
  const resizeRef = useRef<{ startX: number; startRatio: number } | null>(null);
  const prevStackedRef = useRef(stacked);

  const { listening, toggle: toggleVoice, stop: stopVoice } = useSpeechToText({
    onInterim: (text) => setDraft(text),
    onFinal: (text) => sendRef.current(text),
    onError: (message) => window.alert(message),
  });

  const applyChatRatio = useCallback((ratio: number) => {
    const layoutWidth = layoutRef.current?.getBoundingClientRect().width ?? 0;
    const next = clampChatRatio(ratio, layoutWidth || window.innerWidth);
    setChatRatio(next);
    writeStoredChatRatio(next);
  }, []);

  const turn =
    activeScenario && turnId ? getAssistantTurn(activeScenario, turnId) : null;

  const artifacts = useMemo(() => {
    if (!turn) return [];
    return visibleDocs(turn.documentIds, role);
  }, [turn, role]);

  const sortedArtifacts = useMemo(
    () => applyFolderFilters(artifacts, sortFilters),
    [artifacts, sortFilters],
  );

  useEffect(() => {
    setSelectedDocIds([]);
    const nextTurn =
      activeScenario && turnId ? getAssistantTurn(activeScenario, turnId) : null;
    if (nextTurn?.diffItems?.length) {
      setArtifactTab(nextTurn.diffItems[0]!.id);
      setDiffTruth(getDiffTruthPicks());
    } else {
      setArtifactTab(
        nextTurn?.defaultArtifactTab ?? nextTurn?.artifactTabs?.[0] ?? 'files',
      );
    }
  }, [turnId, activeScenario]);

  const lastAssistantIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.role === 'assistant') return i;
    }
    return -1;
  }, [messages]);

  useEffect(() => {
    setEntered(false);
    const id = window.requestAnimationFrame(() => setEntered(true));
    return () => window.cancelAnimationFrame(id);
  }, [entryQuery]);

  useEffect(() => {
    if (prevStackedRef.current === stacked) return;
    prevStackedRef.current = stacked;
    setArtifactsView(stacked ? 'list' : 'grid');
  }, [stacked]);

  useEffect(() => {
    if (!scenarioId || !flow) return;

    setActiveScenario(scenarioId);
    setSearchQuery(entryQuery);
    pushSearchHistory(entryQuery);
    setDraft('');

    // `turn` в URL — сигнал resume; актуальное состояние берём из сессии (в т.ч. после rewind).
    const saved =
      resumeTurn.length > 0
        ? recentAssistantChats.find((c) => c.scenarioId === scenarioId && c.turnPath.length >= 1)
        : undefined;

    if (thinkTimer.current) window.clearTimeout(thinkTimer.current);

    if (saved) {
      const thread = buildAssistantThread(saved.scenarioId, saved.entryQuery, saved.turnPath);
      turnPathRef.current = [...saved.turnPath];
      setTurnId(saved.turnPath[saved.turnPath.length - 1]!);
      setMessages(
        thread.map((m) => ({
          id: uid(m.role === 'user' ? 'u' : 'a'),
          role: m.role,
          text: m.text,
          turnId: m.turnId,
        })),
      );
      setThinking(false);
      setInitialThinking(false);
      return () => {
        if (thinkTimer.current) window.clearTimeout(thinkTimer.current);
      };
    }

    const initialPath = [flow.initialTurnId];
    turnPathRef.current = initialPath;
    upsertRecentAssistantChat({
      scenarioId,
      entryQuery,
      turnPath: initialPath,
    });
    setTurnId(flow.initialTurnId);
    setMessages([
      { id: uid('u'), role: 'user', text: entryQuery, turnId: flow.initialTurnId },
    ]);
    setThinking(true);
    setInitialThinking(true);

    thinkTimer.current = window.setTimeout(() => {
      const initial = getAssistantTurn(scenarioId, flow.initialTurnId);
      const visible = visibleDocs(initial.documentIds, role);
      const text =
        visible.length === 0 && initial.emptyAnswer
          ? initial.emptyAnswer
          : initial.answer;
      setMessages((prev) => [
        ...prev,
        { id: uid('a'), role: 'assistant', text, turnId: flow.initialTurnId },
      ]);
      setThinking(false);
      setInitialThinking(false);
    }, ASSISTANT_THINK_MS);

    return () => {
      if (thinkTimer.current) window.clearTimeout(thinkTimer.current);
    };
    // role / recentAssistantChats: снимок на момент входа
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryQuery, resumeTurn, scenarioId, setSearchQuery, pushSearchHistory, upsertRecentAssistantChat]);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    if (stacked) {
      const anchor =
        el.querySelector<HTMLElement>('.kb-chat__msg:last-of-type') ??
        el.lastElementChild;
      if (anchor instanceof HTMLElement) {
        const top = anchor.offsetTop - 8;
        el.scrollTop = Math.max(0, top);
        return;
      }
    }
    el.scrollTop = el.scrollHeight;
  }, [messages, thinking, stacked]);

  function send(raw: string) {
    const q = raw.trim();
    if (!q || thinking || !activeScenario || !flow) return;

    const nextId = matchAssistantFollowUp(q, activeScenario, turnId);
    const resultTurnId = nextId ?? turnId;
    const nextTurn = nextId ? getAssistantTurn(activeScenario, nextId) : null;

    if (nextId === 'fix_confirm') {
      if (!hasCompleteDiffTruth(['date', 'venue', 'stands'])) {
        showToast('Сначала выберите верное значение по каждому конфликту справа');
        return;
      }
    }

    const delay = nextTurn?.thinkMs ?? ASSISTANT_FOLLOWUP_MS;
    setDraft('');
    setMessages((prev) => [
      ...prev,
      { id: uid('u'), role: 'user', text: q, turnId: resultTurnId },
    ]);
    setThinking(true);
    setThinkingLabel(nextTurn?.thinkingLabel ?? 'Думаю…');
    setInitialThinking(false);

    if (thinkTimer.current) window.clearTimeout(thinkTimer.current);
    thinkTimer.current = window.setTimeout(() => {
      if (nextId && nextTurn) {
        if (nextTurn.onEnter === 'ic_apply_doc_fixes') {
          applyInnovacapitalDocFixes();
          clearDiffTruthPicks();
          setDiffTruth({});
          bumpCorpus();
        }
        setTurnId(nextId);
        const path = [...turnPathRef.current, nextId];
        turnPathRef.current = path;
        upsertRecentAssistantChat({
          scenarioId: activeScenario,
          entryQuery,
          turnPath: path,
        });
        const visible = visibleDocs(nextTurn.documentIds, role);
        let text =
          visible.length === 0 && nextTurn.emptyAnswer
            ? nextTurn.emptyAnswer
            : nextTurn.answer;
        if (nextId === 'fix_confirm') {
          const resolved = resolveDiffTruth();
          if (resolved) text = buildFixConfirmAnswer(resolved);
        }
        setMessages((prev) => [
          ...prev,
          { id: uid('a'), role: 'assistant', text, turnId: nextId },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: uid('a'),
            role: 'assistant',
            text: flow.fallbackHint,
            turnId: resultTurnId,
          },
        ]);
      }
      setThinking(false);
      setThinkingLabel('Думаю…');
    }, delay);
  }

  sendRef.current = send;

  useEffect(() => {
    if (thinking) stopVoice();
  }, [thinking, stopVoice]);

  function applyRewind(end: number) {
    if (!activeScenario || end < 0 || end >= messages.length - 1) return;
    if (thinkTimer.current) window.clearTimeout(thinkTimer.current);
    const keep = messages.slice(0, end + 1);
    const restoreTurn = keep[end]!.turnId;
    const path: string[] = [];
    for (const m of keep) {
      if (m.role === 'assistant' && path[path.length - 1] !== m.turnId) {
        path.push(m.turnId);
      }
    }
    if (path.length === 0) path.push(restoreTurn);
    turnPathRef.current = path;
    upsertRecentAssistantChat({
      scenarioId: activeScenario,
      entryQuery,
      turnPath: path,
    });
    setMessages(keep);
    setTurnId(restoreTurn);
    setThinking(false);
    setInitialThinking(false);
    setDraft('');
  }

  function rewindTo(messageId: string) {
    if (thinking || !activeScenario) return;
    const index = messages.findIndex((m) => m.id === messageId);
    if (index < 0 || messages[index]?.role !== 'user') return;

    const hasReply = messages[index + 1]?.role === 'assistant';
    const end = hasReply ? index + 1 : index;
    applyRewind(end);
  }

  if (!scenarioId || !flow || !turn) {
    return (
      <div className="kb-page">
        <EmptyState
          title="Сценарий не запущен"
          description="С главной задайте демо-запрос: Инновационная столица, инициатива RnD или итоги последнего стендапа."
        />
        <Button color="primary" variant="contained" onClick={() => navigate('/')}>
          На главную
        </Button>
      </div>
    );
  }

  const currentTurn = turn;
  const diffFieldIds = (currentTurn.diffItems ?? []).map((item) => item.id);
  const diffTruthComplete =
    diffFieldIds.length > 0 && diffFieldIds.every((id) => Boolean(diffTruth[id]));

  const primaryCtas = !thinking
    ? (() => {
        const base = [...(currentTurn.primaryCtas ?? [])];
        if (
          (currentTurn.id === 'discrepancy_check' || currentTurn.id === 'fix_cancelled') &&
          diffTruthComplete
        ) {
          base.unshift({
            id: 'apply-truth',
            label: 'Применить выбранные значения',
            kind: 'send',
            text: 'Применить выбранные значения',
          });
        }
        return base.length > 0 ? base : undefined;
      })()
    : undefined;
  const primarySendTexts = new Set(
    (primaryCtas ?? [])
      .filter((c) => c.kind === 'send')
      .map((c) => c.text ?? c.label),
  );
  const hints = !thinking
    ? (currentTurn.followUpHints ?? []).filter((h) => {
        if (primarySendTexts.has(h)) return false;
        // Да/Нет уходят в кнопки внутри alert подтверждения
        if (
          currentTurn.presentation === 'alert' &&
          (h === 'Да' || h === 'Нет')
        ) {
          return false;
        }
        return true;
      })
    : undefined;

  function runPrimaryCta(cta: AssistantPrimaryCta) {
    if (thinking) return;
    if (cta.kind === 'send') {
      send(cta.text ?? cta.label);
      return;
    }
    if (cta.kind === 'navigate' && cta.to) {
      navigate(cta.to);
      return;
    }
    if (cta.kind === 'download') {
      const label =
        cta.downloadLabel ??
        (cta.documentIds?.[0]
          ? getDocument(cta.documentIds[0])?.title
          : undefined) ??
        'пакет.zip';
      showToast(`Скачивание «${label}»`);
      return;
    }
    if (cta.kind === 'preview' && cta.documentIds?.length) {
      const docs = visibleDocs(cta.documentIds, role);
      const first = docs[0];
      if (first) openPreview(first, docs);
    }
  }

  const toggleDoc = useCallback((id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const allArtifactsSelected =
    sortedArtifacts.length > 0 &&
    sortedArtifacts.every((d) => selectedDocIds.includes(d.id));

  const toggleSelectAllArtifacts = () => {
    if (allArtifactsSelected) setSelectedDocIds([]);
    else setSelectedDocIds(sortedArtifacts.map((d) => d.id));
  };

  const ARTIFACT_TAB_LABELS: Record<AssistantArtifactTab, string> = {
    files: 'Файлы',
    pack: 'Пакет',
    diff: 'Сверка',
    draft: 'Черновик',
    stats: 'Аналитика',
  };

  const conflictMode = Boolean(currentTurn.diffItems?.length);

  function docsForTab(tab: string): Document[] {
    if (conflictMode) {
      const item = currentTurn.diffItems?.find((d) => d.id === tab);
      if (item) return visibleDocs(item.values.map((v) => v.documentId), role);
      return visibleDocs(currentTurn.documentIds, role);
    }
    if (tab === 'pack' && currentTurn.packDocumentIds) {
      return visibleDocs(currentTurn.packDocumentIds, role);
    }
    if (tab === 'draft' && currentTurn.draftDocumentIds) {
      return visibleDocs(currentTurn.draftDocumentIds, role);
    }
    if (tab === 'stats') {
      return visibleDocs(currentTurn.documentIds, role);
    }
    return artifacts;
  }

  function pickDiffTruth(fieldId: string, documentId: string) {
    setDiffTruthPick(fieldId, documentId);
    setDiffTruth(getDiffTruthPicks());
  }

  function sourceTone(source: string) {
    const key = source.toLowerCase();
    if (key.includes('бриф')) return 'brief';
    if (key.includes('програм')) return 'program';
    if (key.includes('excel') || key.includes('эксель') || key.includes('таблиц')) return 'excel';
    return 'other';
  }

  function renderConflictField(fieldId: string) {
    const item = currentTurn.diffItems?.find((d) => d.id === fieldId);
    if (!item) {
      return (
        <Text as="p" variant="body-sm" color="secondary">
          Расхождение не найдено
        </Text>
      );
    }
    const related = visibleDocs(item.values.map((v) => v.documentId), role);
    const selectedDocId = diffTruth[item.id];
    const pickedCount = (currentTurn.diffItems ?? []).filter((d) => Boolean(diffTruth[d.id]))
      .length;
    const total = currentTurn.diffItems?.length ?? 0;

    return (
      <div className="kb-assistant__diff-list">
        <Text as="p" variant="body-sm" color="secondary" className="kb-assistant__diff-hint">
          Выберите, в каком файле значение верное ({pickedCount}/{total}). Показаны только
          конфликтующие файлы.
        </Text>
        <article
          className={['kb-assistant__diff-card', selectedDocId ? 'is-resolved' : '']
            .filter(Boolean)
            .join(' ')}
        >
          <header className="kb-assistant__diff-head">
            <Text as="h3" variant="label-md-bold" className="kb-assistant__diff-title">
              {item.title}
            </Text>
            <Text as="span" variant="body-sm" color="secondary" className="kb-assistant__diff-count">
              {selectedDocId ? 'выбрано' : 'выберите верное'}
            </Text>
          </header>
          <div
            className="kb-assistant__diff-grid"
            style={{ ['--diff-cols' as string]: String(item.values.length) }}
            role="radiogroup"
            aria-label={`Источник истины: ${item.title}`}
          >
            {item.values.map((cell) => {
              const selected = selectedDocId === cell.documentId;
              return (
                <div
                  key={`${item.id}-${cell.documentId}`}
                  className={[
                    'kb-assistant__diff-cell',
                    `kb-assistant__diff-cell--${sourceTone(cell.source)}`,
                    selected ? 'is-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <button
                    type="button"
                    className="kb-assistant__diff-pick"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${cell.value} (${cell.source})`}
                    onClick={() => pickDiffTruth(item.id, cell.documentId)}
                  >
                    <span className="kb-assistant__diff-radio" aria-hidden />
                    <span className="kb-assistant__diff-value">{cell.value}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </article>
        <div className="kb-assistant__artifacts-list kb-assistant__artifacts-list--list">
          {related.map((doc) => (
            <div key={doc.id} className="kb-assistant__artifact-item">
              <DocumentFileCard
                doc={doc}
                previewQueue={related}
                selectable
                selected={selectedDocIds.includes(doc.id)}
                onToggleSelect={toggleDoc}
              />
              {currentTurn.matchReasons?.[doc.id] ? (
                <Text
                  as="p"
                  variant="body-sm"
                  color="secondary"
                  className="kb-assistant__match-reason"
                >
                  {currentTurn.matchReasons[doc.id]}
                </Text>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  function renderStatsPanel(docs: Document[]) {
    return (
      <div className="kb-assistant__stats">
        <ol className="kb-assistant__stats-list">
          {docs.map((doc, index) => (
            <li key={doc.id}>
              <button
                type="button"
                className="kb-assistant__stats-row"
                onClick={() => openPreview(doc, docs)}
              >
                <span className="kb-assistant__stats-rank">{index + 1}</span>
                <span className="kb-assistant__stats-body">
                  <Text as="span" variant="label-md-bold">
                    {doc.title}
                  </Text>
                  {currentTurn.matchReasons?.[doc.id] ? (
                    <Text as="span" variant="body-sm" color="secondary">
                      {currentTurn.matchReasons[doc.id]}
                    </Text>
                  ) : null}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <Text as="p" variant="body-sm" color="secondary" className="kb-assistant__stats-note">
          Архив 2025 почти не открывали за 90 дней.
        </Text>
      </div>
    );
  }

  function renderArtifactsBody(docs: Document[], updating: boolean, activeTab: string) {
    if (conflictMode) return renderConflictField(activeTab);
    if (activeTab === 'stats') return renderStatsPanel(docs);

    if (docs.length === 0) {
      return (
        <Text as="p" variant="body-sm" color="secondary">
          Нет доступных файлов для этой роли
        </Text>
      );
    }
    return (
      <div
        className={`kb-assistant__artifacts-list kb-assistant__artifacts-list--${artifactsView}${updating ? ' is-updating' : ''}`}
      >
        {artifactsView === 'list'
          ? docs.map((doc) => (
              <div key={doc.id} className="kb-assistant__artifact-item">
                <DocumentFileCard
                  doc={doc}
                  previewQueue={docs}
                  selectable
                  selected={selectedDocIds.includes(doc.id)}
                  onToggleSelect={toggleDoc}
                />
                {currentTurn.matchReasons?.[doc.id] ? (
                  <Text
                    as="p"
                    variant="body-sm"
                    color="secondary"
                    className="kb-assistant__match-reason"
                  >
                    {currentTurn.matchReasons[doc.id]}
                  </Text>
                ) : null}
              </div>
            ))
          : docs.map((doc) => (
              <div key={doc.id} className="kb-assistant__artifact-item">
                <DocumentTile
                  doc={doc}
                  previewQueue={docs}
                  selectable
                  selected={selectedDocIds.includes(doc.id)}
                  onToggleSelect={toggleDoc}
                />
                {currentTurn.matchReasons?.[doc.id] ? (
                  <Text
                    as="p"
                    variant="body-sm"
                    color="secondary"
                    className="kb-assistant__match-reason"
                  >
                    {currentTurn.matchReasons[doc.id]}
                  </Text>
                ) : null}
              </div>
            ))}
      </div>
    );
  }

  function renderArtifactsBlock(opts: {
    docs: Document[];
    updating?: boolean;
    loading?: boolean;
    inline?: boolean;
  }) {
    const { updating = false, loading = false, inline = false } = opts;
    const conflictTabs =
      currentTurn.diffItems?.map((item) => ({ value: item.id, label: item.title })) ?? null;
    const tabs = conflictTabs
      ? conflictTabs.map((t) => t.value)
      : (currentTurn.artifactTabs ?? ['files']);
    const activeTab = tabs.includes(artifactTab) ? artifactTab : tabs[0]!;
    const tabDocs = docsForTab(activeTab);
    const displayDocs = applyFolderFilters(tabDocs, sortFilters);
    const showFileTools =
      !conflictMode &&
      (activeTab === 'files' || activeTab === 'pack' || activeTab === 'draft');

    return (
      <div
        className={`kb-assistant__artifacts${inline ? ' kb-assistant__artifacts--inline' : ''}`}
        aria-label="Артефакты запроса"
      >
        <div className="kb-assistant__artifacts-head">
          <div className="kb-assistant__artifacts-title-row">
            <Text as="h2" variant="subtitle-md-bold">
              {loading
                ? 'Ищем…'
                : conflictMode
                  ? `Конфликты · ${filesCountLabel(artifacts.length)}`
                  : activeTab === 'stats'
                    ? 'Аналитика'
                    : `Найдено ${filesCountLabel(tabDocs.length)}`}
            </Text>
            {!loading && showFileTools && tabDocs.length > 0 ? (
              <FolderSortControl value={sortFilters} onChange={setSortFilters} />
            ) : null}
          </div>
          <div className="kb-assistant__artifacts-tools">
            {!loading && showFileTools && tabDocs.length > 0 ? (
              <button
                type="button"
                className="kb-linkish"
                onClick={toggleSelectAllArtifacts}
                disabled={displayDocs.length === 0}
              >
                {allArtifactsSelected ? 'Снять все' : 'Выбрать все'}
              </button>
            ) : null}
            {showFileTools ? (
              <ViewModeToggle value={artifactsView} onChange={setArtifactsView} />
            ) : null}
          </div>
        </div>
        {!loading && tabs.length > 1 ? (
          <Tabs
            className="kb-assistant__artifact-tabs"
            aria-label={conflictMode ? 'Тип конфликта' : 'Тип артефактов'}
            size="sm"
            variant="filled"
            value={activeTab}
            onChange={(value) => setArtifactTab(value)}
            items={
              conflictTabs ??
              tabs.map((tab) => ({
                value: tab,
                label: ARTIFACT_TAB_LABELS[tab as AssistantArtifactTab] ?? tab,
              }))
            }
          />
        ) : null}
        {loading ? <ArtifactSkeleton /> : renderArtifactsBody(displayDocs, updating, activeTab)}
      </div>
    );
  }

  const onResizePointerDown = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (!layoutRef.current) return;
    e.preventDefault();
    resizeRef.current = { startX: e.clientX, startRatio: chatRatio };
    setResizing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }, [chatRatio]);

  const onResizePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const start = resizeRef.current;
    const layout = layoutRef.current;
    if (!start || !layout) return;
    const width = layout.getBoundingClientRect().width;
    if (width <= 0) return;
    const next = start.startRatio + (e.clientX - start.startX) / width;
    applyChatRatio(next);
  }, [applyChatRatio]);

  const onResizePointerUp = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    resizeRef.current = null;
    setResizing(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  return (
    <div
      ref={layoutRef}
      className={[
        'kb-assistant',
        entered ? 'is-entered' : '',
        resizing ? 'is-resizing' : '',
        stacked ? 'kb-assistant--stacked' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          '--kb-assistant-chat': `${(chatRatio * 100).toFixed(2)}%`,
        } as React.CSSProperties
      }
    >
      <section className="kb-assistant__chat glass-panel" aria-label="Чат">
        <div className="kb-assistant__chat-head">
          <Text as="h1" variant="subtitle-md-bold">
            Умный помощник Ядра
          </Text>
          <Text as="p" variant="body-sm" color="secondary">
            {stacked
              ? 'Уточняйте запрос в чате — выдача обновится ниже'
              : 'Уточняйте запрос в чате — выдача справа обновится'}
          </Text>
        </div>

        <div className="kb-assistant__thread" ref={threadRef}>
          {messages.map((m, index) => {
            if (m.role === 'user') {
              const hasReply = messages[index + 1]?.role === 'assistant';
              const checkpointEnd = hasReply ? index + 1 : index;
              const canRewind = !thinking && checkpointEnd < messages.length - 1;

              return (
                <div key={m.id} className="kb-chat__msg kb-chat__msg--user">
                  {canRewind ? (
                    <Tooltip content="Вернуться к этому шагу" position="left">
                      <IconButton
                        className="kb-chat__rewind"
                        aria-label="Вернуться к этому шагу"
                        size="xsm"
                        variant="text"
                        color="neutral"
                        icon={
                          <Icon
                            path="Arrows & Directions/ArrowArcLeft"
                            size={16}
                            weight="regular"
                          />
                        }
                        type="button"
                        onClick={() => rewindTo(m.id)}
                      />
                    </Tooltip>
                  ) : null}
                  <div className="kb-chat__bubble kb-chat__bubble--user">
                    <Text as="p" variant="body-md" className="kb-chat__bubble-text">
                      {m.text}
                    </Text>
                  </div>
                </div>
              );
            }

            const showInlineArtifacts =
              stacked && index === lastAssistantIndex && !initialThinking;
            const msgTurn =
              activeScenario && m.turnId
                ? getAssistantTurn(activeScenario, m.turnId)
                : null;
            const isConfirmAlert = msgTurn?.presentation === 'alert';
            const citeDocs = msgTurn?.citeDocumentIds
              ? visibleDocs(msgTurn.citeDocumentIds, role)
              : [];

            return (
              <div
                key={m.id}
                className={['kb-chat__msg', isConfirmAlert ? 'kb-chat__msg--alert' : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                {isConfirmAlert ? (
                  <Alert
                    className="kb-chat__alert"
                    type={msgTurn.alertType ?? 'warning'}
                    variant="tonal"
                    title={msgTurn.alertTitle}
                    description={
                      <div className="kb-chat__alert-body">
                        <Text as="p" variant="body-md" className="kb-chat__bubble-text">
                          {m.text}
                        </Text>
                        {index === lastAssistantIndex && !thinking ? (
                          <div
                            className="kb-chat__alert-actions"
                            role="group"
                            aria-label="Подтверждение"
                          >
                            <Button
                              className="kb-chat__alert-confirm"
                              size="md"
                              color="warning"
                              variant="contained"
                              onClick={() => send('Да')}
                            >
                              Да
                            </Button>
                            <Button
                              size="md"
                              color="neutral"
                              variant="tonal"
                              onClick={() => send('Нет')}
                            >
                              Нет
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    }
                    role="alert"
                  />
                ) : (
                  <div className="kb-chat__bubble">
                    <Text as="p" variant="body-md" className="kb-chat__bubble-text">
                      {m.text}
                    </Text>
                    {citeDocs.length > 0 ? (
                      <div className="kb-chat__cites" aria-label="Вложения">
                        {citeDocs.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            className="kb-chat__cite"
                            onClick={() => {
                              showToast(`Скачивание «${doc.title}»`);
                              openPreview(doc, citeDocs);
                            }}
                          >
                            <EntityChip kind="file" doc={doc} />
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}
                <div className="kb-chat__feedback" role="group" aria-label="Оценка ответа">
                  <Tooltip content="Нравится" position="bottom">
                    <IconButton
                      aria-label="Нравится"
                      size="xsm"
                      variant="text"
                      color="neutral"
                      icon={<Icon path="Communication/ThumbsUp" size={16} weight="regular" />}
                      type="button"
                    />
                  </Tooltip>
                  <Tooltip content="Не нравится" position="bottom">
                    <IconButton
                      aria-label="Не нравится"
                      size="xsm"
                      variant="text"
                      color="neutral"
                      icon={<Icon path="Communication/ThumbsDown" size={16} weight="regular" />}
                      type="button"
                    />
                  </Tooltip>
                  <Tooltip content="Оставить обратную связь" position="bottom">
                    <IconButton
                      aria-label="Оставить обратную связь"
                      size="xsm"
                      variant="text"
                      color="neutral"
                      icon={<Icon path="Maps & Travel/Flag" size={16} weight="regular" />}
                      type="button"
                    />
                  </Tooltip>
                </div>
                {showInlineArtifacts
                  ? renderArtifactsBlock({
                      docs: artifacts,
                      updating: thinking,
                      inline: true,
                    })
                  : null}
              </div>
            );
          })}
          {thinking ? (
            <div className="kb-chat__bubble kb-chat__bubble--typing" aria-live="polite">
              <Text as="p" variant="body-sm" color="secondary" className="kb-chat__bubble-text">
                {thinkingLabel}
              </Text>
            </div>
          ) : null}
          {stacked && initialThinking
            ? renderArtifactsBlock({ docs: [], loading: true, inline: true })
            : null}
        </div>

        {primaryCtas && primaryCtas.length > 0 ? (
          <div className="kb-assistant__ctas" aria-label="Действия помощника">
            {primaryCtas.map((cta, index) => (
              <Button
                key={cta.id}
                size={stacked ? 'sm' : 'md'}
                variant={index === 0 ? 'contained' : 'tonal'}
                color="primary"
                disabled={thinking}
                onClick={() => runPrimaryCta(cta)}
              >
                {cta.label}
              </Button>
            ))}
          </div>
        ) : null}

        <form
          className="kb-assistant__composer"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <Input
            size="md"
            fullWidth
            type={stacked ? 'search' : 'text'}
            enterKeyHint={stacked ? 'send' : undefined}
            placeholder={
              listening
                ? 'Слушаю…'
                : currentTurn.composerPlaceholder ?? 'Уточните запрос…'
            }
            value={draft}
            disabled={thinking}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Сообщение помощнику"
            endIcon={
              <span className="kb-assistant__composer-end">
                <IconButton
                  className={[
                    'kb-assistant__mic',
                    'kb-mic',
                    listening ? 'kb-mic--listening' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={listening ? 'Остановить голосовой ввод' : 'Голосовой ввод'}
                  aria-pressed={listening}
                  size="md"
                  color={listening ? 'primary' : 'neutral'}
                  variant="text"
                  disabled={thinking}
                  icon={<Icon path="Media/Microphone" size={20} weight="regular" />}
                  type="button"
                  onClick={toggleVoice}
                />
                <IconButton
                  className="kb-assistant__send"
                  aria-label="Отправить"
                  size="md"
                  color="primary"
                  variant="contained"
                  disabled={thinking || !draft.trim()}
                  icon={<Icon path="Arrows & Directions/ArrowUp" size={18} weight="bold" />}
                  type="submit"
                />
              </span>
            }
          />
        </form>

        {hints && hints.length > 0 ? (
          <div className="kb-assistant__suggestions" aria-label="Сценарные подсказки">
            {hints.map((hint) => {
              const confirmYes = currentTurn.presentation === 'alert' && hint === 'Да';
              return (
                <Chip
                  key={hint}
                  className="kb-assistant__suggestion-chip"
                  size="xsm"
                  label={hint}
                  variant={confirmYes ? 'contained' : 'tonal'}
                  color={confirmYes ? 'error' : 'neutral'}
                  disabled={thinking}
                  onClick={() => send(hint)}
                />
              );
            })}
          </div>
        ) : null}
      </section>

      {!stacked ? (
        <>
          <button
            type="button"
            className="kb-assistant__splitter"
            aria-label="Изменить ширину чата"
            title="Потяните, чтобы изменить ширину"
            onPointerDown={onResizePointerDown}
            onPointerMove={onResizePointerMove}
            onPointerUp={onResizePointerUp}
            onPointerCancel={onResizePointerUp}
            onDoubleClick={() => applyChatRatio(CHAT_RATIO_DEFAULT)}
          >
            <span className="kb-assistant__splitter-grip">
              <GripVerticalIcon />
            </span>
          </button>

          <aside className="kb-assistant__artifacts kb-assistant__artifacts--panel">
            {renderArtifactsBlock({
              docs: artifacts,
              updating: thinking && !initialThinking,
              loading: initialThinking,
            })}
          </aside>
        </>
      ) : null}

      {selectedDocIds.length > 0 && !archiveJob ? (
        <FolderSelectionBar
          count={selectedDocIds.length}
          onDownloadArchive={() => {
            setArchiveJob({
              fileName: `выдача-${selectedDocIds.length}.zip`,
              count: selectedDocIds.length,
            });
          }}
          onDelete={() => {
            if (!window.confirm(`Удалить выбранные файлы (${selectedDocIds.length})?`)) return;
            removeOverlayEntities(selectedDocIds, []);
            bumpCorpus();
            showToast(`Удалено: ${selectedDocIds.length}`);
            setSelectedDocIds([]);
          }}
          onClear={() => setSelectedDocIds([])}
        />
      ) : null}

      <ArchivePrepareDialog
        open={Boolean(archiveJob)}
        fileName={archiveJob?.fileName ?? 'выдача.zip'}
        fileCount={archiveJob?.count ?? 0}
        onDone={() => {
          const name = archiveJob?.fileName ?? 'выдача.zip';
          const count = archiveJob?.count ?? 0;
          setArchiveJob(null);
          setSelectedDocIds([]);
          showToast(`Скачан «${name}» · ${count} файл(ов)`);
        }}
      />
    </div>
  );
}
