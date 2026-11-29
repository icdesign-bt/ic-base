import type { FileType } from '@/types/knowledge';

export type ArchiveTreeFile = {
  id: string;
  kind: 'file';
  name: string;
  path: string;
  fileType: FileType;
  sizeLabel: string;
  sizeBytes: number;
};

export type ArchiveTreeFolder = {
  id: string;
  kind: 'folder';
  name: string;
  path: string;
  children: ArchiveTreeNode[];
};

export type ArchiveTreeNode = ArchiveTreeFile | ArchiveTreeFolder;

export type ArchivePreset = {
  zipName: string;
  rootLabel: string;
  tree: ArchiveTreeNode[];
};

const MATERIALS: ArchivePreset = {
  zipName: 'Материалы_команды.zip',
  rootLabel: 'Материалы_команды',
  tree: [
    {
      id: 'af-briefy',
      kind: 'folder',
      name: 'Брифы',
      path: 'Брифы',
      children: [
        {
          id: 'af-brief-1',
          kind: 'file',
          name: 'Бриф_мероприятия.docx',
          path: 'Брифы/Бриф_мероприятия.docx',
          fileType: 'docx',
          sizeLabel: '240 КБ',
          sizeBytes: 240 * 1024,
        },
        {
          id: 'af-brief-2',
          kind: 'file',
          name: 'ТЗ_стенда.pdf',
          path: 'Брифы/ТЗ_стенда.pdf',
          fileType: 'pdf',
          sizeLabel: '1,2 МБ',
          sizeBytes: Math.round(1.2 * 1024 * 1024),
        },
      ],
    },
    {
      id: 'af-pptx',
      kind: 'folder',
      name: 'Презентации',
      path: 'Презентации',
      children: [
        {
          id: 'af-pptx-1',
          kind: 'file',
          name: 'Гостевая_дек.pptx',
          path: 'Презентации/Гостевая_дек.pptx',
          fileType: 'pptx',
          sizeLabel: '4,2 МБ',
          sizeBytes: Math.round(4.2 * 1024 * 1024),
        },
        {
          id: 'af-pptx-2',
          kind: 'file',
          name: 'OnePager.pdf',
          path: 'Презентации/OnePager.pdf',
          fileType: 'pdf',
          sizeLabel: '860 КБ',
          sizeBytes: 860 * 1024,
        },
      ],
    },
    {
      id: 'af-src',
      kind: 'folder',
      name: 'Исходники',
      path: 'Исходники',
      children: [
        {
          id: 'af-src-1',
          kind: 'file',
          name: 'Схема_площадки.png',
          path: 'Исходники/Схема_площадки.png',
          fileType: 'image',
          sizeLabel: '2,4 МБ',
          sizeBytes: Math.round(2.4 * 1024 * 1024),
        },
      ],
    },
    {
      id: 'af-readme',
      kind: 'file',
      name: 'README.txt',
      path: 'README.txt',
      fileType: 'txt',
      sizeLabel: '4 КБ',
      sizeBytes: 4 * 1024,
    },
  ],
};

const DESIGN: ArchivePreset = {
  zipName: 'Дизайн_пакет.zip',
  rootLabel: 'Дизайн_пакет',
  tree: [
    {
      id: 'ad-brand',
      kind: 'folder',
      name: 'Бренд',
      path: 'Бренд',
      children: [
        {
          id: 'ad-brand-1',
          kind: 'file',
          name: 'Гайдлайн_ИЦ.pdf',
          path: 'Бренд/Гайдлайн_ИЦ.pdf',
          fileType: 'pdf',
          sizeLabel: '8,1 МБ',
          sizeBytes: Math.round(8.1 * 1024 * 1024),
        },
        {
          id: 'ad-brand-2',
          kind: 'file',
          name: 'Лого_pack.zip.png',
          path: 'Бренд/Лого_pack.png',
          fileType: 'image',
          sizeLabel: '1,5 МБ',
          sizeBytes: Math.round(1.5 * 1024 * 1024),
        },
      ],
    },
    {
      id: 'ad-ui',
      kind: 'folder',
      name: 'UI-киты',
      path: 'UI-киты',
      children: [
        {
          id: 'ad-ui-1',
          kind: 'file',
          name: 'Компоненты_overview.pptx',
          path: 'UI-киты/Компоненты_overview.pptx',
          fileType: 'pptx',
          sizeLabel: '12 МБ',
          sizeBytes: 12 * 1024 * 1024,
        },
      ],
    },
  ],
};

