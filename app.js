(() => {
'use strict';
const VERSION = '0.8';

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
    const r = indexedDB.open('studio', 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('fonts')) d.createObjectStore('fonts', { keyPath: 'name' });
      if (!d.objectStoreNames.contains('projects')) d.createObjectStore('projects', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('pmeta')) d.createObjectStore('pmeta', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const req = fn(t.objectStore(store));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  };
  return {
    all: (st = 'fonts') => run(st, 'readonly', s => s.getAll()),
    get: (k, st = 'fonts') => run(st, 'readonly', s => s.get(k)),
    put: (o, st = 'fonts') => run(st, 'readwrite', s => s.put(o)),
    del: (k, st = 'fonts') => run(st, 'readwrite', s => s.delete(k)),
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

// Вид: в обычном режиме слайд вписан целиком; в режиме кисти/области — крупнее, с зумом
const view = { zoom: 1, x: 0, y: 0 };
const isTooling = () => document.body.classList.contains('tooling');
function baseScale() {
  const W = wrap.clientWidth - 20, H = wrap.clientHeight - 20;
  return { W, H, s: Math.max(0.05, Math.min(W / fmt.w, H / fmt.h)) };
}
function fit() {
  const { W, H, s } = baseScale();
  layer.clip({ x: 0, y: 0, width: fmt.w, height: fmt.h });
  if (isTooling()) {
    stage.size({ width: W + 20, height: H + 20 });
    const z = s * view.zoom;
    stage.scale({ x: z, y: z });
    stage.position({ x: (W + 20 - fmt.w * z) / 2 + view.x, y: (H + 20 - fmt.h * z) / 2 + view.y });
  } else {
    view.zoom = 1; view.x = view.y = 0;
    stage.size({ width: Math.round(fmt.w * s), height: Math.round(fmt.h * s) });
    stage.scale({ x: s, y: s });
    stage.position({ x: 0, y: 0 });
  }
  layer.batchDraw();
  if (typeof ui !== 'undefined') { slideFrame.size({ width: fmt.w, height: fmt.h }); slideFrame.visible(isTooling()); ui.batchDraw(); }
}
function inSlideView(fn) {
  const keep = { w: stage.width(), h: stage.height(), s: stage.scaleX(), p: stage.position() };
  stage.size({ width: fmt.w, height: fmt.h }); stage.scale({ x: 1, y: 1 }); stage.position({ x: 0, y: 0 });
  try { return fn(); }
  finally {
    stage.size({ width: keep.w, height: keep.h }); stage.scale({ x: keep.s, y: keep.s }); stage.position(keep.p);
  }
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
  photoLocal = newLocal();
  if (!photo) { photo = new Konva.Image({ draggable: true, name: 'photo' }); layer.add(photo); }
  photo.zIndex(1);
  photo.image(srcFull);
  photo.size({ width: srcFull.width, height: srcFull.height });
  coverFit();
  applyBlur(false);
  select(null);
  setTool(tool.name);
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
  if (state.blur <= 0) { blurredFull = null; composePhoto(); }
  else {
    const src = preview ? srcSmall : srcFull;
    const c = blurredCanvas(src, state.blur / 100 * Math.max(src.width, src.height) * 0.035);
    if (!preview) blurredFull = c;
    composePhoto(c);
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

// ---------- Эффекты на часть фото: маски ----------
const LFX = ['blur', 'pixel', 'dark', 'light'];
const MASK_K = 0.5; // маски в половинном разрешении — экономим память
const newLocal = () => ({ masks: {}, strength: { blur: 50, pixel: 40, dark: 50, light: 50 }, history: [] });
let photoLocal = newLocal();
function copyCanvas(c) {
  const n = document.createElement('canvas'); n.width = c.width; n.height = c.height;
  n.getContext('2d').drawImage(c, 0, 0); return n;
}
function copyLocal(L) {
  const n = newLocal();
  n.strength = clone(L.strength);
  Object.keys(L.masks).forEach(k => { n.masks[k] = copyCanvas(L.masks[k]); });
  return n;
}
const workCanvases = {};
function work(name, w, h) {
  let c = workCanvases[name];
  if (!c) c = workCanvases[name] = document.createElement('canvas');
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return c;
}
const fxCache = new WeakMap();
function effectCanvas(type, strength) {
  const src = srcFull, key = type + ':' + strength;
  let m = fxCache.get(src);
  if (!m) { m = {}; fxCache.set(src, m); }
  if (m[type] && m[type].key === key) return m[type].canvas;
  const w = src.width, h = src.height;
  let c;
  if (type === 'blur') c = blurredCanvas(src, Math.max(2, strength / 100 * Math.max(w, h) * 0.035));
  else {
    const block = Math.max(3, Math.round(3 + strength / 100 * Math.max(w, h) * 0.035));
    const sw = Math.max(1, Math.round(w / block)), sh = Math.max(1, Math.round(h / block));
    const small = document.createElement('canvas'); small.width = sw; small.height = sh;
    small.getContext('2d').drawImage(src, 0, 0, sw, sh);
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, w, h);
  }
  m[type] = { key, canvas: c };
  return c;
}
// собираем итоговое фото: основа (+общий блюр) + эффекты по маскам
function composePhoto(baseOverride) {
  if (!photo) return;
  const base = baseOverride || (state.blur > 0 && blurredFull ? blurredFull : srcFull);
  const L = photoLocal;
  const used = LFX.filter(e => L.masks[e]);
  if (!used.length) { photo.image(base); layer.batchDraw(); return; }
  const w = srcFull.width, h = srcFull.height;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d');
  g.drawImage(base, 0, 0, w, h);
  const tmp = work('tmp', w, h), tg = tmp.getContext('2d');
  used.forEach(e => {
    tg.globalCompositeOperation = 'source-over';
    tg.clearRect(0, 0, w, h);
    if (e === 'blur' || e === 'pixel') tg.drawImage(effectCanvas(e, L.strength[e]), 0, 0);
    else { tg.fillStyle = e === 'dark' ? `rgba(0,0,0,${L.strength.dark / 100 * 0.9})` : `rgba(255,255,255,${L.strength.light / 100 * 0.8})`; tg.fillRect(0, 0, w, h); }
    tg.globalCompositeOperation = 'destination-in';
    tg.drawImage(L.masks[e], 0, 0, w, h);
    g.drawImage(tmp, 0, 0);
  });
  tg.globalCompositeOperation = 'source-over';
  photo.image(out);
  layer.batchDraw();
}
function getMask(e) {
  const L = photoLocal;
  if (!L.masks[e]) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(srcFull.width * MASK_K)); c.height = Math.max(1, Math.round(srcFull.height * MASK_K));
    L.masks[e] = c;
  }
  return L.masks[e];
}
// контекст маски, в котором можно рисовать в координатах слайда
function maskCtx(e) {
  const mk = getMask(e); mk.__v = (mk.__v || 0) + 1;
  const g = mk.getContext('2d');
  const inv = photo.getTransform().copy().invert().m;
  g.setTransform(MASK_K, 0, 0, MASK_K, 0, 0);
  g.transform(inv[0], inv[1], inv[2], inv[3], inv[4], inv[5]);
  return g;
}
function pushHistory(e) {
  const L = photoLocal;
  L.history.push({ e, had: !!L.masks[e], data: L.masks[e] ? copyCanvas(L.masks[e]) : null });
  if (L.history.length > 15) L.history.shift();
}

// ---------- Инструменты ----------
const ui = new Konva.Layer({ listening: false });
stage.add(ui);
const selRect = new Konva.Rect({ stroke: '#fff', strokeWidth: 3, dash: [14, 10], visible: false, strokeScaleEnabled: false, shadowColor: '#000', shadowBlur: 4, shadowOpacity: 0.8 });
const selEll = new Konva.Ellipse({ stroke: '#fff', strokeWidth: 3, dash: [14, 10], visible: false, strokeScaleEnabled: false, shadowColor: '#000', shadowBlur: 4, shadowOpacity: 0.8 });
const brushCursor = new Konva.Circle({ stroke: '#fff', strokeWidth: 2, visible: false, strokeScaleEnabled: false, shadowColor: '#000', shadowBlur: 3, shadowOpacity: 0.9 });
const selFree = new Konva.Line({ stroke: '#fff', strokeWidth: 3, dash: [14, 10], closed: false, visible: false, strokeScaleEnabled: false, shadowColor: '#000', shadowBlur: 4, shadowOpacity: 0.8, fill: 'rgba(255,255,255,0.10)' });
const slideFrame = new Konva.Rect({ x: 0, y: 0, width: fmt.w, height: fmt.h, stroke: '#0a84ff', strokeWidth: 2, strokeScaleEnabled: false, visible: false });
ui.add(slideFrame, selRect, selEll, selFree, brushCursor);
const tool = { name: 'move', effect: 'blur', size: 80, mode: 'paint', shape: 'free', feather: 20 };
let sel = null, drawing = null, hintShown = false;

function setTool(name) {
  tool.name = name;
  $('lfx').dataset.tool = name;
  setSeg($('lfxTool'), name);
  const active = name !== 'move';
  document.body.classList.toggle('tooling', active);
  if (active) select(null);
  if (photo) photo.draggable(!active);
  layer.find('.textItem').forEach(t => t.listening(!active));
  if (name !== 'area') { sel = null; selRect.visible(false); selEll.visible(false); selFree.visible(false); }
  brushCursor.visible(false);
  view.zoom = 1; view.x = view.y = 0;
  requestAnimationFrame(fit);
  ui.batchDraw();
  if (active && !photo) toast('Сначала выберите фото');
  else if (active && !hintShown) { hintShown = true; toast('Двумя пальцами можно приблизить слайд', 2600); }
}
segment($('lfxTool'), v => setTool(v));
segment($('lfxEffect'), v => {
  tool.effect = v;
  $('lfxStrength').value = $('lfxStrengthOut').textContent = photoLocal.strength[v];
});
segment($('brushMode'), v => { tool.mode = v; });
segment($('areaShape'), v => { tool.shape = v; if (sel && sel.shape !== 'free' && v !== 'free') { sel.shape = v; drawSel(); } else { sel = null; drawSel(); } });
$('brushSize').addEventListener('input', () => { tool.size = +$('brushSize').value; $('brushSizeOut').textContent = tool.size; });
$('areaFeather').addEventListener('input', () => { tool.feather = +$('areaFeather').value; $('areaFeatherOut').textContent = tool.feather; });
let strRaf = 0;
$('lfxStrength').addEventListener('input', () => {
  $('lfxStrengthOut').textContent = $('lfxStrength').value;
  photoLocal.strength[tool.effect] = +$('lfxStrength').value;
  if (tool.effect === 'dark' || tool.effect === 'light') { cancelAnimationFrame(strRaf); strRaf = requestAnimationFrame(() => composePhoto()); }
});
$('lfxStrength').addEventListener('change', () => { if (photoLocal.masks[tool.effect]) { composePhoto(); refreshPlates(); } });
segment($('photoTabs'), v => {
  $$('[data-psub]').forEach(s => s.classList.toggle('on', s.dataset.psub === v));
  if (v === 'all') setTool('move');
  requestAnimationFrame(fit);
});
$$('[data-psub]').forEach(s => s.classList.toggle('on', s.dataset.psub === 'all'));

const slidePos = () => layer.getRelativePointerPosition();
function dab(g, p, r) {
  const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.4)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(p.x, p.y, r, 0, Math.PI * 2); g.fill();
}
function strokeTo(p) {
  const g = maskCtx(tool.effect);
  g.globalCompositeOperation = tool.mode === 'erase' ? 'destination-out' : 'source-over';
  const r = tool.size / 2;
  const last = drawing.last || p;
  const d = Math.hypot(p.x - last.x, p.y - last.y);
  const step = Math.max(2, r / 5);
  const n = Math.max(1, Math.ceil(d / step));
  for (let i = 1; i <= n; i++) dab(g, { x: last.x + (p.x - last.x) * i / n, y: last.y + (p.y - last.y) * i / n }, r);
  if (!drawing.last) dab(g, p, r);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  drawing.last = p;
}
let composeRaf = 0;
const scheduleCompose = () => { cancelAnimationFrame(composeRaf); composeRaf = requestAnimationFrame(() => composePhoto()); };

let vp = null;
const tdist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
const tmid = t => { const r = stage.container().getBoundingClientRect(); return { x: (t[0].clientX + t[1].clientX) / 2 - r.left, y: (t[0].clientY + t[1].clientY) / 2 - r.top }; };
stage.on('touchstart', e => {
  const t = e.evt.touches;
  if (!isTooling() || t.length !== 2) return;
  e.evt.preventDefault();
  if (drawing) {
    if (tool.name === 'brush' && (drawing.moves || 0) < 6) { undoLast(); }
    drawing = null; brushCursor.visible(false);
    if (tool.name === 'area') { sel = null; drawSel(); }
  }
  vp = { d: tdist(t), m: tmid(t), s: stage.scaleX(), p: stage.position() };
});
stage.on('touchmove', e => {
  const t = e.evt.touches;
  if (!vp || t.length < 2) return;
  e.evt.preventDefault();
  const { s: s0 } = baseScale();
  const z = Math.min(8, Math.max(1, vp.s / s0 * tdist(t) / vp.d));
  const s1 = s0 * z, m = tmid(t);
  const wx = (vp.m.x - vp.p.x) / vp.s, wy = (vp.m.y - vp.p.y) / vp.s;
  const px = m.x - wx * s1, py = m.y - wy * s1;
  view.zoom = z;
  view.x = px - (stage.width() - fmt.w * s1) / 2;
  view.y = py - (stage.height() - fmt.h * s1) / 2;
  fit();
});
stage.on('touchend touchcancel', e => { if (vp && e.evt.touches.length < 2) vp = null; });

stage.on('mousedown touchstart', e => {
  if (tool.name === 'move' || !photo) return;
  if (e.evt.touches && e.evt.touches.length > 1) return;
  if (vp) return;
  e.evt.preventDefault();
  const p = slidePos();
  if (tool.name === 'brush') {
    pushHistory(tool.effect);
    drawing = { last: null };
    strokeTo(p);
    brushCursor.setAttrs({ visible: true, x: p.x, y: p.y, radius: tool.size / 2 }); ui.batchDraw();
    scheduleCompose();
  } else if (tool.name === 'area') {
    drawing = { start: p };
    sel = tool.shape === 'free' ? { shape: 'free', pts: [p.x, p.y] } : { x: p.x, y: p.y, w: 0, h: 0, shape: tool.shape };
    drawSel();
  }
});
stage.on('mousemove touchmove', e => {
  if (!drawing || vp) return;
  if (e.evt.touches && e.evt.touches.length > 1) return;
  e.evt.preventDefault();
  drawing.moves = (drawing.moves || 0) + 1;
  const p = slidePos();
  if (tool.name === 'brush') {
    strokeTo(p);
    brushCursor.setAttrs({ x: p.x, y: p.y }); ui.batchDraw();
    scheduleCompose();
  } else if (tool.name === 'area') {
    if (sel && sel.shape === 'free') {
      const n = sel.pts.length;
      if (Math.hypot(p.x - sel.pts[n - 2], p.y - sel.pts[n - 1]) > 6) { sel.pts.push(p.x, p.y); drawSel(); }
    } else {
      const s = drawing.start;
      sel = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y), shape: tool.shape };
      drawSel();
    }
  }
});
stage.on('mouseup touchend touchcancel', () => {
  if (!drawing) return;
  if (tool.name === 'brush') { brushCursor.visible(false); ui.batchDraw(); composePhoto(); refreshPlates(); }
  const wasArea = tool.name === 'area';
  drawing = null;
  if (wasArea && sel && (sel.shape === 'free' ? sel.pts.length < 8 : (sel.w < 8 || sel.h < 8))) sel = null;
  if (wasArea) { drawSel(); if (sel) toast('Область выделена — нажмите «Применить»', 1800); }
});
function drawSel() {
  selRect.visible(!!sel && sel.shape === 'rect');
  selEll.visible(!!sel && sel.shape === 'ellipse');
  selFree.visible(!!sel && sel.shape === 'free');
  if (sel && sel.shape === 'free') { selFree.points(sel.pts); selFree.closed(!drawing); selFree.fillEnabled(!drawing && !sel.applied); }
  else if (sel) {
    selRect.setAttrs({ x: sel.x, y: sel.y, width: sel.w, height: sel.h });
    selEll.setAttrs({ x: sel.x + sel.w / 2, y: sel.y + sel.h / 2, radiusX: sel.w / 2, radiusY: sel.h / 2 });
  }
  ui.batchDraw();
}
function applyArea(outside) {
  if (!photo) { toast('Сначала выберите фото'); return; }
  if (!sel) { toast('Сначала выделите область пальцем на фото'); return; }
  const k = 0.5;
  const t = document.createElement('canvas');
  t.width = Math.round(fmt.w * k); t.height = Math.round(fmt.h * k);
  const g = t.getContext('2d');
  g.scale(k, k);
  const shapePath = () => {
    g.beginPath();
    if (sel.shape === 'free') { g.moveTo(sel.pts[0], sel.pts[1]); for (let i = 2; i < sel.pts.length; i += 2) g.lineTo(sel.pts[i], sel.pts[i + 1]); g.closePath(); }
    else if (sel.shape === 'ellipse') g.ellipse(sel.x + sel.w / 2, sel.y + sel.h / 2, sel.w / 2, sel.h / 2, 0, 0, Math.PI * 2);
    else g.rect(sel.x, sel.y, sel.w, sel.h);
  };
  g.fillStyle = '#fff';
  if (outside) {
    g.fillRect(-fmt.w, -fmt.h, fmt.w * 3, fmt.h * 3);
    g.globalCompositeOperation = 'destination-out'; shapePath(); g.fill();
    g.globalCompositeOperation = 'source-over';
  } else { shapePath(); g.fill(); }
  const f = Math.round(tool.feather / 100 * 120 * k);
  if (f > 0) StackBlur.canvasRGBA(t, 0, 0, t.width, t.height, f);
  pushHistory(tool.effect);
  const mg = maskCtx(tool.effect);
  mg.drawImage(t, 0, 0, fmt.w, fmt.h);
  if (outside) { // за пределами слайда тоже закрашиваем
    mg.fillStyle = '#fff';
    mg.beginPath();
    mg.rect(-fmt.w * 4, -fmt.h * 4, fmt.w * 9, fmt.h * 9);
    mg.rect(0, 0, fmt.w, fmt.h);
    mg.fill('evenodd');
  }
  mg.setTransform(1, 0, 0, 1, 0, 0);
  sel.applied = true; drawSel();
  composePhoto();
  refreshPlates();
  toast('Готово');
}
$('areaIn').addEventListener('click', () => applyArea(false));
$('areaOut').addEventListener('click', () => applyArea(true));
function undoLast() {
  const h = photoLocal.history.pop();
  if (!h) return false;
  if (!h.had) delete photoLocal.masks[h.e];
  else { const m = getMask(h.e), g = m.getContext('2d'); m.__v = (m.__v || 0) + 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, m.width, m.height); g.drawImage(h.data, 0, 0); }
  composePhoto();
  return true;
}
$('viewReset').addEventListener('click', () => { view.zoom = 1; view.x = view.y = 0; fit(); });
$('lfxUndo').addEventListener('click', () => {
  if (!undoLast()) { toast('Нечего отменять'); return; }
  refreshPlates();
});
$('lfxReset').addEventListener('click', () => {
  if (!Object.keys(photoLocal.masks).length) return;
  if (!confirm('Убрать все эффекты, нарисованные кистью и областью, с этого фото?')) return;
  photoLocal = newLocal();
  composePhoto(); refreshPlates();
});
setTool('move');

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
  const full = inSlideView(() => layer.toCanvas({ pixelRatio: k }));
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
  if (picking) {
    const k = picking; picking = null;
    const pos = stage.getPointerPosition();
    if (pos) { const c = pickColorAt(pos); applyColor(k, c); toast('Цвет ' + c.toUpperCase()); openColorSheet(k); }
    return;
  }
  if (tool.name !== 'move') return;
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
  if (t.length !== 2 || tool.name !== 'move') return;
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
  if (name !== 'photo' && typeof setTool === 'function' && tool.name !== 'move') setTool('move');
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
function setSeg(el, v) { $$('button', el).forEach(x => x.classList.toggle('on', x.dataset.v === String(v))); }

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
  syncSwatchButtons();
}

