(() => {
'use strict';
const VERSION = '0.3';

Konva.hitOnDragEnabled = true;
Konva.captureTouchEventsEnabled = true;
document.addEventListener('gesturestart', e => e.preventDefault());
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const $ = id => document.getElementById(id);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clone = o => JSON.parse(JSON.stringify(o));

// ---------- Хранилище (IndexedDB) для шрифтов ----------
const idb = (() => {
  let dbp;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('studio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fonts', { keyPath: 'name' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const run = async (mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('fonts', mode);
      const req = fn(t.objectStore('fonts'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    all: () => run('readonly', s => s.getAll()),
    put: o => run('readwrite', s => s.put(o)),
    del: n => run('readwrite', s => s.delete(n)),
  };
})();

// ---------- Форматы, шрифты, стили ----------
const FORMATS = { post: { w: 1080, h: 1350 }, reel: { w: 1080, h: 1920 } };
let fmt = FORMATS.post;

const SYSTEM_FONTS = [
  { name: 'Системный', css: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif' },
  { name: 'Helvetica Neue', css: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { name: 'Avenir Next', css: '"Avenir Next", Avenir, sans-serif' },
  { name: 'Georgia', css: 'Georgia, serif' },
  { name: 'Times New Roman', css: '"Times New Roman", Times, serif' },
  { name: 'Courier New', css: '"Courier New", Courier, monospace' },
];
let customFonts = []; // имена загруженных шрифтов
const fontCss = name => `"${name}", -apple-system, sans-serif`;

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
const loadPresets = () => { try { return JSON.parse(localStorage.getItem('studio.presets') || '[]'); } catch (_) { return []; } };
const savePresets = p => { try { localStorage.setItem('studio.presets', JSON.stringify(p)); } catch (_) {} };
let userPresets = loadPresets();

// ---------- Сцена ----------
const wrap = $('canvasWrap');
const stage = new Konva.Stage({ container: 'stage', width: 100, height: 100 });
const layer = new Konva.Layer();
stage.add(layer);

const bg = new Konva.Rect({ x: 0, y: 0, width: fmt.w, height: fmt.h, fill: '#1c1c1e', name: 'bg' });
const overlay = new Konva.Rect({ x: 0, y: 0, width: fmt.w, height: fmt.h, fill: '#000', opacity: 0, listening: false });
const tr = new Konva.Transformer({
  anchorSize: 26, anchorCornerRadius: 13, anchorStroke: '#0a84ff', anchorFill: '#fff',
  borderStroke: '#0a84ff', borderStrokeWidth: 1.5, padding: 6, keepRatio: true,
  enabledAnchors: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
  rotateAnchorOffset: 40, rotationSnaps: [0, 90, 180, 270], rotationSnapTolerance: 4,
});
layer.add(bg, overlay, tr);

let photo = null, srcFull = null, srcSmall = null, blurredFull = null;
let selected = null;
const state = { blur: 0, dark: 0, darkMode: 'all' };

function fit() {
  const W = wrap.clientWidth - 20, H = wrap.clientHeight - 20;
  const s = Math.max(0.05, Math.min(W / fmt.w, H / fmt.h));
  stage.width(Math.round(fmt.w * s));
  stage.height(Math.round(fmt.h * s));
  stage.scale({ x: s, y: s });
  layer.batchDraw();
}
window.addEventListener('resize', fit);

// ---------- Фото ----------
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Не удалось открыть фото')); };
    img.src = url;
  });
}
function scaledCanvas(src, max) {
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}
async function setPhoto(file) {
  let img;
  try { img = await loadImage(file); } catch (e) { alert(e.message); return; }
  srcFull = scaledCanvas(img, 2400);
  srcSmall = scaledCanvas(srcFull, 700);
  if (!photo) { photo = new Konva.Image({ draggable: true, name: 'photo' }); layer.add(photo); }
  photo.zIndex(1);
  photo.image(srcFull);
  photo.size({ width: srcFull.width, height: srcFull.height });
  coverFit();
  applyBlur(false);
  select(null);
}
function coverFit() {
  if (!photo) return;
  const s = Math.max(fmt.w / photo.width(), fmt.h / photo.height());
  photo.offset({ x: photo.width() / 2, y: photo.height() / 2 });
  photo.position({ x: fmt.w / 2, y: fmt.h / 2 });
  photo.scale({ x: s, y: s });
  photo.rotation(0);
  layer.batchDraw();
}
// Размытие с продлёнными краями (без прозрачной каймы)
function blurredCanvas(src, r) {
  const w = src.width, h = src.height;
  r = Math.min(254, Math.max(1, Math.round(r)));
  const pad = r * 2;
  const t = document.createElement('canvas');
  t.width = w + pad * 2; t.height = h + pad * 2;
  const g = t.getContext('2d');
  g.drawImage(src, 0, 0, t.width, t.height);
  g.drawImage(src, pad, pad);
  StackBlur.canvasRGB(t, 0, 0, t.width, t.height, r);
  const o = document.createElement('canvas');
  o.width = w; o.height = h;
  o.getContext('2d').drawImage(t, pad, pad, w, h, 0, 0, w, h);
  return o;
}
function applyBlur(preview) {
  if (!photo) return;
  if (state.blur <= 0) { photo.image(srcFull); blurredFull = null; }
  else {
    const src = preview ? srcSmall : srcFull;
    const c = blurredCanvas(src, state.blur / 100 * Math.max(src.width, src.height) * 0.035);
    photo.image(c);
    if (!preview) blurredFull = c;
  }
  refreshPlates();
  layer.batchDraw();
}
function updateOverlay() {
  overlay.size({ width: fmt.w, height: fmt.h });
  const a = state.dark / 100;
  if (state.darkMode === 'all') { overlay.fillPriority('color'); overlay.opacity(a); }
  else {
    overlay.opacity(1);
    overlay.fillPriority('linear-gradient');
    const top = state.darkMode === 'top';
    overlay.fillLinearGradientStartPoint({ x: 0, y: top ? fmt.h * 0.65 : fmt.h * 0.35 });
    overlay.fillLinearGradientEndPoint({ x: 0, y: top ? 0 : fmt.h });
    overlay.fillLinearGradientColorStops([0, 'rgba(0,0,0,0)', 1, `rgba(0,0,0,${Math.min(1, a * 1.15)})`]);
  }
  refreshPlates();
  layer.batchDraw();
}

// ---------- Текстовые блоки ----------
// Каждый блок — группа: [frost] размытый фон плашки, [plate] плашка, [txt] текст
function createTextItem(st, text, pos) {
  const g = new Konva.Group({ x: pos ? pos.x : fmt.w / 2, y: pos ? pos.y : fmt.h / 2, draggable: true, name: 'textItem' });
  g.setAttr('st', Object.assign(clone(DEFAULT_STYLE), st || {}));
  g.setAttr('textValue', text || 'Ваш текст');
  g.setAttr('boxW', fmt.w * 0.84);
  const frost = new Konva.Image({ name: 'frost', listening: false, visible: false });
  const plate = new Konva.Rect({ name: 'plate', visible: false });
  const txt = new Konva.Text({ name: 'txt' });
  g.add(frost, plate, txt);
  let fr = 0;
  g.on('dragmove transform', () => { cancelAnimationFrame(fr); fr = requestAnimationFrame(() => renderFrost(g)); });
  layer.add(g);
  tr.moveToTop();
  renderItem(g);
  return g;
}

function renderItem(g) {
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
  // заливка
  if (st.fillType === 'gradient') {
    txt.fillPriority('linear-gradient');
    txt.fillLinearGradientStartPoint({ x: 0, y: 0 });
    txt.fillLinearGradientEndPoint(st.gradDir === 'h' ? { x: boxW, y: 0 } : { x: 0, y: h });
    txt.fillLinearGradientColorStops([0, st.color, 1, st.color2]);
  } else {
    txt.fillPriority('color');
    txt.fill(st.fillType === 'none' ? 'rgba(0,0,0,0)' : st.color);
  }
  // обводка
  txt.stroke(st.strokeW > 0 ? st.strokeColor : null);
  txt.strokeWidth(st.strokeW);
  txt.fillAfterStrokeEnabled(st.fillType !== 'none');
  // тень / свечение
  const shadowOn = (st.shadow > 0 || st.shadowDist > 0) && st.shadowOpacity > 0;
  txt.shadowEnabled(shadowOn);
  txt.setAttrs({ shadowColor: st.shadowColor, shadowBlur: st.shadow, shadowOpacity: st.shadowOpacity,
    shadowOffset: { x: 0, y: st.shadowDist }, shadowForStrokeEnabled: true });
  // плашка
  const lines = txt.textArr || [];
  const lw = lines.length ? Math.max(...lines.map(l => l.width)) : 0;
  const pw = Math.min(boxW, lw + pad * 2 + st.strokeW);
  const px = st.align === 'left' ? 0 : st.align === 'right' ? boxW - pw : (boxW - pw) / 2;
  plate.setAttrs({ visible: st.plate, x: px, y: 0, width: pw, height: h, fill: st.plateColor,
    opacity: st.plateOpacity, cornerRadius: Math.min(st.plateRadius, h / 2, pw / 2) });
  g.offset({ x: boxW / 2, y: h / 2 });
  // размытие текста
  if (st.blur > 0) {
    txt.filters([Konva.Filters.Blur]);
    txt.blurRadius(st.blur);
    txt.cache({ offset: st.blur * 2 + st.shadow + st.shadowDist + st.strokeW + 4, pixelRatio: 1 });
  } else txt.filters([]);
  renderFrost(g);
  tr.forceUpdate();
  layer.batchDraw();
}

// Размытый снимок фона (без текстов), кешируется до изменения фона
let bgVersion = 0, bgCache = null;
function blurredBg(radius) {
  const key = bgVersion + ':' + fmt.h + ':' + radius;
  if (bgCache && bgCache.key === key) return bgCache.canvas;
  const k = 0.5;
  const hidden = layer.find('.textItem').filter(t => t.visible());
  hidden.forEach(t => t.visible(false));
  const trv = tr.visible(); tr.visible(false);
  const keep = { w: stage.width(), h: stage.height(), s: stage.scaleX() };
  stage.size({ width: fmt.w, height: fmt.h }); stage.scale({ x: 1, y: 1 });
  const full = layer.toCanvas({ pixelRatio: k });
  stage.size({ width: keep.w, height: keep.h }); stage.scale({ x: keep.s, y: keep.s });
  hidden.forEach(t => t.visible(true)); tr.visible(trv);
  bgCache = { key, canvas: blurredCanvas(full, radius * k) };
  return bgCache.canvas;
}
// «Матовое стекло» под плашкой: вырезаем кусок размытого фона
function renderFrost(g) {
  const st = g.getAttr('st'), frost = g.findOne('.frost'), plate = g.findOne('.plate');
  if (!st.plate || st.plateBlur <= 0) { frost.visible(false); return; }
  const k = 0.5;
  const blurred = blurredBg(st.plateBlur);
  // переводим прямоугольник плашки в координаты слайда
  const m = g.getTransform().copy();
  const corners = [[0, 0], [plate.width(), 0], [0, plate.height()], [plate.width(), plate.height()]]
    .map(([x, y]) => m.point({ x: plate.x() + x, y: plate.y() + y }));
  const minX = Math.min(...corners.map(p => p.x)), minY = Math.min(...corners.map(p => p.y));
  const maxX = Math.max(...corners.map(p => p.x)), maxY = Math.max(...corners.map(p => p.y));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round((maxX - minX) * k)); c.height = Math.max(1, Math.round((maxY - minY) * k));
  c.getContext('2d').drawImage(blurred, -minX * k, -minY * k);
  // рисуем вырезку в локальных координатах группы, обратная трансформация
  const inv = m.copy().invert();
  const d = inv.decompose();
  const topLeft = inv.point({ x: minX, y: minY });
  frost.setAttrs({ visible: true, image: c, x: topLeft.x, y: topLeft.y,
    width: (maxX - minX), height: (maxY - minY), rotation: d.rotation,
    scaleX: d.scaleX, scaleY: d.scaleY });
  // обрезаем по форме плашки
  const r = plate.cornerRadius();
  frost.setAttr('_clipPlate', { x: plate.x(), y: plate.y(), w: plate.width(), h: plate.height(), r });
  frostClip(g);
}
function frostClip(g) {
  const frost = g.findOne('.frost');
  const p = frost.getAttr('_clipPlate');
  if (!p) return;
  // Konva: обрезка через отдельную группу
  let holder = g.findOne('.frostHolder');
  if (!holder) {
    holder = new Konva.Group({ name: 'frostHolder', listening: false });
    g.add(holder); holder.zIndex(0);
    frost.moveTo(holder);
  }
  holder.clipFunc(ctx => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, p.h, p.r);
    else ctx.rect(p.x, p.y, p.w, p.h);
    ctx.closePath();
  });
  layer.batchDraw();
}
function refreshPlates() {
  bgVersion++;
  layer.find('.textItem').forEach(g => { const st = g.getAttr('st'); if (st.plate && st.plateBlur > 0) renderFrost(g); });
}

// ---------- Выбор ----------
const isText = () => selected && selected.hasName('textItem');
function select(node) {
  selected = node;
  tr.nodes(node ? [node] : []);
  tr.moveToTop();
  document.body.classList.toggle('has-text', !!isText());
  if (isText()) fillTextPanel();
  layer.batchDraw();
}
stage.on('click tap', e => {
  const n = e.target;
  if (n.getParent() && n.getParent().className === 'Transformer') return;
  if (n === stage || n === bg) { select(null); return; }
  const item = n.findAncestor('.textItem');
  if (item) { select(item); openPanel('text'); }
  else if (n.hasName('photo')) { select(n); openPanel('photo'); }
});

// Два пальца: масштаб и поворот
let pinch = null;
const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
const ang = t => Math.atan2(t[1].clientY - t[0].clientY, t[1].clientX - t[0].clientX) * 180 / Math.PI;
stage.on('touchstart', e => {
  const t = e.evt.touches;
  if (t.length !== 2) return;
  const n = selected || photo;
  if (!n) return;
  e.evt.preventDefault();
  if (n.isDragging()) n.stopDrag();
  n.draggable(false);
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
  layer.batchDraw();
});
stage.on('touchend touchcancel', e => {
  if (pinch && e.evt.touches.length < 2) {
    pinch.n.draggable(true);
    if (pinch.n.hasName('textItem')) renderFrost(pinch.n);
    else refreshPlates();
    pinch = null;
  }
});
stage.on('dragend', e => { if (e.target === photo) { refreshPlates(); layer.batchDraw(); } });

// ---------- Панели ----------
function openPanel(name) {
  $$('#panel > section').forEach(s => s.classList.toggle('on', s.dataset.panel === name));
  $$('#toolbar [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === name));
  requestAnimationFrame(fit);
}
$$('#toolbar [data-tool]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.tool)));

function segment(el, fn) {
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    $$('button', el).forEach(x => x.classList.toggle('on', x === b));
    fn(b.dataset.v);
  });
}
const setSeg = (el, v) => $$('button', el).forEach(x => x.classList.toggle('on', x.dataset.v === String(v)));

// Фото-панель
$('photoInput').addEventListener('change', e => { const f = e.target.files[0]; if (f) setPhoto(f); e.target.value = ''; });
$('refitBtn').addEventListener('click', () => { coverFit(); refreshPlates(); });
let blurRaf = 0;
const blurRange = $('blurRange');
blurRange.addEventListener('input', () => {
  $('blurOut').textContent = blurRange.value; state.blur = +blurRange.value;
  cancelAnimationFrame(blurRaf); blurRaf = requestAnimationFrame(() => applyBlur(true));
});
blurRange.addEventListener('change', () => { cancelAnimationFrame(blurRaf); applyBlur(false); });
$('darkRange').addEventListener('input', () => { $('darkOut').textContent = $('darkRange').value; state.dark = +$('darkRange').value; updateOverlay(); });
segment($('darkMode'), v => { state.darkMode = v; updateOverlay(); });

// ---------- Текст-панель ----------
const tc = $('textControls');
segment($('textTabs'), v => showSub(v));
function showSub(v) {
  setSeg($('textTabs'), v);
  $$('[data-sub]', tc).forEach(s => s.classList.toggle('on', s.dataset.sub === v));
}
showSub('main');

function setStyle(patch, heavy) {
  if (!isText()) return;
  Object.assign(selected.getAttr('st'), patch);
  renderItem(selected);
  syncPanelFlags();
}

// универсальная привязка элементов с data-k
$$('[data-k]', tc).forEach(el => {
  const k = el.dataset.k, div = +(el.dataset.div || 1);
  if (el.classList.contains('seg')) {
    segment(el, v => setStyle({ [k]: v === 'true' ? true : v === 'false' ? false : v }));
  } else if (el.tagName === 'SELECT') {
    el.addEventListener('change', () => {
      if (el.value === '__upload') { $('fontInput').click(); fillTextPanel(); return; }
      setStyle({ [k]: el.value });
    });
  } else {
    el.addEventListener('input', () => {
      const v = el.type === 'range' ? +el.value / div : el.value;
      const out = el.parentElement.querySelector('output');
      if (out) out.textContent = el.value;
      setStyle({ [k]: v });
    });
  }
});
// жирный / курсив
$$('[data-toggle]', tc).forEach(b => b.addEventListener('click', () => {
  if (!isText()) return;
  const k = b.dataset.toggle, st = selected.getAttr('st');
  setStyle({ [k]: !st[k] });
  b.classList.toggle('on', selected.getAttr('st')[k]);
}));
// палитры
$$('[data-swatch]', document).forEach(row => {
  const k = row.dataset.swatch, input = row.querySelector('input');
  SWATCHES.forEach(c => {
    const b = document.createElement('button');
    b.style.background = c; b.dataset.c = c; b.type = 'button';
    row.insertBefore(b, input);
  });
  row.addEventListener('click', e => {
    const c = e.target.dataset && e.target.dataset.c;
    if (!c) return;
    input.value = c;
    const patch = { [k]: c };
    if (k === 'color' && selected && selected.getAttr('st').fillType === 'none') patch.fillType = 'color';
    setStyle(patch);
  });
});

$('textInput').addEventListener('input', () => {
  if (!isText()) return;
  selected.setAttr('textValue', $('textInput').value);
  renderItem(selected);
});

$('glowBtn').addEventListener('click', () => {
  if (!isText()) return;
  const st = selected.getAttr('st');
  const c = st.fillType === 'color' && st.color.toLowerCase() !== '#ffffff' ? st.color : '#ff3bd4';
  setStyle({ shadow: 40, shadowDist: 0, shadowOpacity: 1, shadowColor: c });
  fillTextPanel();
});
$('shadowBtn').addEventListener('click', () => { setStyle({ shadow: 24, shadowDist: 6, shadowOpacity: 0.6, shadowColor: '#000000' }); fillTextPanel(); });
$('noShadowBtn').addEventListener('click', () => { setStyle({ shadow: 0, shadowDist: 0 }); fillTextPanel(); });

function addText(st) {
  const g = createTextItem(st);
  select(g);
  openPanel('text');
  return g;
}
$('addTextBtn').addEventListener('click', () => addText(isText() ? clone(selected.getAttr('st')) : null));
$('addTextBtn2').addEventListener('click', () => addText());
$('dupBtn').addEventListener('click', () => {
  if (!isText()) return;
  const s = selected;
  const g = createTextItem(clone(s.getAttr('st')), s.getAttr('textValue'), { x: s.x() + 40, y: s.y() + 40 });
  g.setAttr('boxW', s.getAttr('boxW'));
  g.scale(s.scale()); g.rotation(s.rotation());
  renderItem(g);
  select(g);
});
$('upBtn').addEventListener('click', () => { if (isText()) { selected.moveUp(); tr.moveToTop(); layer.batchDraw(); } });
$('delBtn').addEventListener('click', () => { if (!isText()) return; const s = selected; select(null); s.destroy(); layer.batchDraw(); });

function syncPanelFlags() {
  if (!isText()) return;
  const st = selected.getAttr('st');
  tc.dataset.fill = st.fillType;
  tc.dataset.plate = String(st.plate);
}
function fillTextPanel() {
  if (!isText()) return;
  const st = selected.getAttr('st');
  $('textInput').value = selected.getAttr('textValue');
  rebuildFontSelect(st.fontFamily);
  $$('[data-k]', tc).forEach(el => {
    const k = el.dataset.k, div = +(el.dataset.div || 1);
    if (el.classList.contains('seg')) setSeg(el, st[k]);
    else if (el.tagName === 'SELECT') el.value = st[k];
    else if (el.type === 'range') {
      el.value = Math.round(st[k] * div);
      const out = el.parentElement.querySelector('output');
      if (out) out.textContent = el.value;
    } else el.value = st[k];
  });
  $$('[data-toggle]', tc).forEach(b => b.classList.toggle('on', !!st[b.dataset.toggle]));
  syncPanelFlags();
}

// ---------- Шрифты ----------
function rebuildFontSelect(current) {
  const sel = $('fontSelect');
  sel.innerHTML = '';
  const add = (label, value, family) => {
    const o = document.createElement('option');
    o.value = value; o.textContent = label;
    if (family) o.style.fontFamily = family;
    sel.appendChild(o);
  };
  if (customFonts.length) {
    const og = document.createElement('optgroup'); og.label = 'Мои шрифты';
    customFonts.forEach(n => { const o = document.createElement('option'); o.value = fontCss(n); o.textContent = n; og.appendChild(o); });
    sel.appendChild(og);
    const og2 = document.createElement('optgroup'); og2.label = 'Системные';
    SYSTEM_FONTS.forEach(f => { const o = document.createElement('option'); o.value = f.css; o.textContent = f.name; og2.appendChild(o); });
    sel.appendChild(og2);
  } else SYSTEM_FONTS.forEach(f => add(f.name, f.css));
  add('＋ Загрузить свой шрифт…', '__upload');
  if (current) {
    if (![...sel.options].some(o => o.value === current)) add('(шрифт удалён)', current);
    sel.value = current;
  }
  renderFontsBoxes();
}
function renderFontsBoxes() {
  $$('.fontsBox').forEach(box => {
    box.innerHTML = '';
    const h = document.createElement('h4'); h.textContent = 'Мои шрифты'; box.appendChild(h);
    if (customFonts.length) {
      const list = document.createElement('div'); list.className = 'fonts';
      customFonts.forEach(n => {
        const chip = document.createElement('span');
        chip.className = 'fontchip'; chip.style.fontFamily = fontCss(n); chip.textContent = n;
        const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕';
        x.addEventListener('click', () => removeFont(n));
        chip.appendChild(x); list.appendChild(chip);
      });
      box.appendChild(list);
    }
    const b = document.createElement('button');
    b.className = 'btn wide'; b.textContent = '＋ Загрузить шрифт (TTF / OTF)';
    b.addEventListener('click', () => $('fontInput').click());
    box.appendChild(b);
  });
}
async function registerFont(name, buf) {
  const ff = new FontFace(name, buf);
  await ff.load();
  document.fonts.add(ff);
}
async function addFontFiles(files) {
  let last = null;
  for (const file of files) {
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) { alert('Это не файл шрифта: ' + file.name + '\nНужен TTF или OTF.'); continue; }
    const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/["\\]/g, '').trim() || 'Шрифт';
    const buf = await file.arrayBuffer();
    try { await registerFont(name, buf.slice(0)); }
    catch (_) { alert('Не удалось открыть шрифт: ' + file.name); continue; }
    try { await idb.put({ name, data: buf }); } catch (_) {}
    if (!customFonts.includes(name)) customFonts.push(name);
    customFonts.sort((a, b) => a.localeCompare(b));
    last = name;
  }
  if (!last) return;
  if (isText()) setStyle({ fontFamily: fontCss(last) });
  rebuildFontSelect(isText() ? selected.getAttr('st').fontFamily : null);
  layer.find('.textItem').forEach(renderItem);
}
async function removeFont(name) {
  if (!confirm(`Удалить шрифт «${name}» из приложения?`)) return;
  try { await idb.del(name); } catch (_) {}
  customFonts = customFonts.filter(n => n !== name);
  rebuildFontSelect(isText() ? selected.getAttr('st').fontFamily : null);
}
$('fontInput').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addFontFiles(f); });

