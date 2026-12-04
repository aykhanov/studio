// Обработка изображений: размытия, затемнения, фильтры, вырезание фона
'use strict';
(() => {
const S = window.S;
const C = S.canvas;

// Гауссово размытие с продлёнными краями (без прозрачной каймы)
function gauss(src, r) {
  const w = src.width, h = src.height;
  r = Math.min(254, Math.max(1, Math.round(r)));
  const pad = r * 2;
  const t = C(w + pad * 2, h + pad * 2), g = t.getContext('2d');
  g.drawImage(src, 0, 0, t.width, t.height);
  g.drawImage(src, pad, pad);
  StackBlur.canvasRGB(t, 0, 0, t.width, t.height, r);
  const o = C(w, h);
  o.getContext('2d').drawImage(t, pad, pad, w, h, 0, 0, w, h);
  return o;
}
// холст с продлёнными краями (для сдвигов)
function padded(src, pad) {
  const t = C(src.width + pad * 2, src.height + pad * 2), g = t.getContext('2d');
  g.drawImage(src, 0, 0, t.width, t.height);
  g.drawImage(src, pad, pad);
  return t;
}
function motion(src, len, angle, echo) {
  const w = src.width, h = src.height;
  len = Math.max(1, len);
  const pad = Math.ceil(len) + 2;
  const p = padded(src, pad);
  const o = C(w, h), g = o.getContext('2d');
  const a = angle * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  if (echo) {
    g.drawImage(p, -pad, -pad);
    const n = 4;
    for (let i = n; i >= 1; i--) {
      g.globalAlpha = 0.45 * (1 - (i - 1) / n);
      const d = len * i / n;
      g.drawImage(p, -pad + dx * d, -pad + dy * d);
    }
    g.globalAlpha = 0.55;
    g.drawImage(p, -pad, -pad);
  } else {
    const n = Math.min(40, Math.max(8, Math.round(len / 3)));
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1) - 0.5) * len;
      g.globalAlpha = 1 / (i + 1);
      g.drawImage(p, -pad + dx * d, -pad + dy * d);
    }
  }
  g.globalAlpha = 1;
  return o;
}
function soft(src, r, glow) {
  const b = gauss(src, r);
  const o = S.copyCanvas(src), g = o.getContext('2d');
  g.globalAlpha = 0.55; g.drawImage(b, 0, 0);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = glow; g.drawImage(b, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return o;
}
function frost(src, r) {
  const w = src.width, h = src.height;
  const base = gauss(src, Math.max(1, r / 4));
  const d = base.getContext('2d').getImageData(0, 0, w, h);
  const out = new ImageData(w, h);
  const sp = d.data, op = out.data;
  const R = Math.max(1, Math.round(r));
  let seed = 12345;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const sx = Math.min(w - 1, Math.max(0, x + Math.round((rnd() - 0.5) * 2 * R)));
      const sy = Math.min(h - 1, Math.max(0, y + Math.round((rnd() - 0.5) * 2 * R)));
      const si = (sy * w + sx) * 4, oi = (y * w + x) * 4;
      op[oi] = sp[si] * 0.88 + 30; op[oi + 1] = sp[si + 1] * 0.88 + 30; op[oi + 2] = sp[si + 2] * 0.88 + 32; op[oi + 3] = 255;
    }
  }
  const o = C(w, h); o.getContext('2d').putImageData(out, 0, 0);
  return o;
}
function average(src, amount) {
  // сильное «усреднение» цвета: уменьшаем до крошечного размера и плавно растягиваем
  const w = src.width, h = src.height;
  const k = Math.max(2, Math.round(2 + (1 - amount) * 40));
  const sm = C(Math.max(1, Math.round(w / Math.max(w, h) * k)), Math.max(1, Math.round(h / Math.max(w, h) * k)));
  sm.getContext('2d').drawImage(src, 0, 0, sm.width, sm.height);
  const o = C(w, h), g = o.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(sm, 0, 0, w, h);
  return gauss(o, Math.max(w, h) / k / 2);
}
function pixelate(src, block) {
  const w = src.width, h = src.height;
  block = Math.max(2, Math.round(block));
  const sm = C(Math.ceil(w / block), Math.ceil(h / block));
  sm.getContext('2d').drawImage(src, 0, 0, sm.width, sm.height);
  const o = C(w, h), g = o.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(sm, 0, 0, sm.width * block, sm.height * block);
  return o;
}