// ---------- Цвета: строки быстрых цветов, избранное, палитра ----------
const FAV_KEY = 'studio.favColors';
let favColors = (() => { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch (_) { return []; } })();
const saveFav = () => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favColors)); } catch (_) {} };
function hslHex(h, s, l) {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
}
const PALETTE = (() => {
  const out = ['#ffffff', '#e5e5ea', '#c7c7cc', '#8e8e93', '#636366', '#3a3a3c', '#1c1c1e', '#000000', '#f5e6d3', '#e3cbb0', '#c49a6c', '#7a5230'];
  const hues = [0, 18, 32, 46, 58, 95, 145, 175, 198, 220, 262, 305];
  [[95, 88], [90, 75], [85, 62], [78, 50], [72, 38], [65, 26]].forEach(([s, l]) => hues.forEach(h => out.push(hslHex(h, s, l))));
  return out;
})();
const normHex = c => {
  c = String(c || '').trim().toLowerCase();
  if (!c.startsWith('#')) c = '#' + c;
  if (/^#[0-9a-f]{3}$/.test(c)) c = '#' + c.slice(1).split('').map(x => x + x).join('');
  return /^#[0-9a-f]{6}$/.test(c) ? c : null;
};
function currentColor(k) {
  if (k === 'bg') return bg.fill();
  return isText() ? selected.getAttr('st')[k] : DEFAULT_STYLE[k];
}
function applyColor(k, c) {
  if (k === 'bg') { bg.fill(c); $('bgColor').value = c; refreshPlates(); layer.batchDraw(); }
  else {
    const patch = { [k]: c };
    if (k === 'color' && isText() && selected.getAttr('st').fillType === 'none') patch.fillType = 'color';
    if ((k === 'shadowColor') && isText() && !(selected.getAttr('st').shadow > 0 || selected.getAttr('st').shadowDist > 0)) Object.assign(patch, { shadow: 24, shadowDist: 6 });
    setStyle(patch);
    if (isText()) fillTextPanel();
  }
  syncSwatchButtons();
}
function renderSwatchRows() {
  $$('[data-swatch]').forEach(row => {
    const k = row.dataset.swatch;
    $$('button', row).forEach(b => b.remove());
    const lbl = row.querySelector('.lbl');
    const list = (favColors.length ? favColors : SWATCHES).slice(0, 8);
    list.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.style.background = c; b.dataset.c = c;
      row.appendChild(b);
    });
    const p = document.createElement('button');
    p.type = 'button'; p.className = 'palBtn';
    p.innerHTML = '<i></i>Ещё';
    p.addEventListener('click', () => openColorSheet(k));
    row.appendChild(p);
    if (lbl) row.prepend(lbl);
  });
  syncSwatchButtons();
}
function syncSwatchButtons() {
  $$('[data-swatch]').forEach(row => {
    const i = row.querySelector('.palBtn i');
    if (i) i.style.background = currentColor(row.dataset.swatch) || '#fff';
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-swatch] button[data-c]');
  if (b) applyColor(b.closest('[data-swatch]').dataset.swatch, b.dataset.c);
});

