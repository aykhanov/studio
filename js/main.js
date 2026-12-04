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

// ---------- Проекты ----------
async function openProjects() {
  S.show('projects'); markNav('projects');
  await renderProjects();
}
async function renderProjects() {
  const metas = ((await S.idb.all('pmeta')) || []).sort((a, b) => b.updated - a.updated);
  const box = $('pmList'); box.innerHTML = '';
  if (!metas.length) { box.innerHTML = '<p class="hint">Пока нет проектов. Создайте карусель или выберите шаблон.</p>'; return; }
  metas.forEach(m => {
    const card = document.createElement('div'); card.className = 'pmCard';
    const img = document.createElement('img'); if (m.cover) img.src = m.cover;
    const info = document.createElement('div'); info.className = 'pmInfo';
    const d = new Date(m.updated);
    const b = document.createElement('b'); b.textContent = m.name;
    const sm = document.createElement('small'); sm.textContent = `${m.count} слайд(ов) · ${d.toLocaleDateString('ru-RU')}`;
    info.append(b, sm);
    const acts = document.createElement('div'); acts.className = 'pmActs';
    const ren = document.createElement('button'); ren.textContent = 'Имя';
    const dup = document.createElement('button'); dup.textContent = 'Копия';
    const del = document.createElement('button'); del.textContent = 'Удалить'; del.className = 'danger';
    acts.append(ren, dup, del);
    card.append(img, info, acts);
    const open = async () => { S.busy('Открываю…'); try { await S.ed.openProject(m.id); } finally { S.busy(null); } };
    img.addEventListener('click', open); info.addEventListener('click', open);
    ren.addEventListener('click', async () => {
      const n = (prompt('Название проекта', m.name) || '').trim(); if (!n) return;
      m.name = n; await S.idb.put(m, 'pmeta'); renderProjects();
    });
    dup.addEventListener('click', async () => {
      const full = await S.idb.get(m.id, 'projects');
      const nid = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await S.idb.put(Object.assign({}, full, { id: nid }), 'projects');
      await S.idb.put(Object.assign({}, m, { id: nid, name: m.name + ' (копия)', updated: Date.now(), created: Date.now() }), 'pmeta');
      renderProjects();
    });
    del.addEventListener('click', async () => {
      if (!confirm(`Удалить проект «${m.name}»? Это нельзя отменить.`)) return;
      await S.idb.del(m.id, 'projects'); await S.idb.del(m.id, 'pmeta'); renderProjects(); renderRecent();
    });
    box.appendChild(card);
  });
}
$('pmNew').addEventListener('click', () => S.ed.newProject('post'));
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
      presets: S.ls.get('presets', []), favColors: S.ls.get('favColors', []), favFonts: S.ls.get('favFonts', []) };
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
  merge('presets', data.presets, 'name'); merge('favColors', data.favColors); merge('favFonts', data.favFonts);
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
