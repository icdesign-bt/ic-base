import { useEffect, useState } from 'react';
import { Dialog, Input, Select, Text } from 'ic-kit';
import { ACCESS_GROUPS } from '@/mocks/accessGroups';
import { upsertOverlayDocuments, upsertOverlayFolder } from '@/lib/corpusOverlay';
import { getDocument, getFolder } from '@/lib/corpus';
import { useApp } from '@/state/AppContext';
import type { AccessGrant, Acl, Document, Folder } from '@/types/knowledge';

type Target =
  | { kind: 'document'; id: string; title: string }
  | { kind: 'folder'; id: string; title: string };

type Props = {
  open: boolean;
  target: Target | null;
  onClose: () => void;
};

function grantToAcl(grant: AccessGrant): Acl {
  if (grant.mode === 'everyone') return [];
  // Группа / конкретный пользователь — в демо пользователь видит, если выдали явно
  if (grant.mode === 'group' || grant.mode === 'user') return ['admin', 'dept_head', 'user'];
  return [];
}

function initialGrant(acl: Acl): AccessGrant {
  if (acl.length === 0) return { mode: 'everyone' };
  return { mode: 'group', groupId: ACCESS_GROUPS[0]?.id };
}

/** Модалка: доступ всем / управлению / пользователю по почте. */
export function AccessSettingsModal({ open, target, onClose }: Props) {
  const { showToast, bumpCorpus } = useApp();
  const [mode, setMode] = useState<AccessGrant['mode']>('everyone');
  const [groupId, setGroupId] = useState(ACCESS_GROUPS[0]?.id ?? '');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (!open || !target) return;
    const entity =
      target.kind === 'document' ? getDocument(target.id) : getFolder(target.id);
    const grant = initialGrant(entity?.acl ?? []);
    setMode(grant.mode);
    setGroupId(grant.groupId ?? ACCESS_GROUPS[0]?.id ?? '');
    setEmail(grant.email ?? '');
  }, [open, target]);

  if (!target) return null;

  const canSave =
    mode === 'everyone' ||
    (mode === 'group' && Boolean(groupId)) ||
    (mode === 'user' && email.trim().includes('@'));

  const save = () => {
    if (!canSave) return;
    const grant: AccessGrant = {
      mode,
      groupId: mode === 'group' ? groupId : undefined,
      email: mode === 'user' ? email.trim() : undefined,
    };
    const acl = grantToAcl(grant);

    if (target.kind === 'document') {
      const doc = getDocument(target.id);
      if (!doc) return;
      const next: Document = { ...doc, acl };
      upsertOverlayDocuments([next]);
    } else {
      const folder = getFolder(target.id);
      if (!folder) return;
      const next: Folder = { ...folder, acl };
      upsertOverlayFolder(next);
    }
    bumpCorpus();

    const who =
      mode === 'everyone'
        ? 'всем'
        : mode === 'group'
          ? `группе «${ACCESS_GROUPS.find((g) => g.id === groupId)?.label ?? groupId}»`
          : `пользователю ${email.trim()}`;
    showToast(`Доступ к «${target.title}»: ${who}`);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width="md"
      title="Настройки доступа"
      icon={false}
      secondaryButtonLabel="Отмена"
      onSecondaryButton={onClose}
      mainButtonLabel="Сохранить"
      onMainButton={save}
      className="kb-access-dialog"
    >
      <div className="kb-access-modal">
        <Text as="p" variant="body-md" color="secondary">
          Кто может видеть «{target.title}»
        </Text>

        <div className="kb-access-modal__modes" role="radiogroup" aria-label="Кому доступен">
          <label className="kb-access-modal__mode">
            <input
              type="radio"
              name="kb-access-mode"
              checked={mode === 'everyone'}
              onChange={() => setMode('everyone')}
            />
            <span>
              <strong>Всем</strong>
              <span className="kb-access-modal__hint">Любой авторизованный сотрудник</span>
            </span>
          </label>
          <label className="kb-access-modal__mode">
            <input
              type="radio"
              name="kb-access-mode"
              checked={mode === 'group'}
              onChange={() => setMode('group')}
            />
            <span>
              <strong>Определённой группе</strong>
              <span className="kb-access-modal__hint">Управление / подразделение</span>
            </span>
          </label>
          <label className="kb-access-modal__mode">
            <input
              type="radio"
              name="kb-access-mode"
              checked={mode === 'user'}
              onChange={() => setMode('user')}
            />
            <span>
              <strong>Определённому пользователю</strong>
              <span className="kb-access-modal__hint">По корпоративной почте</span>
            </span>
          </label>
        </div>

        {mode === 'group' ? (
          <Select
            size="md"
            label="Управление"
            value={groupId}
            options={ACCESS_GROUPS.map((g) => ({ value: g.id, label: g.label }))}
            onChange={(v) => setGroupId(v)}
          />
        ) : null}

        {mode === 'user' ? (
          <Input
            size="md"
            fullWidth
            type="email"
            label="Email"
            placeholder="name@transport.mos.ru"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        ) : null}
      </div>
    </Dialog>
  );
}