const IC_ORG_PACK: ArchivePreset = {
  zipName: 'Пакет_оргкомитет_ИС_2027.zip',
  rootLabel: 'Пакет_оргкомитет_ИС_2027',
  tree: [
    {
      id: 'ic-pack-readme',
      kind: 'file',
      name: 'Состав_пакета.md',
      path: 'Состав_пакета.md',
      fileType: 'md',
      sizeLabel: '12 КБ',
      sizeBytes: 12 * 1024,
    },
    {
      id: 'ic-pack-deck',
      kind: 'file',
      name: 'Черновик_презентации_ИИ.pptx',
      path: 'Черновик_презентации_ИИ.pptx',
      fileType: 'pptx',
      sizeLabel: '2,8 МБ',
      sizeBytes: Math.round(2.8 * 1024 * 1024),
    },
    {
      id: 'ic-pack-src',
      kind: 'folder',
      name: 'Исходники',
      path: 'Исходники',
      children: [
        {
          id: 'ic-pack-brief',
          kind: 'file',
          name: 'Бриф_ИС_2027.docx',
          path: 'Исходники/Бриф_ИС_2027.docx',
          fileType: 'docx',
          sizeLabel: '180 КБ',
          sizeBytes: 180 * 1024,
        },
        {
          id: 'ic-pack-program',
          kind: 'file',
          name: 'Программа_дня.pdf',
          path: 'Исходники/Программа_дня.pdf',
          fileType: 'pdf',
          sizeLabel: '420 КБ',
          sizeBytes: 420 * 1024,
        },
        {
          id: 'ic-pack-stands',
          kind: 'file',
          name: 'Список_стендов.xlsx',
          path: 'Исходники/Список_стендов.xlsx',
          fileType: 'xlsx',
          sizeLabel: '96 КБ',
          sizeBytes: 96 * 1024,
        },
        {
          id: 'ic-pack-map',
          kind: 'file',
          name: 'Схема_площадки.png',
          path: 'Исходники/Схема_площадки.png',
          fileType: 'image',
          sizeLabel: '1,4 МБ',
          sizeBytes: Math.round(1.4 * 1024 * 1024),
        },
        {
          id: 'ic-pack-ideas',
          kind: 'file',
          name: 'Идеи_выступлений.xlsx',
          path: 'Исходники/Идеи_выступлений.xlsx',
          fileType: 'xlsx',
          sizeLabel: '124 КБ',
          sizeBytes: 124 * 1024,
        },
      ],
    },
  ],
};

export function resolveArchivePreset(fileName: string): ArchivePreset {
  const lower = fileName.toLowerCase();
  if (lower.includes('дизайн') || lower.includes('design')) return { ...DESIGN, zipName: fileName };
  if (
    lower.includes('оргкомитет') ||
    lower.includes('ис_2027') ||
    lower.includes('пакет_орг')
  ) {
    return { ...IC_ORG_PACK, zipName: fileName || IC_ORG_PACK.zipName };
  }
  return { ...MATERIALS, zipName: fileName || MATERIALS.zipName };
}

export function flattenArchiveFiles(nodes: ArchiveTreeNode[]): ArchiveTreeFile[] {
  const out: ArchiveTreeFile[] = [];
  const walk = (list: ArchiveTreeNode[]) => {
    for (const n of list) {
      if (n.kind === 'file') out.push(n);
      else walk(n.children);
    }
  };
  walk(nodes);
  return out;
}

export function countArchiveFolders(nodes: ArchiveTreeNode[]): number {
  let n = 0;
  const walk = (list: ArchiveTreeNode[]) => {
    for (const node of list) {
      if (node.kind === 'folder') {
        n += 1;
        walk(node.children);
      }
    }
  };
  walk(nodes);
  return n;
}

export function collectArchiveIds(nodes: ArchiveTreeNode[]): string[] {
  const ids: string[] = [];
  const walk = (list: ArchiveTreeNode[]) => {
    for (const node of list) {
      ids.push(node.id);
      if (node.kind === 'folder') walk(node.children);
    }
  };
  walk(nodes);
  return ids;
}

export function findArchiveNode(
  nodes: ArchiveTreeNode[],
  id: string,
): ArchiveTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.kind === 'folder') {
      const found = findArchiveNode(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

/** Id узла и всех потомков (для каскадного выбора в дереве архива). */
export function collectSubtreeIds(node: ArchiveTreeNode): string[] {
  if (node.kind === 'file') return [node.id];
  return [node.id, ...collectArchiveIds(node.children)];
}

export type ArchiveCheckState = {
  checked: boolean;
  indeterminate: boolean;
};

/** Состояние чекбокса папки по выбранным потомкам. */
export function getArchiveFolderCheckState(
  node: ArchiveTreeFolder,
  selected: Set<string>,
): ArchiveCheckState {
  const descendantIds = collectArchiveIds(node.children);
  if (descendantIds.length === 0) {
    return { checked: selected.has(node.id), indeterminate: false };
  }
  let selectedCount = 0;
  for (const id of descendantIds) {
    if (selected.has(id)) selectedCount += 1;
  }
  if (selectedCount === 0) return { checked: false, indeterminate: false };
  if (selectedCount === descendantIds.length) {
    return { checked: true, indeterminate: false };
  }
  return { checked: false, indeterminate: true };
}
