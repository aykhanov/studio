// Редактор каруселей и обложек в стиле Графионики
'use strict';
(() => {
const S = window.S;
const { $, $$, clone } = S;

Konva.hitOnDragEnabled = true;
Konva.captureTouchEventsEnabled = true;

// ---------- Форматы, шрифты, стили ----------
const FORMATS = {
  reel: { w: 1080, h: 1920, label: '9×16', name: 'Reels / Stories 9:16' },
  r23: { w: 1080, h: 1620, label: '2×3', name: '2:3' },
  r34: { w: 1080, h: 1440, label: '3×4', name: '3:4' },
  post: { w: 1080, h: 1350, label: '4×5', name: 'Пост 4:5' },
  sq: { w: 1080, h: 1080, label: '1×1', name: 'Квадрат 1:1' },
  r54: { w: 1080, h: 864, label: '5×4', name: '5:4' },
  r43: { w: 1080, h: 810, label: '4×3', name: '4:3' },
  r32: { w: 1080, h: 720, label: '3×2', name: '3:2' },
  r169: { w: 1080, h: 608, label: '16×9', name: '16:9' },
};
// свой формат: ключ вида c1200x628 — пропорции сохраняются, ширина холста 1080
function getFmt(key) {
  if (FORMATS[key]) return FORMATS[key];
  const m = /^c(\d+)x(\d+)$/.exec(key || '');
  if (m) {
    const a = +m[1], b = +m[2];
    return (FORMATS[key] = { w: 1080, h: Math.max(200, Math.min(4000, Math.round(1080 * b / a))), label: a + '×' + b, name: 'Свой ' + a + '×' + b });
  }
  return FORMATS.post;
}
S.getFmt = getFmt;
let fmtKey = 'post', fmt = FORMATS.post;

const SYSTEM_FONTS = [
  { name: 'Системный', css: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif' },
  { name: 'Helvetica Neue', css: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { name: 'Avenir Next', css: '"Avenir Next", Avenir, -apple-system, sans-serif' },
  { name: 'Georgia', css: 'Georgia, "Times New Roman", serif' },
  { name: 'Times New Roman', css: '"Times New Roman", Times, serif' },
  { name: 'Courier New', css: '"Courier New", Courier, monospace' },
  { name: 'Montserrat', css: '"Montserrat", -apple-system, sans-serif' },
  { name: 'Unbounded', css: '"Unbounded", -apple-system, sans-serif' },
  { name: 'Comfortaa', css: '"Comfortaa", -apple-system, sans-serif' },
  { name: 'Playfair Display', css: '"Playfair Display", Georgia, serif' },
  { name: 'Marck Script', css: '"Marck Script", cursive' },
  { name: 'Caveat', css: '"Caveat", cursive' },
];
let customFonts = [];
const fontCss = name => `"${name}", -apple-system, sans-serif`;
const allFonts = () => [...customFonts.map(n => ({ name: n, css: fontCss(n), custom: true })), ...SYSTEM_FONTS];
const fontName = css => { const f = allFonts().find(x => x.css === css); return f ? f.name : (css.match(/"([^"]+)"/) || [, 'Шрифт'])[1]; };
let favFonts = S.ls.get('favFonts', []);

const SWATCHES = ['#ffffff', '#000000', '#f5e6d3', '#ffd60a', '#ff6b6b', '#ff9fb2', '#64d2ff', '#30d158', '#bf5af2'];
const DEFAULT_STYLE = {
  fontFamily: SYSTEM_FONTS[0].css, bold: true, italic: false, align: 'center',
  size: 96, lineHeight: 1.15, spacing: 0,
  fillType: 'color', color: '#ffffff', color2: '#ffd60a', gradDir: 'v', opacity: 1,
  strokeW: 0, strokeColor: '#000000',
  shadow: 0, shadowDist: 0, shadowX: 0, shadowOpacity: 0.75, shadowColor: '#000000',
  blur: 0,
  plate: false, plateColor: '#000000', plateOpacity: 0.6, plateRadius: 24, platePad: 28, plateBlur: 0, plateStroke: 0, plateStrokeColor: '#ffffff',
};
const BUILTIN_PRESETS = [
  { name: 'Заголовок', st: { size: 112, bold: true, shadow: 24, shadowDist: 6, shadowOpacity: 0.6 } },
  { name: 'На плашке', st: { size: 64, bold: true, plate: true, plateColor: '#000000', plateOpacity: 0.55 } },
  { name: 'Светлая плашка', st: { size: 64, bold: true, color: '#111111', plate: true, plateColor: '#ffffff', plateOpacity: 0.9, plateRadius: 60 } },
  { name: 'Этикетка', st: { size: 72, bold: true, color: '#ffffff', plate: true, plateColor: '#f2a7c6', plateOpacity: 1, plateRadius: 0, platePad: 24, dots: true } },
  { name: 'Неон', st: { size: 104, bold: true, color: '#ffffff', shadow: 40, shadowDist: 0, shadowOpacity: 1, shadowColor: '#ff3bd4' } },
  { name: 'Контур', st: { size: 120, bold: true, fillType: 'none', strokeW: 4, strokeColor: '#ffffff' } },
  { name: 'Градиент', st: { size: 120, bold: true, fillType: 'gradient', color: '#ffd60a', color2: '#ff3b8d' } },
];
let userPresets = S.ls.get('presets', []);
let favColors = S.ls.get('favColors', []);

// ---------- Сцена ----------
const wrap = $('canvasWrap');
const stage = new Konva.Stage({ container: 'stage', width: 100, height: 100 });
const layer = new Konva.Layer();
const ui = new Konva.Layer({ listening: false });
stage.add(layer, ui);
const bg = new Konva.Rect({ x: 0, y: 0, width: fmt.w, height: fmt.h, fill: '#ffffff', name: 'bg' });
const overlay = new Konva.Rect({ x: 0, y: 0, width: fmt.w, height: fmt.h, fill: '#000', opacity: 0, listening: false });
const tr = new Konva.Transformer({
  anchorSize: 24, anchorCornerRadius: 12, anchorStroke: '#ffb800', anchorFill: '#fff', anchorStrokeWidth: 2,
  borderStroke: '#ffb800', borderStrokeWidth: 1.5, padding: 6, keepRatio: true,
  enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  rotateAnchorOffset: 36, rotationSnaps: [0, 90, 180, 270], rotationSnapTolerance: 4,
});
layer.add(bg, overlay, tr);
const guideV = new Konva.Line({ points: [0, 0, 0, 0], stroke: '#ff2d8a', strokeWidth: 1.5, dash: [8, 6], visible: false, strokeScaleEnabled: false });
const gridGroup = new Konva.Group({ visible: false });
const guideGroup = new Konva.Group();
ui.add(gridGroup, guideV, guideGroup);

// ---------- Привязка объектов (умные направляющие) ----------
let snapOn = S.ls.get('snap', true);
{ const sb = document.querySelector('[data-tool=snap]'); if (sb) sb.classList.toggle('active', snapOn); }
const isSnapItem = n => n && (n.hasName('textItem') || n.hasName('imgItem') || n.hasName('shapeItem'));
// видимая рамка объекта в координатах слайда (у текста — сам текст или плашка, а не вся ширина поля)
function itemRect(n) {
  let loc;
  if (n.hasName('textItem')) {
    const st = n.getAttr('st'), txt = n.findOne('.txt'), plate = n.findOne('.plate');
    if (st.plate) loc = { x: plate.x(), y: plate.y(), w: plate.width(), h: plate.height() };
    else {
      const pad = 10, lines = txt.textArr || [], lw = lines.length ? Math.max(...lines.map(l => l.width)) : 0, boxW = n.getAttr('boxW');
      const x0 = st.align === 'left' ? pad : st.align === 'right' ? boxW - pad - lw : (boxW - lw) / 2;
      loc = { x: x0, y: pad, w: lw, h: Math.max(1, txt.height() - pad * 2) };
    }
    const t = n.getTransform();
    const pts = [[loc.x, loc.y], [loc.x + loc.w, loc.y], [loc.x, loc.y + loc.h], [loc.x + loc.w, loc.y + loc.h]].map(([x, y]) => t.point({ x, y }));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  const r = n.getClientRect({ relativeTo: layer, skipShadow: true, skipStroke: false });
  return { x: r.x, y: r.y, w: r.width, h: r.height };
}
function clearGuides() { guideGroup.destroyChildren(); ui.batchDraw(); }
function drawGuide(vertical, pos, from, to) {
  guideGroup.add(new Konva.Line({ points: vertical ? [pos, from, pos, to] : [from, pos, to, pos], stroke: '#ff2d8a', strokeWidth: 1.5, dash: [8, 6], strokeScaleEnabled: false, listening: false }));
}
layer.on('dragmove', e => {
  const n = e.target;
  if (!isSnapItem(n)) return;
  guideGroup.destroyChildren();
  if (!snapOn) { ui.batchDraw(); return; }
  const th = 8 / (stage.scaleX() || 1);   // «магнит» ≈ 8 пикселей экрана
  const r = itemRect(n);
  const xs = [r.x, r.x + r.w / 2, r.x + r.w], ys = [r.y, r.y + r.h / 2, r.y + r.h];
  // цели: края и центр слайда + края и центры других объектов
  const targets = [{ v: [0, fmt.w / 2, fmt.w], h: [0, fmt.h / 2, fmt.h], r: { x: 0, y: 0, w: fmt.w, h: fmt.h }, slide: true }];
  layer.getChildren(m => m !== n && isSnapItem(m) && m.visible()).forEach(m => {
    const q = itemRect(m); targets.push({ v: [q.x, q.x + q.w / 2, q.x + q.w], h: [q.y, q.y + q.h / 2, q.y + q.h], r: q });
  });
  let bx = null, by = null;
  targets.forEach(t => {
    t.v.forEach(tv => xs.forEach(sv => { const d = tv - sv; if (Math.abs(d) <= th && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, pos: tv, t }; }));
    t.h.forEach(th2 => ys.forEach(sv => { const d = th2 - sv; if (Math.abs(d) <= th && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, pos: th2, t }; }));
  });
  if (bx) n.x(n.x() + bx.d);
  if (by) n.y(n.y() + by.d);
  const r2 = itemRect(n);
  // рисуем все совпадения после привязки (их может быть несколько)
  const eps = 0.5, seenV = new Set(), seenH = new Set();
  targets.forEach(t => {
    t.v.forEach(tv => [r2.x, r2.x + r2.w / 2, r2.x + r2.w].forEach(sv => {
      if (Math.abs(tv - sv) > eps) return;
      const key = Math.round(tv) + (t.slide ? 's' : ''); if (seenV.has(key)) return; seenV.add(key);
      if (t.slide) drawGuide(true, tv, 0, fmt.h);
      else drawGuide(true, tv, Math.min(r2.y, t.r.y) - 20, Math.max(r2.y + r2.h, t.r.y + t.r.h) + 20);
    }));
    t.h.forEach(th2 => [r2.y, r2.y + r2.h / 2, r2.y + r2.h].forEach(sv => {
      if (Math.abs(th2 - sv) > eps) return;
      const key = Math.round(th2) + (t.slide ? 's' : ''); if (seenH.has(key)) return; seenH.add(key);
      if (t.slide) drawGuide(false, th2, 0, fmt.w);
      else drawGuide(false, th2, Math.min(r2.x, t.r.x) - 20, Math.max(r2.x + r2.w, t.r.x + t.r.w) + 20);
    }));
  });
  ui.batchDraw();
});
layer.on('dragend', () => clearGuides());

let photo = null, photoSrc = null, photoOrig = null;
let selected = null, editing = null;
let slides = [null], cur = 0, numbering = false, counter = null;
const ov = { dark: 0, darkMode: 'all' };
let gridOn = false;

function fit() {
  const W = wrap.clientWidth - 24, H = wrap.clientHeight - 24;
  if (W <= 0 || H <= 0) return;
  const s = Math.max(0.05, Math.min(W / fmt.w, H / fmt.h));
  stage.size({ width: Math.round(fmt.w * s), height: Math.round(fmt.h * s) });
  stage.scale({ x: s, y: s });
  layer.clip({ x: 0, y: 0, width: fmt.w, height: fmt.h });
  layer.batchDraw(); ui.batchDraw();
  if (editing) placeTA();
}
window.addEventListener('resize', () => requestAnimationFrame(fit));
function inSlideView(fn) {
  const keep = { w: stage.width(), h: stage.height(), s: stage.scaleX() };
  stage.size({ width: fmt.w, height: fmt.h }); stage.scale({ x: 1, y: 1 });
  try { return fn(); }
  finally { stage.size({ width: keep.w, height: keep.h }); stage.scale({ x: keep.s, y: keep.s }); }
}
function drawGrid() {
  gridGroup.destroyChildren();
  const add = pts => gridGroup.add(new Konva.Line({ points: pts, stroke: 'rgba(255,184,0,0.8)', strokeWidth: 1, strokeScaleEnabled: false }));
  [1, 2].forEach(i => { add([fmt.w * i / 3, 0, fmt.w * i / 3, fmt.h]); add([0, fmt.h * i / 3, fmt.w, fmt.h * i / 3]); });
  gridGroup.add(new Konva.Line({ points: [fmt.w / 2, 0, fmt.w / 2, fmt.h], stroke: 'rgba(255,45,138,0.6)', strokeWidth: 1, dash: [6, 6], strokeScaleEnabled: false }));
  gridGroup.add(new Konva.Line({ points: [0, fmt.h / 2, fmt.w, fmt.h / 2], stroke: 'rgba(255,45,138,0.6)', strokeWidth: 1, dash: [6, 6], strokeScaleEnabled: false }));
  // безопасная зона Reels/Stories
  if (fmtKey === 'reel') gridGroup.add(new Konva.Rect({ x: 60, y: 250, width: fmt.w - 120, height: fmt.h - 590, stroke: 'rgba(255,255,255,0.7)', dash: [10, 8], strokeWidth: 1, strokeScaleEnabled: false }));
  gridGroup.visible(gridOn);
  ui.batchDraw();
}

// ---------- Фото и затемнение ----------
function setPhotoCanvas(src, orig, attrs) {
  if (photo) { photo.destroy(); photo = null; }
  photoSrc = src; photoOrig = orig || src;
  if (!src) { syncBgPhotoBtn(); layer.batchDraw(); return; }
  photo = new Konva.Image({ image: src, width: src.width, height: src.height, offsetX: src.width / 2, offsetY: src.height / 2, draggable: true, name: 'photo', sceneFunc: smoothImageScene });
  layer.add(photo); photo.zIndex(1); syncBgPhotoBtn();
  if (attrs) photo.setAttrs(attrs); else coverFit();
  photo.on('dragstart', () => checkpoint());
  photo.on('dragend', () => { refreshPlates(); layer.batchDraw(); });
  layer.batchDraw();
}
function coverFit() {
  if (!photo) return;
  const s = Math.max(fmt.w / photo.width(), fmt.h / photo.height());
  photo.setAttrs({ x: fmt.w / 2, y: fmt.h / 2, scaleX: s, scaleY: s, rotation: 0 });
  layer.batchDraw();
}
function updateOverlay() {
  overlay.size({ width: fmt.w, height: fmt.h });
  const a = ov.dark / 100;
  if (ov.darkMode === 'all') { overlay.fillPriority('color'); overlay.opacity(a); }
  else {
    overlay.opacity(1); overlay.fillPriority('linear-gradient');
    const top = ov.darkMode === 'top';
    overlay.fillLinearGradientStartPoint({ x: 0, y: top ? fmt.h * 0.65 : fmt.h * 0.35 });
    overlay.fillLinearGradientEndPoint({ x: 0, y: top ? 0 : fmt.h });
    overlay.fillLinearGradientColorStops([0, 'rgba(0,0,0,0)', 1, `rgba(0,0,0,${Math.min(1, a * 1.15)})`]);
  }
  refreshPlates();
  layer.batchDraw();
}

// ---------- Текстовые блоки ----------
function createTextItem(st, text, pos, L = layer, f = fmt) {
  const g = new Konva.Group({ x: pos ? pos.x : f.w / 2, y: pos ? pos.y : f.h / 2, draggable: L === layer, name: 'textItem' });
  g.setAttr('st', Object.assign(clone(DEFAULT_STYLE), st || {}));
  g.setAttr('textValue', text == null ? 'Ваш текст' : text);
  g.setAttr('boxW', pos && pos.boxW ? pos.boxW : f.w * 0.84);
  const frost = new Konva.Image({ name: 'frost', listening: false, visible: false });
  const plate = new Konva.Rect({ name: 'plate', visible: false });
  const txt = new Konva.Text({ name: 'txt' });
  g.add(frost, plate, new Konva.Circle({ name: 'dot1', visible: false, listening: false }), new Konva.Circle({ name: 'dot2', visible: false, listening: false }), txt);
  if (L === layer) {
    let fr = 0;
    g.on('dragmove', () => {
      cancelAnimationFrame(fr); fr = requestAnimationFrame(() => renderFrost(g));
    });
    g.on('transform', () => { cancelAnimationFrame(fr); fr = requestAnimationFrame(() => renderFrost(g)); });
    g.on('dragstart transformstart', () => checkpoint());
    g.on('dragend', () => { clearGuides(); });
    tr.moveToTop();
  }
  L.add(g);
  renderItem(g, L === layer);
  return g;
}
function caseText(t, c) { return c === 'upper' ? t.toLocaleUpperCase('ru') : c === 'lower' ? t.toLocaleLowerCase('ru') : t; }
function renderItem(g, main = true) {
  const st = g.getAttr('st'), txt = g.findOne('.txt'), plate = g.findOne('.plate');
  const boxW = g.getAttr('boxW');
  const pad = st.plate ? st.platePad : 10;
  txt.clearCache();
  txt.setAttrs({
    text: caseText(g.getAttr('textValue') || ' ', st.tcase), width: boxW, padding: pad,
    fontFamily: st.fontFamily, fontSize: st.size, lineHeight: st.lineHeight, letterSpacing: st.spacing,
    fontStyle: [st.italic ? 'italic' : '', st.bold ? 'bold' : ''].join(' ').trim() || 'normal',
    align: st.align, opacity: st.opacity,
  });
  const h = txt.height();
  if (st.fillType === 'gradient') {
    txt.fillPriority('linear-gradient');
    txt.fillLinearGradientStartPoint({ x: 0, y: 0 });
    txt.fillLinearGradientEndPoint(st.gradDir === 'h' ? { x: boxW, y: 0 } : { x: 0, y: h });
    txt.fillLinearGradientColorStops([0, st.color, 1, st.color2]);
  } else { txt.fillPriority('color'); txt.fill(st.fillType === 'none' ? 'rgba(0,0,0,0)' : st.color); }
  txt.stroke(st.strokeW > 0 ? st.strokeColor : null);
  txt.strokeWidth(st.strokeW);
  txt.fillAfterStrokeEnabled(st.fillType !== 'none');
  const shadowOn = (st.shadow > 0 || st.shadowDist || st.shadowX) && st.shadowOpacity > 0;
  txt.shadowEnabled(!!shadowOn);
  txt.setAttrs({ shadowColor: st.shadowColor, shadowBlur: st.shadow, shadowOpacity: st.shadowOpacity, shadowOffset: { x: st.shadowX || 0, y: st.shadowDist || 0 }, shadowForStrokeEnabled: true });
  const lines = txt.textArr || [];
  const lw = lines.length ? Math.max(...lines.map(l => l.width)) : 0;
  const pw = Math.min(boxW, lw + pad * 2 + st.strokeW);
  const px = st.align === 'left' ? 0 : st.align === 'right' ? boxW - pw : (boxW - pw) / 2;
  plate.setAttrs({ visible: st.plate, x: px, y: 0, width: pw, height: h, fill: rgba(st.plateColor, st.plateOpacity), opacity: 1, cornerRadius: Math.min(st.plateRadius, h / 2, pw / 2),
    stroke: st.plateStroke > 0 ? st.plateStrokeColor : null, strokeWidth: st.plateStroke || 0 });
  const dotsOn = !!(st.plate && st.dots), dr = Math.max(8, st.size * 0.26), dc = st.dotColor || shade(st.plateColor, -0.12);
  [['dot1', px, 0], ['dot2', px + pw, h]].forEach(([nm, x, y]) => { const d = g.findOne('.' + nm); if (d) d.setAttrs({ visible: dotsOn, x, y, radius: dr, fill: dc }); });
  g.offset({ x: boxW / 2, y: h / 2 });
  if (st.blur > 0) {
    txt.filters([Konva.Filters.Blur]); txt.blurRadius(st.blur);
    txt.cache({ offset: st.blur * 2 + st.shadow + st.shadowDist + st.strokeW + 4, pixelRatio: 1 });
  } else txt.filters([]);
  if (main) { renderFrost(g); tr.forceUpdate(); layer.batchDraw(); }
}
function shade(hex, k) {
  const h = S.normHex(hex) || '#000000', n = parseInt(h.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
}
function rgba(hex, a) {
  const h = S.normHex(hex) || '#000000', n = parseInt(h.slice(1), 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}

// ---------- Фигуры и картинки-слои ----------
const DEFAULT_SHAPE = { kind: 'rect', w: 400, h: 240, fill: '#ffffff', fillOn: true, stroke: '#111111', strokeW: 0, radius: 24, opacity: 1 };
function createShapeItem(sh, pos, L = layer, f = fmt) {
  const g = new Konva.Group({ x: pos ? pos.x : f.w / 2, y: pos ? pos.y : f.h / 2, rotation: pos && pos.rotation || 0, draggable: L === layer, name: 'shapeItem' });
  g.setAttr('sh', Object.assign(clone(DEFAULT_SHAPE), sh || {}));
  L.add(g);
  renderShape(g);
  if (L === layer) {
    g.on('dragstart transformstart', () => checkpoint());
    g.on('transformend', () => {
      const s = g.getAttr('sh');
      if (s.kind === 'table' || s.kind === 'checklist') { s.w = Math.max(160, s.w * Math.abs(g.scaleX())); s.size = Math.max(12, Math.min(200, s.size * Math.abs(g.scaleY()))); }
      else { s.w = Math.max(4, s.w * Math.abs(g.scaleX())); s.h = Math.max(2, s.h * Math.abs(g.scaleY())); }
      g.scale({ x: 1, y: 1 }); renderShape(g);
    });
    tr.moveToTop();
  }
  return g;
}
function renderShape(g) {
  const s = g.getAttr('sh');
  g.destroyChildren();
  if (s.kind === 'table' || s.kind === 'checklist') {
    (s.kind === 'table' ? drawTable : drawChecklist)(g, s);
    g.offset({ x: s.w / 2, y: s.h / 2 });
    if (g.getLayer() === layer) { tr.forceUpdate(); layer.batchDraw(); }
    return;
  }
  const common = { fill: s.fillOn ? s.fill : null, stroke: s.strokeW > 0 ? s.stroke : null, strokeWidth: s.strokeW, opacity: s.opacity };
  let node;
  if (s.kind === 'ellipse') node = new Konva.Ellipse(Object.assign({ x: s.w / 2, y: s.h / 2, radiusX: s.w / 2, radiusY: s.h / 2 }, common));
  else if (s.kind === 'line') node = new Konva.Rect(Object.assign({ width: s.w, height: s.h, cornerRadius: s.h / 2 }, common));
  else node = new Konva.Rect(Object.assign({ width: s.w, height: s.h, cornerRadius: Math.min(s.radius, s.w / 2, s.h / 2) }, common));
  // невидимая подложка, чтобы за фигуру без заливки было удобно хвататься
  g.add(new Konva.Rect({ width: s.w, height: s.h, fill: 'rgba(0,0,0,0.001)' }), node);
  g.offset({ x: s.w / 2, y: s.h / 2 });
  if (g.getLayer() === layer) { tr.forceUpdate(); layer.batchDraw(); }
}
function createImageItem(c, pos, L = layer, f = fmt) {
  const cr = validCrop(pos && pos.crop, c), bw = cr ? cr.width : c.width, bh = cr ? cr.height : c.height;
  const sc = pos && pos.scale || Math.min(f.w * 0.6 / bw, f.h * 0.5 / bh);
  const n = new Konva.Image({ image: c, width: bw, height: bh, offsetX: bw / 2, offsetY: bh / 2,
    x: pos ? pos.x : f.w / 2, y: pos ? pos.y : f.h / 2, scaleX: sc, scaleY: sc, rotation: pos && pos.rotation || 0, draggable: L === layer, name: 'imgItem' });
  L.add(n);
  if (cr) n.setAttr('cropBox', cr);
  if (pos && pos.frame) n.setAttr('frame', pos.frame);
  applyFrame(n);
  if (L === layer) { n.on('dragstart transformstart', () => checkpoint()); n.on('transformend', () => { applyFrame(n); layer.batchDraw(); }); tr.moveToTop(); }
  return n;
}
// ---------- Кадр (обрезка без потери исходника) ----------
function validCrop(cr, c) {
  if (!cr || !c || !(cr.width > 1) || !(cr.height > 1)) return null;   // «нулевой» кадр из 1.8 = без кадра
  const x = Math.max(0, Math.min(c.width - 1, cr.x)), y = Math.max(0, Math.min(c.height - 1, cr.y));
  const w = Math.max(1, Math.min(c.width - x, cr.width)), h = Math.max(1, Math.min(c.height - y, cr.height));
  if (x <= 0 && y <= 0 && w >= c.width && h >= c.height) return null;
  return { x, y, width: w, height: h };
}
// применить кадр к слою: ширина на слайде сохраняется (при той же форме — и высота)
function setImageCrop(n, cr) {
  const c = n.image(), dispW = n.width() * n.scaleX();
  cr = validCrop(cr, c);
  const bw = cr ? cr.width : c.width, bh = cr ? cr.height : c.height, k = dispW / bw;
  n.setAttr('cropBox', cr);
  n.setAttrs({ width: bw, height: bh, offsetX: bw / 2, offsetY: bh / 2, scaleX: k, scaleY: k });
  applyFrame(n);
}
const CROP_ASPECTS = [['tpl', 'Как в шаблоне'], ['free', 'Свободно'], ['orig', 'Оригинал'], ['1:1', '1:1'], ['4:5', '4:5'], ['3:4', '3:4'], ['9:16', '9:16'], ['16:9', '16:9'], ['3:2', '3:2']];
const CE = { n: null, img: null, cr: null, aspect: 'tpl', tplAr: 1, box: null, ptrs: new Map(), drag: null };
function openCropEditor(n, afterReplace) {
  const img = n.image();
  if (img.__placeholder) { S.toast('Сначала поставьте своё фото — «Заменить»'); return; }
  CE.n = n; CE.img = img;
  const cur = n.getAttr('cropBox') || { x: 0, y: 0, width: img.width, height: img.height };
  CE.cr = Object.assign({}, cur);
  CE.tplAr = n.width() / n.height();
  CE.aspect = 'tpl';
  const chips = $('cropAspects'); chips.innerHTML = '';
  CROP_ASPECTS.forEach(([v, label]) => { const b = document.createElement('button'); b.dataset.v = v; b.textContent = label; chips.appendChild(b); });
  S.setSeg(chips, 'tpl');
  $('cropTitle').textContent = afterReplace ? 'Подгонка под место' : 'Кадр';
  $('cropModal').hidden = false;
  requestAnimationFrame(() => { layoutCrop(); drawCrop(); syncZoom(); });
}
function cropAr() {
  const a = CE.aspect, img = CE.img;
  if (a === 'tpl') return CE.tplAr;
  if (a === 'orig') return img.width / img.height;
  if (a === 'free') return CE.cr.width / CE.cr.height;
  const [x, y] = a.split(':').map(Number); return x / y;
}
// подогнать кадр под форму: центр тот же, максимум площади в пределах фото
function reshapeCrop(ar, keepZoom) {
  const img = CE.img, c = CE.cr, cx = c.x + c.width / 2, cy = c.y + c.height / 2;
  let w = keepZoom ? Math.sqrt(c.width * c.height * ar) : Math.min(img.width, img.height * ar), h = w / ar;
  if (w > img.width) { w = img.width; h = w / ar; } if (h > img.height) { h = img.height; w = h * ar; }
  CE.cr = clampCrop({ x: cx - w / 2, y: cy - h / 2, width: w, height: h });
}
function clampCrop(c) {
  const img = CE.img;
  c.width = Math.min(c.width, img.width); c.height = Math.min(c.height, img.height);
  c.x = Math.max(0, Math.min(img.width - c.width, c.x)); c.y = Math.max(0, Math.min(img.height - c.height, c.y));
  return c;
}
function layoutCrop() {
  const cv = $('cropCanvas'), wrap = cv.parentElement, dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = wrap.clientWidth, H = wrap.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  CE.dpr = dpr; CE.W = W; CE.H = H;
  const ar = CE.cr.width / CE.cr.height, pad = 28, mw = W - pad * 2, mh = H - pad * 2;
  let bw = mw, bh = bw / ar; if (bh > mh) { bh = mh; bw = bh * ar; }
  CE.box = { x: (W - bw) / 2, y: (H - bh) / 2, w: bw, h: bh };
}
function drawCrop() {
  const cv = $('cropCanvas'), g = cv.getContext('2d'), b = CE.box, c = CE.cr, s = b.w / c.width, img = CE.img;
  g.setTransform(CE.dpr, 0, 0, CE.dpr, 0, 0);
  g.clearRect(0, 0, CE.W, CE.H);
  const ix = b.x - c.x * s, iy = b.y - c.y * s;
  g.globalAlpha = 0.35; g.drawImage(img, ix, iy, img.width * s, img.height * s);
  g.globalAlpha = 1; g.save(); g.beginPath(); g.rect(b.x, b.y, b.w, b.h); g.clip();
  g.drawImage(img, ix, iy, img.width * s, img.height * s); g.restore();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
  for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(b.x + b.w * i / 3, b.y); g.lineTo(b.x + b.w * i / 3, b.y + b.h); g.moveTo(b.x, b.y + b.h * i / 3); g.lineTo(b.x + b.w, b.y + b.h * i / 3); g.stroke(); }
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(b.x, b.y, b.w, b.h);
  if (CE.aspect === 'free') {
    g.lineWidth = 5; const L = 22;
    [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.y + b.h, 1, -1], [b.x + b.w, b.y + b.h, -1, -1]].forEach(([x, y, dx, dy]) => { g.beginPath(); g.moveTo(x, y + dy * L); g.lineTo(x, y); g.lineTo(x + dx * L, y); g.stroke(); });
  }
}
function maxCropW() { const ar = CE.cr.width / CE.cr.height; return Math.min(CE.img.width, CE.img.height * ar); }
function syncZoom() { const z = maxCropW() / CE.cr.width; $('cropZoom').value = Math.round(Math.log(z) / Math.log(8) * 100); $('cropZoomOut').textContent = z.toFixed(1) + '×'; }
function zoomCrop(z) {   // z — увеличение относительно «всё фото помещается»
  const c = CE.cr, ar = c.width / c.height, cx = c.x + c.width / 2, cy = c.y + c.height / 2;
  const w = Math.max(20, maxCropW() / Math.max(1, z)), h = w / ar;
  CE.cr = clampCrop({ x: cx - w / 2, y: cy - h / 2, width: w, height: h });
  drawCrop(); syncZoom();
}
$('cropAspects').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  CE.aspect = b.dataset.v; S.setSeg($('cropAspects'), CE.aspect);
  if (CE.aspect !== 'free') reshapeCrop(cropAr(), true);
  layoutCrop(); drawCrop(); syncZoom();
});
$('cropZoom').addEventListener('input', () => zoomCrop(Math.pow(8, $('cropZoom').value / 100)));
$('cropReset').addEventListener('click', () => { CE.cr = { x: 0, y: 0, width: CE.img.width, height: CE.img.height }; if (CE.aspect !== 'free' && CE.aspect !== 'orig') reshapeCrop(cropAr()); layoutCrop(); drawCrop(); syncZoom(); });
(() => {
  const cv = $('cropCanvas');
  const hitCorner = (x, y) => {
    if (CE.aspect !== 'free') return null; const b = CE.box, r = 30;
    const cs = { tl: [b.x, b.y], tr: [b.x + b.w, b.y], bl: [b.x, b.y + b.h], br: [b.x + b.w, b.y + b.h] };
    for (const [k, [cx, cy]] of Object.entries(cs)) if (Math.abs(x - cx) < r && Math.abs(y - cy) < r) return k;
    return null;
  };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    const p = { x: e.offsetX, y: e.offsetY }; CE.ptrs.set(e.pointerId, p);
    if (CE.ptrs.size === 2) { const [a, b] = [...CE.ptrs.values()]; CE.drag = { pinch: Math.hypot(a.x - b.x, a.y - b.y), w: CE.cr.width }; return; }
    const corner = hitCorner(p.x, p.y);
    CE.drag = { x: p.x, y: p.y, cr: Object.assign({}, CE.cr), corner, s: CE.box.w / CE.cr.width, box: Object.assign({}, CE.box) };
  });
  cv.addEventListener('pointermove', e => {
    if (!CE.ptrs.has(e.pointerId) || !CE.drag) return;
    CE.ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const d = CE.drag;
    if (d.pinch && CE.ptrs.size === 2) {
      const [a, b] = [...CE.ptrs.values()], k = Math.hypot(a.x - b.x, a.y - b.y) / d.pinch;
      zoomCrop(maxCropW() / (d.w / k)); return;
    }
    if (d.pinch) return;
    const dx = e.offsetX - d.x, dy = e.offsetY - d.y;
    if (d.corner) {   // свободная обрезка: тянем угол рамки
      const c = Object.assign({}, d.cr), s = d.s, img = CE.img, min = 40;
      let x1 = c.x, y1 = c.y, x2 = c.x + c.width, y2 = c.y + c.height;
      if (d.corner.includes('l')) x1 = Math.max(0, Math.min(x2 - min, x1 + dx / s)); else x2 = Math.min(img.width, Math.max(x1 + min, x2 + dx / s));
      if (d.corner.includes('t')) y1 = Math.max(0, Math.min(y2 - min, y1 + dy / s)); else y2 = Math.min(img.height, Math.max(y1 + min, y2 + dy / s));
      CE.cr = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
      CE.box = { x: d.box.x + (x1 - d.cr.x) * s, y: d.box.y + (y1 - d.cr.y) * s, w: (x2 - x1) * s, h: (y2 - y1) * s };
      drawCrop(); return;
    }
    const s = CE.box.w / CE.cr.width;   // двигаем фото под рамкой
    CE.cr = clampCrop(Object.assign({}, d.cr, { x: d.cr.x - dx / s, y: d.cr.y - dy / s }));
    drawCrop();
  });
  const up = e => {
    CE.ptrs.delete(e.pointerId);
    if (CE.drag && CE.drag.corner) { layoutCrop(); drawCrop(); syncZoom(); }
    if (CE.ptrs.size === 0) CE.drag = null;
    else if (CE.ptrs.size === 1) { const [p] = [...CE.ptrs.values()]; CE.drag = { x: p.x, y: p.y, cr: Object.assign({}, CE.cr) }; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomCrop(maxCropW() / CE.cr.width * Math.exp(-e.deltaY * 0.002)); }, { passive: false });
  window.addEventListener('resize', () => { if (!$('cropModal').hidden) { layoutCrop(); drawCrop(); } });
})();
$('cropCancel').addEventListener('click', () => { $('cropModal').hidden = true; CE.n = null; });
$('cropDone').addEventListener('click', () => {
  const n = CE.n; $('cropModal').hidden = true; if (!n) return;
  checkpoint();
  setImageCrop(n, CE.cr);
  select(n); layer.batchDraw(); saveThumbSoon(); CE.n = null;
});

// Повёрнутые картинки: копия с прозрачной каймой — край сглаживается фильтрацией
// (Safari сам не сглаживает край повёрнутого drawImage).
const IMG_PAD = 2, IMG_PAD_MAX = 2048;
const padCache = new WeakMap();   // img → { key, c, inW, inH }
// pad — ширина прозрачной каймы в пикселях копии: на экране она должна быть не уже ~2 точек
function paddedCopy(img, sx, sy, sw, sh, devPerSrc) {
  // копия примерно в экранном размере (шаг масштаба ×1.41), иначе переход «фото → прозрачно» получается резким
  const q = Math.pow(Math.SQRT2, Math.ceil(Math.log(Math.max(1e-3, devPerSrc)) / Math.log(Math.SQRT2)));
  const k = Math.min(1, q, IMG_PAD_MAX / Math.max(sw, sh)), inW = Math.max(1, Math.round(sw * k)), inH = Math.max(1, Math.round(sh * k));
  const pad = IMG_PAD;
  const key = [sx, sy, sw, sh, inW, inH].map(Math.round).join();
  try {
    const c = document.createElement('canvas'); c.width = inW + pad * 2; c.height = inH + pad * 2;
    const cx = c.getContext('2d'); if (!cx) return null;
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(img, sx, sy, sw, sh, pad, pad, inW, inH);
    const r = { key, c, inW, inH, pad }; padCache.set(img, r); return r;
  } catch (_) { return null; }
}
function finishImage(ctx, shape, w, h) {
  if (shape.strokeEnabled() && shape.strokeWidth() > 0 && shape.stroke()) { ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.closePath(); ctx.strokeShape(shape); }
}
// Картинка: обычный drawImage (узоры на iPhone рисуют пусто), рамка — поверх края фото
function smoothImageScene(ctx, shape) {
  const img = shape.image(); if (!img) return;
  const w = shape.width(), h = shape.height(), iw = img.width || img.naturalWidth, ih = img.height || img.naturalHeight;
  if (!iw || !ih) return;
  const cr0 = shape.getAttr('cropBox'), cr = cr0 && cr0.width > 1 && cr0.height > 1 ? cr0 : null, sx = cr ? cr.x : 0, sy = cr ? cr.y : 0, sw = cr ? cr.width : iw, sh = cr ? cr.height : ih;
  const g = ctx._context;
  // повёрнутую картинку рисуем через копию с прозрачной каймой: край сглаживается и в Safari
  const rot = ((shape.getAbsoluteRotation ? shape.getAbsoluteRotation() : shape.rotation()) % 90 + 90) % 90;
  if (rot > 0.01 && rot < 89.99) {
    const m = g.getTransform ? g.getTransform() : null, devPerLocal = m ? Math.hypot(m.a, m.b) : 1;
    const pc = paddedCopy(img, sx, sy, sw, sh, devPerLocal * w / sw);
    if (pc) {
      const u = w / pc.inW, v = h / pc.inH;
      g.drawImage(pc.c, -pc.pad * u, -pc.pad * v, pc.c.width * u, pc.c.height * v);
      return finishImage(ctx, shape, w, h);
    }
  }
  g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  finishImage(ctx, shape, w, h);
}
const framedScene = smoothImageScene;
// рамка фото: часть самого слоя, двигается и поворачивается вместе с фото
function applyFrame(n) {
  const fr = n.getAttr('frame');
  if (fr && fr.w) { n.setAttrs({ stroke: fr.c, strokeWidth: fr.w / Math.abs(n.scaleX() || 1), strokeEnabled: true, lineJoin: 'miter' }); n.sceneFunc(framedScene); }
  else { n.strokeEnabled(false); n.sceneFunc(smoothImageScene); }
}
function setLocked(n, v) {
  n.setAttr('locked', !!v);
  n.draggable(!v);
  if (n === selected) applyTr();
}
const isLocked = n => !!(n && n.getAttr('locked'));

// матовое стекло под плашкой
let bgVersion = 0, bgCache = null;
function blurredBg(radius) {
  const key = bgVersion + ':' + fmtKey + ':' + radius;
  if (bgCache && bgCache.key === key) return bgCache.canvas;
  const k = 0.5;
  const hidden = layer.find('.textItem').filter(t => t.visible());
  hidden.forEach(t => t.visible(false));
  const trv = tr.visible(); tr.visible(false);
  const full = inSlideView(() => layer.toCanvas({ pixelRatio: k }));
  hidden.forEach(t => t.visible(true)); tr.visible(trv);
  bgCache = { key, canvas: S.fxUtil.gauss(full, Math.max(1, radius * k)) };
  return bgCache.canvas;
}
function renderFrost(g) {
  const st = g.getAttr('st'), plate = g.findOne('.plate');
  let holder = g.findOne('.frostHolder');
  const frost = g.findOne('.frost');
  if (!st.plate || st.plateBlur <= 0) { frost.visible(false); return; }
  const k = 0.5, blurred = blurredBg(st.plateBlur);
  const m = g.getTransform().copy();
  const corners = [[0, 0], [plate.width(), 0], [0, plate.height()], [plate.width(), plate.height()]].map(([x, y]) => m.point({ x: plate.x() + x, y: plate.y() + y }));
  const minX = Math.min(...corners.map(p => p.x)), minY = Math.min(...corners.map(p => p.y));
  const maxX = Math.max(...corners.map(p => p.x)), maxY = Math.max(...corners.map(p => p.y));
  const c = S.canvas((maxX - minX) * k, (maxY - minY) * k);
  c.getContext('2d').drawImage(blurred, -minX * k, -minY * k);
  const inv = m.copy().invert(), d = inv.decompose(), tl = inv.point({ x: minX, y: minY });
  frost.setAttrs({ visible: true, image: c, x: tl.x, y: tl.y, width: maxX - minX, height: maxY - minY, rotation: d.rotation, scaleX: d.scaleX, scaleY: d.scaleY });
  if (!holder) { holder = new Konva.Group({ name: 'frostHolder', listening: false }); g.add(holder); holder.zIndex(0); frost.moveTo(holder); }
  const p = { x: plate.x(), y: plate.y(), w: plate.width(), h: plate.height(), r: plate.cornerRadius() };
  holder.clipFunc(ctx => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, p.h, p.r); else ctx.rect(p.x, p.y, p.w, p.h); ctx.closePath(); });
  layer.batchDraw();
}
function refreshPlates() {
  bgVersion++;
  layer.find('.textItem').forEach(g => { const st = g.getAttr('st'); if (st.plate && st.plateBlur > 0) renderFrost(g); });
}

