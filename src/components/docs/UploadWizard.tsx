import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Breadcrumbs, Button, Checkbox, Icon, IconButton, Text } from 'ic-kit';
import {
  collectArchiveIds,
  collectSubtreeIds,
  countArchiveFolders,
  findArchiveNode,
  flattenArchiveFiles,
  getArchiveFolderCheckState,
  resolveArchivePreset,
  type ArchivePreset,
  type ArchiveTreeNode,
} from '@/mocks/archiveImport';
import {
  addOverlayDocuments,
  addOverlayFolders,
} from '@/lib/corpusOverlay';
import { folderBreadcrumbTrail, getFolder, listChildFoldersForRole } from '@/lib/corpus';
import { formatSizeFromBytes } from '@/lib/format';
import { useApp } from '@/state/AppContext';
import type { Document, FileType, Folder } from '@/types/knowledge';

type Step = 'drop' | 'parsing' | 'review' | 'importing';

type StagedFile = {
  id: string;
  name: string;
  fileType: FileType;
  sizeLabel: string;
  sizeBytes: number;
};

type Props = {
  folderId: string;
  open: boolean;
  onClose: () => void;
  onImported: (destinationFolderId: string) => void;
};

function guessType(name: string): FileType {
  const lower = name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.docx') || lower.endsWith('.doc')) return 'docx';
  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) return 'xlsx';
  if (lower.endsWith('.pptx') || lower.endsWith('.ppt')) return 'pptx';
  if (/\.(png|jpe?g|gif|webp|svg)$/i.test(lower)) return 'image';
  if (lower.endsWith('.md')) return 'md';
  return 'txt';
}

function formatBytes(bytes: number): string {
  return formatSizeFromBytes(bytes);
}

