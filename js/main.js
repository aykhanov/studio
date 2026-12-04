// Главная, шаблоны, проекты, запуск
'use strict';
(() => {
const S = window.S;
const { $, $$ } = S;

// ---------- Навигация ----------
S.goHome = () => { S.show('home'); renderRecent(); renderHomeTpl(); };
$$('.tabbar button[data-nav]').forEach(b => b.addEventListener('click', () => {
  const n = b.dataset.nav;
  if (n === 'home') S.goHome();
  if (n === 'templates') S.openTemplates();
  if (n === 'projects') openProjects();
}));
function markNav(n) { $$('.tabbar button[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === n)); }

// ---------- Инструменты с главной ----------
async function runTool(group, src) {
  src = src || await S.pickPhoto();
  if (!src) return;
  S.ptool.start(group, src, { returnTo: 'home', onDone: (out, info) => showDone(out, info) });
}
$$('[data-act]').forEach(b => b.addEventListener('click', async () => {
  const a = b.dataset.act;
  if (['blur', 'dark', 'filter', 'cutout'].includes(a)) return runTool(a);
  if (a === 'carousel') return S.ed.newProject('post');
  if (a === 'reels') return S.ed.newProject('reel');
  if (a === 'text') return S.ed.addText();
  if (a === 'templates') return S.openTemplates();
  if (a === 'projects') return openProjects();
  if (a === 'photo') { const c = await S.pickPhoto(); if (c) S.ed.newProject('post', c); }
}));

// Результат инструмента: сохранить, в карусель, ещё эффект
let doneCanvas = null, doneInfo = null;
function showDone(out, info) {
  doneCanvas = out; doneInfo = info || {};
  S.show('done');
  const url = out.toDataURL(doneInfo.transparent ? 'image/png' : 'image/jpeg', 0.92);
  $('dsImg').src = url;
  $('dsImg').classList.toggle('checker', !!doneInfo.transparent);
}
$('dsSave').addEventListener('click', async () => {
  const png = !!doneInfo.transparent;
  const blob = await S.toBlob(doneCanvas, png ? 'image/png' : 'image/jpeg', 0.95);
  S.shareFiles([new File([blob], `photo-${S.stamp()}.${png ? 'png' : 'jpg'}`, { type: blob.type })]);
});
$('dsCarousel').addEventListener('click', () => S.ed.newProject('post', doneCanvas));
$('dsReel').addEventListener('click', () => S.ed.newProject('reel', doneCanvas));
$$('[data-more]').forEach(b => b.addEventListener('click', () => runTool(b.dataset.more, doneCanvas)));
$('dsClose').addEventListener('click', () => S.goHome());

// ---------- Шаблоны ----------
const thumbCache = {};
S.openTemplates = () => {
  S.show('templates'); markNav('templates');
  const box = $('tplSections');
  if (box.dataset.ready) return;
  box.dataset.ready = '1';
  const sections = [];
  S.TEMPLATES.forEach(t => { let s = sections.find(x => x.name === t.section); if (!s) sections.push(s = { name: t.section, items: [] }); s.items.push(t); });
  sections.forEach(sec => {
    const h = document.createElement('h2'); h.textContent = sec.name + ' ›';
    const row = document.createElement('div'); row.className = 'hscroll';
    sec.items.forEach(t => {
      const card = document.createElement('button'); card.className = 'tplCard ' + t.fmt;
      const img = document.createElement('img'); img.alt = t.name;
      const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = '❐ ' + t.slides.length;
      card.append(img, badge);
      card.addEventListener('click', () => S.ed.newFromTemplate(t));
      row.appendChild(card);
      // миниатюры рисуем по очереди, чтобы не тормозить
      requestIdleOrTimeout(() => { img.src = thumbCache[t.id] || (thumbCache[t.id] = S.renderTemplateThumb(t)); });
    });
    box.append(h, row);
  });
};
const queue = []; let qBusy = false;
function requestIdleOrTimeout(fn) {
  queue.push(fn);
  if (qBusy) return; qBusy = true;
  const step = () => { const f = queue.shift(); if (!f) { qBusy = false; return; } try { f(); } catch (_) {} setTimeout(step, 16); };
  S.fontsReady.then(() => setTimeout(step, 30));
}
$('tplClose').addEventListener('click', () => S.goHome());

// ---------- Меню действий (снизу) ----------
S.actions = (title, items) => new Promise(res => {
  const box = $('asItems'); box.innerHTML = ''; $('asTitle').textContent = title || '';
  $('asTitle').hidden = !title;
  const close = v => { $('actSheet').hidden = true; res(v); };
  items.forEach(it => {
    const b = document.createElement('button'); b.className = 'asItem' + (it.danger ? ' danger' : ''); b.textContent = it.label;
    b.addEventListener('click', () => { close(it.value !== undefined ? it.value : it.label); if (it.fn) it.fn(); });
    box.appendChild(b);
  });
  $('asCancel').onclick = () => close(null);
  $('actSheet').onclick = e => { if (e.target.id === 'actSheet') close(null); };
  $('actSheet').hidden = false;
});

// ---------- Проекты: папки, порядок, выбор ----------
const pm = { folder: 'all', select: false, sel: new Set(), sortable: null };
const getFolders = () => S.ls.get('folders', []);
const setFolders = f => S.ls.set('folders', f);
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
async function openProjects() {
  S.show('projects'); markNav('projects');
  await renderProjects();
}
async function allMetas() {
  const metas = (await S.idb.all('pmeta')) || [];
  // проекты без порядка (новые) — в начало, по дате изменения
  const fresh = metas.filter(m => m.order == null).sort((a, b) => b.updated - a.updated);
  if (fresh.length) {
    const rest = metas.filter(m => m.order != null).sort((a, b) => a.order - b.order);
    const all = [...fresh, ...rest];
    for (let i = 0; i < all.length; i++) if (all[i].order !== i) { all[i].order = i; await S.idb.put(all[i], 'pmeta'); }
    return all;
  }
  return metas.sort((a, b) => a.order - b.order);
}
function renderFolders(metas) {
  const box = $('pmFolders'); box.innerHTML = '';
  const folders = getFolders();
  if (pm.folder !== 'all' && !folders.some(f => f.id === pm.folder)) pm.folder = 'all';
  const chip = (id, name, n) => {
    const b = document.createElement('button'); b.className = 'pmChip' + (pm.folder === id ? ' on' : '');
    b.textContent = name + (n != null ? ` · ${n}` : '');
    b.addEventListener('click', () => {
      if (pm.folder === id && id !== 'all') return folderMenu(id);
      pm.folder = id; renderProjects();
    });
    box.appendChild(b);
  };
  chip('all', 'Все проекты');
  folders.forEach(f => chip(f.id, f.name, metas.filter(m => m.folder === f.id).length));
  const add = document.createElement('button'); add.className = 'pmChip add'; add.textContent = '+ Папка';
  add.addEventListener('click', async () => { const f = await newFolder(); if (f) { pm.folder = f.id; renderProjects(); } });
  box.appendChild(add);
}
async function newFolder() {
  const name = (prompt('Название папки', 'Новая папка') || '').trim(); if (!name) return null;
  const f = { id: newId('f'), name }; const all = getFolders(); all.push(f); setFolders(all); return f;
}
async function folderMenu(id) {
  const folders = getFolders(), f = folders.find(x => x.id === id); if (!f) return;
  const v = await S.actions(f.name, [{ label: 'Переименовать папку', value: 'ren' }, { label: '← Сдвинуть левее', value: 'left' }, { label: 'Сдвинуть правее →', value: 'right' }, { label: 'Удалить папку (проекты останутся)', value: 'del', danger: true }]);
  if (v === 'ren') { const n = (prompt('Название папки', f.name) || '').trim(); if (n) { f.name = n; setFolders(folders); } }
  if (v === 'left' || v === 'right') { const i = folders.indexOf(f), j = i + (v === 'left' ? -1 : 1); if (j >= 0 && j < folders.length) { folders.splice(i, 1); folders.splice(j, 0, f); setFolders(folders); } }
  if (v === 'del') {
    if (!confirm(`Удалить папку «${f.name}»? Проекты из неё останутся во «Всех проектах».`)) return;
    setFolders(folders.filter(x => x !== f));
    for (const m of (await S.idb.all('pmeta')) || []) if (m.folder === id) { delete m.folder; await S.idb.put(m, 'pmeta'); }
    pm.folder = 'all';
  }
  renderProjects();
}
function syncSelHead() {
  $('pmHead').hidden = pm.select; $('pmSelHead').hidden = !pm.select;
  $('pmSelCount').textContent = 'Выбрано: ' + pm.sel.size;
  $('projects').classList.toggle('selecting', pm.select);
}
async function renderProjects() {
  const metas = await allMetas();
  renderFolders(metas);
  syncSelHead();
  const list = pm.folder === 'all' ? metas : metas.filter(m => m.folder === pm.folder);
  const box = $('pmList'); box.innerHTML = '';
  if (pm.sortable) { pm.sortable.destroy(); pm.sortable = null; }
  $('pmHint').hidden = !list.length || pm.select;
  if (!list.length) { box.innerHTML = pm.folder === 'all' ? '<p class="hint">Пока нет проектов. Создайте карусель или выберите шаблон.</p>' : '<p class="hint">Папка пустая. Выберите проекты (✓ вверху) → ⋯ → «Переместить в папку».</p>'; return; }
  list.forEach(m => {
    const card = document.createElement('div'); card.className = 'pmCard' + (pm.sel.has(m.id) ? ' sel' : ''); card.dataset.id = m.id;
    const f = S.getFmt ? S.getFmt(m.format) : { w: 4, h: 5 };
    const th = document.createElement('div'); th.className = 'pmThumb'; th.style.aspectRatio = `${f.w} / ${f.h}`;
    if (m.cover) { const img = document.createElement('img'); img.src = m.cover; img.draggable = false; th.appendChild(img); }
    const mark = document.createElement('i'); mark.className = 'pmMark'; th.appendChild(mark);
    const b = document.createElement('b'); b.textContent = m.name;
    card.append(th, b);
    card.addEventListener('click', async () => {
      if (pm.justDragged) return;
      if (pm.select) { pm.sel.has(m.id) ? pm.sel.delete(m.id) : pm.sel.add(m.id); card.classList.toggle('sel', pm.sel.has(m.id)); syncSelHead(); return; }
      S.busy('Открываю…'); try { await S.ed.openProject(m.id); } finally { S.busy(null); }
    });
    box.appendChild(card);
  });
  if (window.Sortable) pm.sortable = Sortable.create(box, {
    animation: 180, delay: 280, delayOnTouchOnly: true, touchStartThreshold: 6, ghostClass: 'pmGhost', chosenClass: 'pmChosen',
    onStart: () => { pm.justDragged = true; },
    onEnd: async () => {
      setTimeout(() => { pm.justDragged = false; }, 50);
      const ids = [...box.querySelectorAll('.pmCard')].map(c => c.dataset.id);
      const byId = Object.fromEntries(metas.map(m => [m.id, m]));
      // порядок видимых меняем между собой, остальные проекты остаются на своих местах
      const slots = ids.map(id => byId[id].order).sort((a, b) => a - b);
      for (let i = 0; i < ids.length; i++) { const m = byId[ids[i]]; if (m.order !== slots[i]) { m.order = slots[i]; await S.idb.put(m, 'pmeta'); } }
      renderRecent();
    },
  });
}
const selMetas = async () => ((await S.idb.all('pmeta')) || []).filter(m => pm.sel.has(m.id));
function endSelect() { pm.select = false; pm.sel.clear(); renderProjects(); }
$('pmSelect').addEventListener('click', () => { pm.select = true; pm.sel.clear(); renderProjects(); });
$('pmSelClose').addEventListener('click', endSelect);
async function duplicateMeta(m, folder) {
  const full = await S.idb.get(m.id, 'projects'); if (!full) return;
  const nid = newId('p');
  await S.idb.put(Object.assign({}, full, { id: nid }), 'projects');
  const nm = Object.assign({}, m, { id: nid, name: m.name + ' (копия)', updated: Date.now(), created: Date.now() });
  delete nm.order; if (folder !== undefined) { if (folder) nm.folder = folder; else delete nm.folder; }
  await S.idb.put(nm, 'pmeta');
}
async function pickFolder(title) {
  const folders = getFolders();
  const v = await S.actions(title, [...folders.map(f => ({ label: '📁 ' + f.name, value: f.id })), { label: '+ Новая папка', value: '__new' }]);
  if (v === '__new') { const f = await newFolder(); return f ? f.id : null; }
  return v;
}
$('pmSelDel').addEventListener('click', async () => {
  if (!pm.sel.size) return S.toast('Выберите проекты');
  if (!confirm(`Удалить проекты (${pm.sel.size})? Это нельзя отменить.`)) return;
  for (const id of pm.sel) { await S.idb.del(id, 'projects'); await S.idb.del(id, 'pmeta'); }
  endSelect(); renderRecent();
});
$('pmSelShare').addEventListener('click', async () => {
  if (!pm.sel.size) return S.toast('Выберите проекты');
  const ids = (await allMetas()).filter(m => pm.sel.has(m.id)).map(m => m.id);
  const files = await S.ed.renderProjectFiles(ids);
  S.show('projects'); markNav('projects'); renderProjects();
  if (!files || !files.length) return;
  const pl = n => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'картинка' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'картинки' : 'картинок'; };
  await S.actions(`Готово: ${files.length} ${pl(files.length)}`, [{ label: `Сохранить (${files.length})`, fn: () => S.shareFiles(files) }]);
});
$('pmSelMore').addEventListener('click', async () => {
  if (!pm.sel.size) return S.toast('Выберите проекты');
  const items = [{ label: 'Дублировать', value: 'dup' }, { label: 'Переместить в папку', value: 'move' }, { label: 'Копировать в папку', value: 'copy' }];
  if (pm.folder !== 'all') items.push({ label: 'Убрать из папки', value: 'out' });
  if (pm.sel.size === 1) items.push({ label: 'Переименовать', value: 'ren' });
  items.push({ label: 'Выбрать все', value: 'all' });
  const v = await S.actions(`Выбрано: ${pm.sel.size}`, items);
  const ms = await selMetas();
  if (v === 'dup') { for (const m of ms) await duplicateMeta(m); S.toast('Готово'); endSelect(); }
  if (v === 'move') { const fid = await pickFolder('Переместить в папку'); if (!fid) return; for (const m of ms) { m.folder = fid; await S.idb.put(m, 'pmeta'); } S.toast('Перемещено'); endSelect(); }
  if (v === 'copy') { const fid = await pickFolder('Копировать в папку'); if (!fid) return; for (const m of ms) await duplicateMeta(m, fid); S.toast('Скопировано'); endSelect(); }
  if (v === 'out') { for (const m of ms) { delete m.folder; await S.idb.put(m, 'pmeta'); } endSelect(); }
  if (v === 'ren') { const m = ms[0]; const n = (prompt('Название проекта', m.name) || '').trim(); if (n) { m.name = n; await S.idb.put(m, 'pmeta'); } endSelect(); }
  if (v === 'all') { const metas = await allMetas(); (pm.folder === 'all' ? metas : metas.filter(m => m.folder === pm.folder)).forEach(m => pm.sel.add(m.id)); renderProjects(); }
});
$('pmNew').addEventListener('click', () => { S.ed.newProject('post', null, pm.folder !== 'all' ? pm.folder : null); });
$('pmClose').addEventListener('click', () => S.goHome());

// последние проекты на главной
async function renderRecent() {
  markNav('home');
  const metas = ((await S.idb.all('pmeta').catch(() => [])) || []).sort((a, b) => b.updated - a.updated).slice(0, 8);
  const box = $('recent'), head = $('recentHead');
  box.innerHTML = '';
  head.hidden = box.hidden = !metas.length;
  metas.forEach(m => {
    const c = document.createElement('button'); c.className = 'recentCard';
    const img = document.createElement('img'); if (m.cover) img.src = m.cover;
    const s = document.createElement('span'); s.textContent = m.name;
    c.append(img, s);
    c.addEventListener('click', async () => { S.busy('Открываю…'); try { await S.ed.openProject(m.id); } finally { S.busy(null); } });
    box.appendChild(c);
  });
}
$('recentHead').addEventListener('click', openProjects);

// ---------- Резервная копия ----------
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = str => { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const pack = o => o instanceof ArrayBuffer ? { __b64: b64(o) } : Array.isArray(o) ? o.map(pack) : (o && typeof o === 'object') ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, pack(v)])) : o;
const unpack = o => Array.isArray(o) ? o.map(unpack) : (o && typeof o === 'object') ? ('__b64' in o ? unb64(o.__b64) : Object.fromEntries(Object.entries(o).map(([k, v]) => [k, unpack(v)]))) : o;
$('bkExport').addEventListener('click', async () => {
  S.busy('Готовлю копию…');
  try {
    const data = { app: 'studio', version: 2, date: new Date().toISOString(),
      projects: await S.idb.all('projects'), pmeta: await S.idb.all('pmeta'), fonts: await S.idb.all('fonts'),
      presets: S.ls.get('presets', []), folders: S.ls.get('folders', []), favColors: S.ls.get('favColors', []), favFonts: S.ls.get('favFonts', []) };
    const file = new File([JSON.stringify(pack(data))], `studio-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    S.busy(null);
    await S.shareFiles([file]);
  } finally { S.busy(null); }
});
$('bkImport').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  let data;
  try { data = unpack(JSON.parse(await f.text())); } catch (_) { alert('Это не файл резервной копии приложения'); return; }
  if (!data || data.app !== 'studio') { alert('Это не файл резервной копии приложения'); return; }
  if (!confirm(`Восстановить из копии от ${new Date(data.date).toLocaleDateString('ru-RU')}? Проекты из копии добавятся к текущим.`)) return;
  for (const p of data.projects || []) await S.idb.put(p, 'projects');
  for (const m of data.pmeta || []) await S.idb.put(m, 'pmeta');
  for (const fo of data.fonts || []) await S.idb.put(fo, 'fonts');
  const merge = (k, arr, key) => { const cur = S.ls.get(k, []); (arr || []).forEach(x => { if (!cur.some(c => key ? c[key] === x[key] : c === x)) cur.push(x); }); S.ls.set(k, cur); };
  merge('presets', data.presets, 'name'); merge('folders', data.folders, 'id'); merge('favColors', data.favColors); merge('favFonts', data.favFonts);
  alert('Копия восстановлена. Приложение перезапустится.');
  location.reload();
});

// шаблоны на главной
function renderHomeTpl() {
  const box = $('homeTpl');
  if (box.dataset.ready) return;
  box.dataset.ready = '1';
  S.TEMPLATES.filter(t => t.section !== 'Базовые').slice(0, 10).forEach(t => {
    const card = document.createElement('button'); card.className = 'tplCard ' + t.fmt;
    const img = document.createElement('img'); img.alt = t.name;
    const badge = document.createElement('span'); badge.className = 'badge'; badge.textContent = '❐ ' + t.slides.length;
    card.append(img, badge);
    card.addEventListener('click', () => S.ed.newFromTemplate(t));
    box.appendChild(card);
    requestIdleOrTimeout(() => { img.src = thumbCache[t.id] || (thumbCache[t.id] = S.renderTemplateThumb(t)); });
  });
}
{
  const h = new Date().getHours();
  $('hello').textContent = h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
}

// ---------- Запуск ----------
$('version').textContent = 'Версия ' + S.VERSION;
S.goHome();
S.loadFonts();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
