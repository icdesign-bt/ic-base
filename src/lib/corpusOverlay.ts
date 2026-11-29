import type { Document, Folder } from '@/types/knowledge';

export type CorpusOverlay = {
  folders: Folder[];
  documents: Document[];
  removedDocIds: string[];
  removedFolderIds: string[];
};

const empty: CorpusOverlay = {
  folders: [],
  documents: [],
  removedDocIds: [],
  removedFolderIds: [],
};

type OverlayGlobal = typeof globalThis & {
  __icBaseCorpusOverlay?: CorpusOverlay;
};

/** In-memory мок на сессию (сбрасывается при reload; переживает Vite HMR). */
function readOverlay(): CorpusOverlay {
  return (globalThis as OverlayGlobal).__icBaseCorpusOverlay ?? empty;
}

function writeOverlay(next: CorpusOverlay) {
  (globalThis as OverlayGlobal).__icBaseCorpusOverlay = next;
}

const listeners = new Set<() => void>();

export function getCorpusOverlay(): CorpusOverlay {
  return readOverlay();
}

export function subscribeCorpusOverlay(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((l) => l());
}

export function addOverlayFolders(folders: Folder[]) {
  const overlay = readOverlay();
  const byId = new Map(overlay.folders.map((f) => [f.id, f]));
  for (const folder of folders) byId.set(folder.id, folder);
  writeOverlay({ ...overlay, folders: [...byId.values()] });
  emit();
}

/** Создать или перезаписать папку в overlay (rename / move базовых папок тоже). */
export function upsertOverlayFolder(folder: Folder) {
  addOverlayFolders([folder]);
}

export function addOverlayDocuments(documents: Document[]) {
  const overlay = readOverlay();
  const existing = new Set(overlay.documents.map((d) => d.id));
  const next = documents.filter((d) => !existing.has(d.id));
  if (next.length === 0) return;
  writeOverlay({ ...overlay, documents: [...overlay.documents, ...next] });
  emit();
}

/** Создать или перезаписать документы в overlay (в т.ч. правки базовых моков). */
export function upsertOverlayDocuments(documents: Document[]) {
  if (documents.length === 0) return;
  const overlay = readOverlay();
  const byId = new Map(overlay.documents.map((d) => [d.id, d]));
  for (const doc of documents) byId.set(doc.id, doc);
  writeOverlay({ ...overlay, documents: [...byId.values()] });
  emit();
}

export function removeOverlayEntities(docIds: string[], folderIds: string[]) {
  if (docIds.length === 0 && folderIds.length === 0) return;
  const overlay = readOverlay();
  const removedDocs = new Set([...overlay.removedDocIds, ...docIds]);
  const removedFolders = new Set([...overlay.removedFolderIds, ...folderIds]);
  writeOverlay({
    ...overlay,
    documents: overlay.documents.filter((d) => !removedDocs.has(d.id)),
    folders: overlay.folders.filter((f) => !removedFolders.has(f.id)),
    removedDocIds: [...removedDocs],
    removedFolderIds: [...removedFolders],
  });
  emit();
}
