export type AdminRequest = {
  id: string;
  name: string;
  email: string;
  requestedAt: string;
  note: string;
};

export const ADMIN_REQUESTS: AdminRequest[] = [
  {
    id: 'req-1',
    name: 'Пастухов Сергей',
    email: 'PastukhovSS1@transport.mos.ru',
    requestedAt: '2026-11-28T09:20:00.000Z',
    note: 'Запрос доступа к папкам «Цифровое развитие»',
  },
  {
    id: 'req-2',
    name: 'Елена Смирнова',
    email: 'SmirnovaEV@transport.mos.ru',
    requestedAt: '2026-11-29T14:05:00.000Z',
    note: 'Новый сотрудник · роль «Пользователь»',
  },
];
