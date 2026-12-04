// Полноэкранный редактор фото в стиле Zebra: эффект + маска, сила свайпом
'use strict';
(() => {
const S = window.S;
const $ = S.$, $$ = S.$$;
const PREV = 1200;

const T = {
  open: false, groupKey: null, group: null, item: null, values: {}, param: null,
  src: null, prev: null, mask: null, maskMode: 'all',
  draw: false, drawTool: 'brush', brush: 60,
  hist: [], redo: [], onDone: null, changed: false, showOrig: false,
  fxKey: '', fxCanvas: null,
  view: { z: 1, x: 0, y: 0 }, fit: null,
};
S.ptool = T;

// ---------- Открытие ----------
T.start = async (groupKey, src, opts = {}) => {
  T.groupKey = groupKey; T.group = S.FX[groupKey];
  T.src = src; T.prev = S.scaled(src, PREV);
  T.mask = S.canvas(T.prev.width, T.prev.height);
  T.onDone = opts.onDone || null;
  T.returnTo = opts.returnTo || 'home';
  T.hist = []; T.redo = []; T.changed = false; T.draw = false;
  T.view = { z: 1, x: 0, y: 0 };
  T.fxKey = ''; T.fxCanvas = null; T.bgKey = ''; T.item = null;
  $('ptTitle').textContent = T.group.title;
  $('ptDone').textContent = opts.doneLabel || '✓';
  S.show('ptool');
  T.open = true;
  setDraw(false);
  selectItem(T.group.items[groupKey === 'blur' ? 2 : 0], true);
  resize();
  await setMaskMode(T.group.defMask, true);
  renderThumbs();
};

function selectItem(item, silent) {
  if (!silent) pushHist();
  T.item = item;
  const vals = {};
  for (const [k, p] of Object.entries(item.params)) vals[k] = p.def;
  T.values = vals;
  T.param = Object.keys(item.params)[0];
  $$('#ptEffects button').forEach(b => b.classList.toggle('on', b.dataset.id === item.id));
  renderTabs();
  render();
}
function renderTabs() {
  const box = $('ptTabs'); box.innerHTML = '';
  for (const [k, p] of Object.entries(T.item.params)) {
    const b = document.createElement('button');
    b.textContent = p.name; b.className = k === T.param ? 'on' : '';
    b.addEventListener('click', () => { T.param = k; renderTabs(); });
    box.appendChild(b);
  }
  updateRuler();
}
function updateRuler() {
  const p = T.item.params[T.param], v = T.values[T.param];
  const t = (v - p.min) / (p.max - p.min);
  $('ptFill').style.width = (t * 100) + '%';
  $('ptMark').style.left = (t * 100) + '%';
  $('ptValue').textContent = Math.round(v);
}
function setValue(k, v) {
  const p = T.item.params[k];
  T.values[k] = Math.max(p.min, Math.min(p.max, v));
  updateRuler();
  T.changed = true;
  renderSoon();
}

// ползунок-линейка: можно тянуть пальцем
(() => {
  const r = $('ptRuler');
  let active = false;
  const setFrom = e => {
    const b = r.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width));
    const p = T.item.params[T.param];
    setValue(T.param, p.min + t * (p.max - p.min));
  };
  r.addEventListener('pointerdown', e => { if (!T.item) return; e.preventDefault(); r.setPointerCapture(e.pointerId); active = true; pushHist(); setFrom(e); });
  r.addEventListener('pointermove', e => { if (active) setFrom(e); });
  const end = () => { active = false; };
  r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end);
})();

