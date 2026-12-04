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

// ===== Тренды 2026 =====
const Sh = (kind, cx, cy, w, h, o) => Object.assign({ kind, cx, cy, w, h }, o || {});
const Im = (cx, cy, w, h) => ({ cx, cy, w, h });
const progress = (i, n, color, track, cy = 0.955) => {
  const W = 900, fw = W * (i + 1) / n;
  return [Sh('line', 540, cy, W, 4, { fill: track }), Sh('line', 90 + fw / 2, cy, fw, 6, { fill: color })];
};
const small = (text, y, color, align, extra) => T(text, y, Object.assign({ fontFamily: HEL, size: 22, bold: false, color, align, spacing: 1 }, extra || {}));
const TREND = [
  { id: 'aboutme', section: 'Тренды 2026', name: 'Обо мне · editorial', fmt: 'post', slides: [
    { bg: '#111111', photo: true, dark: 50, darkMode: 'bottom', shapes: [Sh('rect', 850, 0.9, 230, 64, { fillOn: false, strokeW: 2, stroke: '#ffffff', radius: 0 })], texts: [
      small('ЭКСПЕРТ ПО ВАШЕЙ ТЕМЕ\nИ НАПРАВЛЕНИЮ', 0.07, '#ffffff', 'left', { lineHeight: 1.3 }),
      small('/01', 0.06, '#ffffff', 'right'),
      T('ПОСТ\nОБО МНЕ', 0.55, { fontFamily: HEL, size: 116, bold: false, color: '#ffffff', align: 'left', lineHeight: 0.98 }),
      small('ABOUT ME', 0.78, '#ffffff', 'left'),
      small('@INSTAGRAM          2026', 0.78, '#ffffff', 'right'),
      T('ПОДРОБНЕЕ →', 0.9, { fontFamily: HEL, size: 22, bold: false, color: '#ffffff' }, { x: 0.787, w: 0.2 }) ] },
    { bg: '#ffffff', shapes: [
      Sh('line', 300, 0.47, 380, 2, { fill: '#111111' }), Sh('line', 780, 0.47, 380, 2, { fill: '#111111' }),
      Sh('line', 300, 0.71, 380, 2, { fill: '#111111' }), Sh('line', 780, 0.71, 380, 2, { fill: '#111111' }),
      Sh('ellipse', 700, 0.405, 230, 100, { fillOn: false, strokeW: 3, stroke: '#c8242b' }) ], texts: [
      small('ABOUT ME', 0.05, '#111111', 'left'), small('/02', 0.05, '#111111', 'right'),
      T('ОБО МНЕ В ЦИФРАХ', 0.27, { fontFamily: HEL, size: 64, bold: true, color: '#111111', align: 'left' }),
      T('1000+', 0.405, { fontFamily: HEL, size: 70, bold: false, color: '#111111', align: 'left' }, { x: 0.3, w: 0.4 }),
      T('99%', 0.405, { fontFamily: HEL, size: 70, bold: false, color: '#111111', align: 'left' }, { x: 0.74, w: 0.4 }),
      T('часов практики\nс клиентами', 0.52, { fontFamily: HEL, size: 26, bold: false, color: '#555555', align: 'left' }, { x: 0.3, w: 0.4 }),
      T('клиентов увидели\nустойчивый результат', 0.52, { fontFamily: HEL, size: 26, bold: false, color: '#555555', align: 'left' }, { x: 0.74, w: 0.4 }),
      T('15+', 0.645, { fontFamily: HEL, size: 70, bold: false, color: '#111111', align: 'left' }, { x: 0.3, w: 0.4 }),
      T('50+', 0.645, { fontFamily: HEL, size: 70, bold: false, color: '#111111', align: 'left' }, { x: 0.74, w: 0.4 }),
      T('курсов и\nповышений квалификации', 0.76, { fontFamily: HEL, size: 26, bold: false, color: '#555555', align: 'left' }, { x: 0.3, w: 0.4 }),
      T('успешно решённых\nкейсов', 0.76, { fontFamily: HEL, size: 26, bold: false, color: '#555555', align: 'left' }, { x: 0.74, w: 0.4 }),
      small('@YOUR_INSTAGRAM', 0.95, '#111111', 'left'), small('2026', 0.95, '#111111', 'right') ] },
    { bg: '#ffffff', shapes: [Sh('line', 680, 0.205, 270, 4, { fill: '#c8242b' }), ...[0, 1, 2, 3].map(i => Sh('line', 540, 0.37 + i * 0.165, 900, 2, { fill: '#cccccc' }))], texts: [
      small('ABOUT ME', 0.05, '#111111', 'left'), small('/03', 0.05, '#111111', 'right'),
      T('ЧЕМ Я МОГУ ПОМОЧЬ?', 0.17, { fontFamily: HEL, size: 60, bold: true, color: '#111111', align: 'left' }),
      ...['Первая услуга', 'Вторая услуга', 'Третья услуга', 'Четвёртая услуга'].map((t, i) => T(t, 0.335 + i * 0.165, { fontFamily: HEL, size: 42, bold: false, color: '#111111', align: 'left' })),
      ...[0, 1, 2, 3].map(i => T('Коротко: какой результат получит клиент\nи почему это важно', 0.415 + i * 0.165, { fontFamily: HEL, size: 24, bold: false, color: '#666666', align: 'left', lineHeight: 1.3 })) ] },
    { bg: '#ffffff', images: [Im(810, 0.5, 540, 1350)], texts: [
      small('ABOUT ME', 0.05, '#111111', 'left', {}),
      T('«Вместе легче»', 0.55, { fontFamily: SERIF, size: 44, italic: true, bold: false, color: '#c8242b', align: 'left' }, { x: 0.27, w: 0.46 }),
      T('МОЙ ПОДХОД', 0.62, { fontFamily: HEL, size: 56, bold: true, color: '#111111', align: 'left' }, { x: 0.27, w: 0.46 }),
      T('Я вижу клиента не просто\nкак заказчика, а как\nпартнёра, с которым мы\nвместе идём к цели.', 0.75, { fontFamily: HEL, size: 26, bold: false, color: '#333333', align: 'left', lineHeight: 1.35 }, { x: 0.27, w: 0.46 }) ] },
    { bg: '#ffffff', images: [Im(540, 0.42, 380, 470)], shapes: [Sh('ellipse', 540, 0.82, 640, 110, { fillOn: false, strokeW: 3, stroke: '#c8242b' })], texts: [
      small('ABOUT ME', 0.05, '#111111', 'left'), small('/05', 0.05, '#111111', 'right'),
      T('ГОТОВЫ НАЧАТЬ?', 0.13, { fontFamily: HEL, size: 64, bold: true, color: '#111111' }),
      T('Проведу для вас бесплатную консультацию\nи разберу вашу ситуацию', 0.69, { fontFamily: HEL, size: 28, bold: false, color: '#333333', lineHeight: 1.35 }),
      T('ПИШИТЕ СЛОВО «СТАРТ» В ДИРЕКТ!', 0.82, { fontFamily: HEL, size: 26, bold: true, color: '#111111' }),
      small('@YOUR_INSTAGRAM', 0.95, '#111111', 'left'), small('2026', 0.95, '#111111', 'right') ] },
  ] },

  { id: 'story', section: 'Тренды 2026', name: 'История · кремовый', fmt: 'post', slides: [
    { bg: '#f6efe4', images: [Im(540, 0.47, 560, 640)], shapes: progress(0, 5, '#5c1a1b', '#e2d6c6'), texts: [
      T('мне 26 лет', 0.13, { fontFamily: HEL, size: 92, bold: false, color: '#2a1a1a', spacing: -3 }),
      T('{ и вот столько раз\nя начинала заново }', 0.82, { fontFamily: HEL, size: 30, bold: false, color: '#5c1a1b', lineHeight: 1.3 }) ] },
    { bg: '#f6efe4', shapes: progress(1, 5, '#5c1a1b', '#e2d6c6'), images: [Im(540, 0.5, 520, 400)], texts: [
      T('в 17 лет', 0.13, { fontFamily: HEL, size: 92, color: '#2a1a1a', bold: false, spacing: -3 }),
      T('закончила школу и уехала\nучиться в другой город', 0.27, { fontFamily: HEL, size: 32, bold: false, color: '#5c1a1b', lineHeight: 1.3 }),
      T('тогда у меня не было представления,\nчем я хочу заниматься', 0.77, { fontFamily: HEL, size: 28, bold: false, color: '#5c1a1b', lineHeight: 1.3, plate: true, plateOpacity: 0, plateStroke: 2, plateStrokeColor: '#5c1a1b', plateRadius: 60, platePad: 22 }) ] },
    { bg: '#f6efe4', shapes: progress(2, 5, '#5c1a1b', '#e2d6c6'), texts: [
      T('но в 22 года', 0.4, { fontFamily: HEL, size: 92, color: '#2a1a1a', bold: false, spacing: -3 }),
      T('я всё-таки бросила, казалось бы,\nуспешную карьеру и решила,\nчто хочу работать на себя', 0.53, { fontFamily: HEL, size: 30, bold: false, color: '#5c1a1b', lineHeight: 1.35 }),
      T('и тогда я пошла учиться', 0.66, { fontFamily: HEL, size: 30, bold: false, color: '#5c1a1b', plate: true, plateColor: '#f3e8a8', plateOpacity: 1, plateRadius: 40, platePad: 14 }) ] },
    { bg: '#f6efe4', shapes: [Sh('rect', 540, 0.5, 900, 560, { fill: '#5c1a1b', radius: 0 }), ...progress(3, 5, '#5c1a1b', '#e2d6c6')], texts: [
      T('моего энтузиазма хватило на 2,5 года, и', 0.36, { fontFamily: HEL, size: 26, bold: false, color: '#f6efe4' }),
      T('в 25 лет', 0.45, { fontFamily: HEL, size: 92, bold: false, color: '#f6efe4', spacing: -3 }),
      T('я выгорела и столкнулась с кризисом,\nна выходе из которого пошла учиться', 0.56, { fontFamily: HEL, size: 28, bold: false, color: '#f6efe4', lineHeight: 1.3 }),
      T('это решение далось тяжело', 0.67, { fontFamily: HEL, size: 26, bold: false, color: '#f6efe4', plate: true, plateOpacity: 0, plateStroke: 2, plateStrokeColor: '#f6efe4', plateRadius: 60, platePad: 18 }) ] },
    { bg: '#f6efe4', shapes: progress(4, 5, '#5c1a1b', '#e2d6c6'), texts: [
      T('Далеко не каждым из этих\nрешений я довольна', 0.25, { fontFamily: HEL, size: 56, bold: false, color: '#2a1a1a', align: 'left', spacing: -2, lineHeight: 1.05 }),
      T('Но абсолютно каждое\nиз них привело меня туда,\nгде я нахожусь сейчас', 0.43, { fontFamily: HEL, size: 56, bold: false, color: '#5c1a1b', align: 'left', spacing: -2, lineHeight: 1.05 }),
      T('Каждый свой выбор мы делаем исходя из знаний,\nопыта и ресурсов, которые есть у нас в тот момент', 0.66, { fontFamily: HEL, size: 26, bold: false, color: '#2a1a1a', align: 'left', lineHeight: 1.35, plate: true, plateOpacity: 0, plateStroke: 2, plateStrokeColor: '#5c1a1b', plateRadius: 50, platePad: 26 }) ] },
  ] },

  { id: 'cozy', section: 'Тренды 2026', name: 'Кто я · уютный', fmt: 'post', slides: [
    { bg: '#3b2620', images: [Im(540, 0.55, 920, 900)], shapes: [Sh('rect', 540, 0.925, 240, 64, { fill: '#fbefc9', radius: 32 })], texts: [
      T('КТО Я?', 0.13, { fontFamily: HEL, size: 120, bold: true, color: '#fbefc9', spacing: -2 }),
      T('читать  ⟶', 0.925, { fontFamily: HEL, size: 26, bold: true, color: '#3b2620' }) ] },
    { bg: '#fbf6ec', images: [Im(540, 0.43, 520, 540)], shapes: [Sh('rect', 920, 0.94, 170, 50, { fill: '#3b2620', radius: 25 })], texts: [
      T('Привет! Меня зовут Имя.\nЯ знаю, каково это — начинать с нуля.', 0.12, { fontFamily: HEL, size: 42, bold: true, color: '#3b2620', lineHeight: 1.2 }),
      T('Когда-то я начинала с малого,\nа теперь помогаю другим добиться того же', 0.76, { fontFamily: HEL, size: 30, bold: false, color: '#3b2620', lineHeight: 1.3, plate: true, plateColor: '#f6efb5', plateOpacity: 1, plateRadius: 34, platePad: 28, plateStroke: 2, plateStrokeColor: '#3b2620' }),
      T('Я создала понятную систему, которая избавляет от хаоса', 0.87, { fontFamily: HEL, size: 24, italic: true, bold: false, color: '#3b2620' }),
      T('читать ⟶', 0.94, { fontFamily: HEL, size: 22, bold: true, color: '#fbefc9' }, { x: 0.852, w: 0.16 }) ] },
    { bg: '#fbf6ec', shapes: [Sh('rect', 920, 0.94, 170, 50, { fill: '#3b2620', radius: 25 })], texts: [
      T('Что вы получите,\nработая со мной:', 0.16, { fontFamily: HEL, size: 60, bold: true, color: '#3b2620', lineHeight: 1.1 }),
      ...['Готовый план действий', 'Умение работать без стресса', 'Чёткий алгоритм работы', 'Рост дохода'].map((t, i) => T('✿   ' + t, 0.35 + i * 0.13, { fontFamily: HEL, size: 34, bold: true, color: '#fbf6ec', align: 'left', plate: true, plateColor: '#3b2620', plateOpacity: 1, plateRadius: 24, platePad: 30 }, { w: 0.78 })),
      T('читать ⟶', 0.94, { fontFamily: HEL, size: 22, bold: true, color: '#fbefc9' }, { x: 0.852, w: 0.16 }) ] },
    { bg: '#fbf6ec', shapes: [0, 1, 2].map(i => Sh('ellipse', 170, 0.38 + i * 0.16, 90, 90, { fill: '#3b2620' })), texts: [
      T('В моём блоге вас ждёт\nмасса полезного', 0.14, { fontFamily: HEL, size: 56, bold: true, color: '#3b2620', lineHeight: 1.1 }),
      T('(и не только про работу!)', 0.25, { fontFamily: HEL, size: 28, bold: true, color: '#fbf6ec', plate: true, plateColor: '#3b2620', plateOpacity: 1, plateRadius: 6, platePad: 12 }),
      ...[0, 1, 2].map(i => T('0' + (i + 1), 0.38 + i * 0.16, { fontFamily: HEL, size: 34, bold: true, color: '#fbf6ec' }, { x: 170 / 1080, w: 0.1 })),
      ...['Готовые фишки для работы', 'Лайфхаки по росту дохода', 'И, конечно, поддержка'].map((t, i) => T(t, 0.38 + i * 0.16, { fontFamily: HEL, size: 34, bold: false, color: '#3b2620', align: 'left' }, { x: 0.6, w: 0.66 })) ] },
  ] },

  { id: 'lavender', section: 'Тренды 2026', name: 'Фокус · лавандовый', fmt: 'post', slides: [
    { bg: '#1c1c1e', photo: true, dark: 45, darkMode: 'bottom', shapes: [Sh('rect', 780, 0.88, 300, 70, { fillOn: false, strokeW: 2, stroke: '#ffffff', radius: 35 })], texts: [
      T('Короткая вводная мысль,\nкоторая цепляет', 0.1, { fontFamily: HEL, size: 28, bold: true, color: '#ffffff', align: 'left' }),
      T('СИЛА ВОЛИ БОЛЬШЕ', 0.7, { fontFamily: HEL, size: 64, bold: true, color: '#ffffff', align: 'left' }),
      T('НЕ РАБОТАЕТ', 0.77, { fontFamily: HEL, size: 64, bold: true, color: '#ffffff', align: 'left', plate: true, plateColor: '#6a5ae0', plateOpacity: 1, plateRadius: 16, platePad: 12 }),
      T('А что тогда?   ⟶', 0.88, { fontFamily: HEL, size: 26, bold: false, color: '#ffffff' }, { x: 780 / 1080, w: 0.28 }) ] },
    { bg: '#ecebf4', images: [Im(540, 0.77, 1080, 620)], shapes: [0, 1, 2].map(i => Sh('rect', 540, 0.68 + i * 0.085, 600, 84, { fill: '#6a5ae0', radius: 42 })), texts: [
      T('●●○○○○', 0.05, { fontFamily: SANS, size: 26, color: '#6a5ae0' }),
      T('01', 0.2, { fontFamily: HEL, size: 320, bold: true, color: '#d6d1f7' }, { x: 0.7, w: 0.6 }),
      T('ФОКУС', 0.17, { fontFamily: HEL, size: 96, bold: true, color: '#5b4ce0', align: 'left' }),
      T('Хаос и пять целей одновременно —\nэто не развитие', 0.3, { fontFamily: HEL, size: 30, bold: false, color: '#222222', align: 'left', lineHeight: 1.3 }),
      T('ТЫ НЕ МОЖЕШЬ ОДНОВРЕМЕННО:', 0.58, { fontFamily: HEL, size: 34, bold: true, color: '#ffffff' }),
      ...['похудеть на 10 кг', 'набрать +20k подписчиков', 'и «жить идеально»'].map((t, i) => T(t, 0.68 + i * 0.085, { fontFamily: HEL, size: 30, bold: false, color: '#ffffff' })) ] },
    { bg: '#ecebf4', images: [Im(540, 0.8, 1080, 540)], shapes: [Sh('rect', 360, 0.36, 560, 90, { fill: '#6a5ae0', radius: 18 }), Sh('rect', 270, 0.86, 300, 80, { fill: '#ffffff', radius: 40 }), Sh('ellipse', 540, 0.86, 80, 80, { fill: '#ffffff' }), Sh('rect', 810, 0.86, 300, 80, { fill: '#ffffff', radius: 40 })], texts: [
      T('●●●●○○', 0.05, { fontFamily: SANS, size: 26, color: '#6a5ae0' }),
      T('ВАЖНО:', 0.15, { fontFamily: HEL, size: 96, bold: true, color: '#5b4ce0', align: 'left' }),
      T('В периоды неопределённости сложно\nнайти «большой смысл»', 0.25, { fontFamily: HEL, size: 30, bold: false, color: '#222222', align: 'left', lineHeight: 1.3 }),
      T('ЭТО НОРМАЛЬНО', 0.36, { fontFamily: HEL, size: 34, bold: false, color: '#ffffff' }, { x: 360 / 1080, w: 0.5 }),
      T('Достаточно найти смысл на завтра —\nновая кофейня, приятная встреча', 0.47, { fontFamily: HEL, size: 28, bold: false, color: '#222222', align: 'left', lineHeight: 1.3 }, { x: 0.55, w: 0.8 }),
      T('маленькие смыслы', 0.86, { fontFamily: HEL, size: 26, color: '#111111', bold: false }, { x: 270 / 1080, w: 0.3 }),
      T('=', 0.86, { fontFamily: HEL, size: 34, color: '#111111', bold: true }),
      T('большая стойкость', 0.86, { fontFamily: HEL, size: 26, color: '#111111', bold: false }, { x: 810 / 1080, w: 0.3 }) ] },
  ] },

  { id: 'folder', section: 'Тренды 2026', name: 'Бордовая папка', fmt: 'post', slides: [
    { bg: '#4a0812', shapes: [Sh('rect', 690, 0.165, 150, 90, { fill: '#f4f1ee', radius: 20 }), Sh('rect', 830, 0.165, 150, 90, { fill: '#e8e4e0', radius: 20 }), Sh('rect', 540, 0.6, 920, 1060, { fill: '#7a0c1e', radius: 24 })], texts: [
      T('Имя — Ваша ниша\nt.me/your_channel', 0.06, { fontFamily: HEL, size: 28, bold: true, color: '#ffffff', align: 'left', lineHeight: 1.2 }),
      T('ВОТ ПОЧЕМУ\nБЛОГ БЕЗ ЛИЦА\nРАБОТАЕТ', 0.38, { fontFamily: HEL, size: 94, bold: false, color: '#ffffff', align: 'left', lineHeight: 1.05 }, { w: 0.76 }),
      T('5 причин, почему этот формат\nвыбирают те, кто хочет\nрезультат, а не славу', 0.6, { fontFamily: HEL, size: 40, bold: false, color: '#ffffff', align: 'left', lineHeight: 1.25 }, { w: 0.76 }),
      T('→  Листай', 0.75, { fontFamily: HEL, size: 32, bold: false, color: '#ffffff', plate: true, plateOpacity: 0, plateStroke: 2, plateStrokeColor: '#ffffff', plateRadius: 40, platePad: 18 }, { x: 0.26, w: 0.4 }) ] },
    { bg: '#4a0812', shapes: [Sh('rect', 330, 0.165, 330, 90, { fill: '#7a0c1e', radius: 20 }), Sh('rect', 690, 0.165, 150, 90, { fill: '#f4f1ee', radius: 20 }), Sh('rect', 840, 0.165, 150, 90, { fill: '#e8e4e0', radius: 20 }), Sh('rect', 540, 0.6, 920, 1060, { fill: '#7a0c1e', radius: 24 })], texts: [
      T('Имя — Ваша ниша\nt.me/your_channel', 0.06, { fontFamily: HEL, size: 28, bold: true, color: '#ffffff', align: 'left', lineHeight: 1.2 }),
      T('1.', 0.26, { fontFamily: HEL, size: 44, bold: false, color: '#ffffff', align: 'left' }, { w: 0.76 }),
      T('Приватность и комфорт', 0.33, { fontFamily: HEL, size: 58, bold: true, color: '#ffffff', align: 'left' }, { w: 0.76 }),
      T('Ты остаёшься за кадром, но создаёшь\nконтент, который приносит охваты', 0.42, { fontFamily: HEL, size: 32, bold: false, color: '#ffffff', align: 'left', lineHeight: 1.3 }, { w: 0.76 }),
      T('2.', 0.54, { fontFamily: HEL, size: 44, bold: false, color: '#ffffff', align: 'left' }, { w: 0.76 }),
      T('Фокус на визуале и смыслах', 0.61, { fontFamily: HEL, size: 58, bold: true, color: '#ffffff', align: 'left' }, { w: 0.76 }),
      T('Внимание уходит на эстетику\nи подачу, а не на внешность', 0.7, { fontFamily: HEL, size: 32, bold: false, color: '#ffffff', align: 'left', lineHeight: 1.3 }, { w: 0.76 }),
      T('☆  Сохрани', 0.88, { fontFamily: HEL, size: 32, bold: false, color: '#ffffff', plate: true, plateOpacity: 0, plateStroke: 2, plateStrokeColor: '#ffffff', plateRadius: 40, platePad: 18 }, { x: 0.76, w: 0.3 }) ] },
  ] },

  { id: 'prompt', section: 'Тренды 2026', name: 'Промпт · оранжевый', fmt: 'post', slides: [
    { bg: '#fdeee4', shapes: [Sh('rect', 160, 0.235, 140, 130, { fill: '#ff6a13', radius: 26 }), Sh('rect', 540, 0.62, 880, 300, { fillOn: false, strokeW: 2, stroke: '#ff6a13', radius: 24 }), Sh('rect', 570, 0.85, 820, 120, { fillOn: false, strokeW: 2, stroke: '#ff6a13', radius: 24 }), Sh('ellipse', 140, 0.83, 90, 90, { fill: '#ff6a13' })], texts: [
      T('1.', 0.235, { fontFamily: HEL, size: 84, bold: true, color: '#ffffff' }, { x: 160 / 1080, w: 0.15 }),
      T('СОСТАВЬ', 0.235, { fontFamily: HEL, size: 110, bold: true, color: '#111111', align: 'left', spacing: -4 }, { x: 0.62, w: 0.66 }),
      T('КОНТЕНТ-ПЛАН,', 0.34, { fontFamily: HEL, size: 96, bold: true, color: '#ff6a13', align: 'left', spacing: -4 }, { w: 0.9 }),
      T('КОТОРЫЙ РАСТИТ БЛОГ', 0.425, { fontFamily: HEL, size: 64, bold: true, color: '#111111', align: 'left', spacing: -2 }, { w: 0.9 }),
      T('ПРОМПТ:', 0.505, { fontFamily: HEL, size: 30, bold: true, color: '#ffffff', plate: true, plateColor: '#ff6a13', plateOpacity: 1, plateRadius: 10, platePad: 12 }, { x: 0.24, w: 0.3 }),
      T('«Ты профессиональный контент-стратег.\nПроанализируй мою нишу [ниша] и цель\n[подписчики/продажи]. Составь контент-план\nна 30 дней с объяснением каждого поста.»', 0.63, { fontFamily: HEL, size: 30, bold: false, color: '#222222', align: 'left', lineHeight: 1.35 }, { w: 0.76 }),
      T('✓', 0.83, { fontFamily: HEL, size: 44, bold: true, color: '#ffffff' }, { x: 140 / 1080, w: 0.1 }),
      T('ЧТО ДАЁТ:', 0.805, { fontFamily: HEL, size: 28, bold: true, color: '#ffffff', plate: true, plateColor: '#ff6a13', plateOpacity: 1, plateRadius: 10, platePad: 12 }, { x: 0.32, w: 0.3 }),
      T('Готовый план на месяц за 3 минуты.', 0.86, { fontFamily: HEL, size: 30, bold: false, color: '#222222', align: 'left' }, { x: 0.55, w: 0.7 }),
      T('@ВАШ_НИК', 0.955, { fontFamily: HEL, size: 26, bold: false, color: '#ff6a13', align: 'left' }),
      T('⟶', 0.95, { fontFamily: HEL, size: 70, bold: false, color: '#ff6a13', align: 'right' }) ] },
  ] },

  { id: 'gold', section: 'Тренды 2026', name: 'Шаги · тёмное золото', fmt: 'post', slides: [
    { bg: '#1d1613', photo: true, dark: 55, darkMode: 'bottom', texts: [
      T('НЕ ЖДИ 2027 🎄', 0.58, { fontFamily: HEL, size: 76, bold: false, color: '#ffffff', align: 'left' }),
      T('1. Первый шаг\n2. Второй шаг\n3. Третий шаг\n4. Четвёртый шаг\n5. Пятый шаг', 0.74, { fontFamily: HEL, size: 42, bold: false, color: '#ffffff', align: 'left', lineHeight: 1.3 }),
      T('План для старта →', 0.92, { fontFamily: HEL, size: 36, bold: false, color: '#ffffff', align: 'left' }) ] },
    { bg: '#1d1613', images: [Im(540, 0.8, 940, 520)], shapes: [Sh('rect', 540, 0.38, 940, 240, { fill: '#2a221e', stroke: '#3d332d', strokeW: 2, radius: 28 })], texts: [
      T('@ВАШ.НИК', 0.05, { fontFamily: HEL, size: 22, bold: false, color: '#8a7f78', align: 'left', spacing: 5 }),
      T('02 / 06', 0.05, { fontFamily: HEL, size: 22, bold: false, color: '#8a7f78', align: 'right', spacing: 3 }),
      T('Шаг 1.', 0.15, { fontFamily: SERIF, size: 84, italic: true, bold: true, color: '#c8a27a', align: 'left' }),
      T('Найди идею', 0.15, { fontFamily: SERIF, size: 84, italic: true, bold: true, color: '#f4eee8', align: 'left' }, { x: 0.68, w: 0.6 }),
      T('Открой ChatGPT или Claude и напиши:', 0.24, { fontFamily: SANS, size: 34, bold: false, color: '#d8d0ca', align: 'left' }),
      T('«Помоги мне выбрать тему на основе моих\nзнаний и опыта. Задай вопросы и предложи\n5 полезных идей»', 0.38, { fontFamily: SANS, size: 30, bold: false, color: '#e8e2dc', align: 'left', lineHeight: 1.4 }, { w: 0.76 }),
      T('Выбери ту, которая тебе ближе.', 0.53, { fontFamily: SANS, size: 34, bold: false, color: '#c8a27a', align: 'left' }) ] },
  ] },

  { id: 'critic', section: 'Тренды 2026', name: 'Психология · графит', fmt: 'post', slides: [
    { bg: '#3a3a3a', images: [Im(540, 0.6, 620, 560)], texts: [
      T('ВНУТРЕННИЙ', 0.14, { fontFamily: HEL, size: 104, bold: true, color: '#ffffff', spacing: -3 }),
      T('КРИТИК', 0.24, { fontFamily: HEL, size: 104, bold: true, color: '#e53935', spacing: -3 }),
      T('@ваш_ник', 0.95, { fontFamily: HEL, size: 24, bold: false, color: '#8a8a8a' }) ] },
    { bg: '#3a3a3a', texts: [
      T('КТО ТАКОЙ\nВНУТРЕННИЙ КРИТИК?', 0.14, { fontFamily: HEL, size: 64, bold: true, color: '#ffffff', align: 'left', lineHeight: 1.05, spacing: -2 }),
      T('Внутренний критик — это часть нашего сознания, которая\nоценивает и сомневается. Его голос звучит как:', 0.3, { fontFamily: HEL, size: 28, bold: false, color: '#dddddd', align: 'left', lineHeight: 1.35 }),
      T('«У тебя не получится»', 0.5, { fontFamily: HEL, size: 30, bold: false, color: '#ffffff' }, { x: 0.3, w: 0.5 }),
      T('«Ты недостаточно хороша»', 0.6, { fontFamily: HEL, size: 30, bold: false, color: '#ffffff' }, { x: 0.68, w: 0.55 }),
      T('«Опять неправильно»', 0.72, { fontFamily: HEL, size: 30, bold: false, color: '#ffffff' }, { x: 0.45, w: 0.5 }),
      T('@ваш_ник', 0.95, { fontFamily: HEL, size: 24, bold: false, color: '#8a8a8a' }) ] },
    { bg: '#d9d7d3', images: [Im(540, 0.66, 600, 520)], texts: [
      T('ОТКУДА ОН БЕРЁТСЯ?', 0.12, { fontFamily: HEL, size: 64, bold: true, color: '#1f1f1f', align: 'left', spacing: -2 }),
      T('Чаще всего критик формируется в детстве — это\nотражение требований и ожиданий взрослых', 0.24, { fontFamily: HEL, size: 28, bold: false, color: '#333333', align: 'left', lineHeight: 1.35 }),
      T('@ваш_ник', 0.95, { fontFamily: HEL, size: 24, bold: false, color: '#8a8a8a' }) ] },
    { bg: '#3a3a3a', texts: [
      T('ПОМНИ:', 0.12, { fontFamily: HEL, size: 70, bold: true, color: '#ffffff', align: 'left' }),
      T('Внутренний критик — не враг, а запутавшийся союзник.\nС ним можно договориться — мягко и заботливо.', 0.22, { fontFamily: HEL, size: 28, bold: false, color: '#dddddd', align: 'left', lineHeight: 1.35 }),
      T('✊', 0.62, { fontFamily: SANS, size: 340, bold: false, color: '#ffffff' }),
      T('@ваш_ник', 0.95, { fontFamily: HEL, size: 24, bold: false, color: '#8a8a8a' }) ] },
  ] },

  { id: 'script', section: 'Тренды 2026', name: 'Кто такая · красный скрипт', fmt: 'post', slides: [
    { bg: '#111111', photo: true, dark: 35, darkMode: 'bottom', shapes: [Sh('rect', 640, 0.36, 420, 270, { fillOn: false, strokeW: 1, stroke: '#ffffff' })], texts: [
      T('[ ваше_имя ]', 0.05, { fontFamily: HEL, size: 24, bold: false, color: '#ffffff', align: 'right' }),
      T('01/06', 0.31, { fontFamily: HEL, size: 20, bold: false, color: '#ffffff', align: 'right' }, { x: 0.78, w: 0.2 }),
      T('[ Я мечтала стать дизайнером.\nБолее того — решила, что больше\nникогда в него не вернусь. ]', 0.56, { fontFamily: HEL, size: 24, bold: false, color: '#ffffff', align: 'right', lineHeight: 1.35 }),
      T('Кто\nтакая?', 0.82, { fontFamily: SERIF, size: 150, italic: true, bold: false, color: '#c4161c', align: 'left', lineHeight: 0.85 }) ] },
    { bg: '#ffffff', images: [Im(380, 0.52, 360, 300), Im(720, 0.52, 300, 440)], shapes: [Sh('rect', 560, 0.58, 780, 620, { fillOn: false, strokeW: 2, stroke: '#c4161c' })], texts: [
      T('[ ваше_имя ]', 0.05, { fontFamily: HEL, size: 22, bold: false, color: '#c4161c', align: 'left' }),
      T('02/06', 0.05, { fontFamily: HEL, size: 22, bold: false, color: '#888888', align: 'right' }),
      T('Меня зовут Имя. Я дизайнер и AI-креатор.', 0.13, { fontFamily: HEL, size: 30, bold: true, color: '#111111', align: 'left' }),
      T('Мой путь начался совсем с другого.\nНо жизнь приготовила', 0.21, { fontFamily: HEL, size: 26, bold: false, color: '#333333', align: 'left', lineHeight: 1.35 }),
      T('другой\nсценарий', 0.83, { fontFamily: SERIF, size: 120, italic: true, bold: false, color: '#c4161c', lineHeight: 0.9 }, { x: 0.6, w: 0.7 }) ] },
    { bg: '#ffffff', shapes: [Sh('rect', 540, 0.66, 600, 400, { fillOn: false, strokeW: 2, stroke: '#c4161c' })], texts: [
      T('[ ваше_имя ]', 0.05, { fontFamily: HEL, size: 22, bold: false, color: '#c4161c', align: 'left' }),
      T('06/06', 0.05, { fontFamily: HEL, size: 22, bold: false, color: '#888888', align: 'right' }),
      T('Почему мне можно доверять?', 0.15, { fontFamily: HEL, size: 30, bold: false, color: '#c4161c' }),
      T('Профильное образование дало мне понимание\nкомпозиции, цвета и визуального баланса.', 0.26, { fontFamily: HEL, size: 26, bold: false, color: '#333333', align: 'left', lineHeight: 1.35 }),
      T('Сегодня я точно знаю:', 0.58, { fontFamily: HEL, size: 26, bold: false, color: '#111111' }),
      T('это  моё', 0.66, { fontFamily: SERIF, size: 110, italic: true, bold: false, color: '#c4161c' }),
      T('Напишите мне — создадим ваш визуал вместе', 0.76, { fontFamily: HEL, size: 24, bold: false, color: '#333333' }) ] },
  ] },

  { id: 'notebook', section: 'Тренды 2026', name: 'Тетрадь · промпты', fmt: 'post', slides: [
    { bg: '#f7f7f9', shapes: Array.from({ length: 26 }, (_, i) => Sh('line', 540, 0.06 + i * 0.037, 1080, 2, { fill: '#c9d8ef' })), texts: [
      T('3/5', 0.09, { fontFamily: HEL, size: 120, bold: true, color: '#111111', align: 'right' }),
      T('t.me/ваш_канал  •  промпты для бизнеса', 0.21, { fontFamily: HEL, size: 26, bold: false, color: '#333333', align: 'left' }),
      T('продумай\nличный бренд', 0.32, { fontFamily: HEL, size: 100, bold: true, color: '#4f86f7', align: 'left', lineHeight: 0.95, spacing: -3, fillType: 'gradient', color2: '#7aa6ff', gradDir: 'v' }),
      T('Ты — бренд-стратег, который помогает экспертам\nсоздавать сильные личные бренды. Продумай\nстратегию моего бренда с нуля [ваша ниша].\nПомоги определить: кто я, какая у меня миссия,\nчем я выделяюсь и кто моя аудитория.', 0.6, { fontFamily: HEL, size: 33, bold: false, color: '#111111', align: 'left', lineHeight: 1.35 }, { w: 0.86 }),
      T('жми «перейти», чтобы скопировать эти промпты', 0.95, { fontFamily: HEL, size: 30, bold: true, italic: true, color: '#4f86f7' }) ] },
  ] },
];

S.TEMPLATES = [...TREND,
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
  // небольшой значок фото
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = Math.max(2, Math.min(w, h) / 160);
  const sz = Math.min(w, h) * 0.09, cx = w / 2, cy = h / 2;
  g.strokeRect(cx - sz, cy - sz * 0.7, sz * 2, sz * 1.4);
  g.beginPath(); g.arc(cx, cy, sz * 0.42, 0, Math.PI * 2); g.stroke();
  c.__placeholder = true;
  phCache[key] = c;
  return c;
};
})();
