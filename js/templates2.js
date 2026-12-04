// Шаблоны v1.3: «Эксперт · услуги» (карусели) и «Сторис»
'use strict';
(() => {
const S = window.S;
const SANS = '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif';
const HELF = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const MONOF = '"Courier New", Courier, monospace';
const MONTF = '"Montserrat", -apple-system, sans-serif';
const UNBF = '"Unbounded", -apple-system, sans-serif';
const COMFF = '"Comfortaa", -apple-system, sans-serif';
const PFF = '"Playfair Display", Georgia, serif';
const MARCKF = '"Marck Script", cursive';
const CAVF = '"Caveat", cursive';

const f = fam => (o, extra) => Object.assign({ fontFamily: fam, bold: false }, o, extra || {});
const H = f(HELF), MONT = f(MONTF), UNB = f(UNBF), COMF = f(COMFF), PF = f(PFF), MARCK = f(MARCKF), CAV = f(CAVF), MONO = f(MONOF), SY = f(SANS);

const T = (text, y, st, extra) => Object.assign({ text, y, st }, extra || {});
// текст в рамке: left — левый край в px, width — ширина в px (холст 1080 px)
const L = (text, y, st, left, width, extra) => T(text, y, Object.assign({ align: 'left' }, st), Object.assign({ x: (left + width / 2) / 1080, w: width / 1080 }, extra || {}));
const R = (text, y, st, left, width, extra) => L(text, y, Object.assign({}, st, { align: 'right' }), left, width, extra);
const C = (text, y, st, cx, width, extra) => T(text, y, st, Object.assign({ x: cx / 1080, w: width / 1080 }, extra || {}));
const Sh = (kind, cx, cy, w, h, o) => Object.assign({ kind, cx, cy, w, h }, o || {});
const Im = (cx, cy, w, h, rot) => ({ cx, cy, w, h, rot: rot || 0 });
const outlinePlate = (color, r = 30, pad = 16, w = 2) => ({ plate: true, plateOpacity: 0, plateStroke: w, plateStrokeColor: color, plateRadius: r, platePad: pad });
const fillPlate = (color, r = 6, pad = 12) => ({ plate: true, plateColor: color, plateOpacity: 1, plateRadius: r, platePad: pad });

const SEC = 'Эксперт · услуги';
const CAR = [];

// ---------- 1. Розовая «болталка» (квадрат) ----------
{
  const P = '#f5b3c3', G = '#9a948f', BG = '#fbf4ee';
  CAR.push({ id: 'pinktalk', section: SEC, name: 'Розовый · болталка', fmt: 'sq', slides: [
    { bg: BG, images: [Im(290, 0.52, 350, 350)], shapes: [
      Sh('rect', 800, 0.52, 360, 62, { fill: '#ffffff', radius: 10 }), Sh('rect', 660, 0.63, 320, 62, { fill: '#ffffff', radius: 10 })], texts: [
      T('контент\n«без выгорания»', 0.17, COMF({ size: 104, bold: true, color: P, lineHeight: 0.95, spacing: -4 })),
      L('один из трендовых форматов\n2026 — разбираю по шагам', 0.42, H({ size: 32, color: G, lineHeight: 1.2 }), 520, 520),
      C('👁 69 тыс.   ♥ 2,2 тыс.   ➤ 149', 0.52, SY({ size: 22, color: '#222' }), 800, 360),
      C('♥ 958   💬 240   🔖 1,9 тыс.', 0.63, SY({ size: 22, color: '#222' }), 660, 320),
      T('я проанализировала 140 роликов и вывела\nструктуру, которую применяют все блогеры', 0.82, H({ size: 32, color: G, lineHeight: 1.25 })),
      T('листай  ›››', 0.94, COMF({ size: 54, bold: true, color: P })) ] },
    { bg: BG, photo: true, dark: 30, shapes: [Sh('rect', 640, 0.72, 56, 76, { fill: P, radius: 4 })], texts: [
      T('как создавать\nразговорные ролики', 0.36, COMF({ size: 74, bold: true, color: P, lineHeight: 1, spacing: -2 })),
      T('{которые не пролистывают, смотрят\nдо конца и подписываются}', 0.5, COMF({ size: 34, color: '#ffffff', lineHeight: 1.25 })),
      L('сохраняй\nи поехали', 0.72, COMF({ size: 32, color: '#ffffff', lineHeight: 1.15 }), 690, 330) ] },
    { bg: BG, texts: [
      T('структура\nролика', 0.15, COMF({ size: 100, bold: true, color: P, lineHeight: 0.95, spacing: -3 })),
      ...['Цепляющий заход\nв первые 3 секунды', 'История или пример\nиз жизни', 'Вывод и призыв\nк действию'].map((t, i) => [
        L('0' + (i + 1), 0.4 + i * 0.19, COMF({ size: 90, bold: true, color: P }), 110, 180),
        L(t, 0.4 + i * 0.19, H({ size: 38, color: '#6f6a66', lineHeight: 1.15 }), 300, 680)]).flat() ] },
    { bg: BG, texts: [
      T('сохрани,\nчтобы не потерять', 0.4, COMF({ size: 76, bold: true, color: P, lineHeight: 1, spacing: -3 })),
      T('и отправь подруге 💌', 0.62, COMF({ size: 38, color: '#6f6a66' }, outlinePlate(P, 40, 22))) ] },
  ] });
}

// ---------- 2. Кому подойдут · голубые заметки ----------
{
  const BG = '#f7f6f2', BL = '#d6e8f8', K = '#111111';
  const block = (n, title, body, left, y, w = 470) => [
    L(n + '.  ' + title, y, H({ size: 40, color: K, lineHeight: 1.02, spacing: -1 }), left, w),
    L(body, y + 0.085, H({ size: 28, color: '#222', lineHeight: 1.08 }), left, w)];
  CAR.push({ id: 'whofor', section: SEC, name: 'Кому подойдут · заметки', fmt: 'post', slides: [
    { bg: BG, shapes: [
      Sh('ellipse', 130, 0.285, 74, 74, { fill: BL, under: true }), Sh('ellipse', 650, 0.285, 74, 74, { fill: BL, under: true }), Sh('ellipse', 250, 0.72, 74, 74, { fill: BL, under: true }),
      Sh('rect', 652, 0.6, 390, 104, { fill: BL, under: true }), Sh('rect', 652, 0.6, 390, 104, { fillOn: false, strokeW: 2, stroke: '#8fbbe3' }),
      Sh('ellipse', 457, 0.562, 12, 12, { fill: '#3b82c4' }), Sh('ellipse', 847, 0.638, 12, 12, { fill: '#3b82c4' }),
      Sh('ellipse', 362, 0.39, 175, 50, { fillOn: false, strokeW: 2, stroke: K, rot: -3 }),
      Sh('line', 820, 0.43, 330, 3, { fill: K, rot: -1 })], texts: [
      ...block('01', 'Малому\nи среднему бизнесу', 'Чтобы создать единый\nуникальный стиль и выделиться\nсреди конкурентов.', 100, 0.3),
      ...block('02', 'Экспертам\nи личным брендам', 'Чтобы выглядеть более\nпрофессионально, вызывать\nдоверие и быть узнаваемыми.', 620, 0.3),
      T('Кому подойдут\nмои услуги?', 0.565, H({ size: 96, bold: true, color: K, lineHeight: 1.0, spacing: -4 })),
      ...block('03', 'Компаниям на этапе\nроста или ребрендинга', 'Когда старый дизайн не отражает\nмасштаб, бренд устарел или визуал\nне соответствует цене.', 220, 0.735, 600),
      T('@ваш_ник', 0.955, H({ size: 24, color: '#888' })) ] },
    { bg: BG, shapes: [Sh('rect', 320, 0.775, 640, 70, { fill: BL, radius: 24, under: true }), Sh('rect', 540, 0.9, 1080, 300, { fill: BL, under: true })], texts: [
      L('Этапы работы', 0.09, H({ size: 80, bold: true, color: K, spacing: -3 }), 80, 900),
      L('01. Консультация\n\n02. Договор и предоплата 50%\n\n03. Анализ и концепция\n\n04. Разработка и презентация\n\n05. Утверждение дизайна\n\n06. Передача материалов', 0.44, H({ size: 32, color: K, lineHeight: 1.35 }), 330, 640),
      L('подготовительный\nэтап (01–03)', 0.17, CAV({ size: 40, color: K, lineHeight: 0.9 }), 720, 320, { rot: 10 }),
      C('⤴', 0.215, SY({ size: 64, color: K }), 690, 120, { rot: 20 }),
      L('основная\nчасть (04–06)', 0.46, CAV({ size: 40, color: K, lineHeight: 0.9 }), 50, 260, { rot: -12 }),
      C('↖', 0.52, SY({ size: 60, color: K }), 230, 120),
      L('Важно (!)', 0.8, H({ size: 70, bold: true, color: K, spacing: -2 }), 80, 600),
      L('Запись только после договора\nи предоплаты.\n\nНа связи пн–пт с 9:00 до 18:00,\nсб–вс — выходные', 0.91, H({ size: 30, color: K, lineHeight: 1.2 }), 380, 640) ] },
    { bg: BG, images: [Im(540, 0.255, 1080, 690)], texts: [
      L('Что вы получите\nпо итогу работы?', 0.63, H({ size: 66, bold: true, color: K, lineHeight: 1, spacing: -3 }), 80, 900),
      L('→ Презентация проекта с визуализацией\n→ Файлы для печати и для web\n→ Сопровождение на всех этапах\n→ Руководство по фирменному стилю\n\n+ поддержка после сдачи проекта', 0.83, H({ size: 32, color: K, lineHeight: 1.22 }), 80, 900) ] },
  ] });
}

// ---------- 3. Ежедневник ----------
{
  const binder = () => [Sh('rect', 560, 0.5, 950, 1250, { fill: '#5b3b2a', radius: 30, under: true }), Sh('rect', 585, 0.5, 860, 1180, { fill: '#e7e6e3', radius: 6, under: true }),
    ...[0.2, 0.27, 0.34, 0.62, 0.69, 0.76].map(y => Sh('ellipse', 118, y, 76, 40, { fillOn: false, strokeW: 9, stroke: '#c4c4c4' }))];
  const K = '#262422';
  CAR.push({ id: 'planner', section: SEC, name: 'Ежедневник · полароид', fmt: 'post', slides: [
    { bg: '#0b0b0b', shapes: [...binder(), Sh('rect', 790, 0.245, 340, 400, { fill: '#fafafa', rot: 4, under: true }),
      Sh('line', 420, 0.252, 200, 3, { fill: K, rot: -4 }),
      Sh('ellipse', 340, 0.86, 340, 140, { fillOn: false, strokeW: 3, stroke: K, rot: -18 })], images: [Im(793, 0.226, 290, 300, 4)], texts: [
      C('📎', 0.09, SY({ size: 70 }), 930, 120, { rot: 20 }),
      L('Это Имя', 0.225, H({ size: 46, color: K }), 310, 300),
      L('@ваш_ник', 0.275, CAV({ size: 32, color: K }), 310, 300),
      C('⟶', 0.17, SY({ size: 80, color: K }), 520, 200, { rot: -18 }),
      C('БРЕНД = БИЗНЕС', 0.56, H({ size: 58, color: K }), 590, 760),
      C('Для меня важно, чтобы была не просто\n«красивая» картинка, а логика, смысл\nи настроение бренда.', 0.64, H({ size: 30, color: K, lineHeight: 1.2 }), 590, 760),
      C('Brand &\nGraphic Designer', 0.86, CAV({ size: 40, color: K, lineHeight: 0.85 }), 340, 320, { rot: -18 }) ] },
    { bg: '#0b0b0b', shapes: [...binder(), ...[0, 1, 2, 3, 4].map(i => Sh('rect', 260, 0.34 + i * 0.105, 46, 46, { fillOn: false, strokeW: 3, stroke: K, radius: 6 }))], texts: [
      L('чек-лист', 0.14, CAV({ size: 64, color: '#8a5a3c' }), 220, 600, { rot: -3 }),
      L('ПЕРЕД ЗАПУСКОМ', 0.2, H({ size: 56, bold: true, color: K, spacing: -1 }), 220, 760),
      ...['Определить цель и аудиторию', 'Собрать референсы', 'Выбрать шрифты и цвета', 'Подготовить фото', 'Проверить тексты'].map((t, i) => [
        C('✓', 0.335 + i * 0.105, CAV({ size: 64, bold: true, color: '#8a5a3c' }), 266, 80),
        L(t, 0.34 + i * 0.105, H({ size: 34, color: K }), 320, 620)]).flat(),
      L('сохрани, пригодится ♡', 0.88, CAV({ size: 44, color: K }), 520, 420, { rot: -4 }) ] },
    { bg: '#0b0b0b', shapes: [...binder(), Sh('rect', 640, 0.62, 520, 590, { fill: '#fafafa', rot: -3, under: true }), Sh('rect', 640, 0.245, 520, 70, { fill: '#f3e7a0', rot: 2, under: true })], images: [Im(636, 0.6, 450, 460, -3)], texts: [
      C('Хотите так же?', 0.15, H({ size: 60, bold: true, color: K, spacing: -1 }), 600, 760),
      C('пишите «бренд» в директ', 0.245, H({ size: 32, color: K }), 640, 500, { rot: 2 }),
      C('это может быть\nваш проект →', 0.88, CAV({ size: 46, color: K, lineHeight: 0.9 }), 640, 520, { rot: -3 }) ] },
  ] });
}

// ---------- 4. Мои (услуги) ----------
{
  const BG = '#f6f3ee', K = '#2b1712';
  const pill = (t, cx, w) => [Sh('rect', cx, 0.075, w, 62, { fill: '#ebe7e2', strokeW: 2, stroke: K, radius: 31 }), C(t, 0.075, H({ size: 24, bold: true, color: K }), cx, w)];
  const top = () => [Sh('ellipse', 110, 0.075, 66, 66, { fillOn: false, strokeW: 2, stroke: K }), ...pill('', 690, 250).slice(0, 1), ...pill('', 950, 250).slice(0, 1)];
  const topT = () => [C('→', 0.075, H({ size: 32, color: K }), 110, 90), C('@ваш_ник', 0.075, H({ size: 24, bold: true, color: K }), 690, 250), C('ваша профессия', 0.075, H({ size: 24, bold: true, color: K }), 950, 250)];
  CAR.push({ id: 'myservices', section: SEC, name: 'Мои (услуги) · шоколад', fmt: 'post', slides: [
    { bg: BG, images: [Im(540, 0.672, 1080, 885)], shapes: top(), texts: [...topT(),
      L('МОИ', 0.17, MONT({ size: 110, bold: true, color: K, spacing: -2 }), 90, 500),
      L('(услуги)', 0.255, PF({ size: 112, italic: true, color: K }), 50, 560),
      R('чем я могу быть полезна\nкак специалист?', 0.25, H({ size: 32, color: K, lineHeight: 1.15 }), 560, 440) ] },
    { bg: BG, shapes: [...top(), ...[0, 1, 2].map(i => Sh('line', 540, 0.43 + i * 0.2, 920, 2, { fill: '#cdbfb4' }))], texts: [...topT(),
      ...['Брендинг\nи айдентика', 'Дизайн\nсоциальных сетей', 'Сайт\nпод ключ'].map((t, i) => [
        L('(0' + (i + 1) + ')', 0.33 + i * 0.2, PF({ size: 64, italic: true, color: '#8c6b5a' }), 80, 200),
        L(t, 0.33 + i * 0.2, MONT({ size: 44, bold: true, color: K, lineHeight: 1 }), 300, 480),
        R('от 00 000 ₽', 0.33 + i * 0.2, H({ size: 28, color: K }), 760, 240)]).flat(),
      L('МОИ', 0.17, MONT({ size: 64, bold: true, color: K }), 90, 300),
      L('(услуги)', 0.17, PF({ size: 68, italic: true, color: K }), 300, 500),
      T('* стоимость зависит от объёма задач', 0.93, H({ size: 24, color: '#8c6b5a' })) ] },
    { bg: BG, images: [Im(540, 0.3, 1080, 810)], shapes: [Sh('rect', 540, 0.88, 600, 100, { fill: K, radius: 50 })], texts: [
      L('ЗАПИСЬ', 0.665, MONT({ size: 100, bold: true, color: K, spacing: -2 }), 90, 700),
      L('(открыта)', 0.745, PF({ size: 100, italic: true, color: K }), 330, 700),
      T('напишите мне в директ', 0.88, H({ size: 34, bold: true, color: BG })) ] },
  ] });
}

// ---------- 5. Сетка услуг · минимал ----------
{
  const BG = '#fbfaf6', K = '#111111', GR = '#e9e9eb';
  const cols = [224, 599, 975], rowsY = [0.52, 0.79], cw = 358, ch = 355;
  const labels = ['Одностраничный\nсайт (лендинг)', 'Многостраничный\nсайт', 'Интернет-\nмагазин', 'Дизайн-макет\nбез вёрстки', 'Индивидуальный\nзапрос'];
  const cells = [], ctext = [];
  labels.forEach((t, i) => {
    const cx = cols[i % 3], cy = rowsY[Math.floor(i / 3)];
    cells.push(Sh('rect', cx, cy, cw, ch, { fill: GR, radius: 0 }));
    ctext.push(L('0' + (i + 1), cy - 0.095, H({ size: 34, color: K }), cx - cw / 2 + 16, 300));
    ctext.push(L(t, cy + 0.08, H({ size: 28, color: K, lineHeight: 1.1 }), cx - cw / 2 + 16, 330));
  });
  CAR.push({ id: 'servgrid', section: SEC, name: 'Сетка услуг · минимал', fmt: 'post', slides: [
    { bg: BG, images: [Im(540, 0.7, 1010, 790)], texts: [
      L('МОИ УСЛУГИ   &\nИ ЭТАПЫ РАБОТЫ', 0.12, H({ size: 98, color: K, lineHeight: 1, spacing: -3 }), 45, 1010),
      L('ИМЯ\nВАША ПРОФЕССИЯ', 0.275, H({ size: 22, color: K, lineHeight: 1.1 }), 50, 450),
      L('УСЛУГА ПЕРВАЯ\nУСЛУГА ВТОРАЯ\nУСЛУГА ТРЕТЬЯ', 0.285, H({ size: 22, color: K, lineHeight: 1.1 }), 720, 330),
      L('{2026}', 0.385, H({ size: 22, color: K }), 260, 200),
      L('@ваш_ник', 0.385, H({ size: 22, color: K }), 720, 300) ] },
    { bg: BG, shapes: cells, images: [Im(cols[2], rowsY[1], cw, ch)], texts: [
      L('МОИ УСЛУГИ', 0.09, H({ size: 108, color: K, spacing: -3 }), 40, 1000),
      L('Работа проходит по этапам: сначала обсуждаем задачи, затем\nя готовлю предложение, и мы подписываем договор. Далее —\nпрототип, дизайн и запуск с подключением сервисов.', 0.21, H({ size: 26, color: K, lineHeight: 1.3 }), 45, 1000),
      L('стоимость рассчитывается индивидуально\nдля каждого проекта.', 0.325, H({ size: 24, color: K, lineHeight: 1.2 }), 45, 900),
      ...ctext,
      T('@ваш_ник', 0.96, H({ size: 24, color: K })) ] },
    { bg: BG, shapes: [0, 1, 2, 3, 4].map(i => Sh('line', 540, 0.31 + i * 0.13, 990, 2, { fill: '#cfcfcf' })), texts: [
      L('ЭТАПЫ', 0.1, H({ size: 108, color: K, spacing: -3 }), 40, 1000),
      ...['Знакомство и бриф', 'Концепция и прототип', 'Дизайн', 'Вёрстка и запуск', 'Поддержка'].map((t, i) => [
        L('0' + (i + 1), 0.25 + i * 0.13, H({ size: 34, color: '#888' }), 45, 150),
        L(t, 0.25 + i * 0.13, H({ size: 44, color: K }), 220, 800)]).flat(),
      T('@ваш_ник', 0.96, H({ size: 24, color: K })) ] },
  ] });
}

// ---------- 6. Печатная машинка ----------
{
  const BG = '#f7f6f0', K = '#2b2b2b';
  const sticker = (t, y, rot) => C(t, y, H({ size: 34, bold: true, color: '#222', spacing: -1 }, fillPlate('#f4ee9c', 2, 16)), 540, 560, { rot });
  CAR.push({ id: 'typewriter', section: SEC, name: 'Личное · печатная машинка', fmt: 'post', slides: [
    { bg: BG, images: [Im(555, 0.785, 920, 570)], texts: [
      T('я три года не могла\nрешиться на этот блог', 0.19, H({ size: 60, bold: true, color: K, spacing: -3, lineHeight: 0.95 })),
      T('в какой-то момент я поняла:\nесли не начну сейчас — не начну никогда.\n\nтак что да, этот блог — ещё и моя\nпопытка найти здесь своих людей', 0.37, MONO({ size: 30, color: K, lineHeight: 1.15 })),
      sticker('( это кстати я )', 0.578, -3) ] },
    { bg: BG, images: [Im(540, 0.72, 620, 620)], texts: [
      T('что изменилось\nза этот год', 0.14, H({ size: 60, bold: true, color: K, spacing: -3, lineHeight: 0.95 })),
      T('— перестала ждать идеального момента\n— начала показывать процесс\n— нашла своих людей', 0.32, MONO({ size: 30, color: K, lineHeight: 1.3 })),
      sticker('( до / после )', 0.497, 2) ] },
    { bg: BG, texts: [
      T('а у тебя\nтак было?', 0.4, H({ size: 96, bold: true, color: K, spacing: -4, lineHeight: 0.95 })),
      T('напиши в комментариях —\nчитаю всё', 0.57, MONO({ size: 32, color: K, lineHeight: 1.2 })),
      sticker('( жду тебя )', 0.7, -2) ] },
  ] });
}

// ---------- 7. Бумага и стикеры ----------
{
  const BG = '#f3f0ea', G = '#5e5e5e', B = '#6e8fc0';
  CAR.push({ id: 'paperstk', section: SEC, name: 'Бумага · скрипт и стикеры', fmt: 'post', slides: [
    { bg: BG, images: [Im(540, 0.8, 1080, 540)], shapes: [Sh('rect', 735, 0.245, 210, 80, { fill: '#cfcfcf', radius: 40 })], texts: [
      C('✦', 0.15, SY({ size: 160, color: '#d9cdbf' }), 330, 300),
      C('★', 0.62, SY({ size: 140, color: '#ebe4d6' }), 900, 260, { rot: 12 }),
      C('really?', 0.245, H({ size: 36, bold: true, color: '#222' }), 735, 210),
      T('на чём\nдержится', 0.37, MONT({ size: 120, bold: true, color: G, lineHeight: 0.92, spacing: -3 })),
      T('(моя личность)', 0.525, MARCK({ size: 110, color: B }), { rot: -3 }) ] },
    { bg: BG, texts: [
      T('(три вещи)', 0.14, MARCK({ size: 90, color: B }), { rot: -3 }),
      T('без которых\nменя нет', 0.25, MONT({ size: 84, bold: true, color: G, lineHeight: 0.95, spacing: -2 })),
      ...['Утренний кофе и тишина', 'Блокнот с идеями', 'Люди, которые вдохновляют'].map((t, i) => [
        C('✦', 0.45 + i * 0.15, SY({ size: 70, color: '#c9b9a6' }), 150, 120),
        L(t, 0.45 + i * 0.15, MONT({ size: 42, bold: true, color: G }), 230, 780)]).flat() ] },
    { bg: BG, images: [Im(540, 0.3, 1080, 810)], shapes: [Sh('rect', 540, 0.79, 280, 90, { fill: '#cfcfcf', radius: 45 })], texts: [
      T('(а у тебя?)', 0.7, MARCK({ size: 100, color: B }), { rot: -3 }),
      C('пиши 👇', 0.79, H({ size: 36, bold: true, color: '#222' }), 540, 280),
      C('★', 0.9, SY({ size: 110, color: '#e4dccd' }), 180, 200, { rot: -10 }) ] },
  ] });
}

// ---------- 8. Карточки · синий беж ----------
{
  const BG = '#f4ede3', N = '#55688a', K = '#3d4a63';
  const head = (i, n = 7, light) => [L('○'.repeat(i) + '●' + '○'.repeat(n - i - 1), 0.065, SY({ size: 24, color: light ? '#ffffff' : N, spacing: 4 }), 70, 400),
    C('Ваш канал', 0.065, H({ size: 22, color: light ? '#ffffff' : N }, outlinePlate(light ? '#ffffff' : N, 26, 12)), 900, 260)];
  CAR.push({ id: 'navycards', section: SEC, name: 'Карточки · синий беж', fmt: 'post', slides: [
    { bg: '#333', photo: true, dark: 45, texts: [...head(0, 7, true).slice(1),
      L('что такое', 0.6, MARCK({ size: 74, color: '#ffffff' }), 70, 600),
      L('ВАШ\nТЕРМИН', 0.7, MONT({ size: 112, bold: true, color: '#ffffff', lineHeight: 0.98 }), 70, 900) ] },
    { bg: BG, images: [Im(540, 0.78, 1080, 595)], texts: [...head(1),
      L('ТЕРМИН', 0.17, MONT({ size: 70, bold: false, color: N, spacing: 1 }), 70, 900),
      L('— это короткое понятное определение\nв две-три строки. Объясните так,\nкак объяснили бы другу.', 0.27, MONT({ size: 30, color: K, lineHeight: 1.3 }), 70, 900),
      C('Это не «прощай», а «до встречи»', 0.39, MONT({ size: 30, color: '#ffffff' }, fillPlate(N, 30, 18)), 540, 900),
      C('в другом формате', 0.44, MARCK({ size: 48, color: N }), 700, 500) ] },
    { bg: BG, texts: [...head(2),
      L('что это', 0.13, MARCK({ size: 64, color: N }), 70, 500),
      L('ДАЁТ БИЗНЕСУ:', 0.19, MONT({ size: 64, color: N, spacing: 1 }), 70, 900),
      L('Польза', 0.29, MONT({ size: 30, bold: true, color: K }), 80, 300),
      L('Результат', 0.29, MONT({ size: 30, bold: true, color: K }), 620, 380),
      ...['Сильный бренд', 'Найм и HR', 'Продажи', 'Экспертиза', 'Влияние'].map((t, i) => [
        L(t, 0.37 + i * 0.115, MONT({ size: 28, color: N }, outlinePlate('#9aa7bd', 24, 18)), 80, 400),
        C('⟶', 0.37 + i * 0.115, SY({ size: 44, color: N }), 540, 120),
        L(['Лояльные клиенты', 'Рекомендации', 'Новые партнёры', 'Статус эксперта', 'Доверие рынка'][i], 0.37 + i * 0.115, MONT({ size: 28, color: '#ffffff' }, fillPlate(N, 24, 18)), 620, 400)]).flat() ] },
    { bg: BG, shapes: [[270, 0.36], [810, 0.36], [270, 0.68], [810, 0.68]].map(([x, y]) => Sh('rect', x, y, 440, 160, { fill: '#fbf8f3', strokeW: 2, stroke: '#c9c0b4', radius: 18 })), texts: [...head(3),
      L('ошибки', 0.13, MARCK({ size: 64, color: N }), 70, 500),
      L('ЗАПУСКА:', 0.19, MONT({ size: 64, color: N, spacing: 1 }), 70, 900),
      ...[['Нет ритма', 'канал пустеет', 270, 0.36], ['Не тот тон', 'слишком формально', 810, 0.36], ['Мало контента', 'нечего читать', 270, 0.68], ['Нет «входа»', 'человек теряется', 810, 0.68]].map(([a, b, x, y]) => [
        C('✕', y - 0.03, H({ size: 64, bold: true, color: '#d0312d' }), x, 400),
        C(a, y + 0.03, MONT({ size: 30, bold: true, color: K }), x, 420),
        C('↓', y + 0.1, SY({ size: 40, color: N }), x, 200),
        C(b, y + 0.15, MONT({ size: 26, color: N }), x, 420)]).flat() ] },
    { bg: BG, texts: [...head(6),
      T('Это не просто подписчики,\nа ваш стратегический актив.', 0.45, MONT({ size: 40, color: '#ffffff', lineHeight: 1.2 }, fillPlate(N, 30, 34))),
      T('сохраните, чтобы вернуться', 0.62, MARCK({ size: 56, color: N })) ] },
  ] });
}

// ---------- 9. Школа · тёплый беж ----------
{
  const BG = '#f5f4f2', A = '#a38c6c', K = '#3a3a3a', BR = '#4b3b31';
  const logo = (c) => L('ВАША\nШКОЛА', 0.06, PF({ size: 30, color: c, lineHeight: 1 }), 70, 300);
  CAR.push({ id: 'schoolbeige', section: SEC, name: 'Школа · тёплый беж', fmt: 'post', slides: [
    { bg: '#333', photo: true, dark: 55, darkMode: 'bottom', texts: [logo('#ffffff'),
      L('Техники,', 0.7, PF({ size: 88, italic: true, bold: true, color: '#ffffff' }), 70, 600),
      L('которые помогут\nвести переговоры\nбез внутренней паники', 0.81, H({ size: 60, color: '#ffffff', lineHeight: 0.98, spacing: -1 }), 70, 940) ] },
    { bg: BG, images: [Im(540, 0.73, 1080, 730)], shapes: [Sh('line', 540, 0.255, 160, 2, { fill: '#c9c4bd' })], texts: [logo(K),
      T('Сделайте паузу\nперед началом разговора', 0.17, H({ size: 54, color: K, lineHeight: 1.1, spacing: -1 })),
      T('Короткая пауза на вдох и выдох помогает\nуспокоить дыхание и взять под контроль\nтемп общения', 0.32, H({ size: 28, color: '#555', lineHeight: 1.35 })) ] },
    { bg: BR, shapes: [Sh('rect', 610, 0.5, 820, 1160, { fill: '#fbfaf8', radius: 8 }), ...Array.from({ length: 16 }, (_, i) => Sh('rect', 205, 0.1 + i * 0.054, 76, 16, { fill: '#2b2b2b', radius: 8 })),
      Sh('line', 600, 0.38, 640, 2, { fill: '#dcd6ce' }), Sh('rect', 830, 0.74, 250, 180, { fill: '#d8cfc3', radius: 46, rot: -8 }), Sh('rect', 710, 0.8, 230, 160, { fill: '#c4b6a5', radius: 44, rot: 6 })], texts: [
      L('Используйте свою\nточку зрения', 0.2, H({ size: 56, color: K, lineHeight: 1.1, spacing: -1 }), 290, 700),
      L('Вместо «вы делаете неправильно» —\n«я вижу это так…»', 0.3, H({ size: 28, bold: true, color: K, lineHeight: 1.25 }), 290, 700),
      L('Это снижает напряжение\nи оставляет пространство\nдля диалога', 0.47, H({ size: 28, color: '#555', lineHeight: 1.3 }), 290, 600),
      C('✦', 0.16, SY({ size: 50, color: A }), 940, 100),
      C('• • •', 0.74, H({ size: 50, bold: true, color: '#ffffff' }), 830, 250, { rot: -8 }),
      C('• • •', 0.8, H({ size: 46, bold: true, color: '#ffffff' }), 710, 230, { rot: 6 }) ] },
    { bg: '#ffffff', shapes: [Sh('rect', 540, 0.58, 960, 1000, { fill: '#efebe6', radius: 30 })], texts: [
      L('Подготовьте\nголос заранее', 0.1, PF({ size: 62, italic: true, color: K, lineHeight: 1.05 }), 70, 800),
      C('⏰', 0.42, SY({ size: 200 }), 540, 400),
      T('За 5–10 минут до начала сделайте\nдыхательные упражнения и проговорите\nпару предложений вслух', 0.62, H({ size: 30, color: K, lineHeight: 1.35 })),
      T('Это уберёт утреннюю скованность\nи дрожь в голосе', 0.75, H({ size: 26, italic: true, color: '#999', lineHeight: 1.3 })) ] },
    { bg: '#e8e0d4', images: [Im(540, 0.31, 1080, 840)], texts: [
      L('Смотрите в камеру,\nа не на своё изображение', 0.72, H({ size: 46, color: K, lineHeight: 1.1, spacing: -1 }), 70, 760),
      R('{ это повышает\nдоверие к вам }', 0.665, PF({ size: 24, italic: true, color: '#8c7d6b', lineHeight: 1.1 }), 790, 230),
      L('Так вы создаёте ощущение контакта\nс аудиторией, даже если людей много', 0.83, H({ size: 28, color: '#555', lineHeight: 1.3 }), 70, 900) ] },
    { bg: '#b9a68f', images: [Im(540, 0.4, 560, 760)], shapes: [Sh('rect', 600, 0.73, 680, 230, { fill: '#6b5444', radius: 30 })], texts: [logo('#ffffff'),
      L('Подписывайтесь,', 0.7, PF({ size: 54, italic: true, color: '#ffffff' }), 300, 600),
      L('чтобы видеть больше полезных\nсоветов под жизненные случаи', 0.765, H({ size: 26, color: '#ffffff', lineHeight: 1.25 }), 300, 600) ] },
  ] });
}

// ---------- 10. Агентство · бордо ----------
{
  const BG = '#ecebe8', M = '#8e0f0f', K = '#4d2a1c', Y = '#f6df6b';
  const pills = () => [Sh('rect', 270, 0.055, 430, 58, { fillOn: false, strokeW: 2, stroke: K, radius: 29 }), Sh('rect', 800, 0.055, 450, 58, { fillOn: false, strokeW: 2, stroke: K, radius: 29 })];
  const pillT = () => [C('ВАШЕ АГЕНТСТВО', 0.055, MONT({ size: 22, color: K }), 270, 430), C('МАРКЕТИНГ | SMM', 0.055, MONT({ size: 22, color: K }), 800, 450)];
  const foot = c => T('ВЕДЕНИЕ АККАУНТОВ | СТРАТЕГИЯ | ДИЗАЙН | МОНТАЖ', 0.965, MONT({ size: 20, color: c, spacing: 1 }));
  CAR.push({ id: 'agency', section: SEC, name: 'Агентство · бордо', fmt: 'post', slides: [
    { bg: BG, photo: true, texts: [
      L('MARKETING NEWS', 0.075, H({ size: 20, bold: true, color: K }, fillPlate(Y, 6, 10)), 60, 400),
      R('ВАШЕ АГЕНТСТВО', 0.075, MONT({ size: 20, color: '#ffffff' }), 600, 420),
      L('ЧТО УМРЁТ\nБЫСТРЕЕ', 0.2, MONT({ size: 78, bold: true, color: M, lineHeight: 0.95, spacing: -1 }), 60, 620),
      L('ИНФОБИЗНЕС\nили\nЛОКАЛЬНЫЕ\nКОМПАНИИ', 0.36, MONT({ size: 44, bold: true, color: K, lineHeight: 1 }), 60, 520),
      foot('#ffffff') ] },
    { bg: BG, images: [Im(540, 0.77, 1080, 620)], shapes: pills(), texts: [...pillT(),
      L('Инфопродукты', 0.15, MONT({ size: 64, bold: true, color: K, spacing: -1 }), 70, 900),
      L('в виде «записанных уроков»\nи общих знаний', 0.22, MONT({ size: 30, color: K, lineHeight: 1.15 }), 70, 600),
      R('больше не стоят НИЧЕГО!', 0.27, MONT({ size: 34, bold: true, color: M }), 300, 710),
      T('В мире, где ИИ знает ответы на все вопросы,\nплатить за информацию — глупо!', 0.37, MONT({ size: 28, color: K, lineHeight: 1.3 })),
      foot('#ffffff') ] },
    { bg: BG, images: [Im(540, 0.77, 1080, 620)], shapes: pills(), texts: [...pillT(),
      T('Знания НЕ покупают!', 0.15, MONT({ size: 50, bold: true, color: M })),
      L('Покупают:', 0.245, MONT({ size: 40, bold: true, color: K }), 70, 300),
      L('лёгкое внедрение и личную\nответственность эксперта', 0.245, MONT({ size: 28, color: K, lineHeight: 1.15 }, fillPlate(Y, 8, 12)), 380, 640),
      T('Если продукт нельзя применить\nпросто и сразу — его не существует.', 0.36, MONT({ size: 28, color: K, lineHeight: 1.3 })),
      foot('#ffffff') ] },
    { bg: BG, images: [Im(540, 0.77, 1080, 620)], shapes: pills(), texts: [...pillT(),
      T('Каков итог?', 0.17, MONT({ size: 58, bold: true, color: M })),
      T('В 2026 году выиграют', 0.27, MONT({ size: 40, color: K })),
      T('ГИБРИДНЫЕ БИЗНЕСЫ', 0.34, MONT({ size: 44, bold: true, color: K }, fillPlate(Y, 8, 16))),
      foot('#ffffff') ] },
  ] });
}

// ================= СТОРИС =================
const SS = 'Сторис';
const ST = [];

// ---------- С1. Правила · уведомление ----------
{
  const K = '#111111';
  ST.push({ id: 'st_rules', section: SS, name: 'Правила · уведомление', fmt: 'reel', story: true, slides: [
    { bg: '#222', photo: true, dark: 35, shapes: [Sh('rect', 540, 0.43, 760, 400, { fill: '#ffffff', radius: 46 }), Sh('line', 540, 0.483, 760, 2, { fill: '#d0d0d0' })], texts: [
      T('Дорогие клиенты!', 0.27, MARCK({ size: 96, color: '#ffffff' })),
      T('Внимание', 0.365, SY({ size: 40, bold: true, color: '#222' })),
      T('правила отмены, переноса\nи заморозки записи', 0.425, SY({ size: 34, color: '#444', lineHeight: 1.15 })),
      T('Принять', 0.51, SY({ size: 40, bold: true, color: '#3478f6' })),
      L('Чтобы работа была эффективной\nи комфортной для всех  ⟶', 0.86, SY({ size: 32, color: '#ffffff', lineHeight: 1.15 }), 420, 600) ] },
    { bg: '#ffffff', images: [Im(540, 0.2, 1080, 770)], shapes: [Sh('rect', 620, 0.83, 800, 240, { fillOn: false, strokeW: 2, stroke: '#999', radius: 46 })], texts: [
      L('[01]', 0.47, H({ size: 54, color: K }), 80, 400),
      L('Отмена записи', 0.525, H({ size: 66, color: K, spacing: -1 }), 80, 920),
      L('Пожалуйста, предупреждайте не менее\nчем за 24 часа. Так я смогу предложить\nэто время другим клиентам.', 0.63, H({ size: 34, color: K, lineHeight: 1.2 }), 80, 920),
      L('Отмена менее чем за 24 часа\nневозможна, предоплата\nне возвращается.', 0.83, H({ size: 34, bold: true, color: K, lineHeight: 1.12 }), 270, 700) ] },
    { bg: '#ffffff', images: [Im(540, 0.76, 1080, 920)], shapes: [Sh('rect', 470, 0.39, 640, 160, { fillOn: false, strokeW: 2, stroke: '#999', radius: 46 })], texts: [
      L('[02]', 0.08, H({ size: 54, color: K }), 80, 400),
      L('Перенос записи', 0.135, H({ size: 66, color: K, spacing: -1 }), 80, 920),
      L('Свяжитесь со мной, и мы найдём\nновое время. Главное — сделать\nэто за 24 часа до встречи.', 0.24, H({ size: 34, color: K, lineHeight: 1.2 }), 80, 920),
      L('В месяц доступно\n3 переноса.', 0.39, H({ size: 34, bold: true, color: K, lineHeight: 1.12 }), 220, 500) ] },
    { bg: '#222', photo: true, dark: 25, shapes: [Sh('rect', 540, 0.65, 880, 640, { fill: '#ffffff', radius: 46 })], texts: [
      L('[03]', 0.33, H({ size: 54, color: '#ffffff' }), 80, 400),
      L('Заморозка', 0.38, H({ size: 66, color: '#ffffff', spacing: -1 }), 80, 920),
      L('Заморозка доступна на срок от 1 недели\nдо 1 месяца. Обсудим условия заранее\nи зафиксируем в расписании.', 0.58, H({ size: 32, color: K, lineHeight: 1.2 }), 140, 820),
      L('Спасибо, что цените моё и ваше время! 🙏\nВсе вопросы по расписанию — пишите,\nвсегда на связи 💬', 0.72, H({ size: 32, color: K, lineHeight: 1.2 }), 140, 820) ] },
  ] });
}

// ---------- С2. Голубой · бумага ----------
{
  const BL = '#d3e0f4', NV = '#26324d', MR = '#6b1d22';
  ST.push({ id: 'st_blue', section: SS, name: 'Голубой · бумага', fmt: 'reel', story: true, slides: [
    { bg: BL, images: [Im(830, 0.47, 360, 800)], shapes: [
      ...[[180, 0.12], [900, 0.1], [140, 0.85], [920, 0.88], [540, 0.95]].map(([x, y]) => Sh('rect', x, y, 180, 180, { fill: '#c6d6ef', rot: 45, under: true })),
      Sh('rect', 470, 0.48, 640, 900, { fill: '#f5f3ee', rot: -2 })], texts: [
      C('📎', 0.25, SY({ size: 90 }), 760, 140, { rot: 15 }),
      L('Со мной можно\nработать\nв 4 форматах:', 0.34, MONT({ size: 56, bold: true, color: NV, lineHeight: 0.95, spacing: -1 }), 200, 520, { rot: -2 }),
      L('⇢ ведение проектов\n⇢ стратегия\n⇢ консультация\n⇢ обучение', 0.53, MONT({ size: 32, color: '#4a5568', lineHeight: 1.2 }), 210, 500, { rot: -2 }) ] },
    { bg: '#333', photo: true, dark: 40, darkMode: 'bottom', texts: [
      T('я редко показываю работу и проекты,\nс которыми работаю', 0.11, MONT({ size: 30, color: '#ffffff', lineHeight: 1.2 }, fillPlate(MR, 2, 12))),
      L('сегодня —\nтот самый день', 0.73, MONT({ size: 80, bold: true, color: '#ffffff', lineHeight: 0.95, spacing: -2 }), 90, 900),
      C('⟶', 0.83, CAV({ size: 90, color: '#ffffff' }), 760, 200, { rot: 8 }) ] },
    { bg: '#f3f1ec', images: [Im(540, 0.465, 540, 620, -2)], shapes: [Sh('rect', 540, 0.47, 620, 720, { fill: '#c9d8ee', rot: 4, under: true }), Sh('line', 680, 0.857, 360, 3, { fill: MR })], texts: [
      T('когда я пришла,\nреклама уже крутилась', 0.17, MONT({ size: 54, bold: true, color: MR, lineHeight: 1, spacing: -1 })),
      T('Креативы — шаблонные картинки.\nМенеджеры жаловались, что почти\nвсе заявки нецелевые', 0.82, MONT({ size: 32, color: '#333', lineHeight: 1.2 })) ] },
    { bg: NV, photo: true, dark: 50, texts: [
      T('1', 0.27, MONT({ size: 200, bold: true, color: '#ffffff', opacity: 0.55 })),
      T('цена заявки\nвыросла вдвое', 0.36, MONT({ size: 36, color: '#ffffff', lineHeight: 1.1 })),
      T('2', 0.48, MONT({ size: 200, bold: true, color: '#ffffff', opacity: 0.55 })),
      T('частота показов дошла\nдо 9 на одного человека', 0.57, MONT({ size: 36, color: '#ffffff', lineHeight: 1.1 })),
      T('и это важный вывод:', 0.69, MONT({ size: 42, bold: true, color: NV }, fillPlate('#ffffff', 2, 14))),
      T('один канал не масштабируется\nбесконечно', 0.76, MONT({ size: 34, bold: true, color: '#ffffff', lineHeight: 1.1 })) ] },
  ] });
}

// ---------- С3. Оранжевый акцент ----------
{
  const O = '#ff4a1c', K = '#222222';
  const head = (light) => {
    const c = light ? '#ffffff' : K;
    return {
      shapes: [Sh('ellipse', 90, 0.04, 46, 46, { fill: '#d9b8a8' }),
        Sh('rect', 700, 0.04, 170, 40, { fillOn: false, strokeW: 2, stroke: c, radius: 20 }), Sh('rect', 860, 0.04, 130, 40, { fillOn: false, strokeW: 2, stroke: c, radius: 20 }), Sh('rect', 980, 0.04, 90, 40, { fillOn: false, strokeW: 2, stroke: c, radius: 20 })],
      texts: [L('ваш_ник', 0.04, SY({ size: 22, color: c }), 125, 250), C('маркетинг', 0.04, SY({ size: 18, color: c }), 700, 170), C('смыслы', 0.04, SY({ size: 18, color: c }), 860, 130), C('gpt', 0.04, SY({ size: 18, color: c }), 980, 90)] };
  };
  const pillO = (t, y, cx, w, filled, light) => C(t, y, SY({ size: 30, color: filled ? '#ffffff' : (light ? '#ffffff' : K), bold: !!filled }, filled ? fillPlate(O, 30, 14) : outlinePlate(light ? '#ffffff' : '#555', 30, 14)), cx, w);
  const h1 = head(), h2 = head(true), h3 = head(true), h4 = head();
  ST.push({ id: 'st_orange', section: SS, name: 'Оранжевый акцент', fmt: 'reel', story: true, slides: [
    { bg: '#ffffff', images: [Im(540, 0.69, 1080, 1190)], shapes: [...h1.shapes, Sh('rect', 500, 0.27, 780, 270, { fill: '#ffffff', strokeW: 1, stroke: '#e6e6e6' }), Sh('ellipse', 140, 0.225, 22, 22, { fill: '#e8c33a' }),
      Sh('rect', 500, 0.9, 820, 100, { fill: O, radius: 50 }), Sh('ellipse', 860, 0.9, 58, 58, { fillOn: false, strokeW: 3, stroke: '#ffffff' })], texts: [...h1.texts,
      T('Это не «модель из вебинара»', 0.1, SY({ size: 36, color: K })),
      T('ЭТО — ПСИХОЛОГИЯ ПОВЕДЕНИЯ', 0.13, SY({ size: 40, bold: true, color: O })),
      L('То, как работает мозг любого человека.', 0.24, SY({ size: 28, color: K }, fillPlate('#fff1b0', 4, 8)), 150, 720),
      L('Люди не рождаются с желанием купить.\nОни такими становятся — поэтапно', 0.29, SY({ size: 28, color: '#555', lineHeight: 1.3 }), 150, 720),
      L('И вот где взрывается мозг', 0.9, SY({ size: 34, bold: true, color: '#ffffff' }), 150, 620),
      C('→', 0.9, SY({ size: 36, bold: true, color: '#ffffff' }), 860, 60) ] },
    { bg: '#2a2a2a', photo: true, dark: 60, shapes: h2.shapes, texts: [...h2.texts,
      L('Чтобы было наглядно, давайте\nразберём стадии на простом\nпримере — покупке телефона', 0.32, SY({ size: 40, color: '#ffffff', lineHeight: 1.2 }), 90, 900),
      L('И параллельно подставьте вместо\nнего свой продукт:', 0.58, SY({ size: 36, color: '#ffffff', lineHeight: 1.2 }), 90, 900),
      pillO('курс', 0.66, 230, 300, false, true), pillO('услугу', 0.66, 520, 300, false, true),
      pillO('наставничество', 0.71, 300, 440, false, true), pillO('маркетинг', 0.71, 720, 360, false, true),
      pillO('что угодно', 0.76, 640, 360, true) ] },
    { bg: '#ffffff', images: [Im(540, 0.16, 1080, 620)], shapes: h3.shapes, texts: [...h3.texts,
      T('Желание сделать идеальный\nпродукт / курс / страницу =', 0.4, SY({ size: 34, italic: true, color: K, lineHeight: 1.2 })),
      T('САМООБМАН!', 0.47, SY({ size: 92, bold: true, color: O, spacing: -2 })),
      T('↓', 0.555, CAV({ size: 130, color: O }), { rot: 12 }),
      T('ВМЕСТО ПРАВДЫ', 0.635, SY({ size: 40, bold: true, color: K })),
      pillO('Я боюсь искать клиентов', 0.7, 540, 700), pillO('Я боюсь общаться с клиентами', 0.75, 540, 760), pillO('Я боюсь вести сторис', 0.8, 540, 700),
      T('●○○○○○○', 0.9, SY({ size: 26, color: O, spacing: 6 })) ] },
    { bg: '#fafafa', shapes: [...h4.shapes, ...[0, 1, 2, 3, 4, 5, 6].map(i => Sh('rect', 540, 0.3 + i * 0.075, 460, 100, i === 4 ? { fill: O, radius: 8 } : { fillOn: false, strokeW: 2, stroke: '#333', radius: 8 }))], texts: [...h4.texts,
      T('А ЭТО УЖЕ СВОБОДНОЕ\nПЛАВАНЬЕ ПРИ ВСЕХ!', 0.17, SY({ size: 50, bold: true, color: K, lineHeight: 1.15 })),
      ...['Где могут осудить', 'Где могут не принять', 'Выход в сторис', 'Продажа услуг', 'Действия!', 'Самопрезентация', 'Общение с клиентами'].map((t, i) => T(t, 0.3 + i * 0.075, SY({ size: 32, color: i === 4 ? '#ffffff' : K }))),
      T('На острове так\nбезопасно и классно', 0.86, SY({ size: 40, color: K, lineHeight: 1.2 })),
      T('○○○○●○○', 0.94, SY({ size: 26, color: O, spacing: 6 })) ] },
  ] });
}

// ---------- С4. Школа · оранжевый и синий ----------
{
  const PA = '#f6f4f0', O = '#f26a1b', B = '#2f5ab3', K = '#222222';
  const logo = c => C('ваш.логотип', 0.06, UNB({ size: 26, bold: true, color: c }), 540, 400);
  ST.push({ id: 'st_school', section: SS, name: 'Школа · тетрадь и рецепт', fmt: 'reel', story: true, slides: [
    { bg: '#ddd', photo: true, shapes: [Sh('rect', 540, 0.7, 840, 540, { fill: '#ffffff', strokeW: 6, stroke: O, radius: 40 })], texts: [logo('#ffffff'),
      T('МНОГИЕ БОЯТСЯ\nОНЛАЙН-ОБУЧЕНИЯ,\nПОТОМУ ЧТО ДУМАЮТ:', 0.635, UNB({ size: 42, bold: true, color: O, lineHeight: 1.05 })),
      L('❌ Скучные лекции\n❌ Минимум практики\n❌ Нет контроля прогресса', 0.735, H({ size: 36, color: K, lineHeight: 1.2 }), 180, 720),
      T('Но у нас всё по-другому!', 0.8, CAV({ size: 46, color: O })) ] },
    { bg: PA, images: [Im(540, 0.18, 1080, 700), Im(840, 0.75, 150, 190, 3)], shapes: [Sh('rect', 720, 0.79, 520, 520, { fill: '#ffffff', strokeW: 3, stroke: O, radius: 10, rot: 2, under: true })], texts: [
      T('ЗАБОТА О КОМФОРТЕ —', 0.415, UNB({ size: 40, bold: true, color: O })),
      T('ГЛАВНАЯ ЦЕННОСТЬ', 0.455, UNB({ size: 40, bold: true, color: '#ffffff' }, fillPlate(O, 22, 12))),
      T('Для нас важнее всего, чтобы случился\nнастоящий match между учеником\nи преподавателем', 0.53, H({ size: 32, bold: true, color: K, lineHeight: 1.2 })),
      T('[ и это не пустые слова! ]', 0.6, H({ size: 30, color: O })),
      L('* здесь можно показать\nотзыв ученика', 0.8, CAV({ size: 38, color: K, lineHeight: 1 }), 50, 380, { rot: -4 }),
      L('ЗАНЯТИЯ\nВ НАШЕЙ ШКОЛЕ', 0.85, UNB({ size: 26, bold: true, color: O, lineHeight: 1.1 }), 520, 400, { rot: 2 }) ] },
    { bg: PA, images: [Im(540, 0.86, 1080, 540)], shapes: [Sh('line', 540, 0.33, 520, 3, { fill: O }), Sh('rect', 540, 0.47, 860, 270, { fill: '#ffffff', strokeW: 1, stroke: '#dddddd', rot: -1 })], texts: [logo(B),
      T('Мы также заботимся\nо комфорте преподавателей!', 0.29, H({ size: 38, color: K, lineHeight: 1.2 })),
      T('Счастливый преподаватель =\nдовольный и продуктивный\nученик', 0.47, UNB({ size: 40, bold: true, color: O, lineHeight: 1.15 }), { rot: -1 }),
      T('Поэтому каждую неделю наши\nпреподаватели встречаются, чтобы\nдавать ученикам максимум пользы', 0.63, H({ size: 32, color: K, lineHeight: 1.25 })) ] },
    { bg: PA, images: [Im(540, 0.8, 820, 640)], shapes: [Sh('rect', 240, 0.265, 150, 50, { fill: '#d9c7a3', opacity: 0.85, rot: -8 })], texts: [logo(B),
      L('ДЕЙСТВИЕ №1', 0.3, UNB({ size: 40, bold: true, color: B }, Object.assign(fillPlate('#ffffff', 4, 22), { plateStroke: 1, plateStrokeColor: '#c9d3ea' })), 90, 520),
      T('3 стакана новой лексики', 0.4, UNB({ size: 42, bold: true, color: B })),
      T('смешать с щепоткой\nкрасивых материалов', 0.46, H({ size: 38, color: B, lineHeight: 1.15 })),
      T('чтобы учиться было ещё приятнее', 0.53, CAV({ size: 44, color: B })) ] },
    { bg: PA, images: [Im(540, 0.78, 700, 600)], texts: [logo(B),
      T('если смешать все\nингредиенты, выйдет', 0.3, H({ size: 40, color: K, lineHeight: 1.2 })),
      T('групповые и парные\nуроки в нашей школе', 0.39, UNB({ size: 42, bold: true, color: B, lineHeight: 1.15 })),
      T('🔗 ЗАПИСАТЬСЯ', 0.48, H({ size: 34, bold: true, color: K }, Object.assign(fillPlate('#ffffff', 14, 22), { plateStroke: 1, plateStrokeColor: '#dddddd' }))),
      T('оставляй заявку сейчас,\nчтобы начать как можно скорее', 0.56, CAV({ size: 44, color: B, lineHeight: 1 })) ] },
  ] });
}

S.TEMPLATES = [...CAR, ...ST, ...S.TEMPLATES];
})();
