// Общие помощники
'use strict';
window.S = window.S || {};
(() => {
const S = window.S;
S.VERSION = '1.8.6';
S.$ = id => document.getElementById(id);
S.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
S.clone = o => JSON.parse(JSON.stringify(o));
S.raf = fn => { let id = 0; return (...a) => { cancelAnimationFrame(id); id = requestAnimationFrame(() => fn(...a)); }; };

document.addEventListener('gesturestart', e => e.preventDefault());
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// Всплывающая подсказка
let toastT = 0;
S.toast = (msg, ms = 2400) => {
  const t = S.$('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
};
// Индикатор загрузки
S.busy = (msg) => {
  const b = S.$('busy');
  if (msg) { b.querySelector('span').textContent = msg; b.hidden = false; } else b.hidden = true;
};

// Переключение экранов
S.show = name => {
  S.$$('.screen').forEach(s => s.classList.toggle('on', s.id === name));
  document.body.dataset.screen = name;
  window.scrollTo(0, 0);
};

// Сегментированные переключатели
S.segment = (el, fn) => {
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b) || b.dataset.v == null) return;
    S.$$('button[data-v]', el).forEach(x => x.classList.toggle('on', x === b));
    fn(b.dataset.v, b);
  });
};
S.setSeg = (el, v) => S.$$('button[data-v]', el).forEach(x => x.classList.toggle('on', x.dataset.v === String(v)));

// Картинки и холсты
S.loadImage = blob => new Promise((res, rej) => {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  // дожидаемся полной расшифровки фото, и только потом освобождаем ссылку (иначе Safari может нарисовать пусто)
  img.onload = async () => { try { if (img.decode) await img.decode(); } catch (_) {} res(img); setTimeout(() => URL.revokeObjectURL(url), 30000); };
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Не удалось открыть фото')); };
  img.src = url;
});
S.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
S.scaled = (src, max) => {
  const sw = src.width || src.naturalWidth, sh = src.height || src.naturalHeight;
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = S.canvas(sw * k, sh * k);
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
};
S.copyCanvas = c => { const n = S.canvas(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); return n; };
S.toBlob = (c, type = 'image/jpeg', q = 0.95) => new Promise(r => c.toBlob(r, type, q));

// Выбор фото из галереи
S.pickPhoto = () => new Promise(res => {
  const inp = S.$('globalPhotoInput');
  inp.value = '';
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return res(null);
    try { const img = await S.loadImage(f); res(S.scaled(img, 2400)); }
    catch (e) { alert(e.message); res(null); }
  };
  inp.click();
});

// Поделиться / сохранить файлы
S.shareFiles = async files => {
  if (navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  for (const f of files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove();
    await new Promise(r => setTimeout(r, 300));
  }
  return true;
};
S.stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');

// Цвета
S.hslHex = (h, s, l) => {
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join('');
};
S.normHex = c => {
  c = String(c || '').trim().toLowerCase();
  if (!c.startsWith('#')) c = '#' + c;
  if (/^#[0-9a-f]{3}$/.test(c)) c = '#' + c.slice(1).split('').map(x => x + x).join('');
  return /^#[0-9a-f]{6}$/.test(c) ? c : null;
};

// Локальное хранилище (мелкие настройки)
S.ls = {
  get(k, d) { try { const v = localStorage.getItem('studio.' + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
  set(k, v) { try { localStorage.setItem('studio.' + k, JSON.stringify(v)); } catch (_) {} },
};

// IndexedDB: шрифты, проекты
S.idb = (() => {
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
    all: st => run(st, 'readonly', s => s.getAll()),
    get: (k, st) => run(st, 'readonly', s => s.get(k)),
    put: (o, st) => run(st, 'readwrite', s => s.put(o)),
    del: (k, st) => run(st, 'readwrite', s => s.delete(k)),
  };
})();
})();

// Встроенные шрифты (fonts.css): загрузить заранее, чтобы холст рисовал их сразу
(() => {
  const S = window.S;
  const faces = ['400 40px "Caveat"', '700 40px "Caveat"', '400 40px "Marck Script"', '400 40px "Playfair Display"', 'italic 400 40px "Playfair Display"', '700 40px "Playfair Display"', 'italic 700 40px "Playfair Display"', '400 40px "Montserrat"', '700 40px "Montserrat"', '800 40px "Montserrat"', '400 40px "Unbounded"', '700 40px "Unbounded"', '400 40px "Comfortaa"', '700 40px "Comfortaa"'];
  S.fontsReady = (document.fonts && document.fonts.load)
    ? Promise.race([Promise.all(faces.map(f => document.fonts.load(f, 'Аа Bb').catch(() => {}))), new Promise(r => setTimeout(r, 6000))])
    : Promise.resolve();
})();