let csKey = null, picking = null;
function openColorSheet(k) {
  csKey = k;
  renderColorSheet();
  $('colorSheet').hidden = false;
}
function renderColorSheet() {
  const cur = (currentColor(csKey) || '#ffffff').toLowerCase();
  $('csPreview').style.background = cur;
  if (document.activeElement !== $('csHex')) $('csHex').value = cur.toUpperCase();
  $('csNative').value = normHex(cur) || '#ffffff';
  const mk = (c, box, withX) => {
    const b = document.createElement('button');
    b.type = 'button'; b.style.background = c;
    if (c.toLowerCase() === cur) b.classList.add('sel');
    b.addEventListener('click', () => { applyColor(csKey, c); renderColorSheet(); });
    if (withX) {
      const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕';
      x.addEventListener('click', ev => { ev.stopPropagation(); favColors = favColors.filter(f => f !== c); saveFav(); renderSwatchRows(); renderColorSheet(); });
      b.appendChild(x);
    }
    box.appendChild(b);
  };
  $('csFav').innerHTML = ''; favColors.forEach(c => mk(c, $('csFav'), true));
  $('csGrid').innerHTML = ''; PALETTE.forEach(c => mk(c, $('csGrid')));
  $('csAddFav').disabled = favColors.includes(cur);
  $('csAddFav').textContent = favColors.includes(cur) ? '♥ Этот цвет уже в избранном' : '♥ Добавить текущий цвет в избранное';
}
$('csHex').addEventListener('input', () => { const c = normHex($('csHex').value); if (c) { applyColor(csKey, c); renderColorSheet(); } });
$('csNative').addEventListener('input', () => { applyColor(csKey, $('csNative').value); renderColorSheet(); });
$('csAddFav').addEventListener('click', () => {
  const c = (currentColor(csKey) || '').toLowerCase();
  if (!normHex(c) || favColors.includes(c)) return;
  favColors.unshift(c); favColors = favColors.slice(0, 24); saveFav();
  renderSwatchRows(); renderColorSheet();
});
$('csDone').addEventListener('click', () => { $('colorSheet').hidden = true; });
$('csPick').addEventListener('click', () => {
  picking = csKey;
  $('colorSheet').hidden = true;
  toast('Нажмите на слайд в нужном месте — цвет возьмётся оттуда');
});
let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
}
function pickColorAt(pos) {
  const trv = tr.visible(); tr.visible(false); layer.draw();
  const canvas = layer.getCanvas();
  const pr = canvas.getPixelRatio();
  const d = canvas.getContext()._context.getImageData(Math.round(pos.x * pr), Math.round(pos.y * pr), 1, 1).data;
  tr.visible(trv); layer.draw();
  return '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('');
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

// ---------- Слайды (карусель) ----------
let slides = [null], cur = 0, numbering = false, counter = null;

function photoSnapshot() {
  if (!photo) return null;
  return { src: srcFull, small: srcSmall, blurred: blurredFull, local: photoLocal,
    attrs: { x: photo.x(), y: photo.y(), scaleX: photo.scaleX(), scaleY: photo.scaleY(), rotation: photo.rotation() } };
}
function snapshot(withThumb = true) {
  return {
    bgColor: bg.fill(), blur: state.blur, dark: state.dark, darkMode: state.darkMode,
    photo: photoSnapshot(),
    texts: layer.find('.textItem').map(g => ({
      st: clone(g.getAttr('st')), text: g.getAttr('textValue'), boxW: g.getAttr('boxW'),
      x: g.x(), y: g.y(), scale: g.scaleX(), rotation: g.rotation(),
    })),
    thumb: withThumb ? slideThumb() : null,
  };
}
function clearStage() {
  select(null);
  layer.find('.textItem').forEach(t => t.destroy());
  if (photo) { photo.destroy(); photo = null; }
  srcFull = srcSmall = blurredFull = null;
  photoLocal = newLocal();
}
function restore(s, index) {
  s = s || { bgColor: bg.fill() };
  clearStage();
  bg.fill(s.bgColor || '#1c1c1e');
  state.blur = s.blur || 0; state.dark = s.dark || 0; state.darkMode = s.darkMode || 'all';
  if (s.photo) {
    srcFull = s.photo.src; srcSmall = s.photo.small; blurredFull = s.photo.blurred || null;
    photo = new Konva.Image({ draggable: true, name: 'photo', image: blurredFull || srcFull,
      width: srcFull.width, height: srcFull.height, offsetX: srcFull.width / 2, offsetY: srcFull.height / 2 });
    photo.setAttrs(s.photo.attrs);
    layer.add(photo); photo.zIndex(1);
    photoLocal = s.photo.local || newLocal();
    if (state.blur > 0 && !blurredFull) applyBlur(false); else composePhoto();
  } else photoLocal = newLocal();
  (s.texts || []).forEach(t => {
    const g = createTextItem(t.st, t.text, { x: t.x, y: t.y });
    g.setAttr('boxW', t.boxW);
    g.scale({ x: t.scale, y: t.scale }); g.rotation(t.rotation);
    renderItem(g);
  });
  updateOverlay();
  updateCounter(index == null ? cur : index);
  syncPhotoControls();
  setTool(tool.name);
}
function syncPhotoControls() {
  $('blurRange').value = $('blurOut').textContent = state.blur;
  $('darkRange').value = $('darkOut').textContent = state.dark;
  setSeg($('darkMode'), state.darkMode);
  syncSwatchButtons();
}
function updateCounter(index) {
  if (counter) { counter.destroy(); counter = null; }
  if (numbering && slides.length > 1) {
    counter = new Konva.Text({ name: 'counter', listening: false, text: `${index + 1}/${slides.length}`,
      x: fmt.w - 64 - 160, y: 52, width: 160, align: 'right', fontSize: 34, fontStyle: 'bold',
      fontFamily: SYSTEM_FONTS[0].css, fill: '#ffffff', opacity: 0.9,
      shadowColor: '#000', shadowBlur: 10, shadowOpacity: 0.5 });
    layer.add(counter);
  }
  tr.moveToTop();
  layer.batchDraw();
}
function renderSlideCanvas(pixelRatio) {
  const trv = tr.visible(); tr.visible(false); ui.visible(false);
  const c = inSlideView(() => stage.toCanvas({ pixelRatio }));
  tr.visible(trv); ui.visible(true); layer.batchDraw();
  return c;
}
function slideThumb() { return renderSlideCanvas(112 / fmt.h).toDataURL('image/jpeg', 0.7); }

function renderBar() {
  const bar = $('slidesBar');
  bar.innerHTML = '';
  const pb = document.createElement('button');
  pb.type = 'button'; pb.className = 'add proj'; pb.innerHTML = '📁';
  pb.title = 'Проекты';
  pb.addEventListener('click', openProjects);
  bar.appendChild(pb);
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (i === cur) b.classList.add('on');
    const img = document.createElement('img');
    img.src = i === cur ? slideThumb() : (s && s.thumb) || slideThumbEmpty();
    b.appendChild(img);
    const n = document.createElement('b'); n.textContent = i + 1; b.appendChild(n);
    b.addEventListener('click', () => { if (i === cur) openPanel('slides'); else switchTo(i); });
    bar.appendChild(b);
  });
  const add = document.createElement('button');
  add.type = 'button'; add.className = 'add'; add.textContent = '+';
  add.addEventListener('click', addSlide);
  bar.appendChild(add);
  bar.hidden = false;
  const on = bar.querySelector('.on'); if (on) on.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  requestAnimationFrame(fit);
}
function slideThumbEmpty() {
  const c = document.createElement('canvas'); c.width = 90; c.height = Math.round(90 * fmt.h / fmt.w);
  const g = c.getContext('2d'); g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, c.width, c.height);
  return c.toDataURL();
}
function saveCurrent() { slides[cur] = snapshot(); }
function switchTo(i) {
  if (i === cur || i < 0 || i >= slides.length) return;
  saveCurrent();
  cur = i;
  restore(slides[cur]);
  renderBar();
}
function addSlide() {
  saveCurrent();
  slides.splice(cur + 1, 0, { bgColor: bg.fill() });
  cur++;
  restore(slides[cur]);
  renderBar();
  toast(`Слайд ${cur + 1} из ${slides.length}`);
}
$('slideAdd').addEventListener('click', addSlide);
$('slideDup').addEventListener('click', () => {
  saveCurrent();
  slides.splice(cur + 1, 0, clone2(slides[cur]));
  cur++;
  restore(slides[cur]);
  renderBar();
  toast('Слайд скопирован');
});
function clone2(s) { return Object.assign({}, s, { texts: clone(s.texts || []), photo: s.photo ? Object.assign({}, s.photo, { attrs: clone(s.photo.attrs), local: s.photo.local ? copyLocal(s.photo.local) : null }) : null }); }
$('slideDel').addEventListener('click', () => {
  if (slides.length === 1) {
    if (!confirm('Очистить этот слайд?')) return;
    restore({ bgColor: bg.fill() }); renderBar(); return;
  }
  if (!confirm(`Удалить слайд ${cur + 1}?`)) return;
  slides.splice(cur, 1);
  cur = Math.min(cur, slides.length - 1);
  restore(slides[cur]);
  renderBar();
});
function moveSlide(d) {
  const j = cur + d;
  if (j < 0 || j >= slides.length) return;
  saveCurrent();
  [slides[cur], slides[j]] = [slides[j], slides[cur]];
  cur = j;
  updateCounter(cur);
  renderBar();
}
$('slideLeft').addEventListener('click', () => moveSlide(-1));
$('slideRight').addEventListener('click', () => moveSlide(1));

