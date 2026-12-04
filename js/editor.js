// Редактор каруселей и обложек в стиле Графионики
'use strict';
(() => {
const S = window.S;
const { $, $$, clone } = S;

Konva.hitOnDragEnabled = true;
Konva.captureTouchEventsEnabled = true;

// ---------- Форматы, шрифты, стили ----------
const FORMATS = {
  post: { w: 1080, h: 1350, label: '4×5', name: 'Пост 4:5' },
  sq: { w: 1080, h: 1080, label: '1×1', name: 'Квадрат 1:1' },
  reel: { w: 1080, h: 1920, label: '9×16', name: 'Reels / Stories 9:16' },
};
let fmtKey = 'post', fmt = FORMATS.post;

const SYSTEM_FONTS = [
  { name: 'Системный', css: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif' },
  { name: 'Helvetica Neue', css: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { name: 'Avenir Next', css: '"Avenir Next", Avenir, -apple-system, sans-serif' },
  { name: 'Georgia', css: 'Georgia, "Times New Roman", serif' },
  { name: 'Times New Roman', css: '"Times New Roman", Times, serif' },
  { name: 'Courier New', css: '"Courier New", Courier, monospace' },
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
  shadow: 0, shadowDist: 0, shadowOpacity: 0.75, shadowColor: '#000000',
  blur: 0,
  plate: false, plateColor: '#000000', plateOpacity: 0.6, plateRadius: 24, platePad: 28, plateBlur: 0,
};
const BUILTIN_PRESETS = [
  { name: 'Заголовок', st: { size: 112, bold: true, shadow: 24, shadowDist: 6, shadowOpacity: 0.6 } },
  { name: 'На плашке', st: { size: 64, bold: true, plate: true, plateColor: '#000000', plateOpacity: 0.55 } },
  { name: 'Светлая плашка', st: { size: 64, bold: true, color: '#111111', plate: true, plateColor: '#ffffff', plateOpacity: 0.9, plateRadius: 60 } },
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
ui.add(gridGroup, guideV);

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
  if (!src) { layer.batchDraw(); return; }
  photo = new Konva.Image({ image: src, width: src.width, height: src.height, offsetX: src.width / 2, offsetY: src.height / 2, draggable: true, name: 'photo' });
  layer.add(photo); photo.zIndex(1);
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
  g.add(frost, plate, txt);
  if (L === layer) {
    let fr = 0;
    g.on('dragmove', () => {
      if (Math.abs(g.x() - fmt.w / 2) < 14) { g.x(fmt.w / 2); guideV.points([fmt.w / 2, 0, fmt.w / 2, fmt.h]); guideV.visible(true); }
      else guideV.visible(false);
      ui.batchDraw();
      cancelAnimationFrame(fr); fr = requestAnimationFrame(() => renderFrost(g));
    });
    g.on('transform', () => { cancelAnimationFrame(fr); fr = requestAnimationFrame(() => renderFrost(g)); });
    g.on('dragstart transformstart', () => checkpoint());
    g.on('dragend', () => { guideV.visible(false); ui.batchDraw(); });
    tr.moveToTop();
  }
  L.add(g);
  renderItem(g, L === layer);
  return g;
}
function renderItem(g, main = true) {
  const st = g.getAttr('st'), txt = g.findOne('.txt'), plate = g.findOne('.plate');
  const boxW = g.getAttr('boxW');
  const pad = st.plate ? st.platePad : 10;
  txt.clearCache();
  txt.setAttrs({
    text: g.getAttr('textValue') || ' ', width: boxW, padding: pad,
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
  const shadowOn = (st.shadow > 0 || st.shadowDist > 0) && st.shadowOpacity > 0;
  txt.shadowEnabled(shadowOn);
  txt.setAttrs({ shadowColor: st.shadowColor, shadowBlur: st.shadow, shadowOpacity: st.shadowOpacity, shadowOffset: { x: 0, y: st.shadowDist }, shadowForStrokeEnabled: true });
  const lines = txt.textArr || [];
  const lw = lines.length ? Math.max(...lines.map(l => l.width)) : 0;
  const pw = Math.min(boxW, lw + pad * 2 + st.strokeW);
  const px = st.align === 'left' ? 0 : st.align === 'right' ? boxW - pw : (boxW - pw) / 2;
  plate.setAttrs({ visible: st.plate, x: px, y: 0, width: pw, height: h, fill: st.plateColor, opacity: st.plateOpacity, cornerRadius: Math.min(st.plateRadius, h / 2, pw / 2) });
  g.offset({ x: boxW / 2, y: h / 2 });
  if (st.blur > 0) {
    txt.filters([Konva.Filters.Blur]); txt.blurRadius(st.blur);
    txt.cache({ offset: st.blur * 2 + st.shadow + st.shadowDist + st.strokeW + 4, pixelRatio: 1 });
  } else txt.filters([]);
  if (main) { renderFrost(g); tr.forceUpdate(); layer.batchDraw(); }
}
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
function select(node) {
  selected = node;
  tr.nodes(node ? [node] : []);
  tr.moveToTop();
  const t = isText();
  document.body.classList.toggle('has-text', t);
  if (!t && ['font', 'color', 'style', 'align', 'presets'].includes(sheetName)) closeSheet();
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
  if (!n) return;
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
      return x ? Object.assign({}, x, { texts: clone(x.texts || []), photo: x.photo ? Object.assign({}, x.photo, { attrs: Object.assign({}, x.photo.attrs) }) : null, thumb: i === cur ? (s && s.thumb) : x.thumb }) : null;
    }),
  };
}
function checkpoint() {
  hist.push(deckState()); if (hist.length > 40) hist.shift();
  redoStack = []; lastCp = Date.now(); syncUndo();
}
function checkpointSoon() { if (Date.now() - lastCp > 700) checkpoint(); else lastCp = Date.now(); }
function applyDeck(d) {
  if (d.fmtKey !== fmtKey) { fmtKey = d.fmtKey; fmt = FORMATS[fmtKey]; bg.size({ width: fmt.w, height: fmt.h }); $('edFormat').textContent = fmt.label; drawGrid(); }
  slides = d.slides; cur = d.cur; numbering = d.numbering;
  restore(slides[cur]); fit(); renderBar(); syncUndo();
}
function syncUndo() { $('edUndo').disabled = !hist.length; $('edRedo').disabled = !redoStack.length; }
$('edUndo').addEventListener('click', () => { if (editing) finishEdit(); const d = hist.pop(); if (!d) return; redoStack.push(deckState()); applyDeck(d); });
$('edRedo').addEventListener('click', () => { if (editing) finishEdit(); const d = redoStack.pop(); if (!d) return; hist.push(deckState()); applyDeck(d); });

// ---------- Нижние шторки ----------
let sheetName = null;
const SHEET_TITLES = { photo: 'Фото', bg: 'Фон', fx: 'Эффекты', tpl: 'Шаблон слайда', slides: 'Слайды', font: 'Шрифт', color: 'Цвет текста', style: 'Тень, плашка, размытие', align: 'Размер и выравнивание', presets: 'Пресеты стиля', layers: 'Слои', format: 'Формат' };
function openSheet(name) {
  if (sheetName === name) { closeSheet(); return; }
  sheetName = name;
  $('sheet').hidden = false;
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
  if (isText()) syncTextControls();
  syncSwatches();
  requestAnimationFrame(fit);
}
function closeSheet() {
  sheetName = null; $('sheet').hidden = true;
  $$('.toolrow button[data-tool]').forEach(b => b.classList.remove('on'));
  requestAnimationFrame(fit);
}
$('sheetClose').addEventListener('click', closeSheet);
$$('.toolrow button[data-tool]').forEach(b => b.addEventListener('click', () => {
  const t = b.dataset.tool;
  if (t === 'text') { addText(); return; }
  if (t === 'grid') { gridOn = !gridOn; gridGroup.visible(gridOn); ui.batchDraw(); b.classList.toggle('active', gridOn); return; }
  if (t === 'edit') { if (isText()) startEdit(selected); return; }
  if (t === 'dup') { dupText(); return; }
  if (t === 'del') { delText(); return; }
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
}
$('glowBtn').addEventListener('click', () => {
  if (!isText()) return;
  const st = selected.getAttr('st');
  const c = st.fillType === 'color' && st.color.toLowerCase() !== '#ffffff' ? st.color : '#ff3bd4';
  setStyle({ shadow: 40, shadowDist: 0, shadowOpacity: 1, shadowColor: c }); syncTextControls();
});
$('shadowBtn').addEventListener('click', () => { setStyle({ shadow: 24, shadowDist: 6, shadowOpacity: 0.6, shadowColor: '#000000' }); syncTextControls(); });
$('noShadowBtn').addEventListener('click', () => { setStyle({ shadow: 0, shadowDist: 0 }); syncTextControls(); });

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
  return isText() ? selected.getAttr('st')[k] : DEFAULT_STYLE[k];
}
function applyColor(k, c) {
  if (k === 'bg') { checkpointSoon(); bg.fill(c); refreshPlates(); layer.batchDraw(); }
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
function renderLayers() {
  const box = $('layersList'); box.innerHTML = '';
  const items = layer.getChildren(n => n.hasName('textItem') || n.hasName('photo')).slice().reverse();
  if (!items.length) { box.innerHTML = '<p class="hint">На слайде пока ничего нет</p>'; return; }
  items.forEach(n => {
    const row = document.createElement('div'); row.className = 'layerRow' + (n === selected ? ' on' : '');
    const name = document.createElement('span');
    name.textContent = n.hasName('photo') ? '🖼 Фото' : 'T  ' + (n.getAttr('textValue') || '').replace(/\n/g, ' ').slice(0, 30);
    const up = document.createElement('button'); up.textContent = '↑';
    const down = document.createElement('button'); down.textContent = '↓';
    const del = document.createElement('button'); del.textContent = '✕'; del.className = 'danger';
    up.addEventListener('click', e => { e.stopPropagation(); checkpoint(); n.moveUp(); tr.moveToTop(); if (counter) counter.moveToTop(); layer.batchDraw(); renderLayers(); });
    down.addEventListener('click', e => { e.stopPropagation(); checkpoint(); if (n.zIndex() > 2) n.moveDown(); layer.batchDraw(); renderLayers(); });
    del.addEventListener('click', e => { e.stopPropagation(); checkpoint(); if (n === selected) select(null); if (n === photo) { setPhotoCanvas(null); } else n.destroy(); layer.batchDraw(); renderLayers(); });
    row.append(name, up, down, del);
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
$('phRemove').addEventListener('click', () => { if (!photo) return; checkpoint(); if (selected === photo) select(null); setPhotoCanvas(null); refreshPlates(); syncPhotoSheet(); });
$('phStretch').addEventListener('click', () => stretchPhoto());
$$('[data-fxgroup]').forEach(b => b.addEventListener('click', () => {
  if (!photo || photoSrc.__placeholder) { S.toast('Сначала выберите фото'); return; }
  const g = b.dataset.fxgroup;
  const a = photo.getAttrs(), keep = { x: a.x, y: a.y, scaleX: a.scaleX, scaleY: a.scaleY, rotation: a.rotation };
  saveCurrent();
  S.ptool.start(g, photoSrc, {
    returnTo: 'editor', doneLabel: '✓',
    onDone: out => {
      S.show('editor');
      checkpoint();
      // масштаб сохраняем относительно ширины
      const k = photoSrc.width / out.width;
      setPhotoCanvas(out, photoOrig, Object.assign({}, keep, { scaleX: keep.scaleX * k, scaleY: keep.scaleY * k }));
      refreshPlates(); requestAnimationFrame(fit); saveThumbSoon();
    },
  });
}));

// ---------- Фон ----------
function syncBgControls() {
  $('ovRange').value = $('ovOut').textContent = ov.dark;
  S.setSeg($('ovMode'), ov.darkMode);
}
$('ovRange').addEventListener('input', () => { checkpointSoon(); ov.dark = +$('ovRange').value; $('ovOut').textContent = ov.dark; updateOverlay(); });
S.segment($('ovMode'), v => { checkpoint(); ov.darkMode = v; updateOverlay(); });

// ---------- Слайды ----------
function snapshot(withThumb = true) {
  return {
    bgColor: bg.fill(), dark: ov.dark, darkMode: ov.darkMode,
    photo: photo ? { src: photoSrc, orig: photoOrig, attrs: { x: photo.x(), y: photo.y(), scaleX: photo.scaleX(), scaleY: photo.scaleY(), rotation: photo.rotation() } } : null,
    texts: layer.find('.textItem').map(g => ({ st: clone(g.getAttr('st')), text: g.getAttr('textValue'), boxW: g.getAttr('boxW'), x: g.x(), y: g.y(), scale: g.scaleX(), rotation: g.rotation() })),
    thumb: withThumb ? slideThumb() : null,
  };
}
function clearStage() {
  select(null);
  layer.find('.textItem').forEach(t => t.destroy());
  setPhotoCanvas(null);
}
function restore(s, index) {
  s = s || { bgColor: '#ffffff' };
  if (editing) finishEdit();
  clearStage();
  bg.fill(s.bgColor || '#ffffff');
  ov.dark = s.dark || 0; ov.darkMode = s.darkMode || 'all';
  if (s.photo && s.photo.src) setPhotoCanvas(s.photo.src, s.photo.orig, s.photo.attrs);
  (s.texts || []).forEach(t => {
    const g = createTextItem(t.st, t.text, { x: t.x, y: t.y, boxW: t.boxW });
    g.scale({ x: t.scale || 1, y: t.scale || 1 }); g.rotation(t.rotation || 0); renderItem(g);
  });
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
const cloneSlide = s => Object.assign({}, s, { texts: clone(s.texts || []), photo: s.photo ? Object.assign({}, s.photo, { attrs: clone(s.photo.attrs) }) : null });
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
function textFromDef(x, font, f = fmt) {
  return { st: Object.assign(clone(DEFAULT_STYLE), font ? { fontFamily: font } : {}, x.st), text: x.text, boxW: f.w * (x.w || 0.84), x: f.w * (x.x || 0.5), y: f.h * x.y, scale: 1, rotation: 0 };
}

// ---------- Формат ----------
$('edFormat').addEventListener('click', () => openSheet('format'));
S.segment($('formatSeg'), v => setFormat(v, true));
function setFormat(key, withHistory) {
  if (key === fmtKey) return;
  if (withHistory) checkpoint();
  const old = fmt;
  saveCurrent();
  fmtKey = key; fmt = FORMATS[key];
  bg.size({ width: fmt.w, height: fmt.h });
  $('edFormat').textContent = fmt.label;
  slides.forEach(sl => {
    if (!sl) return;
    (sl.texts || []).forEach(t => { t.y = t.y * fmt.h / old.h; });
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
    return { bg: x.bgColor, d: x.dark, dm: x.darkMode, t: x.texts, p: x.photo ? { i: cid(x.photo.src), o: cid(x.photo.orig), a: x.photo.attrs } : null };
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
    if (c.__placeholder) return 'ph';
    const id = cid(c);
    if (!images[id]) images[id] = await canvasBuf(c);
    return id;
  };
  for (const s of slides) {
    if (!s) { out.push(null); continue; }
    const o = { bgColor: s.bgColor, dark: s.dark || 0, darkMode: s.darkMode || 'all', texts: s.texts || [], thumb: s.thumb || null };
    if (s.photo && s.photo.src) o.photo = { img: await imgRef(s.photo.src), orig: await imgRef(s.photo.orig), attrs: s.photo.attrs };
    out.push(o);
  }
  return {
    full: { id: project.id, v: 2, format: fmtKey, numbering, slides: out, images },
    meta: { id: project.id, name: project.name, created: project.created, updated: Date.now(), count: out.length, cover: out[0] && out[0].thumb, format: fmtKey },
  };
}
function setStatus(t) { $('saveStatus').textContent = t; }
async function autosave(force) {
  if (saving || loading || !S.$('editor').classList.contains('on') && !force) return;
  let sig; try { sig = signature(); } catch (_) { return; }
  if (!force && sig === lastSig) return;
  saving = true;
  try {
    const { full, meta } = await serialize();
    await S.idb.put(full, 'projects'); await S.idb.put(meta, 'pmeta');
    lastSig = sig; S.ls.set('lastProject', project.id);
    setStatus('✓ сохранено');
    renderBar();
  } catch (e) { setStatus('⚠ не сохранено'); }
  saving = false;
}
setInterval(() => { if (!pinch && !editing) autosave(); }, 4000);
document.addEventListener('visibilitychange', () => { if (document.hidden && S.$('editor').classList.contains('on')) autosave(); });

async function bufToCanvas(buf, type) {
  const img = await S.loadImage(new Blob([buf], { type }));
  const c = S.canvas(img.naturalWidth, img.naturalHeight); c.getContext('2d').drawImage(img, 0, 0); return c;
}
async function openProject(id) {
  const full = await S.idb.get(id, 'projects'), meta = await S.idb.get(id, 'pmeta');
  if (!full || !meta) { S.toast('Проект не найден'); return false; }
  loading = true;
  try {
    const f = FORMATS[full.format] || FORMATS.post;
    const imgs = {};
    for (const [k, buf] of Object.entries(full.images || {})) imgs[k] = await bufToCanvas(buf, full.v === 2 ? 'image/png' : 'image/jpeg');
    const ref = r => r === 'ph' ? S.photoPlaceholder(f.w, f.h) : (r && imgs[r]) || null;
    const list = (full.slides || []).map(o => {
      if (!o) return null;
      const s = { bgColor: o.bgColor, dark: o.dark || 0, darkMode: o.darkMode || 'all', texts: o.texts || [], thumb: o.thumb };
      if (o.photo) { const src = ref(o.photo.img); if (src) s.photo = { src, orig: ref(o.photo.orig) || src, attrs: o.photo.attrs }; }
      return s;
    });
    loadDeck({ fmtKey: full.format || 'post', numbering: !!full.numbering, slides: list.length ? list : [null] }, { id: meta.id, name: meta.name, created: meta.created });
    lastSig = signature();
  } finally { loading = false; }
  return true;
}
function loadDeck(deck, meta) {
  project = meta || newMeta();
  fmtKey = deck.fmtKey; fmt = FORMATS[fmtKey];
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
  newProject(key = 'post', photoCanvas) {
    const f = FORMATS[key];
    const s = { bgColor: '#ffffff', texts: [] };
    if (photoCanvas) { const sc = Math.max(f.w / photoCanvas.width, f.h / photoCanvas.height); s.photo = { src: photoCanvas, orig: photoCanvas, attrs: { x: f.w / 2, y: f.h / 2, scaleX: sc, scaleY: sc, rotation: 0 } }; }
    loadDeck({ fmtKey: key, numbering: false, slides: [s] });
    lastSig = '';
  },
  newFromTemplate(tpl) {
    const f = FORMATS[tpl.fmt];
    const ph = S.photoPlaceholder(f.w, f.h);
    const list = tpl.slides.map(d => ({
      bgColor: d.bg || '#ffffff', dark: d.dark || 0, darkMode: d.darkMode || 'all',
      photo: d.photo ? { src: ph, orig: ph, attrs: { x: f.w / 2, y: f.h / 2, scaleX: 1, scaleY: 1, rotation: 0 } } : null,
      texts: d.texts.map(x => textFromDef(x, null, f)),
    }));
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
  const f = FORMATS[tpl.fmt], d = tpl.slides[0];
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
  d.texts.forEach(x => { const t = textFromDef(x, null, f); const g = createTextItem(t.st, t.text, { x: t.x, y: t.y, boxW: t.boxW }, L, f); });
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
