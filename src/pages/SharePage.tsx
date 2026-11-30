import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState, Text } from 'ic-kit';
import { DocumentFileCard } from '@/components/docs/DocumentFileCard';
import { canView } from '@/lib/acl';
import { getDocument, getFolder } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';

function publicShareUrl(docId: string) {
  if (typeof window === 'undefined') return `/share/${docId}`;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${window.location.origin}${base}/share/${docId}`;
}

/** Мок внешней ссылки на файл: /share/:docId */
export function SharePage() {
  const { docId = '' } = useParams();
  const navigate = useNavigate();
  const { role, showToast, openPreview } = useApp();

  const doc = useMemo(() => getDocument(docId), [docId]);
  const folder = doc ? getFolder(doc.folderId) : undefined;
  const allowed =
    Boolean(doc) &&
    canView(doc!.acl, role) &&
    canView(folder?.acl ?? [], role);

  if (!doc || !allowed) {
    return (
      <div className="kb-page">
        <EmptyState
          title="Ссылка недоступна"
          description="Файл не найден или нет доступа для текущей роли."
        />
        <Button color="primary" variant="contained" onClick={() => navigate('/')}>
          На главную
        </Button>
      </div>
    );
  }

  const url = publicShareUrl(doc.id);

  return (
    <div className="kb-page kb-page--share">
      <Text as="h1" variant="heading-h4" className="kb-page__title">
        Общий доступ
      </Text>
      <Text as="p" variant="body-md" color="secondary">
        Файл открыт по внешней ссылке (мок). Скопируйте адрес, чтобы «поделиться».
      </Text>
      <div className="kb-share-card">
        <DocumentFileCard doc={doc} previewQueue={[doc]} />
        <div className="kb-share-card__actions">
          <Button
            size="md"
            color="primary"
            variant="contained"
            onClick={() => openPreview(doc, [doc])}
          >
            Открыть превью
          </Button>
          <Button
            size="md"
            color="neutral"
            variant="tonal"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                showToast('Ссылка скопирована');
              } catch {
                showToast(url);
              }
            }}
          >
            Копировать ссылку
          </Button>
          <Link className="kb-linkish" to={`/folder/${doc.folderId}`}>
            В папку
          </Link>
        </div>
        <Text as="p" variant="body-sm" color="secondary" className="kb-share-card__url">
          {url}
        </Text>
      </div>
    </div>
  );
}

export function buildShareUrl(docId: string) {
  return publicShareUrl(docId);
}
