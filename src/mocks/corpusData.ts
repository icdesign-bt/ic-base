import { DOCUMENTS as BASE_DOCUMENTS } from '@/mocks/documents';
import { FOLDERS as BASE_FOLDERS } from '@/mocks/folders';
import { buildDenseCorpus } from '@/mocks/denseCorpus';

const counts = new Map<string, number>();
for (const d of BASE_DOCUMENTS) {
  counts.set(d.folderId, (counts.get(d.folderId) ?? 0) + 1);
}

const dense = buildDenseCorpus(counts);

export const FOLDERS = [...BASE_FOLDERS, ...dense.folders];
export const DOCUMENTS = [...BASE_DOCUMENTS, ...dense.documents];
