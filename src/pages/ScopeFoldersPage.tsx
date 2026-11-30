import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState, Text } from 'ic-kit';
import { CreateFolderModal } from '@/components/docs/CreateFolderModal';
import { FolderCard } from '@/components/docs/FolderCard';
import { FolderPlusIcon } from '@/components/icons/FolderPlusIcon';
import { folderStatsForRole, listRootFoldersForRole } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';
import type { FolderScope } from '@/types/knowledge';

const TITLES: Record<FolderScope, string> = {
  management: 'Папки управлений',
  shared: 'Общие файлы и папки',
};

export function ScopeFoldersPage() {
  const { scope = '' } = useParams();
  const navigate = useNavigate();
  const { role, corpusRevision } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const folderScope: FolderScope | null =
    scope === 'management' || scope === 'shared' ? scope : null;

  const folders = useMemo(() => {
    if (!folderScope) return [];
    return listRootFoldersForRole(role)
      .filter((f) => f.scope === folderScope)
      .map((f) => folderStatsForRole(f.id, role))
      .filter((f): f is NonNullable<typeof f> => Boolean(f));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- corpusRevision refreshes overlay
  }, [folderScope, role, corpusRevision]);

  if (!folderScope) {
    return (
      <div className="kb-page">
        <EmptyState title="Раздел не найден" description="Проверьте адрес." />
      </div>
    );
  }

  const canCreate = folderScope === 'shared' && role === 'admin';

  return (
    <div className="kb-page">
      <div className="kb-page__heading">
        <div className="kb-page__title-row">
          <Text as="h1" variant="heading-h4" className="kb-page__title">
            {TITLES[folderScope]}
          </Text>
          {canCreate ? (
            <Button
              className="kb-folder-toolbar__btn"
              size="md"
              color="primary"
              variant="tonal"
              startIcon={<FolderPlusIcon size={18} />}
              onClick={() => setCreateOpen(true)}
            >
              Создать папку
            </Button>
          ) : null}
        </div>
        <Text as="p" variant="body-md" color="secondary" className="kb-page__lead">
          Папки верхнего уровня в этом разделе
        </Text>
      </div>

      {folders.length === 0 ? (
        <EmptyState
          title="Нет доступных папок"
          description="Для этой роли в разделе ничего не отображается."
        />
      ) : (
        <div className="kb-folder-grid">
          {folders.map((folder) => (
            <FolderCard key={folder.id} folder={folder} />
          ))}
        </div>
      )}

      {canCreate ? (
        <CreateFolderModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          mode="folder"
          defaultParentId="fld-root"
          onCreated={(id) => navigate(`/folder/${id}`)}
        />
      ) : null}
    </div>
  );
}