// ---------- Выбор ----------
const isText = () => !!selected && selected.hasName('textItem');
const isShape = () => !!selected && selected.hasName('shapeItem');
const isImg = () => !!selected && selected.hasName('imgItem');
function applyTr() {
  const n = selected;
  tr.nodes(n ? [n] : []);
  const lk = isLocked(n);
  tr.resizeEnabled(!lk); tr.rotateEnabled(!lk);
  tr.borderDash(lk ? [6, 4] : null);
  tr.keepRatio(!isShape());
  tr.enabledAnchors(isShape() ? ['top-left', 'top-center', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-center', 'bottom-right'] : ['top-left', 'top-right', 'bottom-left', 'bottom-right']);
  tr.moveToTop();
  syncLockButtons();
  layer.batchDraw();
}
function syncLockButtons() {
  const lk = isLocked(selected);
  $$('.toolrow [data-tool=lock]').forEach(b => { b.classList.toggle('active', lk); b.lastChild.textContent = lk ? 'Открепить' : 'Закрепить'; b.querySelector('span').textContent = lk ? '🔒' : '🔓'; });
}
function select(node) {
  selected = node;
  applyTr();
  const t = isText();
  document.body.classList.toggle('has-text', t);
  document.body.classList.toggle('has-shape', isShape());
  document.body.classList.toggle('has-data', isShape() && ['table', 'checklist'].includes(selected.getAttr('sh').kind));
  document.body.classList.toggle('has-img', isImg());
  if (!t && ['font', 'color', 'style', 'align', 'presets'].includes(sheetName)) closeSheet();
  if (!isShape() && sheetName === 'shape') closeSheet();
  if (isShape()) syncShapeControls();
  if (t) syncTextControls();
  syncSwatches();
  layer.batchDraw();
}
let lastTap = { node: null, t: 0 };
stage.on('click tap', e => {
  if (picking) { const k = picking; picking = null; const pos = stage.getPointerPosition(); if (pos) { const c = pickColorAt(pos); applyColor(k, c); S.toast('Цвет ' + c.toUpperCase()); openColorSheet(k); } return; }
  const n = e.target;
  if (n.getParent() && n.getParent().className === 'Transformer') return;
  if (editing) { finishEdit(); return; }
  if (n === stage || n === bg || n === overlay) { select(null); closeSheet(); return; }
  const shp = n.findAncestor('.shapeItem');
  if (shp) { select(shp); return; }
  if (n.hasName('imgItem')) { select(n); return; }
  const item = n.findAncestor('.textItem');
  if (item) {
    const now = Date.now();
    if (selected === item && lastTap.node === item && now - lastTap.t < 1500) startEdit(item);
    else select(item);
    lastTap = { node: item, t: now };
  } else if (n.hasName('photo')) { select(n); }
});
stage.on('dbltap dblclick', e => { const item = e.target.findAncestor && e.target.findAncestor('.textItem'); if (item) startEdit(item); });

// два пальца: масштаб и поворот выбранного (или фото)
let pinch = null;
const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
const ang = t => Math.atan2(t[1].clientY - t[0].clientY, t[1].clientX - t[0].clientX) * 180 / Math.PI;
stage.on('touchstart', e => {
  const t = e.evt.touches;
  if (t.length !== 2 || editing) return;
  const n = selected || photo;
  if (!n || isLocked(n)) return;
  e.evt.preventDefault();
  if (n.isDragging()) n.stopDrag();
  n.draggable(false);
  checkpoint();
  pinch = { n, d: dist(t), a: ang(t), s: n.scaleX(), r: n.rotation() };
});
stage.on('touchmove', e => {
  const t = e.evt.touches;
  if (!pinch || t.length < 2) return;
  e.evt.preventDefault();
  const s = Math.max(0.05, pinch.s * dist(t) / pinch.d);
  pinch.n.scale({ x: s, y: s });
  let r = pinch.r + (ang(t) - pinch.a);
  const m = ((r % 90) + 90) % 90;
  if (m < 3) r -= m; else if (m > 87) r += 90 - m;
  pinch.n.rotation(r);
  if (pinch.n.hasName('textItem')) renderFrost(pinch.n);
  layer.batchDraw();
});
stage.on('touchend touchcancel', e => {
  if (pinch && e.evt.touches.length < 2) {
    pinch.n.draggable(true);
    if (pinch.n.hasName('shapeItem') || pinch.n.hasName('imgItem')) pinch.n.fire('transformend');
    if (!pinch.n.hasName('textItem')) refreshPlates();
    pinch = null;
  }
});

// ---------- История (отмена / повтор) ----------
let hist = [], redoStack = [], lastCp = 0;
function deckState() {
  return {
    cur, fmtKey, numbering,
    slides: slides.map((s, i) => {
      const x = i === cur ? snapshot(false) : s;
      return x ? Object.assign({}, x, { texts: clone(x.texts || []), shapes: clone(x.shapes || []), images: (x.images || []).map(o => Object.assign({}, o)), photo: x.photo ? Object.assign({}, x.photo, { attrs: Object.assign({}, x.photo.attrs) }) : null, thumb: i === cur ? (s && s.thumb) : x.thumb }) : null;
    }),
  };
}
function checkpoint() {
  hist.push(deckState()); if (hist.length > 40) hist.shift();
  redoStack = []; lastCp = Date.now(); syncUndo();
}
function checkpointSoon() { if (Date.now() - lastCp > 700) checkpoint(); else lastCp = Date.now(); }
function applyDeck(d) {
  if (d.fmtKey !== fmtKey) { fmtKey = d.fmtKey; fmt = getFmt(fmtKey); bg.size({ width: fmt.w, height: fmt.h }); $('edFormat').textContent = fmt.label; drawGrid(); }
  slides = d.slides; cur = d.cur; numbering = d.numbering;
  restore(slides[cur]); fit(); renderBar(); syncUndo();
}
function syncUndo() { $('edUndo').disabled = !hist.length; $('edRedo').disabled = !redoStack.length; }
$('edUndo').addEventListener('click', () => { if (editing) finishEdit(); const d = hist.pop(); if (!d) return; redoStack.push(deckState()); applyDeck(d); });
$('edRedo').addEventListener('click', () => { if (editing) finishEdit(); const d = redoStack.pop(); if (!d) return; hist.push(deckState()); applyDeck(d); });

// ---------- Нижние шторки ----------
let sheetName = null;
const SHEET_TITLES = { table: 'Таблица', checklist: 'Чек-лист', shapes: 'Фигуры', shape: 'Фигура: цвет и обводка', photo: 'Фото', bg: 'Фон', fx: 'Эффекты', tpl: 'Шаблон слайда', slides: 'Слайды', font: 'Шрифт', color: 'Цвет текста', style: 'Тень, плашка, размытие', align: 'Размер и выравнивание', presets: 'Пресеты стиля', layers: 'Слои', format: 'Формат' };
function openSheet(name) {
  if (sheetName === name) { closeSheet(); return; }
  sheetName = name;
  $('sheet').hidden = false;
  document.body.classList.add('sheet-open');
  $('sheetTitle').textContent = SHEET_TITLES[name] || '';
  $$('#sheet [data-sheet]').forEach(s => s.hidden = s.dataset.sheet !== name);
  $$('.toolrow button[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === name));
  if (name === 'layers') renderLayers();
  if (name === 'font') renderFontList();
  if (name === 'presets') renderPresets();
  if (name === 'slides') S.setSeg($('numberingSeg'), numbering ? 'on' : 'off');
  if (name === 'bg') syncBgControls();
  if (name === 'photo') syncPhotoSheet();
  if (name === 'format') S.setSeg($('formatSeg'), fmtKey);
  if (name === 'table') { buildTableEditor(); S.setSeg($('tblFill'), selected && selected.getAttr('sh') && selected.getAttr('sh').fillOn ? 'on' : 'off'); syncSwatches(); }
  if (name === 'checklist') { buildCheckEditor(); syncSwatches(); }
  if (name === 'shape') syncShapeControls();
  if (name === 'style') { showStyleTab(styleTab); syncPad(); }
  if (isText()) syncTextControls();
  syncSwatches();
  requestAnimationFrame(fit);
}
function closeSheet() {
  sheetName = null; $('sheet').hidden = true;
  document.body.classList.remove('sheet-open');
  $$('.toolrow button[data-tool]').forEach(b => b.classList.remove('on'));
  requestAnimationFrame(fit);
}
$('sheetClose').addEventListener('click', closeSheet);
$$('.toolrow button[data-tool]').forEach(b => b.addEventListener('click', () => {
  const t = b.dataset.tool;
  if (t === 'text') { addText(); return; }
  if (t === 'snap') { snapOn = !snapOn; S.ls.set('snap', snapOn); b.classList.toggle('active', snapOn); S.toast(snapOn ? 'Привязка включена' : 'Привязка выключена'); return; }
  if (t === 'grid') { gridOn = !gridOn; gridGroup.visible(gridOn); ui.batchDraw(); b.classList.toggle('active', gridOn); return; }
  if (t === 'edit') { if (isText()) startEdit(selected); return; }
  if (t === 'dup') { dupItem(); return; }
  if (t === 'del') { delItem(); return; }
  if (t === 'lock') { if (selected) { checkpoint(); setLocked(selected, !isLocked(selected)); S.toast(isLocked(selected) ? 'Слой закреплён — его нельзя сдвинуть' : 'Слой откреплён'); } return; }
  if (t === 'paste') { pasteFromClipboard(); return; }
  if (t === 'imgcut') { runFxOn('cutout'); return; }
  if (t === 'imgreplace') { replaceImage(); return; }
  if (t === 'imgcrop') { if (isImg()) openCropEditor(selected); return; }
  if (t === 'data') { openDataSheet(); return; }
  if (t === 'copy') { copyItem(); return; }
  if (t === 'bgdel') { removeBgPhoto(); return; }
  if (t === 'case') {
    if (!isText()) return;
    const order = ['none', 'upper', 'lower'], c = selected.getAttr('st').tcase || 'none', nx = order[(order.indexOf(c) + 1) % 3];
    setStyle({ tcase: nx });
    S.toast(nx === 'upper' ? 'ВСЕ БОЛЬШИЕ' : nx === 'lower' ? 'все маленькие' : 'Как написано');
    return;
  }
  if (t === 'frame') {
    if (!isImg()) return;
    checkpoint();
    const fr = selected.getAttr('frame'), opts = [null, { c: '#ffffff', w: 22 }, { c: '#f7f2e8', w: 22 }, { c: '#111111', w: 14 }];
    const i = opts.findIndex(o => (o ? o.c : null) === (fr ? fr.c : null));
    const nx = opts[(i + 1) % opts.length];
    selected.setAttr('frame', nx); applyFrame(selected); layer.batchDraw(); saveThumbSoon();
    S.toast(nx ? 'Рамка' : 'Без рамки');
    return;
  }
  if (t === 'done') { select(null); closeSheet(); return; }
  openSheet(t);
}));

// универсальная привязка элементов управления стилем текста (data-k)
function setStyle(patch) {
  if (!isText()) return;
  checkpointSoon();
  Object.assign(selected.getAttr('st'), patch);
  renderItem(selected);
  syncFlags();
  S.ls.set('lastStyle', selected.getAttr('st'));
  if (editing) placeTA();
}
$$('#sheet [data-k]').forEach(el => {
  const k = el.dataset.k, div = +(el.dataset.div || 1);
  if (el.classList.contains('seg')) S.segment(el, v => setStyle({ [k]: v === 'true' ? true : v === 'false' ? false : v }));
  else el.addEventListener('input', () => {
    const v = el.type === 'range' ? +el.value / div : el.value;
    const out = el.parentElement.querySelector('output'); if (out) out.textContent = el.value;
    setStyle({ [k]: v });
  });
});
$$('#sheet [data-toggle]').forEach(b => b.addEventListener('click', () => {
  if (!isText()) return;
  const k = b.dataset.toggle; setStyle({ [k]: !selected.getAttr('st')[k] });
  b.classList.toggle('on', selected.getAttr('st')[k]);
}));
function syncFlags() {
  if (!isText()) return;
  const st = selected.getAttr('st');
  $('sheet').dataset.fill = st.fillType; $('sheet').dataset.plate = String(st.plate);
}
function syncTextControls() {
  if (!isText()) return;
  const st = selected.getAttr('st');
  $$('#sheet [data-k]').forEach(el => {
    const k = el.dataset.k, div = +(el.dataset.div || 1);
    if (el.classList.contains('seg')) S.setSeg(el, st[k]);
    else if (el.type === 'range') { el.value = Math.round(st[k] * div); const out = el.parentElement.querySelector('output'); if (out) out.textContent = el.value; }
    else el.value = st[k];
  });
  $$('#sheet [data-toggle]').forEach(b => b.classList.toggle('on', !!st[b.dataset.toggle]));
  syncFlags();
  syncSwatches();
  if (sheetName === 'style') syncPad();
}
// ---------- Тень: пресеты + джойстик ----------
let styleTab = 'shadow';
function showStyleTab(v) {
  styleTab = v;
  S.setSeg($('styleTabs'), v);
  $$('#sheet [data-stab]').forEach(x => x.hidden = x.dataset.stab !== v);
}
S.segment($('styleTabs'), v => showStyleTab(v));
const SHADOW_PRESETS = {
  none: { shadow: 0, shadowDist: 0, shadowX: 0 },
  soft: { shadow: 26, shadowDist: 8, shadowX: 0, shadowOpacity: 0.55, shadowColor: '#000000' },
  hard: { shadow: 0, shadowDist: 8, shadowX: 8, shadowOpacity: 1 },
  drop: { shadow: 6, shadowDist: 16, shadowX: 0, shadowOpacity: 0.8, shadowColor: '#000000' },
  glow: { shadow: 40, shadowDist: 0, shadowX: 0, shadowOpacity: 1 },
  outline: { shadow: 3, shadowDist: 0, shadowX: 0, shadowOpacity: 1, shadowColor: '#000000' },
};
$$('[data-shadow]').forEach(b => b.addEventListener('click', () => {
  if (!isText()) return;
  const st = selected.getAttr('st'), k = b.dataset.shadow;
  const p = Object.assign({}, SHADOW_PRESETS[k]);
  if (k === 'glow') p.shadowColor = st.fillType === 'color' && st.color.toLowerCase() !== '#ffffff' ? st.color : '#ff3bd4';
  if (k === 'hard') p.shadowColor = st.color.toLowerCase() === '#000000' || st.color.toLowerCase() === '#111111' ? '#ff3b30' : '#000000';
  setStyle(p); syncTextControls(); syncPad();
  $$('[data-shadow]').forEach(x => x.classList.toggle('on', x === b));
}));
const PAD_MAX = 40;
function syncPad() {
  if (!isText()) return;
  const st = selected.getAttr('st');
  const k = $('shadowKnob');
  k.style.left = (50 + (st.shadowX || 0) / PAD_MAX * 50) + '%';
  k.style.top = (50 + (st.shadowDist || 0) / PAD_MAX * 50) + '%';
  $('padVal').textContent = `${Math.round(st.shadowX || 0)}, ${Math.round(st.shadowDist || 0)}`;
}
(() => {
  const pad = $('shadowPad'); let on = false;
  const set = e => {
    const b = pad.getBoundingClientRect();
    let x = ((e.clientX - b.left) / b.width - 0.5) * 2 * PAD_MAX, y = ((e.clientY - b.top) / b.height - 0.5) * 2 * PAD_MAX;
    x = Math.max(-PAD_MAX, Math.min(PAD_MAX, x)); y = Math.max(-PAD_MAX, Math.min(PAD_MAX, y));
    if (Math.abs(x) < 2) x = 0; if (Math.abs(y) < 2) y = 0;
    const st = selected.getAttr('st');
    const patch = { shadowX: Math.round(x), shadowDist: Math.round(y) };
    if (!(st.shadowOpacity > 0)) patch.shadowOpacity = 0.8;
    setStyle(patch); syncPad();
  };
  pad.addEventListener('pointerdown', e => { if (!isText()) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); on = true; checkpoint(); set(e); });
  pad.addEventListener('pointermove', e => { if (on) set(e); });
  pad.addEventListener('pointerup', () => { on = false; }); pad.addEventListener('pointercancel', () => { on = false; });
})();

// ---------- Действия с текстом ----------
function addText(st) {
  checkpoint();
  const base = st || Object.assign({}, S.ls.get('lastStyle', null) || {}, { blur: 0 });
  const g = createTextItem(base, 'Ваш текст');
  select(g);
  startEdit(g, true);
  return g;
}
function dupText() {
  if (!isText()) return;
  checkpoint();
  const s = selected;
  const g = createTextItem(clone(s.getAttr('st')), s.getAttr('textValue'), { x: s.x() + 40, y: s.y() + 40, boxW: s.getAttr('boxW') });
  g.scale(s.scale()); g.rotation(s.rotation()); renderItem(g);
  select(g);
}
function delText() { if (!isText()) return; checkpoint(); const s = selected; select(null); s.destroy(); layer.batchDraw(); }
function dupItem() {
  if (isText()) return dupText();
  if (!selected || selected === photo) return;
  checkpoint();
  const s = selected; let n;
  if (isShape()) n = createShapeItem(clone(s.getAttr('sh')), { x: s.x() + 40, y: s.y() + 40, rotation: s.rotation() });
  else n = createImageItem(s.image(), { x: s.x() + 40, y: s.y() + 40, scale: s.scaleX(), rotation: s.rotation(), frame: s.getAttr('frame'), crop: s.getAttr('cropBox') });
  select(n);
}
function delItem() {
  if (!selected) return;
  checkpoint(); const s = selected; select(null);
  if (s === photo) setPhotoCanvas(null); else s.destroy();
  layer.batchDraw();
}

// ---------- Таблица и чек-лист ----------
const DATA_FONT = SYSTEM_FONTS[0].css;
function measure(text, width, size, bold, font) {
  const t = new Konva.Text({ text: text || ' ', width, fontSize: size, fontFamily: font || DATA_FONT, fontStyle: bold ? 'bold' : 'normal', lineHeight: 1.2, wrap: 'word' });
  const h = t.height(); t.destroy(); return h;
}
function drawTable(g, s) {
  const rows = s.cells.length, cols = s.cells[0].length, pad = s.size * 0.5, cw = s.w / cols, lw = Math.max(2, s.size * 0.06);
  const rh = s.cells.map((row, r) => Math.max(...row.map(c => measure(c, cw - pad * 2, s.size, s.header && r === 0, s.font))) + pad * 2);
  s.h = rh.reduce((a, b) => a + b, 0);
  g.add(new Konva.Rect({ width: s.w, height: s.h, fill: s.fillOn ? s.fill : 'rgba(0,0,0,0.001)', cornerRadius: Math.min(s.radius || 0, s.w / 2, s.h / 2), opacity: s.opacity }));
  const grp = new Konva.Group({ opacity: s.opacity }); g.add(grp);
  let y = 0;
  s.cells.forEach((row, r) => {
    row.forEach((c, k) => grp.add(new Konva.Text({ x: k * cw + pad, y: y + pad, width: cw - pad * 2, height: rh[r] - pad * 2, text: c, fontSize: s.size, fontFamily: s.font || DATA_FONT, fontStyle: s.header && r === 0 ? 'bold' : 'normal', lineHeight: 1.2, fill: s.color, wrap: 'word', align: s.align || 'left', verticalAlign: s.valign || 'top' })));
    y += rh[r];
    if (r < rows - 1) grp.add(new Konva.Rect({ x: 0, y: y - lw / 2, width: s.w, height: lw, fill: s.stroke }));
  });
  for (let k = 1; k < cols; k++) grp.add(new Konva.Rect({ x: k * cw - lw / 2, y: 0, width: lw, height: s.h, fill: s.stroke }));
  if (s.border !== false) grp.add(new Konva.Rect({ width: s.w, height: s.h, stroke: s.stroke, strokeWidth: lw, cornerRadius: Math.min(s.radius || 0, s.w / 2, s.h / 2) }));
}
function drawChecklist(g, s) {
  const d = s.size * 1.1, gap = s.size * 0.45, tx = d + s.size * 0.5, tw = Math.max(40, s.w - tx), step = s.size * 0.55;
  let y = 0;
  const grp = new Konva.Group({ opacity: s.opacity });
  s.items.forEach(it => {
    const h = measure(it.t, tw, s.size, false, s.font), cy = y + Math.max(d, s.size * 1.2) / 2;
    if (it.d) {
      grp.add(new Konva.Circle({ x: d / 2, y: cy, radius: d / 2, fill: s.check }));
      grp.add(new Konva.Line({ points: [d * 0.27, cy + d * 0.01, d * 0.44, cy + d * 0.17, d * 0.74, cy - d * 0.17], stroke: '#ffffff', strokeWidth: d * 0.1, lineCap: 'round', lineJoin: 'round' }));
    } else grp.add(new Konva.Circle({ x: d / 2, y: cy, radius: d / 2 - d * 0.04, stroke: s.ring || '#c7c7cc', strokeWidth: d * 0.08 }));
    grp.add(new Konva.Text({ x: tx, y: cy - s.size * 0.6, width: tw, text: it.t, fontSize: s.size, fontFamily: s.font || DATA_FONT, lineHeight: 1.2, fill: it.d && s.dim ? shade(s.color, 0.5) : s.color, wrap: 'word' }));
    y += Math.max(d, h) + step;
    void gap;
  });
  s.h = Math.max(d, y - step);
  g.add(new Konva.Rect({ width: s.w, height: s.h, fill: 'rgba(0,0,0,0.001)' }), grp);
}
const isData = () => isShape() && ['table', 'checklist'].includes(selected.getAttr('sh').kind);
function openDataSheet() {
  if (!isData()) return;
  const k = selected.getAttr('sh').kind;
  openSheet(k === 'table' ? 'table' : 'checklist');
}
function buildTableEditor() {
  if (!isData()) return;
  const s = selected.getAttr('sh'), box = $('tblGrid');
  $('tblRows').textContent = s.cells.length; $('tblCols').textContent = s.cells[0].length;
  $('tblSize').value = Math.round(s.size); $('tblSizeOut').textContent = Math.round(s.size);
  S.setSeg($('tblHeader'), s.header ? 'on' : 'off');
  S.setSeg($('tblAlign'), s.align || 'left'); S.setSeg($('tblVAlign'), s.valign || 'top');
  box.style.gridTemplateColumns = `repeat(${s.cells[0].length}, minmax(70px, 1fr))`;
  box.innerHTML = '';
  s.cells.forEach((row, r) => row.forEach((c, k) => {
    const i = document.createElement('input'); i.value = c; i.className = r === 0 && s.header ? 'hd' : '';
    i.addEventListener('focus', () => checkpointSoon());
    i.addEventListener('input', () => { s.cells[r][k] = i.value; renderShape(selected); saveThumbSoon(); });
    box.appendChild(i);
  }));
}
function tableResize(dr, dc) {
  if (!isData()) return;
  checkpoint();
  const s = selected.getAttr('sh');
  if (dr > 0) s.cells.push(s.cells[0].map(() => ''));
  if (dr < 0 && s.cells.length > 1) s.cells.pop();
  if (dc > 0) s.cells.forEach(r => r.push(''));
  if (dc < 0 && s.cells[0].length > 1) s.cells.forEach(r => r.pop());
  renderShape(selected); buildTableEditor(); saveThumbSoon();
}
$('tblRowAdd').addEventListener('click', () => tableResize(1, 0));
$('tblRowDel').addEventListener('click', () => tableResize(-1, 0));
$('tblColAdd').addEventListener('click', () => tableResize(0, 1));
$('tblColDel').addEventListener('click', () => tableResize(0, -1));
$('tblSize').addEventListener('input', () => { $('tblSizeOut').textContent = $('tblSize').value; setShape({ size: +$('tblSize').value }); });
S.segment($('tblHeader'), v => { setShape({ header: v === 'on' }); buildTableEditor(); });
S.segment($('tblFill'), v => setShape({ fillOn: v === 'on' }));
S.segment($('tblAlign'), v => setShape({ align: v }));
S.segment($('tblVAlign'), v => setShape({ valign: v }));
function buildCheckEditor() {
  if (!isData()) return;
  const s = selected.getAttr('sh'), box = $('chkList');
  $('chkSize').value = Math.round(s.size); $('chkSizeOut').textContent = Math.round(s.size);
  box.innerHTML = '';
  s.items.forEach((it, i) => {
    const row = document.createElement('div'); row.className = 'chkRow';
    const b = document.createElement('button'); b.className = 'chkBox' + (it.d ? ' on' : ''); b.type = 'button';
    b.addEventListener('click', () => { checkpoint(); it.d = !it.d; b.classList.toggle('on', it.d); renderShape(selected); saveThumbSoon(); });
    const inp = document.createElement('input'); inp.value = it.t;
    inp.addEventListener('focus', () => checkpointSoon());
    inp.addEventListener('input', () => { it.t = inp.value; renderShape(selected); saveThumbSoon(); });
    const del = document.createElement('button'); del.className = 'chkDel'; del.type = 'button'; del.textContent = '×';
    del.addEventListener('click', () => { if (s.items.length < 2) return; checkpoint(); s.items.splice(i, 1); renderShape(selected); buildCheckEditor(); saveThumbSoon(); });
    row.append(b, inp, del); box.appendChild(row);
  });
}
$('chkAdd').addEventListener('click', () => {
  if (!isData()) return; checkpoint();
  selected.getAttr('sh').items.push({ t: 'Новый пункт', d: false });
  renderShape(selected); buildCheckEditor(); saveThumbSoon();
  const ins = $$('#chkList input'); const last = ins[ins.length - 1]; if (last) { last.focus(); last.select(); }
});
$('chkSize').addEventListener('input', () => { $('chkSizeOut').textContent = $('chkSize').value; setShape({ size: +$('chkSize').value }); });

// ---------- Фигуры: добавить и настроить ----------
const SHAPE_PRESETS = {
  rect: { kind: 'rect', w: 520, h: 320, radius: 0, fill: '#ffffff', fillOn: true },
  round: { kind: 'rect', w: 520, h: 320, radius: 40, fill: '#ffffff', fillOn: true },
  pill: { kind: 'rect', w: 520, h: 110, radius: 55, fill: '#111111', fillOn: true },
  frame: { kind: 'rect', w: 640, h: 800, radius: 0, fillOn: false, strokeW: 4, stroke: '#ffffff' },
  outline: { kind: 'rect', w: 520, h: 110, radius: 55, fillOn: false, strokeW: 4, stroke: '#111111' },
  circle: { kind: 'ellipse', w: 300, h: 300, fill: '#ff3b30', fillOn: true },
  ring: { kind: 'ellipse', w: 360, h: 200, fillOn: false, strokeW: 5, stroke: '#c8242b' },
  line: { kind: 'line', w: 700, h: 4, fill: '#111111', fillOn: true },
  table: { kind: 'table', w: 860, h: 300, size: 34, color: '#111111', stroke: '#c7c7cc', fill: '#ffffff', fillOn: true, radius: 16, header: true,
    cells: [['Услуга', 'Срок', 'Цена'], ['Консультация', '1 день', '5 000 ₽'], ['Сопровождение', '1 месяц', '30 000 ₽']] },
  checklist: { kind: 'checklist', w: 760, h: 300, size: 44, color: '#111111', check: '#f2b500', fillOn: false,
    items: [{ t: 'Первый пункт', d: true }, { t: 'Второй пункт', d: false }, { t: 'Третий пункт', d: false }] },
};
$$('[data-addshape]').forEach(b => b.addEventListener('click', () => {
  checkpoint();
  const n = createShapeItem(clone(SHAPE_PRESETS[b.dataset.addshape]));
  select(n);
  if (isData()) openDataSheet(); else openSheet('shape');
}));
function syncShapeControls() {
  if (!isShape()) return;
  const sh = selected.getAttr('sh');
  $('shStrokeW').value = sh.strokeW; $('shStrokeWOut').textContent = sh.strokeW;
  $('shRadius').value = sh.radius; $('shRadiusOut').textContent = Math.round(sh.radius);
  $('shOpacity').value = Math.round(sh.opacity * 100); $('shOpacityOut').textContent = Math.round(sh.opacity * 100);
  S.setSeg($('shFillOn'), sh.fillOn ? 'on' : 'off');
  syncSwatches();
}
function setShape(patch) { if (!isShape()) return; checkpointSoon(); Object.assign(selected.getAttr('sh'), patch); renderShape(selected); }
$('shStrokeW').addEventListener('input', () => { $('shStrokeWOut').textContent = $('shStrokeW').value; setShape({ strokeW: +$('shStrokeW').value }); });
$('shRadius').addEventListener('input', () => { $('shRadiusOut').textContent = $('shRadius').value; setShape({ radius: +$('shRadius').value }); });
$('shOpacity').addEventListener('input', () => { $('shOpacityOut').textContent = $('shOpacity').value; setShape({ opacity: +$('shOpacity').value / 100 }); });
S.segment($('shFillOn'), v => setShape({ fillOn: v === 'on' }));

// ---------- Редактирование текста прямо на слайде ----------
const ta = $('inlineText');
let editOrig = '';
function startEdit(g, fresh) {
  if (editing) finishEdit();
  if (!fresh) checkpoint();
  editing = g; editOrig = g.getAttr('textValue');
  select(g);
  closeSheet();
  tr.nodes([]);
  g.findOne('.txt').visible(false); layer.batchDraw();
  document.body.classList.add('editing');
  ta.value = g.getAttr('textValue');
  ta.hidden = false;
  requestAnimationFrame(() => {
    fit(); placeTA();
    ta.focus();
    if (fresh) ta.select();
  });
  renderChips();
  $('vSize').value = g.getAttr('st').size;
  $('teFontName').textContent = fontName(g.getAttr('st').fontFamily);
  syncFavStar();
}
function placeTA() {
  if (!editing) return;
  const g = editing, st = g.getAttr('st'), txt = g.findOne('.txt');
  const sr = stage.container().getBoundingClientRect(), wr = wrap.getBoundingClientRect();
  const p = txt.getAbsolutePosition();
  const sc = g.getAbsoluteScale().x;
  const pad = (st.plate ? st.platePad : 10) * sc;
  Object.assign(ta.style, {
    left: (sr.left - wr.left + p.x) + 'px', top: (sr.top - wr.top + p.y) + 'px',
    width: (g.getAttr('boxW') * sc) + 'px', padding: pad + 'px',
    fontFamily: st.fontFamily, fontSize: (st.size * sc) + 'px', lineHeight: st.lineHeight,
    letterSpacing: (st.spacing * sc) + 'px', fontWeight: st.bold ? '700' : '400', fontStyle: st.italic ? 'italic' : 'normal',
    textTransform: st.tcase === 'upper' ? 'uppercase' : st.tcase === 'lower' ? 'lowercase' : 'none',
    textAlign: st.align, color: st.fillType === 'none' ? st.strokeColor : st.color,
    transform: `rotate(${g.getAbsoluteRotation()}deg)`,
  });
  ta.style.height = 'auto';
  ta.style.height = ta.scrollHeight + 'px';
}
ta.addEventListener('input', () => {
  if (!editing) return;
  editing.setAttr('textValue', ta.value);
  renderItem(editing);
  editing.findOne('.txt').visible(false);
  placeTA();
});
function finishEdit(cancel) {
  if (!editing) return;
  const g = editing; editing = null;
  if (cancel) { g.setAttr('textValue', editOrig); }
  if (!(g.getAttr('textValue') || '').trim()) { g.destroy(); selected = null; tr.nodes([]); }
  else { g.findOne('.txt').visible(true); renderItem(g); }
  ta.hidden = true; ta.blur();
  document.body.classList.remove('editing');
  requestAnimationFrame(fit);
  if (g.getParent()) select(g); else select(null);
  layer.batchDraw();
}
ta.addEventListener('blur', () => setTimeout(() => {
  if (!editing) return;
  const a = document.activeElement;
  if (a === ta || (a && (a.closest('#edTextBar') || a.closest('#fontChips') || a.closest('#vSizeWrap')))) return;
  if (keepEdit) return;
  finishEdit();
}, 150));
let keepEdit = false;
['edTextBar', 'fontChips', 'vSizeWrap'].forEach(id => {
  $(id).addEventListener('pointerdown', e => { keepEdit = true; if (id !== 'vSizeWrap') e.preventDefault(); });
});
document.addEventListener('pointerup', () => { if (keepEdit) { keepEdit = false; if (editing && document.activeElement !== ta) ta.focus(); } });
$('teDone').addEventListener('click', () => finishEdit());
$('teCancel').addEventListener('click', () => finishEdit(true));
$('vSize').addEventListener('input', () => { if (editing) setStyle({ size: +$('vSize').value }); });
$('teFav').addEventListener('click', () => {
  if (!isText()) return;
  const f = selected.getAttr('st').fontFamily;
  favFonts = favFonts.includes(f) ? favFonts.filter(x => x !== f) : [f, ...favFonts];
  S.ls.set('favFonts', favFonts); syncFavStar(); renderChips();
});
function syncFavStar() { if (isText()) $('teFav').classList.toggle('on', favFonts.includes(selected.getAttr('st').fontFamily)); }
// лента шрифтов над клавиатурой
function renderChips() {
  const box = $('fontChips'); box.innerHTML = '';
  const curF = isText() ? selected.getAttr('st').fontFamily : null;
  const list = allFonts().sort((a, b) => (favFonts.includes(b.css) ? 1 : 0) - (favFonts.includes(a.css) ? 1 : 0));
  list.forEach(f => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip' + (f.css === curF ? ' on' : '');
    b.innerHTML = '<span>Aa</span>' + (favFonts.includes(f.css) ? '<i>★</i>' : '');
    b.querySelector('span').style.fontFamily = f.css;
    b.title = f.name;
    b.addEventListener('click', () => { setStyle({ fontFamily: f.css }); $('teFontName').textContent = f.name; renderChips(); syncFavStar(); });
    box.appendChild(b);
  });
  const up = document.createElement('button');
  up.type = 'button'; up.className = 'chip add'; up.textContent = '+';
  up.addEventListener('click', () => $('fontInput').click());
  box.appendChild(up);
}
// клавиатура iOS: держим ленту шрифтов над ней
if (window.visualViewport) {
  const vv = window.visualViewport;
  const onVV = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', kb + 'px');
    if (editing) placeTA();
  };
  vv.addEventListener('resize', onVV); vv.addEventListener('scroll', onVV);
}

