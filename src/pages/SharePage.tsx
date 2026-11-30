import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs, Button, EmptyState, Icon, Text } from 'ic-kit';
import { AccessSettingsModal } from '@/components/docs/AccessSettingsModal';
import { FileTypeGlyph } from '@/components/docs/FileTypeGlyph';
import { ShareDocumentModal } from '@/components/docs/ShareDocumentModal';
import { PersonAvatar } from '@/components/people/PersonAvatar';
import { DocumentViewer } from '@/components/preview/PreviewViewers';
import { canEditAccess, canView } from '@/lib/acl';
import {
  canManageFolder,
  folderBreadcrumbTrail,
  getDocument,
  getFolder,
} from '@/lib/corpus';
import {
  fileTypeExtension,
  formatDownloadCount,
  getDocumentAttribution,
  getDocumentDownloadCount,
  getDocumentPreviewFacts,
} from '@/lib/documentMeta';
import { formatDocDate } from '@/lib/format';
import { documentShareUrl } from '@/lib/publicShare';
import { useApp } from '@/state/AppContext';

/** Страница файла по уникальному URL: /share/:docId */
export function SharePage() {
  const { docId = '' } = useParams();
  const navigate = useNavigate();
  const {
    role,
    showToast,
    isDocFavorite,
    toggleDocFavorite,
  } = useApp();
  const [accessOpen, setAccessOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const doc = useMemo(() => getDocument(docId), [docId]);
  const folder = doc ? getFolder(doc.folderId) : undefined;
  const allowed =
    Boolean(doc) &&
    canView(doc!.acl, role) &&
    canView(folder?.acl ?? [], role);

  const meta = useMemo(
    () => (doc ? getDocumentAttribution(doc) : null),
    [doc],
  );

  const crumbItems = useMemo(() => {
    if (!doc) return [];
    const folderTrail = folderBreadcrumbTrail(doc.folderId);
    return [
      ...folderTrail.map((item) => ({
        label: item.label,
        current: false as const,
        onClick: () => navigate(item.to ?? `/folder/${item.id}`),
      })),
      { label: doc.title, current: true as const },
    ];
  }, [doc, navigate]);

  if (!doc || !allowed || !meta || !folder) {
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

  const fav = isDocFavorite(doc.id);
  const author = meta.createdBy;
  const canManage = canManageFolder(folder, role);
  const canAccess = canEditAccess(role);
  const facts = getDocumentPreviewFacts(doc);
  const downloads = getDocumentDownloadCount(doc);

  return (
    <div className="kb-page kb-doc-page">
      <Breadcrumbs className="kb-doc-page__crumbs" items={crumbItems} />

      <header className="kb-doc-page__header">
        <FileTypeGlyph fileType={doc.fileType} className="kb-doc-page__glyph" />
        <div className="kb-doc-page__header-copy">
          <Text as="h1" variant="heading-h4" className="kb-doc-page__title">
            {doc.title}
          </Text>
          <Text as="p" variant="body-sm" color="secondary" className="kb-doc-page__facts">
            {facts}
          </Text>
        </div>
      </header>

      <div className="kb-doc-page__layout">
        <section className="kb-doc-page__preview" aria-label="Превью файла">
          <div className="kb-doc-page__preview-stage">
            <DocumentViewer key={doc.id} doc={doc} layout="stack" />
          </div>
        </section>

        <aside className="kb-doc-page__aside">
          <div className="kb-doc-page__quick">
            <button
              type="button"
              className={`kb-doc-page__quick-btn${fav ? ' is-active' : ''}`}
              onClick={() => toggleDocFavorite(doc.id)}
            >
              <Icon path="Communication/Star" size={16} weight={fav ? 'fill' : 'regular'} />
              {fav ? 'В избранном' : 'В избранное'}
            </button>
            <button
              type="button"
              className="kb-doc-page__quick-btn"
              onClick={() => showToast('Мок: редактирование недоступно в образе')}
            >
              <Icon path="Design/PencilSimple" size={16} weight="regular" />
              Редактировать
            </button>
          </div>

          <dl className="kb-doc-page__meta">
            {author ? (
              <div className="kb-doc-page__meta-row kb-doc-page__meta-row--person">
                <dt>Создал</dt>
                <dd>
                  <PersonAvatar person={author} size="sm" />
                  <span>
                    {author.name}
                    <span className="kb-doc-page__meta-muted"> · {author.roleLabel}</span>
                  </span>
                </dd>
              </div>
            ) : null}
            <div className="kb-doc-page__meta-row">
              <dt>Загрузил</dt>
              <dd>{formatDocDate(meta.uploadedAt)}</dd>
            </div>
            {meta.wasUpdated ? (
              <div className="kb-doc-page__meta-row">
                <dt>Обновил</dt>
                <dd>{formatDocDate(meta.updatedAt)}</dd>
              </div>
            ) : null}
            <div className="kb-doc-page__meta-row">
              <dt>Формат</dt>
              <dd>{fileTypeExtension(doc.fileType)}</dd>
            </div>
            <div className="kb-doc-page__meta-row">
              <dt>Размер</dt>
              <dd>{doc.sizeLabel}</dd>
            </div>
            <div className="kb-doc-page__meta-row">
              <dt>Скачивания</dt>
              <dd>{formatDownloadCount(downloads)}</dd>
            </div>
            <div className="kb-doc-page__meta-row">
              <dt>Папка</dt>
              <dd>
                <Link className="kb-doc-page__folder-link" to={`/folder/${doc.folderId}`}>
                  {folder.name}
                </Link>
              </dd>
            </div>
          </dl>

          {doc.tags.length > 0 ? (
            <ul className="kb-doc-page__tags" aria-label="Теги">
              {doc.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          ) : null}

          <div className="kb-doc-page__actions">
            <Button
              size="md"
              variant="contained"
              color="primary"
              startIcon={<Icon path="System Devices/DownloadSimple" size={18} weight="regular" />}
              onClick={() => window.alert('Мок: скачивание недоступно в образе')}
            >
              Скачать
            </Button>
            <Button
              size="md"
              variant="tonal"
              color="primary"
              startIcon={<Icon path="Communication/ShareNetwork" size={18} weight="regular" />}
              onClick={() => setShareOpen(true)}
            >
              Поделиться
            </Button>
            {canManage ? (
              <Button
                size="md"
                variant="outlined"
                color="primary"
                startIcon={
                  <Icon path="Arrows & Directions/ArrowsClockwise" size={18} weight="regular" />
                }
                onClick={() => showToast('Мок: замена файла')}
              >
                Заменить файл
              </Button>
            ) : null}
            {canAccess ? (
              <Button
                size="md"
                variant="outlined"
                color="neutral"
                startIcon={<Icon path="System Devices/GearSix" size={18} weight="regular" />}
                onClick={() => setAccessOpen(true)}
              >
                Настройки доступа
              </Button>
            ) : null}
          </div>
        </aside>
      </div>

      <ShareDocumentModal
        open={shareOpen}
        docId={doc.id}
        title={doc.title}
        onClose={() => setShareOpen(false)}
      />

      <AccessSettingsModal
        open={accessOpen}
        target={{ kind: 'document', id: doc.id, title: doc.title }}
        onClose={() => setAccessOpen(false)}
      />
    </div>
  );
}

export function buildShareUrl(docId: string) {
  return documentShareUrl(docId);
}
