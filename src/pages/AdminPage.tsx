import type { ReactNode } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import { Button, EmptyState, Icon, Text } from 'ic-kit';
import { canAccessAdmin } from '@/lib/acl';
import { listFoldersForRole } from '@/lib/corpus';
import { formatDocDate } from '@/lib/format';
import { ACCESS_GROUPS } from '@/mocks/accessGroups';
import { ADMIN_REQUESTS } from '@/mocks/adminRequests';
import { ROLES } from '@/mocks/roles';
import { useApp } from '@/state/AppContext';

const TABS = [
  { to: '/admin/requests', id: 'requests', label: 'Новые заявки' },
  { to: '/admin/roles', id: 'roles', label: 'Роли и группы' },
  { to: '/admin/structure', id: 'structure', label: 'Структура Базы знаний' },
] as const;

function AdminRequests() {
  const { showToast } = useApp();
  if (ADMIN_REQUESTS.length === 0) {
    return <EmptyState title="Нет новых заявок" description="Новые запросы появятся здесь." />;
  }
  return (
    <div className="kb-admin__list" role="list">
      {ADMIN_REQUESTS.map((req) => (
        <article key={req.id} className="kb-admin__card" role="listitem">
          <div className="kb-admin__card-main">
            <Text as="h3" variant="subtitle-md-bold">
              {req.name}
            </Text>
            <Text as="p" variant="body-sm" color="secondary">
              {req.email} · {formatDocDate(req.requestedAt)}
            </Text>
            <Text as="p" variant="body-md">
              {req.note}
            </Text>
          </div>
          <div className="kb-admin__card-actions">
            <Button
              size="md"
              color="primary"
              variant="contained"
              onClick={() => showToast(`Мок: заявка «${req.name}» одобрена`)}
            >
              Одобрить
            </Button>
            <Button
              size="md"
              color="neutral"
              variant="outlined"
              onClick={() => showToast(`Мок: заявка «${req.name}» отклонена`)}
            >
              Отклонить
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}

function AdminRoles() {
  return (
    <div className="kb-admin__grid">
      <section className="kb-admin__block">
        <Text as="h2" variant="subtitle-md-bold">
          Роли
        </Text>
        <ul className="kb-admin__plain-list">
          {ROLES.map((r) => (
            <li key={r.id}>
              <strong>{r.label}</strong>
              <span> — {r.description}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="kb-admin__block">
        <Text as="h2" variant="subtitle-md-bold">
          Группы (управления)
        </Text>
        <ul className="kb-admin__plain-list">
          {ACCESS_GROUPS.map((g) => (
            <li key={g.id}>{g.label}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AdminStructure() {
  const { role } = useApp();
  const folders = listFoldersForRole(role).filter((f) => f.id !== 'fld-root');
  const byParent = new Map<string | null, typeof folders>();
  for (const f of folders) {
    const list = byParent.get(f.parentId) ?? [];
    list.push(f);
    byParent.set(f.parentId, list);
  }

  function renderLevel(parentId: string | null, depth: number): ReactNode {
    const kids = byParent.get(parentId) ?? [];
    if (kids.length === 0) return null;
    return (
      <ul className="kb-admin__tree" style={{ paddingLeft: depth === 0 ? 0 : 16 }}>
        {kids.map((f) => (
          <li key={f.id}>
            <span className="kb-admin__tree-item">
              <Icon path="Office & Editing/FolderSimple" size={16} weight="regular" />
              {f.name}
              <span className="kb-admin__tree-meta">
                {f.scope === 'management' ? 'управление' : 'общее'}
              </span>
            </span>
            {renderLevel(f.id, depth + 1)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="kb-admin__block">
      <Text as="h2" variant="subtitle-md-bold">
        Дерево папок
      </Text>
      {renderLevel('fld-root', 0)}
    </section>
  );
}

export function AdminPage() {
  const { section } = useParams();
  const { role } = useApp();

  if (!canAccessAdmin(role)) {
    return (
      <div className="kb-page">
        <EmptyState
          title="Нет доступа"
          description="Раздел администрирования доступен только администратору. Переключите роль в настройках."
        />
      </div>
    );
  }

  if (!section) return <Navigate to="/admin/requests" replace />;
  if (!TABS.some((t) => t.id === section)) return <Navigate to="/admin/requests" replace />;

  return (
    <div className="kb-page kb-page--admin">
      <Text as="h1" variant="heading-h4" className="kb-page__title">
        Администрирование
      </Text>
      <nav className="kb-admin__tabs" aria-label="Разделы администрирования">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => (isActive ? 'kb-admin__tab is-active' : 'kb-admin__tab')}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      {section === 'requests' ? <AdminRequests /> : null}
      {section === 'roles' ? <AdminRoles /> : null}
      {section === 'structure' ? <AdminStructure /> : null}
    </div>
  );
}