// ---------- Миниатюры эффектов ----------
function renderThumbs() {
  const box = $('ptEffects'); box.innerHTML = '';
  const tiny = S.scaled(T.prev, 150);
  const tmask = S.canvas(tiny.width, tiny.height);
  tmask.getContext('2d').drawImage(T.mask, 0, 0, tiny.width, tiny.height);
  T.group.items.forEach(item => {
    const b = document.createElement('button');
    b.dataset.id = item.id;
    if (item === T.item) b.classList.add('on');
    const img = document.createElement('img');
    try {
      const v = {}; for (const [k, p] of Object.entries(item.params)) v[k] = p.def;
      const full = S.canvas(tiny.width, tiny.height); full.getContext('2d').fillRect(0, 0, 1, 1);
      const m = T.group.cutout ? tmask : (() => { const c = S.canvas(tiny.width, tiny.height), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c; })();
      const out = S.composite(tiny, T.group, item, v, m);
      img.src = (T.group.cutout && item.id === 'transparent' ? checker(out) : out).toDataURL('image/jpeg', 0.8);
    } catch (_) {}
    const s = document.createElement('span'); s.textContent = item.name;
    b.append(img, s);
    b.addEventListener('click', () => { if (item !== T.item) { selectItem(item); T.changed = true; } });
    box.appendChild(b);
  });
}
function checker(c) {
  const o = S.canvas(c.width, c.height), g = o.getContext('2d');
  const s = Math.max(6, Math.round(c.width / 16));
  for (let y = 0; y < o.height; y += s) for (let x = 0; x < o.width; x += s) {
    g.fillStyle = ((x + y) / s) % 2 ? '#d8d8d8' : '#ffffff'; g.fillRect(x, y, s, s);
  }
  g.drawImage(c, 0, 0);
  return o;
}

// ---------- Маска ----------
async function setMaskMode(mode, silent) {
  if (!silent) pushHist();
  const g = T.mask.getContext('2d');
  const w = T.mask.width, h = T.mask.height;
  if (mode === 'quick') { setDraw(true); setDrawTool('brush'); markMask('quick'); S.toast(T.group.cutout ? 'Кисть — добавить к объекту, ластик — убрать' : 'Рисуйте пальцем, где нужен эффект'); return; }
  if (mode === 'all') { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  else if (mode === 'none') { g.clearRect(0, 0, w, h); if (!silent) { setDraw(true); setDrawTool('brush'); S.toast('Нарисуйте пальцем, где применить эффект'); } }
  else if (mode === 'object' || mode === 'bg') {
    let m;
    try { m = await S.segmentObject(T.prev); }
    catch (e) { S.toast('Не удалось загрузить модель выделения. Проверьте интернет при первом запуске.', 4000); return; }
    g.clearRect(0, 0, w, h);
    if (mode === 'object') g.drawImage(m, 0, 0, w, h);
    else { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; g.drawImage(m, 0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  }
  T.maskMode = mode;
  markMask(mode);
  if (!silent) T.changed = true;
  render();
  if (T.group.cutout) renderThumbs();
}
function markMask(mode) { $$('#ptMasks button').forEach(b => b.classList.toggle('on', b.dataset.v === mode)); }
$('ptMasks').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) setMaskMode(b.dataset.v); });

function setDraw(on) {
  T.draw = on;
  if (on) markMask('quick'); else if (T.maskMode === 'custom') markMask('');
  $('ptDraw').classList.toggle('on', on);
  document.body.classList.toggle('pt-drawing', on);
  render();
}
function setDrawTool(t) { T.drawTool = t; S.setSeg($('ptDrawTool'), t); }
$('ptDraw').addEventListener('click', () => { setDraw(!T.draw); if (T.draw) S.toast(T.group.cutout ? 'Кисть — добавить к объекту, ластик — убрать. Двумя пальцами — увеличить' : 'Кисть: рисуйте, где нужен эффект. Двумя пальцами — увеличить', 2800); });
S.segment($('ptDrawTool'), v => setDrawTool(v));
$('ptBrush').addEventListener('input', () => { T.brush = +$('ptBrush').value; });
$('ptDrawDone').addEventListener('click', () => setDraw(false));
$('ptMaskInvert').addEventListener('click', () => {
  pushHist();
  const w = T.mask.width, h = T.mask.height;
  const inv = S.canvas(w, h), g = inv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out'; g.drawImage(T.mask, 0, 0);
  const mg = T.mask.getContext('2d'); mg.clearRect(0, 0, w, h); mg.drawImage(inv, 0, 0);
  T.maskMode = 'custom'; markMask(''); T.changed = true; render();
});