segment($('numberingSeg'), v => { numbering = v === 'on'; updateCounter(cur); renderBar(); });

// Шаблоны
const TEMPLATES = {
  cover: { label: 'Обложка', dark: 70, darkMode: 'bottom', texts: [
    { text: 'Заголовок\nкарусели', y: 0.70, st: { size: 124, bold: true, align: 'left', lineHeight: 1.05 } },
    { text: 'листай →', y: 0.88, st: { size: 44, bold: false, align: 'left', opacity: 0.85 } } ] },
  list: { label: 'Список', dark: 55, darkMode: 'all', texts: [
    { text: 'Заголовок слайда', y: 0.17, st: { size: 80, bold: true, align: 'left' } },
    { text: '1. Первый пункт\n2. Второй пункт\n3. Третий пункт', y: 0.50, st: { size: 54, bold: false, align: 'left', lineHeight: 1.5 } } ] },
  plate: { label: 'На плашке', dark: 0, darkMode: 'all', texts: [
    { text: 'Главная мысль\nэтого слайда', y: 0.5, st: { size: 70, bold: true, plate: true, plateColor: '#000000', plateOpacity: 0.55 } } ] },
  quote: { label: 'Цитата', dark: 60, darkMode: 'all', texts: [
    { text: '«Короткая цитата или яркая мысль»', y: 0.45, st: { size: 80, bold: false, italic: true } },
    { text: '— Имя Автора', y: 0.66, st: { size: 42, bold: true, opacity: 0.85 } } ] },
  fact: { label: 'Цифра', dark: 60, darkMode: 'all', texts: [
    { text: '87%', y: 0.40, st: { size: 260, bold: true } },
    { text: 'пояснение к цифре\nв одну-две строки', y: 0.62, st: { size: 52, bold: false } } ] },
  final: { label: 'Финал', dark: 65, darkMode: 'all', texts: [
    { text: 'Сохрани,\nчтобы не потерять', y: 0.42, st: { size: 96, bold: true } },
    { text: 'Подписывайся →', y: 0.64, st: { size: 48, bold: true, color: '#111111', plate: true, plateColor: '#ffffff', plateOpacity: 0.95, plateRadius: 60 } } ] },
};
function baseFont() {
  if (isText()) return selected.getAttr('st').fontFamily;
  const t = layer.findOne('.textItem');
  return t ? t.getAttr('st').fontFamily : null;
}
function templateSlide(name, font, prev) {
  const t = TEMPLATES[name];
  return {
    bgColor: prev ? prev.bgColor : bg.fill(), blur: prev ? prev.blur : 0, photo: prev ? prev.photo : null,
    dark: t.dark, darkMode: t.darkMode,
    texts: t.texts.map(x => ({ st: Object.assign(clone(DEFAULT_STYLE), font ? { fontFamily: font } : {}, x.st),
      text: x.text, boxW: fmt.w * 0.84, x: fmt.w / 2, y: fmt.h * x.y, scale: 1, rotation: 0 })),
  };
}
Object.entries(TEMPLATES).forEach(([k, t]) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = t.label;
  b.addEventListener('click', () => {
    if (layer.findOne('.textItem') && !confirm('Заменить текст на этом слайде шаблоном? Фото останется.')) return;
    const font = baseFont();
    saveCurrent();
    slides[cur] = templateSlide(k, font, slides[cur]);
    restore(slides[cur]);
    renderBar();
  });
  $('tplList').appendChild(b);
});
$('newCarousel').addEventListener('click', () => {
  if (!confirm('Создать новую карусель из 5 слайдов? Текущие слайды будут заменены.')) return;
  const font = baseFont();
  const color = bg.fill();
  slides = ['cover', 'list', 'plate', 'fact', 'final'].map(n => templateSlide(n, font, { bgColor: color, blur: 0, photo: null }));
  slides.forEach((sl, i) => { restore(sl, i); sl.thumb = slideThumb(); });
  cur = 0;
  restore(slides[0]);
  renderBar();
  openPanel('slides');
  toast('Готово: 5 слайдов. Замените тексты и добавьте фото');
});
$('stretchPhoto').addEventListener('click', () => {
  if (!photo) { toast('Сначала добавьте фото на этот слайд'); return; }
  if (slides.length < 2) { toast('Сначала добавьте слайды — фото растянется на все'); return; }
  if (!confirm(`Растянуть это фото на все ${slides.length} слайда(ов)? Фото на других слайдах будут заменены.`)) return;
  saveCurrent();
  const N = slides.length, w = srcFull.width, h = srcFull.height;
  const s = Math.max(N * fmt.w / w, fmt.h / h);
  slides = slides.map((sl, i) => Object.assign({}, sl || {}, {
    blur: state.blur,
    photo: { src: srcFull, small: srcSmall, blurred: blurredFull, local: i === cur ? photoLocal : copyLocal(photoLocal),
      attrs: { x: N * fmt.w / 2 - i * fmt.w, y: fmt.h / 2, scaleX: s, scaleY: s, rotation: 0 } },
  }));
  restore(slides[cur]);
  slides.forEach((sl, i) => { if (i !== cur) { restore(sl, i); sl.thumb = slideThumb(); } });
  restore(slides[cur]);
  renderBar();
  toast('Фото растянуто на всю карусель');
});
$('fontAll').addEventListener('click', () => {
  if (!isText()) { toast('Сначала выберите текст с нужным шрифтом'); return; }
  const f = selected.getAttr('st').fontFamily;
  saveCurrent();
  slides.forEach(sl => (sl && sl.texts || []).forEach(t => { t.st.fontFamily = f; }));
  layer.find('.textItem').forEach(g => { g.getAttr('st').fontFamily = f; renderItem(g); });
  slides.forEach((sl, i) => { if (i !== cur && sl) { restore(sl, i); sl.thumb = slideThumb(); } });
  restore(slides[cur]);
  renderBar();
  toast('Шрифт применён ко всем слайдам');
});