// ---------- Шрифты ----------
function renderFontList() {
  const box = $('fontList'); box.innerHTML = '';
  const curF = isText() ? selected.getAttr('st').fontFamily : null;
  const list = allFonts().sort((a, b) => (favFonts.includes(b.css) ? 1 : 0) - (favFonts.includes(a.css) ? 1 : 0));
  list.forEach(f => {
    const row = document.createElement('div');
    row.className = 'fontRow' + (f.css === curF ? ' on' : '');
    const name = document.createElement('span'); name.className = 'fn'; name.textContent = f.name; name.style.fontFamily = f.css;
    const star = document.createElement('button'); star.className = 'star' + (favFonts.includes(f.css) ? ' on' : ''); star.textContent = '★';
    star.addEventListener('click', e => { e.stopPropagation(); favFonts = favFonts.includes(f.css) ? favFonts.filter(x => x !== f.css) : [f.css, ...favFonts]; S.ls.set('favFonts', favFonts); renderFontList(); });
    row.append(name, star);
    if (f.custom) {
      const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕';
      x.addEventListener('click', e => { e.stopPropagation(); removeFont(f.name); });
      row.appendChild(x);
    }
    row.addEventListener('click', () => { setStyle({ fontFamily: f.css }); renderFontList(); });
    box.appendChild(row);
  });
}
$('fontUpload').addEventListener('click', () => $('fontInput').click());
async function registerFont(name, buf) { const ff = new FontFace(name, buf); await ff.load(); document.fonts.add(ff); }
async function addFontFiles(files) {
  let last = null;
  for (const file of files) {
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) { alert('Это не файл шрифта: ' + file.name + '\nНужен TTF или OTF.'); continue; }
    const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/["\\]/g, '').trim() || 'Шрифт';
    const buf = await file.arrayBuffer();
    try { await registerFont(name, buf.slice(0)); } catch (_) { alert('Не удалось открыть шрифт: ' + file.name); continue; }
    try { await S.idb.put({ name, data: buf }, 'fonts'); } catch (_) {}
    if (!customFonts.includes(name)) customFonts.push(name);
    customFonts.sort((a, b) => a.localeCompare(b));
    last = name;
  }
  if (!last) return;
  if (isText()) setStyle({ fontFamily: fontCss(last) });
  layer.find('.textItem').forEach(g => renderItem(g));
  if (sheetName === 'font') renderFontList();
  if (editing) { renderChips(); $('teFontName').textContent = last; }
  S.toast('Шрифт «' + last + '» добавлен');
}
async function removeFont(name) {
  if (!confirm(`Удалить шрифт «${name}» из приложения?`)) return;
  try { await S.idb.del(name, 'fonts'); } catch (_) {}
  customFonts = customFonts.filter(n => n !== name);
  renderFontList();
}
$('fontInput').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addFontFiles(f); });
S.loadFonts = async () => {
  try {
    const all = await S.idb.all('fonts');
    for (const f of all || []) { try { await registerFont(f.name, f.data.slice(0)); if (!customFonts.includes(f.name)) customFonts.push(f.name); } catch (_) {} }
    customFonts.sort((a, b) => a.localeCompare(b));
  } catch (_) {}
};