function TreeRows({
  nodes,
  selected,
  onToggle,
  depth = 0,
}: {
  nodes: ArchiveTreeNode[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  depth?: number;
}) {
  return (
    <ul className="kb-upload-tree" style={{ ['--depth' as string]: depth }}>
      {nodes.map((node) => {
        const check =
          node.kind === 'folder'
            ? getArchiveFolderCheckState(node, selected)
            : { checked: selected.has(node.id), indeterminate: false };
        return (
          <li key={node.id} className="kb-upload-tree__item">
            <div className="kb-upload-tree__row">
              <Checkbox
                size="md"
                checked={check.checked}
                indeterminate={check.indeterminate}
                onChange={() => onToggle(node.id)}
                aria-label={node.name}
              />
              <Icon
                path={
                  node.kind === 'folder'
                    ? 'Office & Editing/FolderSimple'
                    : 'Office & Editing/File'
                }
                size={16}
                weight="regular"
              />
              <span className="kb-upload-tree__name">{node.name}</span>
              {node.kind === 'file' ? (
                <span className="kb-upload-tree__meta">{node.sizeLabel}</span>
              ) : null}
            </div>
            {node.kind === 'folder' ? (
              <TreeRows
                nodes={node.children}
                selected={selected}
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

export function UploadWizard({ folderId, open, onClose, onImported }: Props) {
  const { role, showToast, bumpCorpus } = useApp();
  const [step, setStep] = useState<Step>('drop');
  const [destinationId, setDestinationId] = useState(folderId);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [preserveStructure, setPreserveStructure] = useState(true);
  const [mode, setMode] = useState<'files' | 'archive' | null>(null);
  const [staged, setStaged] = useState<StagedFile[]>([]);
  const [preset, setPreset] = useState<ArchivePreset | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const filesInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const destination = getFolder(destinationId);
  const trail = folderBreadcrumbTrail(destinationId);

  const reset = useCallback(() => {
    setStep('drop');
    setDestinationId(folderId);
    setPickerOpen(false);
    setPreserveStructure(true);
    setMode(null);
    setStaged([]);
    setPreset(null);
    setSelectedIds(new Set());
    setProgress(0);
    setDragOver(false);
  }, [folderId]);

  useEffect(() => {
    if (open) {
      reset();
      setDestinationId(folderId);
    }
  }, [open, folderId, reset]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const startArchive = useCallback((fileName: string) => {
    setMode('archive');
    setStep('parsing');
    window.setTimeout(() => {
      const next = resolveArchivePreset(fileName);
      setPreset(next);
      setSelectedIds(new Set(collectArchiveIds(next.tree)));
      setStep('review');
    }, 1200);
  }, []);

  const startFiles = useCallback((files: FileList | File[]) => {
    const list = [...files].filter((f) => !f.name.toLowerCase().endsWith('.zip'));
    if (list.length === 0) return;
    setMode('files');
    setStaged(
      list.map((f, i) => ({
        id: `staged-${i}-${f.name}`,
        name: f.name,
        fileType: guessType(f.name),
        sizeLabel: formatBytes(f.size || 120_000),
        sizeBytes: f.size || 120_000,
      })),
    );
    setStep('review');
  }, []);

  const onPickFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const arr = [...files];
    const zip = arr.find((f) => f.name.toLowerCase().endsWith('.zip'));
    if (zip && arr.length === 1) {
      startArchive(zip.name);
      return;
    }
    if (zip) {
      startArchive(zip.name);
      return;
    }
    startFiles(arr);
  };

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const node = preset ? findArchiveNode(preset.tree, id) : null;
      if (!node) {
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }
      const ids = collectSubtreeIds(node);
      if (node.kind === 'folder') {
        const state = getArchiveFolderCheckState(node, next);
        // Полностью выбран или частичный → снять всё; пустой → выбрать всё
        if (state.checked || state.indeterminate) {
          for (const itemId of ids) next.delete(itemId);
        } else {
          for (const itemId of ids) next.add(itemId);
        }
      } else if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const archiveStats = useMemo(() => {
    if (!preset) return { files: 0, folders: 0, bytes: 0 };
    const files = flattenArchiveFiles(preset.tree).filter((f) => selectedIds.has(f.id));
    const folders = countArchiveFolders(preset.tree);
    return {
      files: files.length,
      folders: preserveStructure ? folders : 0,
      bytes: files.reduce((s, f) => s + f.sizeBytes, 0),
    };
  }, [preset, selectedIds, preserveStructure]);

  const runImport = () => {
    setStep('importing');
    setProgress(8);
    const tick = window.setInterval(() => {
      setProgress((p) => Math.min(92, p + 14));
    }, 120);

    window.setTimeout(() => {
      window.clearInterval(tick);
      setProgress(100);
      const today = '2026-11-23';
      const stamp = Date.now();
      const dest = getFolder(destinationId);
      const acl = dest?.acl ?? [];
      const scope = dest?.scope ?? 'shared';

      if (mode === 'archive' && preset) {
        if (!preserveStructure) {
          const zipBytes = archiveStats.bytes || flattenArchiveFiles(preset.tree).reduce((s, f) => s + f.sizeBytes, 0);
          const zipDoc: Document = {
            id: `doc-zip-${stamp}`,
            title: preset.zipName.endsWith('.zip') ? preset.zipName : `${preset.zipName}.zip`,
            folderId: destinationId,
            fileType: 'zip',
            updatedAt: today,
            sizeLabel: formatBytes(zipBytes),
            sizeBytes: zipBytes,
            tags: ['загрузка', 'архив'],
            acl,
            body: `Архив загружен без распаковки: ${preset.zipName}`,
            preview: {
              kind: 'zip',
              pages: [
                `Архив · ${preset.zipName}`,
                `${archiveStats.files} файлов · загружен как единый ZIP`,
              ],
            },
            createdById: 'pers-kostya',
            createdAt: today,
            uploadedAt: today,
          };
          addOverlayDocuments([zipDoc]);
          bumpCorpus();
          showToast(`Загружен архив «${zipDoc.title}»`);
        } else {
          const folderIdByPath = new Map<string, string>();
          folderIdByPath.set('', destinationId);
          const newFolders: Folder[] = [];
          const newDocs: Document[] = [];

          const ensureFolder = (path: string, name: string, parentPath: string) => {
            if (folderIdByPath.has(path)) return folderIdByPath.get(path)!;
            const parentId = folderIdByPath.get(parentPath) ?? destinationId;
            const id = `fld-import-${stamp}-${path.replace(/[^\wа-яё]+/gi, '-').slice(0, 48)}`;
            newFolders.push({ id, name, parentId, acl, scope });
            folderIdByPath.set(path, id);
            return id;
          };

          const walk = (nodes: ArchiveTreeNode[], parentPath: string) => {
            for (const node of nodes) {
              if (node.kind === 'folder') {
                const path = parentPath ? `${parentPath}/${node.name}` : node.name;
                const descendantIds = collectArchiveIds(node.children);
                const hasSelectedDescendant = descendantIds.some((id) => selectedIds.has(id));
                if (!hasSelectedDescendant && !selectedIds.has(node.id)) continue;
                if (hasSelectedDescendant) {
                  ensureFolder(path, node.name, parentPath);
                }
                walk(node.children, path);
                continue;
              }
              if (!selectedIds.has(node.id)) continue;
              const parentId = folderIdByPath.get(parentPath) ?? destinationId;
              newDocs.push({
                id: `doc-import-${stamp}-${node.id}`,
                title: node.name,
                folderId: parentId,
                fileType: node.fileType,
                updatedAt: today,
                sizeLabel: node.sizeLabel,
                sizeBytes: node.sizeBytes,
                tags: ['импорт', 'архив'],
                acl,
                body: `Импортировано из ${preset.zipName}: ${node.path}`,
                preview: {
                  kind: node.fileType,
                  pages: [`Импорт · ${node.name}`, `Из архива ${preset.zipName}`],
                  imageLabel: node.fileType === 'image' ? node.name : undefined,
                },
                createdById: 'pers-kostya',
                createdAt: today,
                uploadedAt: today,
              });
            }
          };
          walk(preset.tree, '');
          addOverlayFolders(newFolders);
          addOverlayDocuments(newDocs);
          bumpCorpus();
          showToast(
            `Добавлено ${newDocs.length} файлов${newFolders.length ? `, ${newFolders.length} папок` : ''} из архива`,
          );
        }
      } else {
        const docs: Document[] = staged.map((f, i) => ({
          id: `doc-upload-${stamp}-${i}`,
          title: f.name,
          folderId: destinationId,
          fileType: f.fileType,
          updatedAt: today,
          sizeLabel: f.sizeLabel,
          sizeBytes: f.sizeBytes,
          tags: ['загрузка'],
          acl,
          body: `Загружено в демо: ${f.name}`,
          preview: {
            kind: f.fileType,
            pages: [`Загрузка · ${f.name}`, 'Файл добавлен в папку'],
          },
          createdById: 'pers-kostya',
          createdAt: today,
          uploadedAt: today,
        }));
        addOverlayDocuments(docs);
        bumpCorpus();
        showToast(`Загружено ${docs.length} файлов`);
      }

      window.setTimeout(() => {
        onImported(destinationId);
      }, 350);
    }, 900);
  };

  if (!open) return null;

  const childFolders = listChildFoldersForRole(destinationId, role);

  return (
    <div className="kb-upload-wizard" role="dialog" aria-modal="true" aria-label="Загрузка материалов">
      <button type="button" className="kb-upload-wizard__backdrop" aria-label="Закрыть" onClick={onClose} />
      <div className="kb-upload-wizard__panel">
        <header className="kb-upload-wizard__header">
          <div>
            <Text as="h2" variant="heading-h4">
              Загрузка в папку
            </Text>
            <Text as="p" variant="body-sm" color="secondary">
              {destination?.name ?? 'Папка'}
            </Text>
          </div>
          <IconButton
            aria-label="Закрыть"
            size="md"
            color="neutral"
            variant="text"
            icon={<Icon path="System Devices/X" size={18} weight="regular" />}
            onClick={onClose}
          />
        </header>

        <ol className="kb-upload-wizard__steps" aria-label="Шаги загрузки">
          {(
            [
              { id: 'drop', label: 'Файлы' },
              { id: 'review', label: 'Проверка' },
              { id: 'importing', label: 'Импорт' },
            ] as const
          ).map((s, i, arr) => {
            const active =
              step === s.id ||
              (s.id === 'drop' && step === 'parsing') ||
              (s.id === 'review' && step === 'parsing');
            const done =
              (s.id === 'drop' &&
                (step === 'review' || step === 'importing' || step === 'parsing')) ||
              (s.id === 'review' && step === 'importing');
            return (
              <li
                key={s.id}
                className={`kb-upload-wizard__step${active ? ' is-on' : ''}${done ? ' is-done' : ''}`}
              >
                <span className="kb-upload-wizard__step-index" aria-hidden>
                  {done ? '✓' : i + 1}
                </span>
                <span className="kb-upload-wizard__step-label">{s.label}</span>
                {i < arr.length - 1 ? (
                  <span className="kb-upload-wizard__step-rail" aria-hidden>
                    <span className="kb-upload-wizard__step-rail-line" />
                    <Icon path="Arrows/CaretRight" size={12} weight="bold" />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>

        <div className="kb-upload-wizard__body">
          {step === 'drop' ? (
            <div
              className={`kb-upload-drop${dragOver ? ' is-over' : ''}`}
              onDragEnter={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragOver={(e) => e.preventDefault()}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                onPickFiles(e.dataTransfer.files);
              }}
            >
              <Icon path="System Devices/UploadSimple" size={36} weight="regular" />
              <Text as="p" variant="subtitle-md-bold">
                Перетащите файлы или архив .zip
              </Text>
              <Text as="p" variant="body-sm" color="secondary">
                Архив разберём сами и покажем структуру до импорта
              </Text>
              <div className="kb-upload-drop__actions">
                <Button
                  size="md"
                  color="primary"
                  variant="contained"
                  onClick={() => filesInputRef.current?.click()}
                >
                  Выбрать файлы
                </Button>
                <Button
                  size="md"
                  color="neutral"
                  variant="outlined"
                  onClick={() => zipInputRef.current?.click()}
                >
                  Выбрать архив
                </Button>
              </div>
              <input
                ref={filesInputRef}
                type="file"
                multiple
                className="kb-visually-hidden"
                onChange={(e) => {
                  onPickFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <input
                ref={zipInputRef}
                type="file"
                accept=".zip,application/zip"
                className="kb-visually-hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) startArchive(f.name);
                  e.target.value = '';
                }}
              />
            </div>
          ) : null}

          {step === 'parsing' ? (
            <div className="kb-upload-parse">
              <div className="kb-upload-parse__spinner" aria-hidden />
              <Text as="p" variant="subtitle-md-bold">
                Разбираем архив…
              </Text>
              <Text as="p" variant="body-sm" color="secondary">
                Читаем структуру папок и файлов
              </Text>
            </div>
          ) : null}

          {step === 'review' ? (
            <div className="kb-upload-review">
              <div className="kb-upload-review__dest">
                <div className="kb-upload-review__dest-main">
                  <Text as="p" variant="body-sm" color="secondary">
                    Будет сохранено в
                  </Text>
                  <Breadcrumbs
                    className="kb-folder-breadcrumbs kb-upload-review__breadcrumbs"
                    items={trail.map((item, index) => {
                      const current = index === trail.length - 1;
                      const canNavigate = !item.id.startsWith('scope-');
                      return {
                        label: item.label,
                        current,
                        onClick:
                          current || !canNavigate
                            ? undefined
                            : () => setDestinationId(item.id),
                      };
                    })}
                  />
                </div>
                <Button
                  size="md"
                  color="primary"
                  variant="tonal"
                  startIcon={<Icon path="Office & Editing/FolderSimple" size={18} weight="regular" />}
                  onClick={() => setPickerOpen((v) => !v)}
                >
                  Изменить
                </Button>
              </div>

              <div
                className={`kb-ui-collapse${pickerOpen ? ' is-open' : ''}`}
                aria-hidden={!pickerOpen}
              >
                <div className="kb-ui-collapse__inner">
                  <div className="kb-upload-picker">
                    <button
                      type="button"
                      className="kb-upload-picker__up"
                      disabled={!destination?.parentId || destination.parentId === 'fld-root'}
                      onClick={() => {
                        if (destination?.parentId) setDestinationId(destination.parentId);
                      }}
                    >
                      ← На уровень выше
                    </button>
                    <ul>
                      {childFolders.map((f) => (
                        <li key={f.id}>
                          <button type="button" onClick={() => setDestinationId(f.id)}>
                            <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
                            <span>{f.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {mode === 'archive' && preset ? (
                <>
                  <Checkbox
                    size="md"
                    checked={preserveStructure}
                    onChange={(e) => setPreserveStructure(e.target.checked)}
                    label="Сохранить структуру папок из архива"
                  />
                  <Text as="p" variant="body-sm" color="secondary" className="kb-upload-review__stats">
                    {preserveStructure
                      ? `${preset.zipName} · ${archiveStats.files} файлов · ${archiveStats.folders} папок · ~${formatBytes(archiveStats.bytes)}`
                      : `${preset.zipName} · архив ZIP · ~${formatBytes(archiveStats.bytes)} · без распаковки`}
                  </Text>
                  <div
                    className={`kb-ui-collapse${preserveStructure ? ' is-open' : ''}`}
                    aria-hidden={!preserveStructure}
                  >
                    <div className="kb-ui-collapse__inner">
                      <TreeRows nodes={preset.tree} selected={selectedIds} onToggle={toggleId} />
                    </div>
                  </div>
                </>
              ) : (
                <ul className="kb-upload-file-list">
                  {staged.map((f) => (
                    <li key={f.id}>
                      <Icon path="Office & Editing/File" size={16} weight="regular" />
                      <span>{f.name}</span>
                      <span className="kb-upload-tree__meta">{f.sizeLabel}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {step === 'importing' ? (
            <div className="kb-upload-parse">
              <Text as="p" variant="subtitle-md-bold">
                Импортируем…
              </Text>
              <div className="kb-upload-progress" role="progressbar" aria-valuenow={progress}>
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}
        </div>

        <footer className="kb-upload-wizard__footer">
          <Button size="md" color="neutral" variant="text" onClick={onClose}>
            Отмена
          </Button>
          {step === 'review' ? (
            <Button
              size="md"
              color="primary"
              variant="contained"
              disabled={
                mode === 'archive'
                  ? preserveStructure
                    ? archiveStats.files === 0
                    : !preset
                  : staged.length === 0
              }
              onClick={runImport}
            >
              {mode === 'archive'
                ? preserveStructure
                  ? 'Импортировать'
                  : 'Загрузить архив'
                : `Загрузить ${staged.length}`}
            </Button>
          ) : null}
        </footer>
      </div>
    </div>
  );
}