// ---------- Проекты: автосохранение, список, резервная копия ----------
const newProjectMeta = () => ({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: 'Проект ' + new Date().toLocaleDateString('ru-RU'), created: Date.now() });
let project = newProjectMeta();
let lastSig = '', saving = false, loadingProject = false;
const canvasIds = new WeakMap(); let canvasSeq = 0;
const cid = c => { if (!canvasIds.has(c)) canvasIds.set(c, 'c' + (++canvasSeq)); return canvasIds.get(c); };
const fmtKey = () => (fmt === FORMATS.reel ? 'reel' : 'post');

function structOf(s) {
  if (!s) return null;
  return {
    bg: s.bgColor, b: s.blur, d: s.dark, dm: s.darkMode, t: s.texts,
    p: s.photo ? { i: cid(s.photo.src), a: s.photo.attrs,
      m: s.photo.local ? Object.entries(s.photo.local.masks).map(([k, m]) => k + ':' + cid(m) + ':' + (m.__v || 0)) : [],
      st: s.photo.local ? s.photo.local.strength : null } : null,
  };
}
function signature() {
  return JSON.stringify({ f: fmtKey(), n: numbering, name: project.name,
    s: slides.map((s, i) => structOf(i === cur ? snapshot(false) : s)) });
}
const bufCache = new WeakMap();
function canvasBuf(c, type, q) {
  const v = c.__v || 0, hit = bufCache.get(c);
  if (hit && hit.v === v) return hit.p;
  const p = new Promise(res => c.toBlob(b => res(b.arrayBuffer()), type, q));
  bufCache.set(c, { v, p });
  return p;
}
async function serializeProject() {
  slides[cur] = snapshot(true);
  const images = {};
  const out = [];
  for (const s of slides) {
    if (!s) { out.push(null); continue; }
    const o = { bgColor: s.bgColor, blur: s.blur || 0, dark: s.dark || 0, darkMode: s.darkMode || 'all', texts: s.texts || [], thumb: s.thumb || null };
    if (s.photo) {
      const id = cid(s.photo.src);
      if (!images[id]) images[id] = await canvasBuf(s.photo.src, 'image/jpeg', 0.95);
      const masks = {};
      const L = s.photo.local;
      if (L) for (const [k, m] of Object.entries(L.masks)) masks[k] = { w: m.width, h: m.height, buf: await canvasBuf(m, 'image/png') };
      o.photo = { img: id, attrs: s.photo.attrs, strength: L ? L.strength : null, masks };
    }
    out.push(o);
  }
  const cover = (out[0] && out[0].thumb) || null;
  return {
    full: { id: project.id, format: fmtKey(), numbering, slides: out, images },
    meta: { id: project.id, name: project.name, created: project.created, updated: Date.now(), count: out.length, cover },
  };
}
function setSaveStatus(t) { const el = $('saveStatus'); if (el) el.textContent = t; }
async function autosave(force) {
  if (saving || loadingProject) return;
  let sig;
  try { sig = signature(); } catch (_) { return; }
  if (!force && sig === lastSig) return;
  saving = true;
  try {
    const { full, meta } = await serializeProject();
    await idb.put(full, 'projects');
    await idb.put(meta, 'pmeta');
    lastSig = sig;
    try { localStorage.setItem('studio.lastProject', project.id); } catch (_) {}
    setSaveStatus('✓ сохранено ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
    renderBar();
  } catch (e) {
    setSaveStatus('⚠ не удалось сохранить');
  }
  saving = false;
}
setInterval(() => { if (!drawing && !pinch && !vp) autosave(); }, 4000);
document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });
window.addEventListener('pagehide', () => autosave());