// ---------- Цвета ----------
const PALETTE = (() => {
  const out = ['#ffffff', '#e5e5ea', '#c7c7cc', '#8e8e93', '#636366', '#3a3a3c', '#1c1c1e', '#000000', '#f5e6d3', '#e3cbb0', '#c49a6c', '#7a5230'];
  const hues = [0, 18, 32, 46, 58, 95, 145, 175, 198, 220, 262, 305];
  [[95, 88], [90, 75], [85, 62], [78, 50], [72, 38], [65, 26]].forEach(([s, l]) => hues.forEach(h => out.push(S.hslHex(h, s, l))));
  return out;
})();
function currentColor(k) {
  if (k === 'bg') return bg.fill();
  if (k === 'shFill') return isShape() ? selected.getAttr('sh').fill : '#ffffff';
  if (k === 'shStroke') return isShape() ? selected.getAttr('sh').stroke : '#111111';
  if (k === 'shLine') return isShape() ? selected.getAttr('sh').stroke : '#c7c7cc';
  if (k === 'shText') return isShape() ? selected.getAttr('sh').color : '#111111';
  if (k === 'shCheck') return isShape() ? selected.getAttr('sh').check : '#f2b500';
  return isText() ? selected.getAttr('st')[k] : DEFAULT_STYLE[k];
}
function applyColor(k, c) {
  if (k === 'bg') { checkpointSoon(); bg.fill(c); refreshPlates(); layer.batchDraw(); }
  else if (k === 'shFill') { setShape({ fill: c, fillOn: true }); syncShapeControls(); if (isData()) S.setSeg($('tblFill'), 'on'); }
  else if (k === 'shText') { setShape({ color: c }); syncSwatches(); }
  else if (k === 'shCheck') { setShape({ check: c }); syncSwatches(); }
  else if (k === 'shLine') { setShape({ stroke: c }); syncSwatches(); }
  else if (k === 'shStroke') { setShape(Object.assign({ stroke: c }, isShape() && !selected.getAttr('sh').strokeW ? { strokeW: 4 } : {})); syncShapeControls(); }
  else {
    const patch = { [k]: c };
    if (k === 'color' && isText() && selected.getAttr('st').fillType === 'none') patch.fillType = 'color';
    if (k === 'shadowColor' && isText() && !(selected.getAttr('st').shadow > 0 || selected.getAttr('st').shadowDist > 0)) Object.assign(patch, { shadow: 24, shadowDist: 6 });
    setStyle(patch); syncTextControls();
  }
  syncSwatches();
}
function renderSwatchRows() {
  $$('[data-swatch]').forEach(row => {
    const k = row.dataset.swatch;
    $$('button', row).forEach(b => b.remove());
    const lbl = row.querySelector('.lbl');
    (favColors.length ? favColors : SWATCHES).slice(0, 8).forEach(c => {
      const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.dataset.c = c; row.appendChild(b);
    });
    const p = document.createElement('button'); p.type = 'button'; p.className = 'palBtn'; p.innerHTML = '<i></i>Ещё';
    p.addEventListener('click', () => openColorSheet(k));
    row.appendChild(p);
    if (lbl) row.prepend(lbl);
  });
  syncSwatches();
}
function syncSwatches() {
  $$('[data-swatch]').forEach(row => { const i = row.querySelector('.palBtn i'); if (i) i.style.background = currentColor(row.dataset.swatch) || '#fff'; });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-swatch] button[data-c]');
  if (b) applyColor(b.closest('[data-swatch]').dataset.swatch, b.dataset.c);
});
let csKey = null, picking = null;
function openColorSheet(k) { csKey = k; renderColorSheet(); $('colorSheet').hidden = false; }
function renderColorSheet() {
  const curC = (currentColor(csKey) || '#ffffff').toLowerCase();
  $('csPreview').style.background = curC;
  if (document.activeElement !== $('csHex')) $('csHex').value = curC.toUpperCase();
  $('csNative').value = S.normHex(curC) || '#ffffff';
  const mk = (c, box, withX) => {
    const b = document.createElement('button'); b.type = 'button'; b.style.background = c;
    if (c.toLowerCase() === curC) b.classList.add('sel');
    b.addEventListener('click', () => { applyColor(csKey, c); renderColorSheet(); });
    if (withX) {
      const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕';
      x.addEventListener('click', ev => { ev.stopPropagation(); favColors = favColors.filter(f => f !== c); S.ls.set('favColors', favColors); renderSwatchRows(); renderColorSheet(); });
      b.appendChild(x);
    }
    box.appendChild(b);
  };
  $('csFav').innerHTML = ''; favColors.forEach(c => mk(c, $('csFav'), true));
  $('csGrid').innerHTML = ''; PALETTE.forEach(c => mk(c, $('csGrid')));
  $('csAddFav').disabled = favColors.includes(curC);
  $('csAddFav').textContent = favColors.includes(curC) ? '♥ Этот цвет уже в избранном' : '♥ Добавить текущий цвет в избранное';
}
$('csHex').addEventListener('input', () => { const c = S.normHex($('csHex').value); if (c) { applyColor(csKey, c); renderColorSheet(); } });
$('csNative').addEventListener('input', () => { applyColor(csKey, $('csNative').value); renderColorSheet(); });
$('csAddFav').addEventListener('click', () => {
  const c = (currentColor(csKey) || '').toLowerCase();
  if (!S.normHex(c) || favColors.includes(c)) return;
  favColors.unshift(c); favColors = favColors.slice(0, 24); S.ls.set('favColors', favColors);
  renderSwatchRows(); renderColorSheet();
});
$('csDone').addEventListener('click', () => { $('colorSheet').hidden = true; });
$('csPick').addEventListener('click', () => { picking = csKey; $('colorSheet').hidden = true; S.toast('Нажмите на слайд — цвет возьмётся оттуда'); });
function pickColorAt(pos) {
  const trv = tr.visible(); tr.visible(false); layer.draw();
  const canvas = layer.getCanvas(), pr = canvas.getPixelRatio();
  const d = canvas.getContext()._context.getImageData(Math.round(pos.x * pr), Math.round(pos.y * pr), 1, 1).data;
  tr.visible(trv); layer.draw();
  return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('');
}

