// Шаблоны каруселей и обложек
'use strict';
(() => {
const S = window.S;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif';
const HEL = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const MONO = '"Courier New", Courier, monospace';
const AV = '"Avenir Next", Avenir, -apple-system, sans-serif';

const T = (text, y, st, extra) => Object.assign({ text, y, st }, extra || {});
const nick = (color, y = 0.94) => T('@твой_ник', y, { fontFamily: SANS, size: 26, bold: false, color, opacity: 0.8 });

S.TEMPLATES = [
  // ---------- Тренд ----------
  { id: 'niche', section: 'Тренд', name: 'Каждому нужна', fmt: 'post', slides: [
    { bg: '#ecd3f8', texts: [
      T('КАЖДОМУ\n[ТВОЯ НИША]\nНУЖНА', 0.42, { fontFamily: SERIF, size: 104, bold: true, color: '#7a1f3d', lineHeight: 1.1 }),
      T('🍒 · · · · · · · · · · · · ·', 0.66, { fontFamily: SANS, size: 40, bold: false, color: '#b3264a' }),
      nick('#7a1f3d') ] },
    { bg: '#ecd3f8', texts: [
      T('Почему это важно', 0.2, { fontFamily: SERIF, size: 78, bold: true, color: '#7a1f3d' }),
      T('Короткий абзац о том,\nкакую проблему ты решаешь\nи для кого это работает', 0.5, { fontFamily: SANS, size: 46, bold: false, color: '#5a1730', lineHeight: 1.4 }),
      nick('#7a1f3d') ] },
    { bg: '#ecd3f8', texts: [
      T('Сохрани\nи поделись с тем,\nкому это нужно', 0.45, { fontFamily: SERIF, size: 84, bold: true, color: '#7a1f3d', lineHeight: 1.15 }),
      nick('#7a1f3d') ] },
  ] },
  { id: 'see', section: 'Тренд', name: 'Хочешь увидеть', fmt: 'post', slides: [
    { bg: '#e9e9eb', texts: [
      T('Хочешь увидеть\n[вот это]?', 0.2, { fontFamily: SERIF, size: 88, bold: true, color: '#6b1530', lineHeight: 1.1 }),
      T('зажми точки и листай\n»»»', 0.86, { fontFamily: SANS, size: 30, bold: true, color: '#6b1530', lineHeight: 1.5 }),
      nick('#6b1530', 0.95) ], photoBox: true },
    ...[1, 2, 3].map(i => ({ bg: '#e9e9eb', texts: [
      T('0' + i, 0.24, { fontFamily: SERIF, size: 170, bold: true, color: '#6b1530' }),
      T('Здесь пункт номер ' + i + '.\nОдна мысль — один слайд.', 0.55, { fontFamily: SERIF, size: 58, bold: false, color: '#2b2b2b', lineHeight: 1.3 }),
      nick('#6b1530') ] })),
    { bg: '#6b1530', texts: [
      T('Понравилось?\nСохрани себе', 0.45, { fontFamily: SERIF, size: 92, bold: true, color: '#ffffff', lineHeight: 1.15 }),
      nick('#ffffff') ] },
  ] },
  { id: 'swipe', section: 'Тренд', name: 'Листай, чтобы увидеть', fmt: 'post', slides: [
    { bg: '#fbe9e1', texts: [
      T('Листай,\nчтобы увидеть', 0.22, { fontFamily: SERIF, size: 96, bold: false, italic: true, color: '#5b2c1d', lineHeight: 1.05 }),
      T('→', 0.84, { fontFamily: SANS, size: 80, bold: false, color: '#5b2c1d' }) ], photoBox: true },
    { bg: '#fbe9e1', photo: true, dark: 0, texts: [
      T('до', 0.08, { fontFamily: SERIF, size: 56, italic: true, color: '#ffffff', shadow: 20, shadowDist: 2, shadowOpacity: 0.5 }) ] },
    { bg: '#fbe9e1', photo: true, dark: 0, texts: [
      T('после', 0.08, { fontFamily: SERIF, size: 56, italic: true, color: '#ffffff', shadow: 20, shadowDist: 2, shadowOpacity: 0.5 }) ] },
    { bg: '#fbe9e1', texts: [
      T('Хочешь так же?\nПиши в директ', 0.45, { fontFamily: SERIF, size: 84, italic: true, color: '#5b2c1d', lineHeight: 1.15 }) ] },
  ] },

  // ---------- Журнал ----------
  { id: 'week', section: 'Журнал', name: 'Неделя в картинках', fmt: 'post', slides: [
    { bg: '#ffffff', texts: [
      T('Неделя\nв картинках', 0.17, { fontFamily: SERIF, size: 100, bold: false, color: '#111111', align: 'left', lineHeight: 1.05 }),
      T('(1) понедельник   (2) вторник   (3) среда', 0.9, { fontFamily: MONO, size: 24, bold: false, color: '#555555', align: 'left' }) ], photoBox: true },
    ...['понедельник', 'вторник', 'среда'].map((d, i) => ({ bg: '#ffffff', photo: true, dark: 0, texts: [
      T('(' + (i + 1) + ') ' + d, 0.92, { fontFamily: MONO, size: 30, bold: false, color: '#111111', plate: true, plateColor: '#ffffff', plateOpacity: 1, plateRadius: 0, platePad: 18 }) ] })),
  ] },
  { id: 'city', section: 'Журнал', name: 'Городские заметки', fmt: 'post', slides: [
    { bg: '#ffffff', photo: true, dark: 0, texts: [
      T('ГОРОДСКИЕ ЗАМЕТКИ — № 01', 0.05, { fontFamily: HEL, size: 28, bold: false, color: '#c8242b', align: 'left', spacing: 2, plate: true, plateColor: '#ffffff', plateOpacity: 1, plateRadius: 0, platePad: 14 }),
      T('(01/05)', 0.95, { fontFamily: HEL, size: 24, bold: false, color: '#c8242b', align: 'right', plate: true, plateColor: '#ffffff', plateOpacity: 1, plateRadius: 0, platePad: 12 }) ] },
    ...[2, 3, 4].map(i => ({ bg: '#ffffff', photo: true, dark: 0, texts: [
      T('Заметка о месте или моменте', 0.88, { fontFamily: SERIF, size: 46, italic: true, color: '#111111', plate: true, plateColor: '#ffffff', plateOpacity: 1, plateRadius: 0, platePad: 22 }),
      T('(0' + i + '/05)', 0.95, { fontFamily: HEL, size: 24, color: '#c8242b', align: 'right', bold: false }) ] })),
    { bg: '#ffffff', texts: [
      T('Продолжение\nв следующем выпуске', 0.45, { fontFamily: SERIF, size: 80, color: '#111111', lineHeight: 1.1 }),
      T('(05/05)', 0.95, { fontFamily: HEL, size: 24, color: '#c8242b', align: 'right', bold: false }) ] },
  ] },
  { id: 'team', section: 'Журнал', name: 'Знакомьтесь', fmt: 'post', slides: [
    { bg: '#f4efe6', texts: [
      T('Знакомьтесь,\nмоя команда', 0.18, { fontFamily: HEL, size: 104, bold: true, color: '#111111', align: 'left', lineHeight: 1.0 }),
      T('я, Имя', 0.5, { fontFamily: SERIF, size: 90, italic: true, bold: false, color: '#c8242b' }),
      T('ОСНОВАТЕЛЬ И ИДЕЙНЫЙ ВДОХНОВИТЕЛЬ', 0.6, { fontFamily: MONO, size: 24, bold: false, color: '#111111', spacing: 2 }) ] },
    ...[1, 2, 3].map(i => ({ bg: '#f4efe6', photo: true, dark: 55, darkMode: 'bottom', texts: [
      T('Имя Фамилия', 0.82, { fontFamily: HEL, size: 70, bold: true, color: '#ffffff' }),
      T('чем занимается в команде', 0.89, { fontFamily: SERIF, size: 40, italic: true, color: '#ffffff', opacity: 0.9 }) ] })),
  ] },

  // ---------- Текст ----------
  { id: 'note', section: 'Текст', name: 'Записка себе', fmt: 'post', slides: [
    { bg: '#9fb6a5', photo: true, dark: 0, texts: [
      T('ты ровно там,\nгде должна\nбыть', 0.5, { fontFamily: SERIF, size: 76, italic: true, bold: false, color: '#3a2e2a', lineHeight: 1.25, plate: true, plateColor: '#f3eee4', plateOpacity: 0.96, plateRadius: 6, platePad: 70 }),
      T('записка себе · ноябрь', 0.66, { fontFamily: MONO, size: 22, bold: false, color: '#3a2e2a' }) ] },
    ...['всё складывается\nв своё время', 'маленькие шаги —\nтоже шаги', 'береги себя'].map(t => ({ bg: '#9fb6a5', photo: true, dark: 0, texts: [
      T(t, 0.5, { fontFamily: SERIF, size: 72, italic: true, color: '#3a2e2a', lineHeight: 1.25, plate: true, plateColor: '#f3eee4', plateOpacity: 0.96, plateRadius: 6, platePad: 70 }) ] })),
  ] },
  { id: 'bucket', section: 'Текст', name: 'Бакет-лист', fmt: 'post', slides: [
    { bg: '#f1ead8', texts: [
      T('ОСЕНЬ 2026', 0.07, { fontFamily: HEL, size: 26, bold: true, color: '#c0602a', align: 'right', spacing: 3 }),
      T('осенний\nбакет-лист', 0.2, { fontFamily: SERIF, size: 112, italic: true, color: '#2e2a26', align: 'left', lineHeight: 1.0 }),
      T('7 дел до первого снега', 0.86, { fontFamily: SANS, size: 34, bold: true, color: '#2e2a26', plate: true, plateColor: '#f2c94c', plateOpacity: 1, plateRadius: 8, platePad: 16 }) ], photoBox: true },
    { bg: '#f1ead8', texts: [
      T('01  Собрать гербарий\n02  Испечь пирог\n03  Сходить в музей\n04  Прочитать книгу', 0.45, { fontFamily: SERIF, size: 58, color: '#2e2a26', align: 'left', lineHeight: 1.6 }) ] },
    { bg: '#f1ead8', texts: [
      T('05  Устроить пикник\n06  Посмотреть закат\n07  Написать письмо', 0.42, { fontFamily: SERIF, size: 58, color: '#2e2a26', align: 'left', lineHeight: 1.6 }),
      T('а что в твоём списке?', 0.8, { fontFamily: SERIF, size: 44, italic: true, color: '#c0602a' }) ] },
  ] },
  { id: 'emotion', section: 'Текст', name: 'Выбери эмоцию', fmt: 'post', slides: [
    { bg: '#5d9ee0', texts: [
      T('🏔  ———————\n☕  ———————\n🧺  ———————\n🌊  ———————', 0.42, { fontFamily: SANS, size: 70, bold: true, color: '#2a1d14', align: 'left', lineHeight: 1.7 }),
      T('Выбери эмоцию\nна сегодня', 0.86, { fontFamily: SERIF, size: 54, color: '#ffffff', lineHeight: 1.2 }) ] },
    { bg: '#5d9ee0', texts: [
      T('Напиши в комментариях\nсвой вариант 👇', 0.45, { fontFamily: SERIF, size: 66, color: '#ffffff', lineHeight: 1.25 }) ] },
  ] },

  // ---------- Обложки Reels ----------
  { id: 'reel1', section: 'Обложки Reels', name: '3 ошибки', fmt: 'reel', slides: [
    { bg: '#1c1c1e', photo: true, dark: 75, darkMode: 'bottom', texts: [
      T('3 ОШИБКИ,\nКОТОРЫЕ\nСТОЯТ ДЕНЕГ', 0.7, { fontFamily: HEL, size: 112, bold: true, color: '#ffffff', align: 'left', lineHeight: 1.0 }),
      T('смотри до конца', 0.86, { fontFamily: SANS, size: 40, color: '#ffd60a', align: 'left', bold: true }) ] },
  ] },
  { id: 'reel2', section: 'Обложки Reels', name: 'На плашке', fmt: 'reel', slides: [
    { bg: '#1c1c1e', photo: true, dark: 0, texts: [
      T('Как я экономлю\n10 часов в неделю', 0.5, { fontFamily: SANS, size: 76, bold: true, color: '#111111', lineHeight: 1.2, plate: true, plateColor: '#ffffff', plateOpacity: 0.95, plateRadius: 40, platePad: 40 }) ] },
  ] },
  { id: 'reel3', section: 'Обложки Reels', name: 'Закрытый клуб', fmt: 'reel', slides: [
    { bg: '#1c1c1e', photo: true, dark: 40, darkMode: 'all', texts: [
      T('ЗАКРЫТЫЙ КЛУБ\n«НАЗВАНИЕ»', 0.5, { fontFamily: HEL, size: 84, bold: true, color: '#ffffff', spacing: 4, lineHeight: 1.15 }) ] },
  ] },

  // ---------- Базовые ----------
  { id: 'basic', section: 'Базовые', name: 'Простая карусель', fmt: 'post', slides: [
    { bg: '#1c1c1e', photo: true, dark: 70, darkMode: 'bottom', texts: [
      T('Заголовок\nкарусели', 0.70, { size: 124, bold: true, align: 'left', lineHeight: 1.05 }),
      T('листай →', 0.88, { size: 44, bold: false, align: 'left', opacity: 0.85 }) ] },
    { bg: '#1c1c1e', photo: true, dark: 60, texts: [
      T('Заголовок слайда', 0.17, { size: 80, bold: true, align: 'left' }),
      T('1. Первый пункт\n2. Второй пункт\n3. Третий пункт', 0.50, { size: 54, bold: false, align: 'left', lineHeight: 1.5 }) ] },
    { bg: '#1c1c1e', photo: true, dark: 0, texts: [
      T('Главная мысль\nэтого слайда', 0.5, { size: 70, bold: true, plate: true, plateColor: '#000000', plateOpacity: 0.55 }) ] },
    { bg: '#1c1c1e', photo: true, dark: 60, texts: [
      T('87%', 0.40, { size: 260, bold: true }),
      T('пояснение к цифре\nв одну-две строки', 0.62, { size: 52, bold: false }) ] },
    { bg: '#1c1c1e', photo: true, dark: 65, texts: [
      T('Сохрани,\nчтобы не потерять', 0.42, { size: 96, bold: true }),
      T('Подписывайся →', 0.64, { size: 48, bold: true, color: '#111111', plate: true, plateColor: '#ffffff', plateOpacity: 0.95, plateRadius: 60 }) ] },
  ] },
];

// Макеты для одного слайда (во вкладке «Шаблон» редактора)
S.LAYOUTS = [
  { name: 'Обложка', dark: 70, darkMode: 'bottom', texts: S.TEMPLATES.find(t => t.id === 'basic').slides[0].texts },
  { name: 'Список', dark: 60, texts: S.TEMPLATES.find(t => t.id === 'basic').slides[1].texts },
  { name: 'На плашке', dark: 0, texts: S.TEMPLATES.find(t => t.id === 'basic').slides[2].texts },
  { name: 'Цифра', dark: 60, texts: S.TEMPLATES.find(t => t.id === 'basic').slides[3].texts },
  { name: 'Цитата', dark: 60, texts: [T('«Короткая цитата или яркая мысль»', 0.45, { size: 80, italic: true, bold: false }), T('— Имя Автора', 0.66, { size: 42, bold: true, opacity: 0.85 })] },
  { name: 'Финал', dark: 65, texts: S.TEMPLATES.find(t => t.id === 'basic').slides[4].texts },
];

// Заглушка «место для фото»
const phCache = {};
S.photoPlaceholder = (w, h) => {
  const key = w + 'x' + h;
  if (phCache[key]) return phCache[key];
  const c = S.canvas(w, h), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#c9b8a6'); gr.addColorStop(0.5, '#a8b3a2'); gr.addColorStop(1, '#7f8f9c');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = g.createRadialGradient(w * 0.3, h * 0.3, 0, w * 0.3, h * 0.3, w * 0.8);
  r.addColorStop(0, 'rgba(255,240,220,0.55)'); r.addColorStop(1, 'rgba(255,240,220,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  // значок фото
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = Math.max(3, w / 180);
  const s = w * 0.12, cx = w / 2, cy = h / 2;
  g.strokeRect(cx - s, cy - s * 0.7, s * 2, s * 1.4);
  g.beginPath(); g.arc(cx, cy, s * 0.42, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.font = `600 ${Math.round(w / 30)}px -apple-system, sans-serif`; g.textAlign = 'center';
  g.fillText('нажмите «Фото», чтобы заменить', cx, cy + s * 1.2);
  c.__placeholder = true;
  phCache[key] = c;
  return c;
};
})();