// ---------- История ----------
function pushHist() {
  if (!T.mask) return;
  T.hist.push({ item: T.item, values: S.clone(T.values || {}), mask: S.copyCanvas(T.mask), mode: T.maskMode });
  if (T.hist.length > 12) T.hist.shift();
  T.redo = [];
}
function applyState(s) {
  T.item = s.item; T.values = S.clone(s.values);
  const g = T.mask.getContext('2d'); g.clearRect(0, 0, T.mask.width, T.mask.height); g.drawImage(s.mask, 0, 0);
  T.maskMode = s.mode; markMask(s.mode);
  if (!T.item.params[T.param]) T.param = Object.keys(T.item.params)[0];
  $$('#ptEffects button').forEach(b => b.classList.toggle('on', b.dataset.id === T.item.id));
  renderTabs(); render();
}
const curState = () => ({ item: T.item, values: S.clone(T.values), mask: S.copyCanvas(T.mask), mode: T.maskMode });
$('ptUndo').addEventListener('click', () => { const s = T.hist.pop(); if (!s) return; T.redo.push(curState()); applyState(s); });
$('ptRedo').addEventListener('click', () => { const s = T.redo.pop(); if (!s) return; T.hist.push(curState()); applyState(s); });

// ---------- Отрисовка ----------
const cv = $('ptCanvas');
function resize() {
  const v = $('ptView'), dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(v.clientWidth * dpr); cv.height = Math.round(v.clientHeight * dpr);
  cv.style.width = v.clientWidth + 'px'; cv.style.height = v.clientHeight + 'px';
  render();
}
window.addEventListener('resize', () => { if (T.open) resize(); });
if (window.ResizeObserver) new ResizeObserver(() => { if (T.open) resize(); }).observe($('ptView'));

function previewResult() {
  const key = T.item.id + JSON.stringify(T.values);
  if (T.group.cutout) {
    if (T.bgKey !== key) { T.bgKey = key; T.bgCanvas = T.item.bg(T.prev, T.values); }
    const w = T.prev.width, h = T.prev.height;
    const out = S.canvas(w, h), g = out.getContext('2d');
    if (T.bgCanvas) g.drawImage(T.bgCanvas, 0, 0);
    else { const ch = checker(S.canvas(w, h)); g.drawImage(ch, 0, 0); }
    const obj = S.canvas(w, h), og = obj.getContext('2d');
    og.drawImage(T.prev, 0, 0);
    og.globalCompositeOperation = 'destination-in';
    const f = Math.round((T.values.e || 0) / 100 * 6 * Math.max(w, h) / 1000);
    if (f > 0) { const m = S.copyCanvas(T.mask); StackBlur.canvasRGBA(m, 0, 0, w, h, f); og.drawImage(m, 0, 0); }
    else og.drawImage(T.mask, 0, 0);
    g.drawImage(obj, 0, 0);
    return out;
  }
  if (T.fxKey !== key) { T.fxKey = key; T.fxCanvas = T.item.run(T.prev, T.values); }
  const w = T.prev.width, h = T.prev.height;
  const out = S.canvas(w, h), g = out.getContext('2d');
  g.drawImage(T.prev, 0, 0);
  const t = S.canvas(w, h), tg = t.getContext('2d');
  tg.drawImage(T.fxCanvas, 0, 0);
  tg.globalCompositeOperation = 'destination-in';
  tg.drawImage(T.mask, 0, 0);
  g.drawImage(t, 0, 0);
  return out;
}
function render() {
  if (!T.open || !T.prev || !T.item || !cv.width) return;
  const dpr = window.devicePixelRatio || 1;
  const W = cv.width / dpr, H = cv.height / dpr;
  const s0 = Math.min(W / T.prev.width, H / T.prev.height);
  const s = s0 * T.view.z;
  const w = T.prev.width * s, h = T.prev.height * s;
  const x = (W - w) / 2 + T.view.x, y = (H - h) / 2 + T.view.y;
  T.fit = { x, y, s, s0, W, H };
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const img = T.showOrig ? T.prev : previewResult();
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, x, y, w, h);
  if (T.draw && !T.showOrig) {
    // маска красным полупрозрачным
    const o = S.canvas(T.mask.width, T.mask.height), og = o.getContext('2d');
    og.fillStyle = T.group.cutout ? 'rgba(0,140,255,0.45)' : 'rgba(255,40,80,0.45)'; og.fillRect(0, 0, o.width, o.height);
    og.globalCompositeOperation = 'destination-in'; og.drawImage(T.mask, 0, 0);
    g.drawImage(o, x, y, w, h);
  }
  if (lasso && lasso.length > 2) {
    g.beginPath(); g.moveTo(lasso[0].x * s + x, lasso[0].y * s + y);
    lasso.forEach(p => g.lineTo(p.x * s + x, p.y * s + y));
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([8, 6]); g.stroke(); g.setLineDash([]);
  }
  if (cursor) {
    g.beginPath(); g.arc(cursor.x, cursor.y, T.brush / 2, 0, Math.PI * 2);
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  }
  $('ptZoomReset').hidden = T.view.z === 1;
}
const renderSoon = S.raf(render);