// ---------- Пресеты ----------
function presetChip(p, onDelete) {
  const st = Object.assign(clone(DEFAULT_STYLE), p.st);
  const b = document.createElement('button'); b.className = 'preset'; b.type = 'button';
  const label = document.createElement('span'); label.textContent = p.name;
  Object.assign(label.style, { fontFamily: st.fontFamily, fontWeight: st.bold ? '700' : '400', fontStyle: st.italic ? 'italic' : 'normal' });
  if (st.fillType === 'none') { label.style.color = 'transparent'; label.style.webkitTextStroke = `1px ${st.strokeColor === '#ffffff' ? '#333' : st.strokeColor}`; }
  else label.style.color = st.color === '#ffffff' && !st.plate ? '#111' : st.color;
  if (st.fillType === 'gradient') { label.style.backgroundImage = `linear-gradient(${st.gradDir === 'h' ? '90deg' : '180deg'}, ${st.color}, ${st.color2})`; label.style.webkitBackgroundClip = 'text'; label.style.color = 'transparent'; }
  if (st.shadow > 0 || st.shadowDist > 0) label.style.textShadow = `0 ${st.shadowDist / 4}px ${st.shadow / 4}px ${st.shadowColor}`;
  if (st.plate) b.style.background = st.plateColor;
  b.appendChild(label);
  if (onDelete) { const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕'; x.addEventListener('click', e => { e.stopPropagation(); onDelete(); }); b.appendChild(x); }
  b.addEventListener('click', () => {
    if (isText()) {
      checkpoint();
      const keep = selected.getAttr('st');
      selected.setAttr('st', Object.assign(clone(DEFAULT_STYLE), clone(p.st)));
      if (!p.st.fontFamily) selected.getAttr('st').fontFamily = keep.fontFamily;
      if (p.st.tcase == null) selected.getAttr('st').tcase = keep.tcase;  // регистр не трогаем
      renderItem(selected); syncTextControls();
    } else addText(clone(p.st));
  });
  return b;
}
function renderPresets() {
  const box = $('presetsList'); box.innerHTML = '';
  userPresets.forEach((p, i) => box.appendChild(presetChip(p, () => {
    if (!confirm(`Удалить пресет «${p.name}»?`)) return;
    userPresets.splice(i, 1); S.ls.set('presets', userPresets); renderPresets();
  })));
  BUILTIN_PRESETS.forEach(p => box.appendChild(presetChip(p)));
}
$('savePresetBtn').addEventListener('click', () => {
  if (!isText()) return;
  const name = (prompt('Название пресета', 'Мой стиль') || '').trim();
  if (!name) return;
  userPresets.unshift({ name, st: clone(selected.getAttr('st')) }); S.ls.set('presets', userPresets); renderPresets();
});

// ---------- Слои ----------
const isItem = n => n.hasName('textItem') || n.hasName('photo') || n.hasName('imgItem') || n.hasName('shapeItem');
function layerName(n) {
  if (n.hasName('photo')) return '🖼 Фон-фото';
  if (n.hasName('imgItem')) return '🏞 Картинка';
  if (n.hasName('shapeItem')) return ({ rect: '▭ Прямоугольник', ellipse: '◯ Круг', line: '— Линия', table: '▦ Таблица', checklist: '☑ Чек-лист' })[n.getAttr('sh').kind] || '▭ Фигура';
  return 'T  ' + (n.getAttr('textValue') || '').replace(/\n/g, ' ').slice(0, 26);
}
function renderLayers() {
  const box = $('layersList'); box.innerHTML = '';
  const items = layer.getChildren(isItem).slice().reverse();
  if (!items.length) { box.innerHTML = '<p class="hint">На слайде пока ничего нет</p>'; return; }
  items.forEach(n => {
    const row = document.createElement('div'); row.className = 'layerRow' + (n === selected ? ' on' : '') + (isLocked(n) ? ' locked' : '');
    const name = document.createElement('span'); name.textContent = layerName(n);
    const lock = document.createElement('button'); lock.textContent = isLocked(n) ? '🔒' : '🔓'; lock.title = 'Закрепить';
    const up = document.createElement('button'); up.textContent = '↑';
    const down = document.createElement('button'); down.textContent = '↓';
    const del = document.createElement('button'); del.textContent = '✕'; del.className = 'danger';
    lock.addEventListener('click', e => { e.stopPropagation(); checkpoint(); setLocked(n, !isLocked(n)); renderLayers(); });
    up.addEventListener('click', e => { e.stopPropagation(); checkpoint(); n.moveUp(); tr.moveToTop(); if (counter) counter.moveToTop(); layer.batchDraw(); renderLayers(); });
    down.addEventListener('click', e => { e.stopPropagation(); checkpoint(); if (n.zIndex() > 2) n.moveDown(); layer.batchDraw(); renderLayers(); });
    del.addEventListener('click', e => { e.stopPropagation(); checkpoint(); if (n === selected) select(null); if (n === photo) { setPhotoCanvas(null); } else n.destroy(); layer.batchDraw(); renderLayers(); });
    row.append(name, lock, up, down, del);
    row.addEventListener('click', () => { select(n); renderLayers(); });
    box.appendChild(row);
  });
}
$('edLayers').addEventListener('click', () => openSheet('layers'));

// ---------- Фото: шторка ----------
function syncPhotoSheet() {
  const has = !!photo;
  $('phPick').textContent = has ? 'Заменить фото' : 'Выбрать фото';
  $$('#sheet [data-sheet="photo"] .needPhoto').forEach(b => b.disabled = !has);
}
$('phPick').addEventListener('click', async () => {
  const c = await S.pickPhoto(); if (!c) return;
  checkpoint(); setPhotoCanvas(c, c); refreshPlates(); syncPhotoSheet(); saveThumbSoon();
});
$('phFit').addEventListener('click', () => { if (!photo) return; checkpoint(); coverFit(); refreshPlates(); });
$('phOrig').addEventListener('click', () => { if (!photo || photoOrig === photoSrc) return; checkpoint(); const a = photo.getAttrs(); setPhotoCanvas(photoOrig, photoOrig, { x: a.x, y: a.y, scaleX: a.scaleX, scaleY: a.scaleY, rotation: a.rotation }); refreshPlates(); });
function removeBgPhoto() {
  if (!photo) { S.toast('Фонового фото нет'); return; }
  checkpoint(); if (selected === photo) select(null);
  const wasPh = photoSrc && photoSrc.__placeholder;
  setPhotoCanvas(null);
  if (wasPh && ov.dark) { ov.dark = 0; updateOverlay(); syncBgControls(); }
  refreshPlates(); syncPhotoSheet(); syncBgPhotoBtn(); saveThumbSoon();
  S.toast('Фоновое фото убрано — остался цвет фона');
}
function syncBgPhotoBtn() { document.body.classList.toggle('has-photo', !!photo); }
$('phRemove').addEventListener('click', removeBgPhoto);
$('bgPhotoDel').addEventListener('click', removeBgPhoto);
$('phStretch').addEventListener('click', () => stretchPhoto());
$$('[data-fxgroup]').forEach(b => b.addEventListener('click', () => runFxOn(b.dataset.fxgroup)));
function runFxOn(g) {
  const target = isImg() ? selected : photo;
  if (!target || (target === photo && photoSrc.__placeholder)) { S.toast('Сначала выберите фото'); return; }
  const src = target.image();
  const a = target.getAttrs(), keep = { x: a.x, y: a.y, scaleX: a.scaleX, scaleY: a.scaleY, rotation: a.rotation };
  saveCurrent();
  S.ptool.start(g, src, {
    returnTo: 'editor', doneLabel: '✓',
    onDone: out => {
      S.show('editor');
      checkpoint();
      const k = src.width / out.width;
      if (target === photo) setPhotoCanvas(out, photoOrig, Object.assign({}, keep, { scaleX: keep.scaleX * k, scaleY: keep.scaleY * k }));
      else if (target.getLayer()) { target.image(out); target.setAttrs({ width: out.width, height: out.height, offsetX: out.width / 2, offsetY: out.height / 2, scaleX: keep.scaleX * k, scaleY: keep.scaleY * k }); select(target); }
      refreshPlates(); requestAnimationFrame(fit); saveThumbSoon();
    },
  });
}
// картинки-слои: из галереи / файлов / буфера обмена
$('phAddLayer').addEventListener('click', async () => {
  const inp = $('layerFileInput'); inp.value = '';
  inp.onchange = async () => { const f = inp.files[0]; if (f) await addImageBlob(f); };
  inp.click();
});
async function addImageBlob(blob) {
  try {
    const img = await S.loadImage(blob);
    const c = S.scaled(img, 2400);
    checkpoint();
    const n = createImageItem(c);
    closeSheet(); select(n); saveThumbSoon();
    S.toast('Картинка добавлена слоем');
  } catch (_) { S.toast('Не удалось вставить картинку'); }
}
async function replaceImage() {
  if (!isImg()) return;
  const n = selected, c0 = n.image();
  const pic = await S.pickPhoto(); if (!pic) return;
  checkpoint();
  // фото целиком сохраняем, а в место шаблона ставим кадр по центру той же формы — потом его можно подвинуть
  void c0;
  const c = pic;   // уже уменьшено до 2400 px при выборе
  const ar = n.width() / n.height(), w = Math.min(c.width, c.height * ar), h = w / ar;
  const dispW = n.width() * n.scaleX();
  n.image(c); n.setAttr('cropBox', null); n.setAttrs({ width: c.width, height: c.height });
  n.scaleX(dispW / c.width);
  setImageCrop(n, { x: (c.width - w) / 2, y: (c.height - h) / 2, width: w, height: h });
  select(n); layer.batchDraw(); saveThumbSoon();
  openCropEditor(n, true);
}
// ---------- Свой буфер: копирование объектов между проектами ----------
const CLIP_MARK = 'studio-clip:';
let clip = null;
try { const c = S.ls.get('clip', null); if (c && c.t !== 'img') clip = c; } catch (_) {}
// объект отдельной картинкой на прозрачном фоне (для вставки в другие приложения)
function renderItemCanvas(n) {
  const c = inSlideView(() => {
    const r = n.getClientRect(), m = 40, w = r.width + m * 2, h = r.height + m * 2;
    return n.toCanvas({ x: r.x - m, y: r.y - m, width: w, height: h, pixelRatio: Math.min(2, 2600 / Math.max(w, h)) });
  });
  layer.batchDraw();
  // убираем пустые прозрачные поля
  const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
  let x1 = W, y1 = H, x2 = -1, y2 = -1;
  for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 3) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
  if (x2 < 0) return c;
  const out = S.canvas(x2 - x1 + 1, y2 - y1 + 1);
  out.getContext('2d').drawImage(c, -x1, -y1);
  return out;
}
// «отпечаток» картинки: по нему узнаём при вставке, что в буфере лежит именно наш объект
function clipPrint(src) {
  // уменьшаем ступенями: холст и загруженная картинка должны давать одинаковый результат
  const step = (from, w, h) => { const t = S.canvas(w, h), g = t.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.drawImage(from, 0, 0, w, h); return t; };
  let c = step(src, src.width, src.height), w = src.width, h = src.height;
  while (w > 16 || h > 16) { w = Math.max(8, w >> 1); h = Math.max(8, h >> 1); c = step(c, w, h); }
  const d = step(c, 8, 8).getContext('2d').getImageData(0, 0, 8, 8).data, px = [];
  for (let i = 0; i < d.length; i += 4) px.push(d[i], d[i + 1], d[i + 2]);
  return { w: src.width, h: src.height, px };
}
async function isOwnClip(blob) {
  if (!clip || !clip.print) return false;
  try {
    const p = clipPrint(await S.loadImage(blob)), q = clip.print;
    if (Math.abs(p.w / p.h - q.w / q.h) > 0.02 * q.w / q.h) return false;
    const diff = p.px.reduce((a, v, i) => a + Math.abs(v - q.px[i]), 0) / p.px.length;
    return diff < 8;
  } catch (_) { return false; }
}
async function copyItem() {
  if (!selected) { S.toast('Сначала выберите объект'); return; }
  const n = selected, base = { x: n.x() / fmt.w, y: n.y() / fmt.h, rotation: n.rotation(), id: Date.now().toString(36) };
  if (isText()) clip = Object.assign(base, { t: 'text', st: clone(n.getAttr('st')), text: n.getAttr('textValue'), boxW: n.getAttr('boxW'), scale: n.scaleX() });
  else if (isShape()) clip = Object.assign(base, { t: 'shape', sh: clone(n.getAttr('sh')) });
  else if (n === photo) clip = Object.assign(base, { t: 'img', src: photoSrc, scale: Math.min(fmt.w * 0.8 / photoSrc.width, fmt.h * 0.8 / photoSrc.height), x: 0.5, y: 0.5, rotation: 0 });
  else clip = Object.assign(base, { t: 'img', src: n.image(), scale: n.scaleX(), frame: n.getAttr('frame') || null, crop: n.getAttr('cropBox') || null });
  // в системный буфер — сама картинка; запись начинаем сразу по нажатию, иначе iPhone её не разрешит
  let write = null;
  try {
    const c = renderItemCanvas(n);
    clip.print = clipPrint(c);
    if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) write = navigator.clipboard.write([new ClipboardItem({ 'image/png': S.toBlob(c, 'image/png') })]);
  } catch (_) {}
  if (clip.t !== 'img') { try { S.ls.set('clip', clip); } catch (_) {} } else { try { localStorage.removeItem('studio.clip'); } catch (_) {} }
  let ok = false;
  if (write) { try { await write; ok = true; } catch (_) {} }
  if (ok) { S.toast('Скопировано. Можно вставить в другой проект или в другое приложение', 2800); return; }
  try { if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(CLIP_MARK + clip.id); } catch (_) {}
  S.toast('Скопировано только для проектов: доступа к буферу телефона нет', 3200);
}
function pasteClip() {
  if (!clip) return false;
  checkpoint();
  const pos = { x: Math.min(0.95, clip.x) * fmt.w, y: Math.min(0.95, clip.y) * fmt.h, rotation: clip.rotation };
  let n;
  if (clip.t === 'text') { n = createTextItem(clone(clip.st), clip.text, Object.assign(pos, { boxW: clip.boxW })); n.scale({ x: clip.scale || 1, y: clip.scale || 1 }); n.rotation(clip.rotation || 0); renderItem(n); }
  else if (clip.t === 'shape') n = createShapeItem(clone(clip.sh), pos);
  else n = createImageItem(clip.src, Object.assign(pos, { scale: clip.scale, frame: clip.frame, crop: clip.crop }));
  // если вставляем в тот же слайд поверх оригинала — чуть сдвигаем
  const twin = layer.getChildren(m => m !== n && (m.hasName('textItem') || m.hasName('imgItem') || m.hasName('shapeItem'))).find(m => Math.abs(m.x() - n.x()) < 2 && Math.abs(m.y() - n.y()) < 2);
  if (twin) n.position({ x: n.x() + 40, y: n.y() + 40 });
  closeSheet(); select(n); layer.batchDraw(); saveThumbSoon();
  S.toast('Вставлено');
  return true;
}
async function pasteFromClipboard() {
  try {
    if (navigator.clipboard && navigator.clipboard.read) {
      const items = await navigator.clipboard.read();
      for (const it of items) {
        if (clip && it.types.includes('text/plain')) {
          const txt = await (await it.getType('text/plain')).text();
          if (txt.startsWith(CLIP_MARK)) { pasteClip(); return; }
        }
        const type = it.types.find(t => t.startsWith('image/'));
        if (type) { const b = await it.getType(type); if (await isOwnClip(b)) pasteClip(); else await addImageBlob(b); return; }
      }
    }
    if (pasteClip()) return;
    S.toast('В буфере нет картинки. Скопируйте фото или PNG и нажмите «Вставить» ещё раз', 3200);
  } catch (e) {
    if (pasteClip()) return;
    S.toast('Нет доступа к буферу. Разрешите вставку или выберите файл в «Фотоплёнке»', 3200);
  }
}
document.addEventListener('keydown', e => {
  if (!S.$('editor').classList.contains('on') || editing) return;
  if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === 'c' || e.key === 'с') && selected) { e.preventDefault(); copyItem(); }
});
document.addEventListener('paste', e => {
  if (!S.$('editor').classList.contains('on') || editing) return;
  const txt = e.clipboardData && e.clipboardData.getData('text/plain') || '';
  if (clip && txt.startsWith(CLIP_MARK)) { e.preventDefault(); pasteClip(); return; }
  const f = [...(e.clipboardData && e.clipboardData.files || [])].find(x => x.type.startsWith('image/'));
  if (f) { e.preventDefault(); isOwnClip(f).then(own => own ? pasteClip() : addImageBlob(f)); }
});