async function loadSavedFonts() {
  try {
    const all = await idb.all();
    for (const f of all || []) {
      try { await registerFont(f.name, f.data.slice(0)); customFonts.push(f.name); } catch (_) {}
    }
    customFonts.sort((a, b) => a.localeCompare(b));
  } catch (_) {}
  rebuildFontSelect(isText() ? selected.getAttr('st').fontFamily : null);
  layer.find('.textItem').forEach(renderItem);
}

// ---------- Пресеты ----------
function presetChip(p, onDelete) {
  const st = Object.assign(clone(DEFAULT_STYLE), p.st);
  const b = document.createElement('button');
  b.className = 'preset'; b.type = 'button';
  const label = document.createElement('span');
  label.textContent = p.name;
  label.style.fontFamily = st.fontFamily;
  label.style.fontWeight = st.bold ? '700' : '400';
  label.style.fontStyle = st.italic ? 'italic' : 'normal';
  if (st.fillType === 'none') { label.style.color = 'transparent'; label.style.webkitTextStroke = `1px ${st.strokeColor}`; }
  else label.style.color = st.color;
  if (st.fillType === 'gradient') {
    label.style.backgroundImage = `linear-gradient(${st.gradDir === 'h' ? '90deg' : '180deg'}, ${st.color}, ${st.color2})`;
    label.style.webkitBackgroundClip = 'text'; label.style.color = 'transparent';
  }
  if (st.shadow > 0 || st.shadowDist > 0) label.style.textShadow = `0 ${st.shadowDist / 4}px ${st.shadow / 4}px ${st.shadowColor}`;
  if (st.plate) { b.style.background = st.plateColor; b.style.opacity = 1; }
  b.appendChild(label);
  if (onDelete) {
    const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕';
    x.addEventListener('click', e => { e.stopPropagation(); onDelete(); });
    b.appendChild(x);
  }
  b.addEventListener('click', () => {
    if (isText()) {
      const keep = selected.getAttr('st');
      selected.setAttr('st', Object.assign(clone(DEFAULT_STYLE), clone(p.st)));
      if (!p.st.fontFamily) selected.getAttr('st').fontFamily = keep.fontFamily;
      renderItem(selected); fillTextPanel();
    } else addText(clone(p.st));
  });
  return b;
}
function renderPresets() {
  [$('presetsList'), $('presetsEmpty')].forEach(box => {
    box.innerHTML = '';
    userPresets.forEach((p, i) => box.appendChild(presetChip(p, () => {
      if (!confirm(`Удалить пресет «${p.name}»?`)) return;
      userPresets.splice(i, 1); savePresets(userPresets); renderPresets();
    })));
    BUILTIN_PRESETS.forEach(p => box.appendChild(presetChip(p)));
  });
}
$('savePresetBtn').addEventListener('click', () => {
  if (!isText()) return;
  const name = (prompt('Название пресета', 'Мой стиль') || '').trim();
  if (!name) return;
  userPresets.unshift({ name, st: clone(selected.getAttr('st')) });
  savePresets(userPresets);
  renderPresets();
});

