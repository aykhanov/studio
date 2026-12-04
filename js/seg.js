// Автовыделение объекта (U²-Net, работает офлайн после первой загрузки)
'use strict';
(() => {
const S = window.S;
let sessionP = null;
const SIZE = 320;

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error('script'));
    document.head.appendChild(s);
  });
}
async function session() {
  if (!sessionP) sessionP = (async () => {
    if (!window.ort) await loadScript('vendor/ort/ort.wasm.min.js');
    ort.env.wasm.wasmPaths = new URL('vendor/ort/', location.href).href;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = false;
    return ort.InferenceSession.create('models/u2netp.onnx', { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  })().catch(e => { sessionP = null; throw e; });
  return sessionP;
}

// Возвращает холст-маску (белый объект на прозрачном фоне) размером с src
const cache = new WeakMap();
S.segmentObject = async src => {
  if (cache.has(src)) return cache.get(src);
  const first = !sessionP;
  S.busy(first ? 'Загружаю модель выделения… (только в первый раз)' : 'Ищу объект…');
  try {
    const sess = await session();
    S.busy('Ищу объект…');
    await new Promise(r => setTimeout(r, 30));
    const c = S.canvas(SIZE, SIZE), g = c.getContext('2d');
    g.drawImage(src, 0, 0, SIZE, SIZE);
    const px = g.getImageData(0, 0, SIZE, SIZE).data;
    const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
    const N = SIZE * SIZE, data = new Float32Array(3 * N);
    let mx = 0;
    for (let i = 0; i < N; i++) mx = Math.max(mx, px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    mx = mx || 255;
    for (let i = 0; i < N; i++) {
      for (let ch = 0; ch < 3; ch++) data[ch * N + i] = (px[i * 4 + ch] / mx - mean[ch]) / std[ch];
    }
    const input = new ort.Tensor('float32', data, [1, 3, SIZE, SIZE]);
    const out = await sess.run({ [sess.inputNames[0]]: input });
    const pred = out[sess.outputNames[0]].data;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < N; i++) { lo = Math.min(lo, pred[i]); hi = Math.max(hi, pred[i]); }
    const m = S.canvas(SIZE, SIZE), mg = m.getContext('2d');
    const md = mg.createImageData(SIZE, SIZE);
    for (let i = 0; i < N; i++) {
      let v = (pred[i] - lo) / (hi - lo || 1);
      v = Math.min(1, Math.max(0, (v - 0.15) / 0.7)); // чуть контрастнее края
      md.data[i * 4] = md.data[i * 4 + 1] = md.data[i * 4 + 2] = 255;
      md.data[i * 4 + 3] = Math.round(v * 255);
    }
    mg.putImageData(md, 0, 0);
    const full = S.canvas(src.width, src.height), fg = full.getContext('2d');
    fg.imageSmoothingQuality = 'high';
    fg.drawImage(m, 0, 0, src.width, src.height);
    cache.set(src, full);
    return full;
  } finally { S.busy(null); }
};
})();
