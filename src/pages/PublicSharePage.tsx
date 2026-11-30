import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState, Text } from 'ic-kit';
import { FileTypeGlyph } from '@/components/docs/FileTypeGlyph';
import { DocumentViewer } from '@/components/preview/PreviewViewers';
import { getDocument } from '@/lib/corpus';
import { formatDocDate } from '@/lib/format';
import {
  getPublicShareByToken,
  isPublicShareExpired,
} from '@/lib/publicShare';

/** Внешняя публичная страница документа по токену (`/public/:token`). */
export function PublicSharePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();

  const share = useMemo(() => getPublicShareByToken(token), [token]);
  const doc = useMemo(
    () => (share ? getDocument(share.docId) : undefined),
    [share],
  );

  const expired = share ? isPublicShareExpired(share.expiresAt) : true;
  const available = Boolean(share?.enabled && doc && !expired);

  if (!available) {
    const title = !share || !share.enabled
      ? 'Ссылка недоступна'
      : expired
        ? 'Срок ссылки истёк'
        : 'Файл не найден';
    const description = !share || !share.enabled
      ? 'Публичный доступ к этому файлу закрыт или ссылка неверна.'
      : expired
        ? `Внешняя ссылка действовала до ${formatDocDate(share.expiresAt ?? '')}.`
        : 'Документ удалён или недоступен.';

    return (
      <div className="kb-page kb-public-share">
        <EmptyState title={title} description={description} />
        <Button color="primary" variant="contained" onClick={() => navigate('/')}>
          На главную
        </Button>
      </div>
    );
  }

  return (
    <div className="kb-page kb-public-share">
      <header className="kb-public-share__header">
        <FileTypeGlyph fileType={doc!.fileType} className="kb-doc-page__glyph" />
        <div>
          <Text as="h1" variant="heading-h4">
            {doc!.title}
          </Text>
          <Text as="p" variant="body-sm" color="secondary">
            Публичная ссылка · доступ до {formatDocDate(share!.expiresAt ?? '')}
          </Text>
        </div>
      </header>
      <section className="kb-public-share__preview" aria-label="Превью файла">
        <DocumentViewer key={doc!.id} doc={doc!} layout="stack" />
      </section>
    </div>
  );
}
