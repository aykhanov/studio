// Шаблоны v1.4: «Кейсы · агентство» и «Налоги · бордо»
'use strict';
(() => {
const S = window.S;
const SANS = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif';
const HELF = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const MONTF = '"Montserrat", -apple-system, sans-serif';
const UNBF = '"Unbounded", -apple-system, sans-serif';
const PFF = '"Playfair Display", Georgia, serif';
const f = fam => (o, extra) => Object.assign({ fontFamily: fam, bold: false }, o, extra || {});
const H = f(HELF), MONT = f(MONTF), UNB = f(UNBF), PF = f(PFF), SY = f(SANS);
const T = (text, y, st, extra) => Object.assign({ text, y, st }, extra || {});
const L = (text, y, st, left, width, extra) => T(text, y, Object.assign({ align: 'left' }, st), Object.assign({ x: (left + width / 2) / 1080, w: width / 1080 }, extra || {}));
const R = (text, y, st, left, width, extra) => L(text, y, Object.assign({}, st, { align: 'right' }), left, width, extra);
const C = (text, y, st, cx, width, extra) => T(text, y, st, Object.assign({ x: cx / 1080, w: width / 1080 }, extra || {}));
const Sh = (kind, cx, cy, w, h, o) => Object.assign({ kind, cx, cy, w, h }, o || {});
const Im = (cx, cy, w, h, rot) => ({ cx, cy, w, h, rot: rot || 0 });
const fillPlate = (color, r = 6, pad = 12) => ({ plate: true, plateColor: color, plateOpacity: 1, plateRadius: r, platePad: pad });
const outlinePlate = (color, r = 30, pad = 16, w = 2) => ({ plate: true, plateOpacity: 0, plateStroke: w, plateStrokeColor: color, plateRadius: r, platePad: pad });

const OUT = [];

// ---------- Кейсы · лайм ----------
{
  const SEC = 'Кейсы · агентство';
  const PAPER = '#f1f1ef', K = '#232323', LIME = '#e3f4b4';
  const corners = c => [L('ВАШ БРЕНД', 0.055, MONT({ size: 20, color: c, spacing: 3 }), 80, 400), R('АГЕНТСТВО', 0.055, MONT({ size: 20, color: c, spacing: 3 }), 600, 400)];
  const tag = (t, y) => ({ s: [Sh('rect', 0, y, 0, 0, { fillOn: false })].slice(0, 0), t: L(t, y, MONT({ size: 26, bold: true, color: K }, Object.assign(fillPlate('#ffffff', 2, 22), { plateStroke: 1, plateStrokeColor: '#dedede' })), 70, 600) });
  const steps = (items, y0, gap) => items.map((t, i) => [
    L((i + 1) + '//', y0 + i * gap, MONT({ size: 40, bold: true, color: K }), 70, 120),
    L(t, y0 + i * gap, H({ size: 30, color: '#333', lineHeight: 1.15 }), 200, 520)]).flat();
  const goal = (t, y) => [Sh('rect', 540, y, 940, 86, { fill: LIME, radius: 0 }), L(t, y, MONT({ size: 28, bold: true, color: K, lineHeight: 1.2 }), 100, 880)];
  const frame = (cx, cy, rot) => Sh('rect', cx, cy, 300, 300, { fill: '#f7f2e8', rot, under: true });
  OUT.push({ id: 'caselime', section: SEC, name: 'Кейсы · лайм', fmt: 'post', slides: [
    { bg: '#b8321c', photo: true, dark: 15, shapes: [frame(600, 0.47, 4), frame(430, 0.64, -4), frame(740, 0.65, 3), frame(330, 0.83, -3), frame(600, 0.84, 5), frame(860, 0.82, -4)],
      images: [Im(600, 0.465, 268, 262, 4), Im(430, 0.635, 268, 262, -4), Im(740, 0.645, 268, 262, 3), Im(330, 0.825, 268, 262, -3), Im(600, 0.835, 268, 262, 5), Im(860, 0.815, 268, 262, -4)], texts: [...corners('#f3d2c8'),
      L('(4)', 0.18, PF({ size: 120, italic: true, color: '#ffffff' }), 70, 200),
      L('НОВОГОДНИЕ', 0.18, MONT({ size: 64, bold: true, color: K }, fillPlate(LIME, 0, 10)), 275, 760),
      L('ИДЕИ МАРКЕТИНГА', 0.25, MONT({ size: 64, bold: true, color: '#ffffff' }), 90, 940),
      C('✳', 0.33, SY({ size: 80, color: '#ffffff' }), 560, 120),
      C('✳', 0.48, SY({ size: 50, color: '#ffffff' }), 380, 100),
      C('✳', 0.66, SY({ size: 56, color: '#ffffff' }), 920, 100),
      R('⟶', 0.955, SY({ size: 50, color: '#ffffff' }), 800, 200) ] },
    { bg: PAPER, images: [Im(870, 0.31, 260, 220), Im(860, 0.68, 380, 400)], texts: [
      L('ДАЙТЕ АУДИТОРИИ\nПОВОД ВОЗВРАЩАТЬСЯ\nК ВАМ', 0.11, MONT({ size: 50, bold: true, color: K, lineHeight: 1.05 }), 70, 900),
      L('КАЖДЫЙ ДЕНЬ', 0.149, MONT({ size: 50, bold: true, color: K }, fillPlate(LIME, 0, 8)), 255, 560),
      tag('Кейс бренда, 2026', 0.255).t,
      L('В новогоднем календаре спрятаны\n24 сюрприза: наборы, фигурки\nи праздничные детали. Каждый день\nоткрывается новое окошко.', 0.38, H({ size: 28, color: '#333', lineHeight: 1.25 }), 70, 640),
      L('Как использовать:', 0.53, MONT({ size: 30, bold: true, color: K }), 70, 500),
      ...steps(['Создайте свои «12 дней\nдо Нового года»', 'Каждый день открывайте\nновый сюрприз', 'Чередуйте подарки, пользу\nи специальные предложения', 'Добавьте задания\nи интерактив'], 0.6, 0.075),
      ...goal('Цель: повторные визиты в канал или магазин', 0.915) ] },
    { bg: PAPER, images: [Im(540, 0.795, 1080, 555)], shapes: [Sh('rect', 540, 0.475, 940, 86, { fill: LIME })], texts: [
      L('СОБЫТИЕ,', 0.07, MONT({ size: 58, bold: true, color: K }, fillPlate(LIME, 0, 8)), 70, 400),
      L('КОТОРОЕ ЖДУТ', 0.07, MONT({ size: 58, bold: true, color: K }), 420, 600),
      tag('Кейс бренда, 2025', 0.13).t,
      L('В особый день покупатели праздничных напитков\nполучали бесплатный стакан ограниченной серии.\nБренд превратил подарок в ежегодную традицию.', 0.205, H({ size: 28, color: '#333', lineHeight: 1.25 }), 70, 940),
      L('Как использовать:', 0.275, MONT({ size: 30, bold: true, color: K }), 70, 500),
      ...[0, 1, 2].map(i => [L((i + 1) + '//', 0.325 + i * 0.045, MONT({ size: 36, bold: true, color: K }), 70, 120), L(['Выберите один день для спецпредложения', 'Подготовьте лимитированные подарки', 'Дарите их при покупке продукта'][i], 0.325 + i * 0.045, H({ size: 28, color: '#333' }), 200, 820)]).flat(),
      L('Цель: продажи в выбранный день и узнаваемость', 0.475, MONT({ size: 28, bold: true, color: K }), 100, 880) ] },
    { bg: '#e5532f', images: [Im(540, 0.68, 600, 560)], shapes: [Sh('rect', 540, 0.69, 870, 240, { fill: '#f4f3f1' })], texts: [
      T('Даже простая праздничная механика может\nстать частью продуманной кампании.', 0.2, H({ size: 34, color: '#ffffff', lineHeight: 1.3 })),
      T('Мы разрабатываем маркетинговые стратегии\nи создаём кампании под задачи бизнеса.', 0.3, H({ size: 34, color: '#ffffff', lineHeight: 1.3 })),
      T('Хотите выделиться среди\nконкурентов? Оставьте заявку\nна сайте или в директе.', 0.69, MONT({ size: 40, bold: true, color: K, lineHeight: 1.25 })) ] },
  ] });

  // ---------- Диагностика · синий ----------
  const NAVY = '#1c2a44', BLUE = '#6f93d6';
  const glow = () => [Sh('ellipse', 180, 0.3, 1100, 1300, { fill: '#3f67ab', opacity: 0.55, under: true }), Sh('ellipse', 120, 0.25, 600, 700, { fill: '#5d86cc', opacity: 0.5, under: true })];
  const glass = (t, y, left, w) => L('/  ' + t, y, H({ size: 40, color: '#ffffff', lineHeight: 1.1 }, { plate: true, plateColor: '#ffffff', plateOpacity: 0.2, plateBlur: 22, plateRadius: 44, platePad: 40, plateStroke: 1, plateStrokeColor: '#ffffff' }), left, w);
  OUT.push({ id: 'diagblue', section: SEC, name: 'Диагностика · синий', fmt: 'post', slides: [
    { bg: '#eef0f4', photo: true, shapes: [Sh('rect', 540, 0.965, 1080, 94, { fill: '#9b9b9b', opacity: 0.55 })], texts: [...corners('#555555'),
      T('МАРКЕТИНГОВАЯ\nДИАГНОСТИКА', 0.21, MONT({ size: 86, bold: true, color: '#111111', lineHeight: 1, spacing: -1 })),
      T('для бизнеса', 0.33, PF({ size: 116, italic: true, color: '#111111' })),
      L('ВАШ БРЕНД  //  ДЕКАБРЬ 2026', 0.965, MONT({ size: 22, color: '#ffffff' }), 80, 700),
      R('⟶', 0.963, SY({ size: 46, color: '#ffffff' }), 800, 200) ] },
    { bg: '#777', photo: true, dark: 15, texts: [
      glass('невыполнение плана\nпродаж', 0.17, 75, 560), glass('рекламный бюджет\nрастёт, а прибыль нет', 0.33, 460, 560),
      glass('непонятно, какие\nинструменты работают', 0.49, 75, 560), glass('клиенты покупают\nодин раз и больше\nне возвращаются', 0.67, 410, 600),
      glass('маркетолог не может\nспрогнозировать результат', 0.86, 75, 650) ] },
    { bg: '#e9e9ea', images: [Im(800, 0.28, 400, 220), Im(860, 0.4, 360, 280), Im(760, 0.52, 380, 260), Im(860, 0.64, 360, 260), Im(760, 0.77, 400, 280), Im(860, 0.89, 380, 220)], texts: [
      T('ПРОВЕРЬТЕ МАРКЕТИНГ', 0.1, MONT({ size: 64, bold: true, color: '#111111', spacing: -1 })),
      T('ПО 6 НАПРАВЛЕНИЯМ', 0.16, MONT({ size: 64, bold: true, color: BLUE, spacing: -1 })),
      ...['экономика', 'аудитория\nи предложение', 'продвижение', 'продажи', 'аналитика', 'удержание'].map((t, i) => [
        L('[0' + (i + 1) + ']', 0.27 + i * 0.112, H({ size: 36, color: '#9a9a9a' }), 75, 200),
        L(t, 0.315 + i * 0.112, H({ size: 40, color: '#111111', lineHeight: 1.05 }), 75, 330)]).flat() ] },
    { bg: NAVY, shapes: glow(), images: [Im(870, 0.84, 440, 330, -8)], texts: [
      L('ВЫ ПОЛУЧИТЕ\nПЕРСОНАЛЬНЫЙ РАЗБОР', 0.16, MONT({ size: 64, bold: true, color: '#ffffff', lineHeight: 1.05, spacing: -1 }), 75, 940),
      ...['Какие процессы\nвыстроены хорошо', 'Где теряется\nэффективность', 'Какие 3 проблемы\nнужно решить', 'Почему эти направления\nтребуют внимания', 'Какие показатели\nначать отслеживать'].map((t, i) => [
        L('[0' + (i + 1) + ']', 0.3 + i * 0.105, H({ size: 32, color: '#d9f0a0' }), 75, 120),
        L(t, 0.31 + i * 0.105, H({ size: 34, color: '#ffffff', lineHeight: 1.1 }), 190, 520)]).flat() ] },
    { bg: NAVY, shapes: glow(), texts: [
      T('ПРОЙДИТЕ БЕСПЛАТНУЮ\nДИАГНОСТИКУ', 0.45, MONT({ size: 48, bold: true, color: '#ffffff', lineHeight: 1.15 })),
      T('НАПИШИТЕ «ДИАГНОСТИКА»\nВ КОММЕНТАРИЯХ — ОТПРАВИМ\nССЫЛКУ НА ИНСТРУМЕНТ!', 0.6, MONT({ size: 44, bold: true, color: '#ffffff', lineHeight: 1.15 })) ] },
  ] });
}

// ---------- Налоги · бордо (фирменный стиль) ----------
{
  const SEC = 'Налоги · бордо';
  const BG = '#5a0e1c', CR = '#f3efe6', OR = '#f0a03c';
  const head = (h) => [T('налоговое сопровождение ВЭД', h ? 0.055 : 0.052, H({ size: 28, color: CR }))];
  const line = () => [Sh('line', 540, 0.095, 1080, 3, { fill: CR })];
  const foot = (y = 0.948) => T('nailya.nalogi', y, H({ size: 28, color: CR }));
  const card = (cx, title, rows) => {
    const sh = [Sh('rect', cx, 0.715, 300, 245, { fill: '#6a1a28', strokeW: 1, stroke: '#a8707a', radius: 18 }), Sh('line', cx, 0.665, 300, 1, { fill: '#a8707a' })];
    const tx = [C(title, 0.637, H({ size: 26, bold: true, color: CR, lineHeight: 1.05 }), cx, 290)];
    if (rows.length === 2) {
      sh.push(Sh('line', cx, 0.745, 260, 1, { fill: '#a8707a' }));
      rows.forEach(([a, b], i) => { const y = 0.705 + i * 0.08; tx.push(L(a, y, H({ size: 18, color: '#e6d9d9' }), cx - 135, 170), R(b, y, H({ size: 34, bold: true, color: CR }), cx - 10, 140)); });
    } else tx.push(C(rows[0], 0.745, H({ size: 46, bold: true, color: CR }), cx, 290));
    return { sh, tx };
  };
  const c1 = card(197, 'Ноутбуки', [['Сведения есть', '500 ₽'], ['Сведений нет', '992 ₽']]);
  const c2 = card(540, 'Смартфоны', [['Сведения есть', '250 ₽'], ['Сведений нет', '496 ₽']]);
  const c3 = card(883, 'Отдельные\nтелефоны', ['25–198 ₽']);
  OUT.push({ id: 'taxbordo', section: SEC, name: 'Налоги · бордо', fmt: 'post', slides: [
    { bg: BG, shapes: line(), texts: [...head(),
      T('клиент:', 0.33, UNB({ size: 120, color: CR, spacing: -2 })),
      T('У нас курс поменялся. Почему опять\nкурсовые разницы?', 0.43, UNB({ size: 38, color: CR, lineHeight: 1.2 }), { w: 0.96 }),
      T('Бухгалтер думает:', 0.63, H({ size: 46, italic: true, color: CR })),
      T('/Потому что валюте никто не объяснил, что нам уже хватит/', 0.73, H({ size: 34, italic: true, color: CR })),
      foot() ] },
    { bg: BG, texts: [...head(),
      T('Кто будет платить?', 0.22, UNB({ size: 56, color: '#ffffff' })),
      L('Российские производители и импортёры —\nюрлица и ИП, которые производят или ввозят\nв Россию электронику из утверждённого перечня\n\nНа первом этапе сбор касается ноутбуков,\nсмартфонов и отдельных видов телефонов', 0.5, H({ size: 40, italic: true, color: CR, lineHeight: 1.5 }), 80, 940),
      foot() ] },
    { bg: BG, shapes: [...c1.sh, ...c2.sh, ...c3.sh], texts: [...head(),
      T('Кто будет платить?', 0.22, UNB({ size: 56, color: '#ffffff' })),
      L('Сбор рассчитывается за каждую единицу\nтовара. Сумма зависит от вида техники\nи от того, есть ли в «Честном знаке»\nсведения о модели', 0.4, H({ size: 40, italic: true, color: CR, lineHeight: 1.5 }), 60, 960),
      ...c1.tx, ...c2.tx, ...c3.tx, foot() ] },
    { bg: '#333', photo: true, dark: 50, darkMode: 'bottom', texts: [...head(),
      T('Если бы специалист по ВЭД\nговорил то, что думает', 0.75, UNB({ size: 50, color: '#ffffff', lineHeight: 1.2 })),
      T('часть 2', 0.835, H({ size: 44, italic: true, color: CR })),
      foot(0.95) ] },
  ] });
  OUT.push({ id: 'taxreel', section: SEC, name: 'Налоги · обложка рилс', fmt: 'reel', slides: [
    { bg: '#333', photo: true, dark: 55, texts: [T('налоговое сопровождение ВЭД', 0.04, H({ size: 26, color: CR })),
      L('ЧИТАЕМ ТАМОЖЕННУЮ\nДЕКЛАРАЦИЮ ЗА 1 МИНУТУ', 0.17, UNB({ size: 50, color: OR, lineHeight: 1.1 }), 60, 960),
      L('РАЗБОР ПО СРЕДАМ', 0.25, UNB({ size: 50, color: CR }), 70, 900),
      T('nailya.nalogi', 0.93, H({ size: 26, color: CR })) ] },
  ] });
}

S.TEMPLATES = [...OUT, ...S.TEMPLATES];
})();