async function bufToCanvas(buf, type) {
  const img = await loadImage(new Blob([buf], { type }));
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}
async function openProject(id) {
  const full = await idb.get(id, 'projects');
  const meta = await idb.get(id, 'pmeta');
  if (!full || !meta) { toast('Проект не найден'); return false; }
  loadingProject = true;
  try {
    const imgs = {};
    for (const [k, buf] of Object.entries(full.images || {})) {
      const c = await bufToCanvas(buf, 'image/jpeg');
      imgs[k] = { src: c, small: scaledCanvas(c, 700) };
    }
    const list = [];
    for (const o of full.slides || []) {
      if (!o) { list.push(null); continue; }
      const s = { bgColor: o.bgColor, blur: o.blur, dark: o.dark, darkMode: o.darkMode, texts: o.texts, thumb: o.thumb };
      if (o.photo && imgs[o.photo.img]) {
        const L = newLocal();
        if (o.photo.strength) L.strength = o.photo.strength;
        for (const [k, m] of Object.entries(o.photo.masks || {})) {
          const mc = await bufToCanvas(m.buf, 'image/png');
          const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
          c.getContext('2d').drawImage(mc, 0, 0, m.w, m.h);
          L.masks[k] = c;
        }
        s.photo = { src: imgs[o.photo.img].src, small: imgs[o.photo.img].small, blurred: null, local: L, attrs: o.photo.attrs };
      }
      list.push(s);
    }
    project = { id: meta.id, name: meta.name, created: meta.created };
    fmt = FORMATS[full.format] || FORMATS.post;
    setSeg($('formatSeg'), fmtKey());
    bg.size({ width: fmt.w, height: fmt.h });
    numbering = !!full.numbering;
    setSeg($('numberingSeg'), numbering ? 'on' : 'off');
    slides = list.length ? list : [null];
    cur = 0;
    restore(slides[0]);
    fit();
    renderBar();
    lastSig = signature();
    try { localStorage.setItem('studio.lastProject', project.id); } catch (_) {}
    setSaveStatus('✓ открыт');
  } finally { loadingProject = false; }
  return true;
}
function startNewProject() {
  project = newProjectMeta();
  slides = [null]; cur = 0;
  restore({ bgColor: '#1c1c1e' });
  renderBar();
  lastSig = signature();
  setSaveStatus('новый проект');
}