// попиксельная обработка цвета
function pixels(src, fn) {
  const w = src.width, h = src.height;
  const o = S.copyCanvas(src), g = o.getContext('2d');
  const d = g.getImageData(0, 0, w, h);
  fn(d.data, w, h);
  g.putImageData(d, 0, 0);
  return o;
}
function noise(src, amount, size, mono) {
  if (amount <= 0) return S.copyCanvas(src);
  const w = src.width, h = src.height;
  const sz = Math.max(1, Math.round(size));
  const nw = Math.ceil(w / sz), nh = Math.ceil(h / sz);
  const n = C(nw, nh), ng = n.getContext('2d');
  const nd = ng.createImageData(nw, nh);
  let seed = 987;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < nd.data.length; i += 4) {
    const v = rnd() * 255;
    nd.data[i] = v; nd.data[i + 1] = mono ? v : rnd() * 255; nd.data[i + 2] = mono ? v : rnd() * 255; nd.data[i + 3] = 255;
  }
  ng.putImageData(nd, 0, 0);
  const o = S.copyCanvas(src), g = o.getContext('2d');
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = Math.min(1, amount);
  g.imageSmoothingEnabled = sz > 1;
  g.drawImage(n, 0, 0, w, h);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return o;
}
function vignette(src, amount, softness, color = '0,0,0') {
  const w = src.width, h = src.height;
  const o = S.copyCanvas(src), g = o.getContext('2d');
  const r = Math.hypot(w, h) / 2;
  const grad = g.createRadialGradient(w / 2, h / 2, r * (0.75 - softness * 0.6), w / 2, h / 2, r);
  grad.addColorStop(0, `rgba(${color},0)`);
  grad.addColorStop(1, `rgba(${color},${Math.min(1, amount)})`);
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  return o;
}
function toneMap(src, f) {
  return pixels(src, p => {
    for (let i = 0; i < p.length; i += 4) {
      const r = f(p[i], p[i + 1], p[i + 2]);
      p[i] = r[0]; p[i + 1] = r[1]; p[i + 2] = r[2];
    }
  });
}
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v;
const contrast = (v, c) => clamp((v - 128) * c + 128);
function mix(a, b, t) {
  if (t >= 1) return b;
  const o = S.copyCanvas(a), g = o.getContext('2d');
  g.globalAlpha = Math.max(0, t); g.drawImage(b, 0, 0); g.globalAlpha = 1;
  return o;
}
const scale = src => Math.max(src.width, src.height) / 1000; // множитель для размеров эффектов