// ---------- Фон ----------
function syncBgControls() {
  $('ovRange').value = $('ovOut').textContent = ov.dark;
  S.setSeg($('ovMode'), ov.darkMode);
}
$('ovRange').addEventListener('input', () => { checkpointSoon(); ov.dark = +$('ovRange').value; $('ovOut').textContent = ov.dark; updateOverlay(); });
S.segment($('ovMode'), v => { checkpoint(); ov.darkMode = v; updateOverlay(); });

// ---------- Слайды ----------
function snapshot(withThumb = true) {
  const texts = [], images = [], shapes = [];
  layer.getChildren(isItem).forEach(n => {
    const z = n.zIndex(), lk = isLocked(n);
    if (n.hasName('textItem')) texts.push({ st: clone(n.getAttr('st')), text: n.getAttr('textValue'), boxW: n.getAttr('boxW'), x: n.x(), y: n.y(), scale: n.scaleX(), rotation: n.rotation(), z, locked: lk });
    else if (n.hasName('imgItem')) images.push({ src: n.image(), x: n.x(), y: n.y(), scale: n.scaleX(), rotation: n.rotation(), frame: n.getAttr('frame') || null, crop: n.getAttr('cropBox') || null, z, locked: lk });
    else if (n.hasName('shapeItem')) shapes.push({ sh: clone(n.getAttr('sh')), x: n.x(), y: n.y(), rotation: n.rotation(), z, locked: lk });
  });
  return {
    bgColor: bg.fill(), dark: ov.dark, darkMode: ov.darkMode,
    photo: photo ? { src: photoSrc, orig: photoOrig, locked: isLocked(photo), attrs: { x: photo.x(), y: photo.y(), scaleX: photo.scaleX(), scaleY: photo.scaleY(), rotation: photo.rotation() } } : null,
    texts, images, shapes,
    thumb: withThumb ? slideThumb() : null,
  };
}
function clearStage() {
  select(null);
  layer.getChildren(n => n.hasName('textItem') || n.hasName('imgItem') || n.hasName('shapeItem')).slice().forEach(t => t.destroy());
  setPhotoCanvas(null);
}
function restore(s, index) {
  s = s || { bgColor: '#ffffff' };
  if (editing) finishEdit();
  clearStage();
  bg.fill(s.bgColor || '#ffffff');
  ov.dark = s.dark || 0; ov.darkMode = s.darkMode || 'all';
  if (s.photo && s.photo.src) { setPhotoCanvas(s.photo.src, s.photo.orig, s.photo.attrs); if (s.photo.locked) setLocked(photo, true); }
  const all = [
    ...(s.images || []).map(x => ({ t: 'img', x })),
    ...(s.shapes || []).map(x => ({ t: 'shape', x })),
    ...(s.texts || []).map(x => ({ t: 'text', x })),
  ].map((o, i) => Object.assign(o, { z: o.x.z == null ? 1000 + i : o.x.z })).sort((a, b) => a.z - b.z);
  all.forEach(({ t, x }) => {
    let n;
    if (t === 'shape') n = createShapeItem(x.sh, { x: x.x, y: x.y, rotation: x.rotation });
    else if (t === 'img') { if (!x.src) return; n = createImageItem(x.src, { x: x.x, y: x.y, scale: x.scale, rotation: x.rotation, frame: x.frame, crop: x.crop }); }
    else { n = createTextItem(x.st, x.text, { x: x.x, y: x.y, boxW: x.boxW }); n.scale({ x: x.scale || 1, y: x.scale || 1 }); n.rotation(x.rotation || 0); renderItem(n); }
    if (x.locked) setLocked(n, true);
  });
  tr.moveToTop();
  updateOverlay();
  updateCounter(index == null ? cur : index);
}
function updateCounter(index) {
  if (counter) { counter.destroy(); counter = null; }
  if (numbering && slides.length > 1) {
    counter = new Konva.Text({ name: 'counter', listening: false, text: `${index + 1}/${slides.length}`, x: fmt.w - 64 - 160, y: 52, width: 160, align: 'right', fontSize: 34, fontStyle: 'bold', fontFamily: SYSTEM_FONTS[0].css, fill: '#ffffff', opacity: 0.9, shadowColor: '#000', shadowBlur: 10, shadowOpacity: 0.5 });
    layer.add(counter);
  }
  tr.moveToTop(); layer.batchDraw();
}
function renderSlideCanvas(pixelRatio) {
  const trv = tr.visible(); tr.visible(false); ui.visible(false);
  const c = inSlideView(() => stage.toCanvas({ pixelRatio }));
  tr.visible(trv); ui.visible(true); layer.batchDraw();
  return c;
}
function slideThumb() { return renderSlideCanvas(260 / fmt.h).toDataURL('image/jpeg', 0.75); }
const saveThumbSoon = (() => { let t = 0; return () => { clearTimeout(t); t = setTimeout(() => { if (S.$('editor').classList.contains('on')) renderBar(); }, 600); }; })();
function renderBar() {
  const bar = $('slidesBar'); bar.innerHTML = '';
  slides.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button';
    if (i === cur) b.classList.add('on');
    const img = document.createElement('img');
    img.src = i === cur ? slideThumb() : (s && s.thumb) || emptyThumb();
    b.appendChild(img);
    const n = document.createElement('b'); n.textContent = i + 1; b.appendChild(n);
    b.addEventListener('click', () => { if (i === cur) openSheet('slides'); else switchTo(i); });
    bar.appendChild(b);
  });
  const add = document.createElement('button'); add.type = 'button'; add.className = 'add'; add.textContent = '+';
  add.addEventListener('click', addSlide);
  bar.appendChild(add);
  const on = bar.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