// Окно проектов
async function renderProjects() {
  $('pmName').value = project.name;
  const metas = ((await idb.all('pmeta')) || []).sort((a, b) => b.updated - a.updated);
  const box = $('pmList'); box.innerHTML = '';
  if (!metas.length) { box.innerHTML = '<p class="hint">Пока нет сохранённых проектов</p>'; return; }
  metas.forEach(m => {
    const row = document.createElement('div');
    row.className = 'pmItem' + (m.id === project.id ? ' on' : '');
    const img = document.createElement('img'); if (m.cover) img.src = m.cover;
    const info = document.createElement('div'); info.className = 'pmInfo';
    const d = new Date(m.updated);
    info.innerHTML = `<b></b><small>${m.count} слайд(ов) · ${d.toLocaleDateString('ru-RU')} ${d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</small>`;
    info.querySelector('b').textContent = m.name + (m.id === project.id ? ' — открыт' : '');
    const acts = document.createElement('div'); acts.className = 'pmActs';
    const dup = document.createElement('button'); dup.className = 'btn'; dup.textContent = 'Копия';
    const del = document.createElement('button'); del.className = 'btn danger'; del.textContent = 'Удалить';
    acts.append(dup, del);
    row.append(img, info, acts);
    const open = async () => {
      if (m.id === project.id) { $('projects').hidden = true; return; }
      await autosave();
      $('projects').hidden = true;
      toast('Открываю…', 1200);
      await openProject(m.id);
    };
    img.addEventListener('click', open); info.addEventListener('click', open);
    dup.addEventListener('click', async () => {
      if (m.id === project.id) await autosave(true);
      const full = await idb.get(m.id, 'projects'), meta = await idb.get(m.id, 'pmeta');
      const nid = newProjectMeta().id;
      await idb.put(Object.assign({}, full, { id: nid }), 'projects');
      await idb.put(Object.assign({}, meta, { id: nid, name: meta.name + ' (копия)', updated: Date.now(), created: Date.now() }), 'pmeta');
      renderProjects();
    });
    del.addEventListener('click', async () => {
      if (!confirm(`Удалить проект «${m.name}»? Это нельзя отменить.`)) return;
      await idb.del(m.id, 'projects'); await idb.del(m.id, 'pmeta');
      if (m.id === project.id) startNewProject();
      renderProjects();
    });
    box.appendChild(row);
  });
}
function openProjects() { autosave(); renderProjects(); $('projects').hidden = false; }
$('pmClose').addEventListener('click', () => { $('projects').hidden = true; });
$('pmName').addEventListener('change', () => {
  project.name = $('pmName').value.trim() || project.name;
  autosave(true).then(renderProjects);
});
$('pmNew').addEventListener('click', async () => {
  await autosave();
  startNewProject();
  $('projects').hidden = true;
  toast('Новый проект');
});
$('openProjects').addEventListener('click', openProjects);