// Описание всех эффектов: группы, параметры
const P = (name, min, max, def) => ({ name, min, max, def });
S.FX = {
  blur: {
    title: 'Блюр', defMask: 'all',
    items: [
      { id: 'motion', name: 'Движение', params: { s: P('Сила', 0, 100, 33), a: P('Угол', 0, 180, 0) },
        run: (src, v) => motion(src, v.s / 100 * 90 * scale(src), v.a) },
      { id: 'echo', name: 'Эхо', params: { s: P('Сила', 0, 100, 40), a: P('Угол', 0, 180, 0) },
        run: (src, v) => motion(src, v.s / 100 * 120 * scale(src), v.a, true) },
      { id: 'gauss', name: 'Блюр', params: { s: P('Сила', 0, 100, 40) },
        run: (src, v) => gauss(src, Math.max(1, v.s / 100 * 40 * scale(src))) },
      { id: 'soft', name: 'Мягкий', params: { s: P('Сила', 0, 100, 50), g: P('Свечение', 0, 100, 35) },
        run: (src, v) => soft(src, Math.max(1, v.s / 100 * 30 * scale(src)), v.g / 100) },
      { id: 'frost', name: 'Запотевшее стекло', params: { s: P('Сила', 0, 100, 40) },
        run: (src, v) => frost(src, Math.max(1, v.s / 100 * 18 * scale(src))) },
      { id: 'avg', name: 'Усреднённый', params: { s: P('Сила', 0, 100, 60) },
        run: (src, v) => average(src, v.s / 100) },
      { id: 'pixel', name: 'Мозаика', params: { s: P('Сила', 0, 100, 35) },
        run: (src, v) => pixelate(src, 3 + v.s / 100 * 45 * scale(src)) },
    ],
  },
  dark: {
    title: 'Затемнение', defMask: 'all',
    items: [
      { id: 'darken', name: 'Затемнить', params: { s: P('Сила', 0, 100, 40) },
        run: (src, v) => { const o = S.copyCanvas(src), g = o.getContext('2d'); g.fillStyle = `rgba(0,0,0,${v.s / 100 * 0.9})`; g.fillRect(0, 0, o.width, o.height); return o; } },
      { id: 'vignette', name: 'Виньетка', params: { s: P('Сила', 0, 100, 60), m: P('Мягкость', 0, 100, 50) },
        run: (src, v) => vignette(src, v.s / 100, v.m / 100) },
      { id: 'gradB', name: 'Градиент снизу', params: { s: P('Сила', 0, 100, 70), m: P('Высота', 10, 100, 60) },
        run: (src, v) => grad(src, v.s / 100, v.m / 100, 'bottom') },
      { id: 'gradT', name: 'Градиент сверху', params: { s: P('Сила', 0, 100, 70), m: P('Высота', 10, 100, 50) },
        run: (src, v) => grad(src, v.s / 100, v.m / 100, 'top') },
      { id: 'lighten', name: 'Осветлить', params: { s: P('Сила', 0, 100, 30) },
        run: (src, v) => { const o = S.copyCanvas(src), g = o.getContext('2d'); g.fillStyle = `rgba(255,255,255,${v.s / 100 * 0.8})`; g.fillRect(0, 0, o.width, o.height); return o; } },
      { id: 'contrast', name: 'Контраст', params: { s: P('Сила', 0, 100, 40) },
        run: (src, v) => { const c = 1 + v.s / 100; return toneMap(src, (r, g, b) => [contrast(r, c), contrast(g, c), contrast(b, c)]); } },
    ],
  },
  filter: {
    title: 'Фильтры', defMask: 'all',
    items: [
      { id: 'grain', name: 'Зернист.', params: { s: P('Сила', 0, 100, 45) },
        run: (src, v) => noise(src, v.s / 100 * 0.55, 1.2 * scale(src), true) },
      { id: 'film', name: 'Плёнка', params: { s: P('Сила', 0, 100, 70), z: P('Зерно', 0, 100, 35) },
        run: (src, v) => {
          const t = toneMap(src, (r, g, b) => [clamp(r * 0.92 + 22), clamp(g * 0.9 + 18), clamp(b * 0.82 + 20)]);
          return mix(src, noise(vignette(t, 0.25, 0.6), v.z / 100 * 0.45, 1.5 * scale(src), true), v.s / 100);
        } },
      { id: 'grain2', name: 'Зернист. 2', params: { s: P('Сила', 0, 100, 50) },
        run: (src, v) => noise(toneMap(src, (r, g, b) => [contrast(r, 1.08), contrast(g, 1.08), contrast(b, 1.08)]), v.s / 100 * 0.7, 2.6 * scale(src), true) },
      { id: 'mm35', name: '35mm', params: { s: P('Сила', 0, 100, 70), z: P('Зерно', 0, 100, 40) },
        run: (src, v) => {
          const t = toneMap(src, (r, g, b) => [contrast(clamp(r * 1.06 + 6), 1.15), contrast(clamp(g * 1.0 + 2), 1.12), contrast(clamp(b * 0.86), 1.1)]);
          return mix(src, noise(vignette(t, 0.45, 0.4), v.z / 100 * 0.5, 1.8 * scale(src), false), v.s / 100);
        } },
      { id: 'bw', name: 'Ч/Б', params: { s: P('Сила', 0, 100, 100) },
        run: (src, v) => mix(src, toneMap(src, (r, g, b) => { const y = contrast(r * 0.3 + g * 0.59 + b * 0.11, 1.1); return [y, y, y]; }), v.s / 100) },
      { id: 'fade', name: 'Выцветший', params: { s: P('Сила', 0, 100, 60) },
        run: (src, v) => mix(src, toneMap(src, (r, g, b) => [r * 0.78 + 45, g * 0.78 + 42, b * 0.78 + 40]), v.s / 100) },
      { id: 'warm', name: 'Тёплый', params: { s: P('Сила', 0, 100, 50) },
        run: (src, v) => { const k = v.s / 100; return toneMap(src, (r, g, b) => [clamp(r + 28 * k), clamp(g + 10 * k), clamp(b - 26 * k)]); } },
      { id: 'cold', name: 'Холодный', params: { s: P('Сила', 0, 100, 50) },
        run: (src, v) => { const k = v.s / 100; return toneMap(src, (r, g, b) => [clamp(r - 22 * k), clamp(g + 4 * k), clamp(b + 30 * k)]); } },
    ],
  },
  cutout: {
    title: 'Удалить фон', defMask: 'object', cutout: true,
    items: [
      { id: 'transparent', name: 'Прозрачный', params: { e: P('Края', 0, 100, 20) }, bg: () => null },
      { id: 'white', name: 'Белый', params: { e: P('Края', 0, 100, 20) }, bg: src => fill(src, '#ffffff') },
      { id: 'black', name: 'Чёрный', params: { e: P('Края', 0, 100, 20) }, bg: src => fill(src, '#000000') },
      { id: 'beige', name: 'Бежевый', params: { e: P('Края', 0, 100, 20) }, bg: src => fill(src, '#efe6d8') },
      { id: 'blurbg', name: 'Размытый фон', params: { e: P('Края', 0, 100, 20), s: P('Сила', 0, 100, 50) }, bg: (src, v) => gauss(src, Math.max(2, v.s / 100 * 40 * scale(src))) },
      { id: 'darkbg', name: 'Тёмный фон', params: { e: P('Края', 0, 100, 20), s: P('Сила', 0, 100, 60) },
        bg: (src, v) => { const o = S.copyCanvas(src), g = o.getContext('2d'); g.fillStyle = `rgba(0,0,0,${v.s / 100 * 0.9})`; g.fillRect(0, 0, o.width, o.height); return o; } },
      { id: 'bwbg', name: 'Ч/Б фон', params: { e: P('Края', 0, 100, 20) },
        bg: src => toneMap(src, (r, g, b) => { const y = r * 0.3 + g * 0.59 + b * 0.11; return [y, y, y]; }) },
    ],
  },
};
function grad(src, a, height, where) {
  const o = S.copyCanvas(src), g = o.getContext('2d'), h = o.height;
  const gr = where === 'top' ? g.createLinearGradient(0, h * height, 0, 0) : g.createLinearGradient(0, h * (1 - height), 0, h);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${Math.min(1, a)})`);
  g.fillStyle = gr; g.fillRect(0, 0, o.width, h);
  return o;
}
function fill(src, color) { const o = C(src.width, src.height), g = o.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, o.width, o.height); return o; }

// Сборка результата: исходник + эффект через маску
// mask — холст любого размера (белое = применить эффект / для вырезания: белое = объект)
S.composite = (src, group, item, values, mask) => {
  const w = src.width, h = src.height;
  const out = C(w, h), g = out.getContext('2d');
  if (group.cutout) {
    const feather = Math.round((values.e || 0) / 100 * 6 * scale(src));
    const bg = item.bg(src, values);
    if (bg) g.drawImage(bg, 0, 0);
    const obj = C(w, h), og = obj.getContext('2d');
    og.drawImage(src, 0, 0);
    og.globalCompositeOperation = 'destination-in';
    og.drawImage(softMask(mask, w, h, feather), 0, 0);
    g.drawImage(obj, 0, 0);
    return out;
  }
  const fx = item.run(src, values);
  g.drawImage(src, 0, 0);
  const t = C(w, h), tg = t.getContext('2d');
  tg.drawImage(fx, 0, 0);
  tg.globalCompositeOperation = 'destination-in';
  tg.drawImage(mask, 0, 0, w, h);
  g.drawImage(t, 0, 0);
  return out;
};
function softMask(mask, w, h, feather) {
  const m = C(w, h), g = m.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(mask, 0, 0, w, h);
  if (feather > 0) StackBlur.canvasRGBA(m, 0, 0, w, h, feather);
  return m;
}
S.fxUtil = { gauss, pixelate, noise };
})();