function emptyThumb() {
  const c = S.canvas(90, 90 * fmt.h / fmt.w), g = c.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL();
}
function saveCurrent() { slides[cur] = snapshot(); }
function switchTo(i) {
  if (i === cur || i < 0 || i >= slides.length) return;
  saveCurrent(); cur = i; restore(slides[cur]); renderBar();
}
function addSlide() {
  checkpoint(); saveCurrent();
  slides.splice(cur + 1, 0, { bgColor: bg.fill() });
  cur++; restore(slides[cur]); renderBar();
  S.toast(`Слайд ${cur + 1} из ${slides.length}`);
}
const cloneSlide = s => Object.assign({}, s, { texts: clone(s.texts || []), shapes: clone(s.shapes || []), images: (s.images || []).map(o => Object.assign({}, o)), photo: s.photo ? Object.assign({}, s.photo, { attrs: clone(s.photo.attrs) }) : null });
$('slideAdd').addEventListener('click', addSlide);
$('slideDup').addEventListener('click', () => { checkpoint(); saveCurrent(); slides.splice(cur + 1, 0, cloneSlide(slides[cur])); cur++; restore(slides[cur]); renderBar(); S.toast('Слайд скопирован'); });
$('slideDel').addEventListener('click', () => {
  if (slides.length === 1) { if (!confirm('Очистить этот слайд?')) return; checkpoint(); restore({ bgColor: bg.fill() }); renderBar(); return; }
  if (!confirm(`Удалить слайд ${cur + 1}?`)) return;
  checkpoint(); slides.splice(cur, 1); cur = Math.min(cur, slides.length - 1); restore(slides[cur]); renderBar();
});
function moveSlide(d) {
  const j = cur + d; if (j < 0 || j >= slides.length) return;
  checkpoint(); saveCurrent(); [slides[cur], slides[j]] = [slides[j], slides[cur]]; cur = j; updateCounter(cur); renderBar();
}
$('slideLeft').addEventListener('click', () => moveSlide(-1));
$('slideRight').addEventListener('click', () => moveSlide(1));
S.segment($('numberingSeg'), v => { checkpoint(); numbering = v === 'on'; updateCounter(cur); renderBar(); });
function rethumbAll() {
  slides.forEach((sl, i) => { if (i !== cur && sl) { restore(sl, i); sl.thumb = slideThumb(); } });
  restore(slides[cur]); renderBar();
}
function stretchPhoto() {
  if (!photo) { S.toast('Сначала добавьте фото на этот слайд'); return; }
  if (slides.length < 2) { S.toast('Сначала добавьте слайды — фото растянется на все'); return; }
  if (!confirm(`Растянуть это фото на все ${slides.length} слайда(ов)? Фото на других слайдах будут заменены.`)) return;
  checkpoint(); saveCurrent();
  const N = slides.length, w = photoSrc.width, h = photoSrc.height;
  const s = Math.max(N * fmt.w / w, fmt.h / h);
  const src = photoSrc, orig = photoOrig;
  slides = slides.map((sl, i) => Object.assign({}, sl || { bgColor: bg.fill() }, { photo: { src, orig, attrs: { x: N * fmt.w / 2 - i * fmt.w, y: fmt.h / 2, scaleX: s, scaleY: s, rotation: 0 } } }));
  restore(slides[cur]); rethumbAll();
  S.toast('Фото растянуто на всю карусель');
}
$('fontAll').addEventListener('click', () => {
  if (!isText()) { S.toast('Сначала выберите текст с нужным шрифтом'); return; }
  checkpoint();
  const f = selected.getAttr('st').fontFamily;
  saveCurrent();
  slides.forEach(sl => (sl && sl.texts || []).forEach(t => { t.st.fontFamily = f; }));
  restore(slides[cur]); rethumbAll();
  S.toast('Шрифт применён ко всем слайдам');
});

// ---------- Шаблон слайда (макеты) ----------
S.LAYOUTS.forEach(L => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = L.name;
  b.addEventListener('click', () => {
    if (layer.findOne('.textItem') && !confirm('Заменить текст на этом слайде макетом? Фото останется.')) return;
    checkpoint();
    const font = isText() ? selected.getAttr('st').fontFamily : (layer.findOne('.textItem') ? layer.findOne('.textItem').getAttr('st').fontFamily : null);
    saveCurrent();
    const s = slides[cur];
    s.dark = L.dark; s.darkMode = L.darkMode || 'all';
    s.texts = L.texts.map(x => textFromDef(x, font));
    restore(s); renderBar();
  });
  $('layoutList').appendChild(b);
});
$('openGallery').addEventListener('click', () => S.openTemplates());
function shapeFromDef(d, f = fmt) {
  return { sh: { kind: d.kind || 'rect', w: d.w, h: d.h, fill: d.fill || '#ffffff', fillOn: d.fillOn !== undefined ? d.fillOn : !!d.fill, stroke: d.stroke || '#111111', strokeW: d.strokeW || 0, radius: d.radius || 0, opacity: d.opacity == null ? 1 : d.opacity }, x: d.cx == null ? f.w / 2 : d.cx, y: d.cy * f.h, rotation: d.rot || 0 };
}
function imageFromDef(d, f = fmt) {
  return { src: S.photoPlaceholder(Math.round(d.w), Math.round(d.h)), x: d.cx == null ? f.w / 2 : d.cx, y: d.cy * f.h, scale: 1, rotation: d.rot || 0, frame: d.frame || null };
}
function slideFromDef(d, f) {
  const ph = S.photoPlaceholder(f.w, f.h);
  return {
    bgColor: d.bg || '#ffffff', dark: d.dark || 0, darkMode: d.darkMode || 'all',
    photo: d.photo ? { src: ph, orig: ph, attrs: { x: f.w / 2, y: f.h / 2, scaleX: 1, scaleY: 1, rotation: 0 } } : null,
    shapes: (d.shapes || []).map((x, i) => Object.assign(shapeFromDef(x, f), { z: x.under ? i : 200 + i })),
    images: (d.images || []).map((x, i) => Object.assign(imageFromDef(x, f), { z: 100 + i })),
    texts: (d.texts || []).map((x, i) => Object.assign(textFromDef(x, null, f), { z: 300 + i })),
  };
}
function textFromDef(x, font, f = fmt) {
  return { st: Object.assign(clone(DEFAULT_STYLE), font ? { fontFamily: font } : {}, x.st), text: x.text, boxW: f.w * (x.w || 0.84), x: f.w * (x.x || 0.5), y: f.h * x.y, scale: 1, rotation: x.rot || 0 };
}

