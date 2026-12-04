(() => {
'use strict';
const VERSION = '0.2';

Konva.hitOnDragEnabled = true;
Konva.captureTouchEventsEnabled = true;
document.addEventListener('gesturestart', e => e.preventDefault());

const $ = id => document.getElementById(id);

// ---------- Форматы и шрифты ----------
const FORMATS = { post: { w: 1080, h: 1350 }, reel: { w: 1080, h: 1920 } };
let fmt = FORMATS.post;

const FONTS = [
  { name: 'Системный', css: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Roboto, Arial, sans-serif' },
  { name: 'Helvetica Neue', css: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { name: 'Avenir Next', css: '"Avenir Next", Avenir, sans-serif' },
  { name: 'Georgia', css: 'Georgia, serif' },
  { name: 'Times New Roman', css: '"Times New Roman", Times, serif' },
  { name: 'Courier New', css: '"Courier New", Courier, monospace' },
];
const SWATCHES = ['#ffffff', '#000000', '#f5e6d3', '#ffd60a', '#ff6b6b', '#ff9fb2', '#64d2ff', '#30d158', '#bf5af2'];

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

let photo = null;          // Konva.Image
let srcFull = null;        // исходное фото (уменьшенное до 2400px)
let srcSmall = null;       // превью для быстрого блюра при перетаскивании ползунка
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
  const k = Math.min(1, max / Math.max(src.width || src.naturalWidth, src.height || src.naturalHeight));
  const w = Math.round((src.width || src.naturalWidth) * k), h = Math.round((src.height || src.naturalHeight) * k);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(src, 0, 0, w, h);
  return c;
}

async function setPhoto(file) {
  let img;
  try { img = await loadImage(file); } catch (e) { alert(e.message); return; }
  srcFull = scaledCanvas(img, 2400);
  srcSmall = scaledCanvas(srcFull, 700);
  if (!photo) {
    photo = new Konva.Image({ draggable: true, name: 'photo' });
    layer.add(photo);
  }
  photo.zIndex(1);
  photo.image(srcFull);
  photo.width(srcFull.width);
  photo.height(srcFull.height);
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

// Размытие с «продлёнными» краями, чтобы по краям не появлялась прозрачная кайма
function blurred(src, amount) {
  const w = src.width, h = src.height;
  const r = Math.min(254, Math.max(1, Math.round(amount / 100 * Math.max(w, h) * 0.035)));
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
  if (state.blur <= 0) photo.image(srcFull);
  else photo.image(blurred(preview ? srcSmall : srcFull, state.blur));
  layer.batchDraw();
}

function updateOverlay() {
  overlay.size({ width: fmt.w, height: fmt.h });
  const a = state.dark / 100;
  if (state.darkMode === 'all') {
    overlay.fillPriority('color');
    overlay.opacity(a);
  } else {
    overlay.opacity(1);
    overlay.fillPriority('linear-gradient');
    const top = state.darkMode === 'top';
    overlay.fillLinearGradientStartPoint({ x: 0, y: top ? fmt.h * 0.65 : fmt.h * 0.35 });
    overlay.fillLinearGradientEndPoint({ x: 0, y: top ? 0 : fmt.h });
    overlay.fillLinearGradientColorStops([0, 'rgba(0,0,0,0)', 1, `rgba(0,0,0,${Math.min(1, a * 1.15)})`]);
  }
  layer.batchDraw();
}

// ---------- Текст ----------
function recenter(t) {
  t.offsetX(t.width() / 2);
  t.offsetY(t.height() / 2);
}
function addText() {
  const t = new Konva.Text({
    text: 'Ваш текст', x: fmt.w / 2, y: fmt.h / 2,
    width: fmt.w * 0.84, fontSize: 96, fontFamily: FONTS[0].css, fontStyle: 'bold',
    fill: '#ffffff', align: 'center', lineHeight: 1.15, padding: 10,
    draggable: true, name: 'text',
    shadowColor: '#000', shadowBlur: 0, shadowOpacity: 0, shadowOffset: { x: 0, y: 0 },
  });
  recenter(t);
  layer.add(t);
  tr.moveToTop();
  select(t);
  openPanel('text');
  return t;
}
function setShadow(t, v) {
  t.shadowBlur(v);
  t.shadowOpacity(v > 0 ? 0.75 : 0);
  t.shadowOffset({ x: 0, y: Math.round(v / 6) });
}

// ---------- Выбор элементов ----------
function select(node) {
  selected = node;
  tr.nodes(node ? [node] : []);
  tr.moveToTop();
  const isText = node && node.hasName('text');
  document.body.classList.toggle('has-text', !!isText);
  if (isText) fillTextPanel(node);
  layer.batchDraw();
}

stage.on('click tap', e => {
  const n = e.target;
  if (n.getParent() && n.getParent().className === 'Transformer') return;
  if (n === stage || n === bg) { select(null); return; }
  if (n.hasName('text')) { select(n); openPanel('text'); }
  else if (n.hasName('photo')) { select(n); openPanel('photo'); }
});

// Два пальца: масштаб и поворот выбранного элемента (или фото)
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
  const k = dist(t) / pinch.d;
  const s = Math.max(0.05, pinch.s * k);
  pinch.n.scale({ x: s, y: s });
  let r = pinch.r + (ang(t) - pinch.a);
  const m = ((r % 90) + 90) % 90;
  if (m < 3) r -= m; else if (m > 87) r += 90 - m;
  pinch.n.rotation(r);
  layer.batchDraw();
});
stage.on('touchend touchcancel', e => {
  if (pinch && e.evt.touches.length < 2) { pinch.n.draggable(true); pinch = null; }
});

// ---------- Панели ----------
function openPanel(name) {
  document.querySelectorAll('#panel section').forEach(s => s.classList.toggle('on', s.dataset.panel === name));
  document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === name));
  requestAnimationFrame(fit);
}
document.querySelectorAll('#toolbar [data-tool]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.tool)));

function bindRange(id, outId, fn) {
  const el = $(id), out = $(outId);
  el.addEventListener('input', () => { out.textContent = el.value; fn(+el.value, false); });
  el.addEventListener('change', () => fn(+el.value, true));
}
function segment(id, fn) {
  const box = $(id);
  box.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    fn(b.dataset.v);
  });
}
function setSegment(id, v) {
  $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === v));
}