// ---------- Жесты ----------
const view = $('ptView');
const pts = new Map();
let gesture = null, lasso = null, cursor = null, pressT = 0;
const local = e => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const toImg = p => ({ x: (p.x - T.fit.x) / T.fit.s, y: (p.y - T.fit.y) / T.fit.s });

view.addEventListener('pointerdown', e => {
  e.preventDefault();
  view.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, local(e));
  if (pts.size === 2) {
    if (gesture && gesture.type === 'paint' && gesture.moves < 6) undoQuiet();
    lasso = null; cursor = null;
    const [a, b] = [...pts.values()];
    gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, z: T.view.z, vx: T.view.x, vy: T.view.y };
    clearTimeout(pressT); T.showOrig = false;
    return;
  }
  if (pts.size > 2) return;
  const p = local(e);
  if (T.draw) {
    pushHist();
    if (T.drawTool === 'lasso') { lasso = [toImg(p)]; gesture = { type: 'lasso' }; }
    else { gesture = { type: 'paint', last: toImg(p), moves: 0 }; paintAt(toImg(p), null); cursor = p; }
    renderSoon();
  } else {
    gesture = { type: 'swipe', x0: p.x, y0: p.y, v0: T.values[T.param], moved: false, histPushed: false };
    clearTimeout(pressT);
    pressT = setTimeout(() => { if (gesture && gesture.type === 'swipe' && !gesture.moved) { T.showOrig = true; render(); } }, 380);
  }
});
view.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, local(e));
  if (!gesture) return;
  if (gesture.type === 'pinch' && pts.size >= 2) {
    const [a, b] = [...pts.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const z = Math.min(8, Math.max(1, gesture.z * d / gesture.d));
    // точка под пальцами остаётся на месте
    const s0 = T.fit.s0, W = T.fit.W, H = T.fit.H;
    const oldS = s0 * gesture.z, newS = s0 * z;
    const ox = (W - T.prev.width * oldS) / 2 + gesture.vx, oy = (H - T.prev.height * oldS) / 2 + gesture.vy;
    const ix = (gesture.m.x - ox) / oldS, iy = (gesture.m.y - oy) / oldS;
    const nx = m.x - ix * newS, ny = m.y - iy * newS;
    T.view = { z, x: nx - (W - T.prev.width * newS) / 2, y: ny - (H - T.prev.height * newS) / 2 };
    if (z === 1) T.view.x = T.view.y = 0;
    renderSoon();
    return;
  }
  const p = local(e);
  if (gesture.type === 'paint') {
    const q = toImg(p);
    paintAt(q, gesture.last); gesture.last = q; gesture.moves++;
    cursor = p; renderSoon();
  } else if (gesture.type === 'lasso') {
    const q = toImg(p), l = lasso[lasso.length - 1];
    if (Math.hypot(q.x - l.x, q.y - l.y) * T.fit.s > 4) { lasso.push(q); renderSoon(); }
  } else if (gesture.type === 'swipe') {
    const dx = p.x - gesture.x0, dy = p.y - gesture.y0;
    if (!gesture.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
      gesture.moved = true; clearTimeout(pressT);
      if (T.showOrig) { T.showOrig = false; }
      pushHist();
    }
    if (gesture.moved) {
      const pr = T.item.params[T.param];
      setValue(T.param, gesture.v0 + dx / T.fit.W * (pr.max - pr.min) * 1.2);
    }
  }
});
function endPointer(e) {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  clearTimeout(pressT);
  if (T.showOrig) { T.showOrig = false; render(); }
  if (!gesture) return;
  if (gesture.type === 'pinch') { if (pts.size === 0) gesture = null; return; }
  if (gesture.type === 'lasso' && lasso && lasso.length > 3) fillLasso(lasso);
  if (gesture.type === 'paint' || gesture.type === 'lasso') { T.maskMode = 'custom'; markMask('quick'); T.changed = true; }
  lasso = null; cursor = null; gesture = null;
  render();
}
view.addEventListener('pointerup', endPointer);
view.addEventListener('pointercancel', endPointer);
$('ptZoomReset').addEventListener('click', () => { T.view = { z: 1, x: 0, y: 0 }; render(); });