// ---------- Формат ----------
segment($('formatSeg'), v => {
  const old = fmt;
  fmt = FORMATS[v];
  bg.size({ width: fmt.w, height: fmt.h });
  layer.find('.textItem').forEach(t => t.y(t.y() * fmt.h / old.h));
  coverFit();
  updateOverlay();
  fit();
});
$('bgColor').addEventListener('input', () => { bg.fill($('bgColor').value); refreshPlates(); layer.batchDraw(); });
$('clearBtn').addEventListener('click', () => {
  if (!confirm('Очистить слайд? Фото и текст будут удалены.')) return;
  select(null);
  layer.find('.textItem').forEach(t => t.destroy());
  if (photo) { photo.destroy(); photo = null; srcFull = srcSmall = blurredFull = null; }
  state.blur = state.dark = 0;
  $('blurRange').value = $('darkRange').value = 0;
  $('blurOut').textContent = $('darkOut').textContent = '0';
  updateOverlay();
});
$('version').textContent = 'Версия ' + VERSION;

// ---------- Экспорт ----------
let exportFile = null;
$('exportBtn').addEventListener('click', () => {
  select(null);
  const keep = { w: stage.width(), h: stage.height(), s: stage.scaleX() };
  stage.size({ width: fmt.w, height: fmt.h });
  stage.scale({ x: 1, y: 1 });
  const canvas = stage.toCanvas({ pixelRatio: 1 });
  stage.size({ width: keep.w, height: keep.h });
  stage.scale({ x: keep.s, y: keep.s });
  layer.batchDraw();
  canvas.toBlob(blob => {
    exportFile = new File([blob], `slide-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.jpg`, { type: 'image/jpeg' });
    const img = $('preview');
    if (img.src) URL.revokeObjectURL(img.src);
    img.src = URL.createObjectURL(blob);
    $('modal').hidden = false;
  }, 'image/jpeg', 0.95);
});
$('shareBtn').addEventListener('click', async () => {
  if (!exportFile) return;
  if (navigator.canShare && navigator.canShare({ files: [exportFile] })) {
    try { await navigator.share({ files: [exportFile] }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = $('preview').src; a.download = exportFile.name;
  document.body.appendChild(a); a.click(); a.remove();
});
$('closeModal').addEventListener('click', () => { $('modal').hidden = true; });

// ---------- Старт ----------
openPanel('photo');
updateOverlay();
rebuildFontSelect();
renderPresets();
fit();
loadSavedFonts();
window.__studio = { stage, layer, addText, select, get selected() { return selected; } };

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