// Резервная копия
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = str => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
function packBufs(o) {
  if (o instanceof ArrayBuffer) return { __b64: b64(o) };
  if (Array.isArray(o)) return o.map(packBufs);
  if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = packBufs(o[k]); return r; }
  return o;
}
function unpackBufs(o) {
  if (Array.isArray(o)) return o.map(unpackBufs);
  if (o && typeof o === 'object') { if ('__b64' in o) return unb64(o.__b64); const r = {}; for (const k in o) r[k] = unpackBufs(o[k]); return r; }
  return o;
}
$('bkExport').addEventListener('click', async () => {
  await autosave(true);
  toast('Готовлю копию…', 1500);
  const data = {
    app: 'studio', version: 1, date: new Date().toISOString(),
    projects: (await idb.all('projects')) || [], pmeta: (await idb.all('pmeta')) || [],
    fonts: (await idb.all('fonts')) || [], presets: userPresets, favColors,
  };
  const blob = new Blob([JSON.stringify(packBufs(data))], { type: 'application/json' });
  const file = new File([blob], `studio-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
});
$('bkImport').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  let data;
  try { data = unpackBufs(JSON.parse(await f.text())); } catch (_) { alert('Это не файл резервной копии приложения'); return; }
  if (!data || data.app !== 'studio') { alert('Это не файл резервной копии приложения'); return; }
  if (!confirm(`Восстановить из копии от ${new Date(data.date).toLocaleDateString('ru-RU')}? Проекты из копии добавятся к текущим (с тем же названием — заменятся).`)) return;
  for (const p of data.projects || []) await idb.put(p, 'projects');
  for (const m of data.pmeta || []) await idb.put(m, 'pmeta');
  for (const fo of data.fonts || []) {
    await idb.put(fo, 'fonts');
    if (!customFonts.includes(fo.name)) { try { await registerFont(fo.name, fo.data.slice(0)); customFonts.push(fo.name); } catch (_) {} }
  }
  customFonts.sort((a, b) => a.localeCompare(b));
  (data.presets || []).forEach(p => { if (!userPresets.some(u => u.name === p.name)) userPresets.push(p); });
  savePresets(userPresets); renderPresets();
  (data.favColors || []).forEach(c => { if (!favColors.includes(c)) favColors.push(c); });
  saveFav(); renderSwatchRows();
  rebuildFontSelect(isText() ? selected.getAttr('st').fontFamily : null);
  renderProjects();
  toast('Копия восстановлена');
});

// ---------- Формат ----------
segment($('formatSeg'), v => {
  const old = fmt;
  saveCurrent();
  fmt = FORMATS[v];
  bg.size({ width: fmt.w, height: fmt.h });
  slides.forEach(sl => {
    if (!sl) return;
    (sl.texts || []).forEach(t => { t.y = t.y * fmt.h / old.h; });
    if (sl.photo) {
      const s2 = Math.max(fmt.w / sl.photo.src.width, fmt.h / sl.photo.src.height);
      sl.photo.attrs = { x: fmt.w / 2, y: fmt.h / 2, scaleX: s2, scaleY: s2, rotation: 0 };
    }
  });
  restore(slides[cur]);
  fit();
  slides.forEach((sl, i) => { if (i !== cur && sl) { restore(sl, i); sl.thumb = slideThumb(); } });
  restore(slides[cur]);
  renderBar();
});
$('clearBtn').addEventListener('click', () => {
  if (!confirm('Очистить этот слайд? Фото и текст будут удалены.')) return;
  restore({ bgColor: bg.fill() });
  renderBar();
});
$('version').textContent = 'Версия ' + VERSION;

// ---------- Экспорт ----------
let exportFiles = [];
const toBlob = c => new Promise(r => c.toBlob(r, 'image/jpeg', 0.95));
$('exportBtn').addEventListener('click', async () => {
  select(null);
  saveCurrent();
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  const urls = [];
  exportFiles = [];
  for (let i = 0; i < slides.length; i++) {
    if (slides.length > 1) { restore(slides[i], i); refreshPlates(); }
    const blob = await toBlob(renderSlideCanvas(1));
    const name = slides.length > 1 ? `carousel-${stamp}-${String(i + 1).padStart(2, '0')}.jpg` : `slide-${stamp}.jpg`;
    exportFiles.push(new File([blob], name, { type: 'image/jpeg' }));
    urls.push(URL.createObjectURL(blob));
  }
  if (slides.length > 1) restore(slides[cur]);
  $$('#previewGrid img, #preview').forEach(img => { if (img.src && img.src.startsWith('blob:')) URL.revokeObjectURL(img.src); });
  const grid = $('previewGrid'); grid.innerHTML = '';
  const single = urls.length === 1;
  $('preview').hidden = !single;
  if (single) $('preview').src = urls[0];
  else urls.forEach(u => { const im = document.createElement('img'); im.src = u; grid.appendChild(im); });
  $('shareBtn').textContent = single ? 'Поделиться / сохранить' : `Сохранить все (${urls.length})`;
  $('modal').querySelector('.hint').innerHTML = single
    ? 'Способ 1: зажмите картинку пальцем → «Сохранить в Фото»<br>Способ 2: кнопка ниже → «Сохранить изображение»'
    : 'Кнопка ниже → «Сохранить изображения» — все слайды попадут в Фото по порядку.<br>Одну картинку можно сохранить, зажав её пальцем';
  $('modal').hidden = false;
});
$('shareBtn').addEventListener('click', async () => {
  if (!exportFiles.length) return;
  if (navigator.canShare && navigator.canShare({ files: exportFiles })) {
    try { await navigator.share({ files: exportFiles }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  for (const f of exportFiles) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    await new Promise(r => setTimeout(r, 300));
  }
});
$('closeModal').addEventListener('click', () => { $('modal').hidden = true; });

// ---------- Старт ----------
openPanel('photo');
updateOverlay();
rebuildFontSelect();
renderPresets();
renderSwatchRows();
fit();
renderBar();
(async () => {
  await loadSavedFonts();
  let last = null;
  try { last = localStorage.getItem('studio.lastProject'); } catch (_) {}
  let ok = false;
  if (last) { try { ok = await openProject(last); } catch (_) { ok = false; } }
  if (!ok) startNewProject();
})();
window.__studio = { stage, layer, addText, select, get selected() { return selected; }, get slides() { return slides; }, get cur() { return cur; } };

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