function paintAt(p, last) {
  const g = T.mask.getContext('2d');
  const r = T.brush / 2 / T.fit.s;
  g.globalCompositeOperation = T.drawTool === 'erase' ? 'destination-out' : 'source-over';
  const dab = q => {
    const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r, 0, Math.PI * 2); g.fill();
  };
  if (!last) dab(p);
  else {
    const d = Math.hypot(p.x - last.x, p.y - last.y), n = Math.max(1, Math.ceil(d / Math.max(1, r / 4)));
    for (let i = 1; i <= n; i++) dab({ x: last.x + (p.x - last.x) * i / n, y: last.y + (p.y - last.y) * i / n });
  }
  g.globalCompositeOperation = 'source-over';
}
function fillLasso(l) {
  const w = T.mask.width, h = T.mask.height;
  const t = S.canvas(w, h), g = t.getContext('2d');
  g.beginPath(); g.moveTo(l[0].x, l[0].y); l.forEach(p => g.lineTo(p.x, p.y)); g.closePath();
  g.fillStyle = '#fff'; g.fill();
  StackBlur.canvasRGBA(t, 0, 0, w, h, Math.max(2, Math.round(Math.max(w, h) / 300)));
  const mg = T.mask.getContext('2d');
  mg.globalCompositeOperation = T.drawTool === 'erase' ? 'destination-out' : 'source-over';
  mg.drawImage(t, 0, 0);
  mg.globalCompositeOperation = 'source-over';
}
function undoQuiet() { const s = T.hist.pop(); if (s) { const g = T.mask.getContext('2d'); g.clearRect(0, 0, T.mask.width, T.mask.height); g.drawImage(s.mask, 0, 0); } }

// ---------- Готово / закрыть ----------
$('ptClose').addEventListener('click', () => {
  if (T.changed && !confirm('Выйти без сохранения изменений?')) return;
  T.open = false;
  S.show(T.returnTo);
});
$('ptDone').addEventListener('click', async () => {
  S.busy('Сохраняю в полном качестве…');
  await new Promise(r => setTimeout(r, 40));
  let out;
  try { out = S.composite(T.src, T.group, T.item, T.values, T.mask); }
  catch (e) { S.busy(null); alert('Не хватило памяти телефона. Попробуйте фото поменьше.'); return; }
  S.busy(null);
  T.open = false;
  const transparent = T.group.cutout && T.item.id === 'transparent';
  if (T.onDone) T.onDone(out, { transparent });
})
})();