// ---------- Формат ----------
$('edFormat').addEventListener('click', () => openSheet('format'));
(() => {
  const box = $('formatSeg');
  box.innerHTML = '';
  Object.entries(FORMATS).filter(([k]) => !k.startsWith('c')).forEach(([k, f]) => {
    const b = document.createElement('button'); b.dataset.v = k;
    const r = f.w / f.h, iw = r >= 1 ? 26 : Math.round(26 * r), ih = r >= 1 ? Math.round(26 / r) : 26;
    b.innerHTML = `<i style="width:${iw}px;height:${ih}px"></i><span>${f.label}</span>`;
    box.appendChild(b);
  });
  const c = document.createElement('button'); c.className = 'fmtCustom'; c.innerHTML = '<span>Особый +</span>';
  box.appendChild(c);
  c.addEventListener('click', () => {
    const v = (prompt('Свой размер: ширина × высота (например 1200×628)', '1200×628') || '').trim();
    const m = /(\d+)\s*[×x*хХ\s]\s*(\d+)/.exec(v);
    if (!m) { if (v) S.toast('Введите размер, например 1200×628'); return; }
    const a = +m[1], b = +m[2];
    if (a < 50 || b < 50 || a / b > 5 || b / a > 5) { S.toast('Слишком необычные пропорции'); return; }
    setFormat('c' + a + 'x' + b, true);
    S.setSeg(box, '');
  });
  S.segment(box, v => setFormat(v, true));
})();
function setFormat(key, withHistory) {
  if (key === fmtKey) return;
  if (withHistory) checkpoint();
  const old = fmt;
  saveCurrent();
  fmtKey = key; fmt = getFmt(key);
  bg.size({ width: fmt.w, height: fmt.h });
  $('edFormat').textContent = fmt.label;
  slides.forEach(sl => {
    if (!sl) return;
    [...(sl.texts || []), ...(sl.images || []), ...(sl.shapes || [])].forEach(t => { t.y = t.y * fmt.h / old.h; });
    if (sl.photo && sl.photo.src) { const s2 = Math.max(fmt.w / sl.photo.src.width, fmt.h / sl.photo.src.height); sl.photo.attrs = { x: fmt.w / 2, y: fmt.h / 2, scaleX: s2, scaleY: s2, rotation: 0 }; }
    if (sl.photo && sl.photo.src && sl.photo.src.__placeholder) { const ph = S.photoPlaceholder(fmt.w, fmt.h); sl.photo.src = sl.photo.orig = ph; sl.photo.attrs = { x: fmt.w / 2, y: fmt.h / 2, scaleX: 1, scaleY: 1, rotation: 0 }; }
  });
  drawGrid();
  restore(slides[cur]); fit(); rethumbAll();
}

// ---------- Экспорт ----------
let exportFiles = [], exportScale = 1;
$('edExport').addEventListener('click', () => {
  if (editing) finishEdit();
  select(null);
  $('exStd').textContent = `Стандартный (${fmt.w} × ${fmt.h})`;
  $('exBig').textContent = `Большой (${fmt.w * 2} × ${fmt.h * 2})`;
  S.setSeg($('exSize'), String(exportScale));
  $('exCount').textContent = slides.length > 1 ? `Слайдов: ${slides.length}` : '';
  $('exportModal').hidden = false;
});
S.segment($('exSize'), v => { exportScale = +v; });
$('exClose').addEventListener('click', () => { $('exportModal').hidden = true; });
$('exSave').addEventListener('click', async () => {
  S.busy('Готовлю картинки…');
  await new Promise(r => setTimeout(r, 30));
  saveCurrent();
  const stamp = S.stamp();
  exportFiles = [];
  const urls = [];
  try {
    for (let i = 0; i < slides.length; i++) {
      if (slides.length > 1) { restore(slides[i], i); refreshPlates(); }
      const blob = await S.toBlob(renderSlideCanvas(exportScale), 'image/jpeg', 0.95);
      const name = slides.length > 1 ? `carousel-${stamp}-${String(i + 1).padStart(2, '0')}.jpg` : `slide-${stamp}.jpg`;
      exportFiles.push(new File([blob], name, { type: 'image/jpeg' }));
      urls.push(URL.createObjectURL(blob));
    }
  } finally { if (slides.length > 1) restore(slides[cur]); S.busy(null); }
  const grid = $('exGrid'); grid.innerHTML = '';
  urls.forEach(u => { const im = document.createElement('img'); im.src = u; grid.appendChild(im); });
  grid.classList.toggle('single', urls.length === 1);
  $('exResult').hidden = false;
  $('exShare').textContent = urls.length > 1 ? `Сохранить все (${urls.length})` : 'Сохранить в Фото';
});
$('exShare').addEventListener('click', () => S.shareFiles(exportFiles));
$('exBack').addEventListener('click', () => { $('exResult').hidden = true; });

// ---------- Проекты: автосохранение ----------
const newMeta = () => ({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: 'Проект ' + new Date().toLocaleDateString('ru-RU'), created: Date.now() });
let project = newMeta(), lastSig = '', saving = false, loading = false;
const cids = new WeakMap(); let cseq = 0;
const cid = c => { if (!cids.has(c)) cids.set(c, 'c' + (++cseq)); return cids.get(c); };
function signature() {
  return JSON.stringify({ f: fmtKey, n: numbering, name: project.name, s: slides.map((s, i) => {
    const x = i === cur ? snapshot(false) : s;
    if (!x) return null;
    return { bg: x.bgColor, d: x.dark, dm: x.darkMode, t: x.texts, sh: x.shapes, im: (x.images || []).map(o => [cid(o.src), o.x, o.y, o.scale, o.rotation, o.z, o.locked, o.frame && o.frame.c, o.crop && [o.crop.x, o.crop.y, o.crop.width, o.crop.height].map(Math.round).join()]), p: x.photo ? { i: cid(x.photo.src), o: cid(x.photo.orig), a: x.photo.attrs, l: x.photo.locked } : null };
  }) });
}
const bufCache = new WeakMap();
function canvasBuf(c) {
  if (bufCache.has(c)) return bufCache.get(c);
  const p = new Promise(res => c.toBlob(b => res(b.arrayBuffer()), 'image/png'));
  bufCache.set(c, p); return p;
}
async function serialize() {
  slides[cur] = snapshot(true);
  const images = {}, out = [];
  const imgRef = async c => {
    if (!c) return null;
    if (c.__placeholder) return 'ph:' + c.width + 'x' + c.height;
    const id = cid(c);
    if (!images[id]) images[id] = await canvasBuf(c);
    return id;
  };
  for (const s of slides) {
    if (!s) { out.push(null); continue; }
    const o = { bgColor: s.bgColor, dark: s.dark || 0, darkMode: s.darkMode || 'all', texts: s.texts || [], shapes: s.shapes || [], thumb: s.thumb || null, images: [] };
    if (s.photo && s.photo.src) o.photo = { img: await imgRef(s.photo.src), orig: await imgRef(s.photo.orig), attrs: s.photo.attrs, locked: !!s.photo.locked };
    for (const im of s.images || []) o.images.push(Object.assign({}, im, { src: undefined, img: await imgRef(im.src) }));
    out.push(o);
  }
  return {
    full: { id: project.id, v: 2, format: fmtKey, numbering, slides: out, images },
    meta: { id: project.id, name: project.name, created: project.created, updated: Date.now(), count: out.length, cover: out[0] && out[0].thumb, format: fmtKey },
  };
}
function setStatus(t) { $('saveStatus').textContent = t; }
let savePromise = null;
async function autosave(force) {
  // идёт сохранение: обычный автосейв пропускаем, а принудительный ждёт и сохраняет заново
  if (saving) { if (!force) return; try { await savePromise; } catch (_) {} if (saving) return autosave(force); }
  if (loading || !S.$('editor').classList.contains('on') && !force) return;
  savePromise = doSave(force);
  return savePromise;
}
async function doSave(force) {
  let sig; try { sig = signature(); } catch (_) { return; }
  if (!force && sig === lastSig) return;
  saving = true;
  try {
    const { full, meta } = await serialize();
    await S.idb.put(full, 'projects'); { const old = await S.idb.get(meta.id, 'pmeta').catch(() => null); if (!old && project.folder) meta.folder = project.folder; await S.idb.put(Object.assign({}, old || {}, meta), 'pmeta'); }
    lastSig = sig; S.ls.set('lastProject', project.id);
    setStatus('✓ сохранено');
    renderBar();
  } catch (e) { setStatus('⚠ не сохранено'); }
  saving = false;
  // если пока сохраняли, что-то изменилось — сохраняем ещё раз сразу
  try { if (S.$('editor').classList.contains('on') && signature() !== lastSig) setTimeout(() => autosave(), 300); } catch (_) {}
}
setInterval(() => { if (!pinch && !editing) autosave(); }, 4000);
// приложение свернули или закрыли — сохраняем принудительно (и текст, который сейчас печатается)
const saveOnLeave = () => { if (!S.$('editor').classList.contains('on')) return; try { if (editing) finishEdit(); } catch (_) {} autosave(true); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveOnLeave(); });
window.addEventListener('pagehide', saveOnLeave);

async function bufToCanvas(buf, type) {
  const img = await S.loadImage(new Blob([buf], { type }));
  const c = S.canvas(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0); return c;
}
async function openProject(id) {
  await S.fontsReady;
  const full = await S.idb.get(id, 'projects'), meta = await S.idb.get(id, 'pmeta');
  if (!full || !meta) { S.toast('Проект не найден'); return false; }
  loading = true;
  try {
    const f = getFmt(full.format);
    const imgs = {};
    for (const [k, buf] of Object.entries(full.images || {})) {
      imgs[k] = await bufToCanvas(buf, full.v === 2 ? 'image/png' : 'image/jpeg');
      // уже упакованную картинку не кодируем заново при сохранении — это долго на iPhone
      if (full.v === 2) bufCache.set(imgs[k], Promise.resolve(buf));
    }
    const ref = r => { if (r === 'ph') return S.photoPlaceholder(f.w, f.h); const m = /^ph:(\d+)x(\d+)$/.exec(r || ''); if (m) return S.photoPlaceholder(+m[1], +m[2]); return (r && imgs[r]) || null; };
    const list = (full.slides || []).map(o => {
      if (!o) return null;
      const s = { bgColor: o.bgColor, dark: o.dark || 0, darkMode: o.darkMode || 'all', texts: o.texts || [], shapes: o.shapes || [], thumb: o.thumb };
      if (o.photo) { const src = ref(o.photo.img); if (src) s.photo = { src, orig: ref(o.photo.orig) || src, attrs: o.photo.attrs, locked: o.photo.locked }; }
      s.images = (o.images || []).map(im => Object.assign({}, im, { src: ref(im.img) })).filter(im => im.src);
      return s;
    });
    loadDeck({ fmtKey: full.format || 'post', numbering: !!full.numbering, slides: list.length ? list : [null] }, { id: meta.id, name: meta.name, created: meta.created });
    lastSig = signature();
  } finally { loading = false; }
  return true;
}
function loadDeck(deck, meta) {
  project = meta || newMeta();
  fmtKey = deck.fmtKey; fmt = getFmt(fmtKey);
  bg.size({ width: fmt.w, height: fmt.h });
  $('edFormat').textContent = fmt.label;
  numbering = !!deck.numbering;
  slides = deck.slides; cur = 0;
  hist = []; redoStack = []; syncUndo();
  closeSheet();
  S.show('editor');
  drawGrid();
  requestAnimationFrame(() => {
    fit(); restore(slides[0]);
    if (deck.rethumb) rethumbAll(); else renderBar();
  });
  $('edTitle').textContent = project.name;
  setStatus('');
}
// новые проекты
S.ed = {
  newProject(key = 'post', photoCanvas, folder) {
    const f = getFmt(key);
    const s = { bgColor: '#ffffff', texts: [] };
    if (photoCanvas) { const sc = Math.max(f.w / photoCanvas.width, f.h / photoCanvas.height); s.photo = { src: photoCanvas, orig: photoCanvas, attrs: { x: f.w / 2, y: f.h / 2, scaleX: sc, scaleY: sc, rotation: 0 } }; }
    loadDeck({ fmtKey: key, numbering: false, slides: [s] });
    if (folder) project.folder = folder;
    lastSig = '';
  },
  // картинки всех слайдов нескольких проектов (для «Скачать» в списке проектов)
  async renderProjectFiles(ids, scale = 1) {
    if (editing) finishEdit();
    await autosave(true);
    const files = [];
    S.busy('Готовлю картинки…');
    try {
      for (const id of ids) {
        if (!(await openProject(id))) continue;
        await new Promise(r => setTimeout(r, 60));
        saveCurrent();
        const base = (project.name || 'project').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40) || 'project';
        for (let i = 0; i < slides.length; i++) {
          restore(slides[i], i); refreshPlates();
          const blob = await S.toBlob(renderSlideCanvas(scale), 'image/jpeg', 0.95);
          files.push(new File([blob], `${base}-${String(i + 1).padStart(2, '0')}.jpg`, { type: 'image/jpeg' }));
        }
      }
    } catch (e) { S.toast('Не удалось подготовить картинки'); }
    finally { S.busy(null); }
    return files;
  },
  async newFromTemplate(tpl) {
    await S.fontsReady;
    const f = getFmt(tpl.fmt);
    const list = tpl.slides.map(d => slideFromDef(d, f));
    const meta = newMeta(); meta.name = tpl.name;
    loadDeck({ fmtKey: tpl.fmt, numbering: false, slides: list, rethumb: true }, meta);
    lastSig = '';
    S.toast('Замените тексты и фото на свои');
  },
  async addText() { S.ed.newProject('post'); setTimeout(() => addText(), 400); },
  openProject,
  autosave,
  current: () => project,
  setName(n) { project.name = n; $('edTitle').textContent = n; },
};
// миниатюра слайда шаблона (без основного холста)
S.renderTemplateThumb = (tpl, width = 260) => {
  const f = getFmt(tpl.fmt), d = tpl.slides[0];
  const div = document.createElement('div');
  div.style.cssText = 'position:absolute;left:-9999px;top:0';
  document.body.appendChild(div);
  const st = new Konva.Stage({ container: div, width: f.w, height: f.h });
  const L = new Konva.Layer(); st.add(L);
  L.add(new Konva.Rect({ width: f.w, height: f.h, fill: d.bg || '#fff' }));
  if (d.photo) L.add(new Konva.Image({ image: S.photoPlaceholder(f.w, f.h), width: f.w, height: f.h }));
  if (d.dark) {
    const o = new Konva.Rect({ width: f.w, height: f.h });
    if ((d.darkMode || 'all') === 'all') { o.fill('#000'); o.opacity(d.dark / 100); }
    else { const top = d.darkMode === 'top'; o.fillLinearGradientStartPoint({ x: 0, y: top ? f.h * 0.65 : f.h * 0.35 }); o.fillLinearGradientEndPoint({ x: 0, y: top ? 0 : f.h }); o.fillLinearGradientColorStops([0, 'rgba(0,0,0,0)', 1, `rgba(0,0,0,${Math.min(1, d.dark / 100 * 1.15)})`]); }
    L.add(o);
  }
  const sd = slideFromDef(d, f);
  [...sd.images.map(x => ['i', x]), ...sd.shapes.map(x => ['s', x]), ...sd.texts.map(x => ['t', x])].sort((a, b) => a[1].z - b[1].z).forEach(([k, x]) => {
    if (k === 'i') createImageItem(x.src, { x: x.x, y: x.y, scale: x.scale || 1, rotation: x.rotation, frame: x.frame, crop: x.crop }, L, f);
    else if (k === 's') createShapeItem(x.sh, { x: x.x, y: x.y, rotation: x.rotation }, L, f);
    else { const g = createTextItem(x.st, x.text, { x: x.x, y: x.y, boxW: x.boxW }, L, f); if (x.rotation) g.rotation(x.rotation); }
  });
  L.draw();
  const url = st.toDataURL({ pixelRatio: width / f.w, mimeType: 'image/jpeg', quality: 0.8 });
  st.destroy(); div.remove();
  return url;
};

// ---------- Верхняя панель ----------
$('edBack').addEventListener('click', async () => {
  if (editing) finishEdit();
  await autosave(true);
  S.goHome();
});
$('edTitle').addEventListener('click', () => {
  const n = (prompt('Название проекта', project.name) || '').trim();
  if (n) { S.ed.setName(n); autosave(true); }
});

// старт
renderSwatchRows();
drawGrid();
})();
