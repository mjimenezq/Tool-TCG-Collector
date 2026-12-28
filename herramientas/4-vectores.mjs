import { readFileSync, existsSync, writeFileSync } from 'node:fs'; import sharp from 'sharp'; import ort from 'onnxruntime-node'; import { f, baja } from './lib.mjs'; await baja('https://huggingface.co/Xenova/dinov2-small/resolve/main/onnx/model_quantized.onnx', 'mod/dino.onnx');
const W = 224, P = W * W, me = [.485, .456, .406], de = [.229, .224, .225], m = await ort.InferenceSession.create('mod/dino.onnx', { intraOpNumThreads: 6 });
const cat = JSON.parse(readFileSync('lista.json')).filter(x => existsSync(f(x.id))), out = new Float32Array(cat.length * 384); let ok = [];
const N = 16, lee = async x => { try { return await sharp(f(x.id)).removeAlpha().resize(W, W, { fit: 'fill' }).raw().toBuffer(); } catch (e) { return null; } };
let sig = Promise.all(cat.slice(0, N).map(lee));
for (let i = 0; i < cat.length; i += N) { const B = await sig; sig = Promise.all(cat.slice(i + N, i + 2 * N).map(lee)); const n = B.length, d = new Float32Array(n * 3 * P);
  B.forEach((b, k) => { if (!b) return; for (let p = 0; p < P; p++) for (let c = 0; c < 3; c++) d[(k * 3 + c) * P + p] = (b[p * 3 + c] / 255 - me[c]) / de[c]; });
  const o = (await m.run({ [m.inputNames[0]]: new ort.Tensor('float32', d, [n, 3, W, W]) }))[m.outputNames[0]], [, T, D] = o.dims;
  for (let k = 0; k < n; k++) { const c = o.data.subarray(k * T * D, k * T * D + D), q = Math.hypot(...c); if (B[k]) for (let e = 0; e < D; e++) out[(i + k) * D + e] = c[e] / q; else console.log('mala', cat[i + k].id); }
  if (i % 3200 == 0) console.log(i, new Date().toISOString().slice(11, 19)); }
writeFileSync('todo.f32', out); writeFileSync('todo.json', JSON.stringify(cat)); console.log('listo', cat.length);
