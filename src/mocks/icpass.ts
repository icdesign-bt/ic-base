export type IcpassProduct = {
  id: string;
  name: string;
  hint: string;
  logo: string;
  logoBg: string;
  href?: string;
};

/** Каталог продуктов с ictransport.ru/icpass. */
export const ICPASS_PRODUCTS: IcpassProduct[] = [
  {
    id: 'dashboards',
    name: 'Дашборды',
    hint: 'Показатели и срезы',
    logo: 'icpass/dashboards.svg',
    logoBg: '#c2c1ed',
  },
  {
    id: 'traffic-vision',
    name: 'Traffic Vision',
    hint: 'Видеоаналитика потоков',
    logo: 'icpass/traffic-vision.svg',
    logoBg: '#d07efe',
  },
  {
    id: 'promodel',
    name: 'ПроМоделирование',
    hint: 'Модели транспортных сценариев',
    logo: 'icpass/promodel.svg',
    logoBg: '#755ce8',
  },
  {
    id: 'utd',
    name: 'Urban Transport Data',
    hint: 'Городские транспортные данные',
    logo: 'icpass/utd.svg',
    logoBg: '#ffffff',
  },
  {
    id: 'media',
    name: 'Медиаархив',
    hint: 'Фото и видео ИЦ',
    logo: 'icpass/media.svg',
    logoBg: '#ffea96',
  },
  {
    id: 'slides',
    name: 'Банк слайдов',
    hint: 'Презентации и шаблоны',
    logo: 'icpass/slides.svg',
    logoBg: '#f1eef1',
  },
  {
    id: 'edu',
    name: 'Образовательная платформа',
    hint: 'Курсы и обучение',
    logo: 'icpass/edu.svg',
    logoBg: '#1e112f',
  },
  {
    id: 'uikit',
    name: 'UI-kit ЦОДД/ИЦ',
    hint: 'Компоненты и гайдлайны',
    logo: 'icpass/uikit.svg',
    logoBg: '#1a1a1f',
  },
  {
    id: 'eship',
    name: 'Электросудно',
    hint: 'Продукт водного транспорта',
    logo: 'icpass/eship.svg',
    logoBg: '#040404',
  },
  {
    id: 'garage',
    name: 'Гараж ЦОДД',
    hint: 'Парк и обслуживание',
    logo: 'icpass/garage.svg',
    logoBg: '#000000',
  },
  {
    id: 'city-analytics',
    name: 'Городская аналитика',
    hint: 'Срезы по городу',
    logo: 'icpass/city-analytics.svg',
    logoBg: '#309fc6',
  },
  {
    id: 'traffic-ref',
    name: 'Справка о загруженности',
    hint: 'Текущая загруженность',
    logo: 'icpass/traffic-ref.webp',
    logoBg: '#755ce8',
  },
  {
    id: 'accidents',
    name: 'Мониторинг аварийности',
    hint: 'ДТП и очаги',
    logo: 'icpass/accidents.svg',
    logoBg: '#1F2933',
  },
  {
    id: 'ecomap',
    name: 'Экокарта',
    hint: 'Экологические слои',
    logo: 'icpass/ecomap.svg',
    logoBg: '#1e2532',
  },
  {
    id: 'promobility',
    name: 'Промобильность',
    hint: 'Пешие и микромобильность',
    logo: 'icpass/promobility.svg',
    logoBg: '#1F2933',
  },
];