// Фото
$('photoInput').addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) setPhoto(f);
  e.target.value = '';
});
$('refitBtn').addEventListener('click', coverFit);
let blurRaf = 0;
bindRange('blurRange', 'blurOut', (v, final) => {
  state.blur = v;
  cancelAnimationFrame(blurRaf);
  if (final) applyBlur(false);
  else blurRaf = requestAnimationFrame(() => applyBlur(true));
});
bindRange('darkRange', 'darkOut', v => { state.dark = v; updateOverlay(); });
segment('darkMode', v => { state.darkMode = v; updateOverlay(); });

// Текст
FONTS.forEach((f, i) => {
  const o = document.createElement('option');
  o.value = i; o.textContent = f.name; o.style.fontFamily = f.css;
  $('fontSelect').appendChild(o);
});
SWATCHES.forEach(c => {
  const b = document.createElement('button');
  b.style.background = c; b.dataset.c = c;
  $('colorRow').insertBefore(b, $('colorInput'));
});
$('colorRow').addEventListener('click', e => {
  const c = e.target.dataset && e.target.dataset.c;
  if (c && isText()) { selected.fill(c); $('colorInput').value = c; layer.batchDraw(); }
});
const isText = () => selected && selected.hasName('text');
const withText = fn => (...a) => { if (isText()) { fn(selected, ...a); layer.batchDraw(); } };

$('textInput').addEventListener('input', withText((t) => { t.text($('textInput').value || ' '); recenter(t); tr.forceUpdate(); }));
$('fontSelect').addEventListener('change', withText(t => { t.fontFamily(FONTS[+$('fontSelect').value].css); recenter(t); tr.forceUpdate(); }));
$('boldBtn').addEventListener('click', withText(t => {
  t.fontStyle(t.fontStyle() === 'bold' ? 'normal' : 'bold');
  $('boldBtn').classList.toggle('primary', t.fontStyle() === 'bold');
  recenter(t); tr.forceUpdate();
}));
segment('alignSeg', withText((t, v) => t.align(v)));
bindRange('sizeRange', 'sizeOut', withText((t, v) => { t.fontSize(v); recenter(t); tr.forceUpdate(); }));
$('colorInput').addEventListener('input', withText(t => t.fill($('colorInput').value)));
bindRange('shadowRange', 'shadowOut', withText((t, v) => setShadow(t, v)));
bindRange('opacityRange', 'opacityOut', withText((t, v) => t.opacity(v / 100)));
$('addTextBtn').addEventListener('click', addText);
$('addTextBtn2').addEventListener('click', addText);
$('dupBtn').addEventListener('click', withText(t => {
  const c = t.clone({ x: t.x() + 40, y: t.y() + 40 });
  layer.add(c); tr.moveToTop(); select(c);
}));
$('delBtn').addEventListener('click', withText(t => { select(null); t.destroy(); }));

function fillTextPanel(t) {
  $('textInput').value = t.text();
  const fi = FONTS.findIndex(f => f.css === t.fontFamily());
  $('fontSelect').value = fi < 0 ? 0 : fi;
  $('boldBtn').classList.toggle('primary', t.fontStyle() === 'bold');
  setSegment('alignSeg', t.align());
  $('sizeRange').value = $('sizeOut').textContent = Math.round(t.fontSize());
  $('colorInput').value = /^#[0-9a-f]{6}$/i.test(t.fill()) ? t.fill() : '#ffffff';
  $('shadowRange').value = $('shadowOut').textContent = Math.round(t.shadowBlur());
  $('opacityRange').value = $('opacityOut').textContent = Math.round(t.opacity() * 100);
}

// Формат
segment('formatSeg', v => {
  const old = fmt;
  fmt = FORMATS[v];
  bg.size({ width: fmt.w, height: fmt.h });
  layer.find('.text').forEach(t => t.y(t.y() * fmt.h / old.h));
  coverFit();
  updateOverlay();
  fit();
});
$('bgColor').addEventListener('input', () => { bg.fill($('bgColor').value); layer.batchDraw(); });
$('clearBtn').addEventListener('click', () => {
  if (!confirm('Очистить слайд? Фото и текст будут удалены.')) return;
  select(null);
  layer.find('.text').forEach(t => t.destroy());
  if (photo) { photo.destroy(); photo = null; srcFull = srcSmall = null; }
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
fit();
window.__studio = { stage, layer, addText, select, get photo() { return photo; } };

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
