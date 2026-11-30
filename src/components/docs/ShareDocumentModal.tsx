import { useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, DatePicker, Dialog, Icon, Input, Text } from 'ic-kit';
import {
  PUBLIC_SHARE_MAX_DAYS,
  clampPublicExpiryDate,
  daysLeftLabel,
  defaultPublicExpiryDate,
  documentShareUrl,
  getPublicShare,
  publicShareMaxDate,
  publicShareMinDate,
  publicShareUrl,
  upsertPublicShare,
} from '@/lib/publicShare';
import { formatDocDate } from '@/lib/format';
import { useApp } from '@/state/AppContext';

type Props = {
  open: boolean;
  docId: string | null;
  title?: string;
  onClose: () => void;
};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Модалка «Поделиться»: внутренняя ссылка и опциональный публичный доступ со сроком ≤ 90 дней. */
export function ShareDocumentModal({ open, docId, title, onClose }: Props) {
  const { showToast } = useApp();
  const [publicEnabled, setPublicEnabled] = useState(false);
  const [expiresAt, setExpiresAt] = useState(defaultPublicExpiryDate());
  const [token, setToken] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !docId) return;
    const saved = getPublicShare(docId);
    setPublicEnabled(Boolean(saved?.enabled));
    setExpiresAt(saved?.expiresAt ?? defaultPublicExpiryDate());
    setToken(saved?.token ?? '');
    setDateError(null);
  }, [open, docId]);

  const internalUrl = useMemo(
    () => (docId ? documentShareUrl(docId) : ''),
    [docId],
  );

  const externalUrl = useMemo(
    () => (token ? publicShareUrl(token) : ''),
    [token],
  );

  const minDate = publicShareMinDate();
  const maxDate = publicShareMaxDate();
  const left = daysLeftLabel(publicEnabled ? expiresAt : null);

  if (!docId) return null;

  const applyPublic = (enabled: boolean, nextExpiry: string) => {
    const clamped = clampPublicExpiryDate(nextExpiry) ?? defaultPublicExpiryDate();
    if (nextExpiry && nextExpiry !== clamped) {
      setDateError(
        nextExpiry > maxDate
          ? `Максимум ${PUBLIC_SHARE_MAX_DAYS} дней — до ${formatDocDate(maxDate)}`
          : `Дата не раньше сегодня — ${formatDocDate(minDate)}`,
      );
    } else {
      setDateError(null);
    }
    setExpiresAt(clamped);
    const saved = upsertPublicShare(docId, {
      enabled,
      expiresAt: enabled ? clamped : clamped,
    });
    setToken(saved.token);
    return saved;
  };

  const onTogglePublic = (checked: boolean) => {
    setPublicEnabled(checked);
    const expiry = expiresAt || defaultPublicExpiryDate();
    const saved = applyPublic(checked, expiry);
    showToast(
      checked
        ? `Публичный доступ открыт до ${formatDocDate(saved.expiresAt ?? expiry)}`
        : 'Публичный доступ закрыт',
    );
  };

  const onExpiryChange = (value: string) => {
    if (!value) {
      setDateError('Укажите дату окончания доступа');
      return;
    }
    setExpiresAt(value);
    if (publicEnabled) {
      applyPublic(true, value);
    } else {
      const clamped = clampPublicExpiryDate(value);
      if (clamped && clamped !== value) {
        setExpiresAt(clamped);
        setDateError(
          value > maxDate
            ? `Максимум ${PUBLIC_SHARE_MAX_DAYS} дней — до ${formatDocDate(maxDate)}`
            : `Дата не раньше сегодня`,
        );
      } else {
        setDateError(null);
      }
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="md"
      title="Поделиться"
      subtitle={title ? `«${title}»` : undefined}
      icon={false}
      secondaryButtonLabel="Закрыть"
      onSecondaryButton={onClose}
      className="kb-share-dialog"
    >
      <div className="kb-share-modal">
        <section className="kb-share-modal__section">
          <Text as="p" variant="label-md-bold">
            Ссылка на документ
          </Text>
          <Text as="p" variant="body-sm" color="secondary">
            Для сотрудников с доступом к файлу в базе знаний
          </Text>
          <div className="kb-share-modal__link-row">
            <Input
              size="md"
              fullWidth
              readOnly
              value={internalUrl}
              aria-label="Ссылка на документ"
            />
            <Button
              size="md"
              variant="tonal"
              color="primary"
              startIcon={<Icon path="Design/Copy" size={18} weight="regular" />}
              onClick={async () => {
                const ok = await copyText(internalUrl);
                showToast(ok ? 'Ссылка скопирована' : internalUrl);
              }}
            >
              Копировать
            </Button>
          </div>
        </section>

        <section className="kb-share-modal__section kb-share-modal__section--public">
          <Checkbox
            size="md"
            checked={publicEnabled}
            onChange={(e) => onTogglePublic(e.target.checked)}
            label="Открыть публичный доступ"
          />
          <Text as="p" variant="body-sm" color="secondary" className="kb-share-modal__hint">
            Файл будет доступен по отдельной внешней ссылке без авторизации. Срок — не больше{' '}
            {PUBLIC_SHARE_MAX_DAYS} дней.
          </Text>

          {publicEnabled ? (
            <div className="kb-share-modal__public">
              <div className="kb-share-modal__link-row">
                <Input
                  size="md"
                  fullWidth
                  readOnly
                  value={externalUrl}
                  aria-label="Публичная ссылка"
                />
                <Button
                  size="md"
                  variant="contained"
                  color="primary"
                  startIcon={<Icon path="Design/Copy" size={18} weight="regular" />}
                  onClick={async () => {
                    const ok = await copyText(externalUrl);
                    showToast(ok ? 'Публичная ссылка скопирована' : externalUrl);
                  }}
                >
                  Копировать
                </Button>
              </div>

              <DatePicker
                size="md"
                fullWidth
                label="Ссылка действует до"
                placeholder="ДД.ММ.ГГГГ"
                value={expiresAt}
                onChange={onExpiryChange}
                error={Boolean(dateError)}
                helperText={
                  dateError ??
                  (left
                    ? `Осталось: ${left}. Не позже ${formatDocDate(maxDate)}`
                    : `Максимум ${PUBLIC_SHARE_MAX_DAYS} дней`)
                }
              />
            </div>
          ) : null}
        </section>
      </div>
    </Dialog>
  );
}
