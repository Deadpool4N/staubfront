// Spracherkennung im Hintergrund. Das Modell läuft komplett im Browser, der Ton verlässt den Rechner nicht.
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js';
env.allowLocalModels = false;
const GROSS = 'onnx-community/whisper-large-v3-turbo_timestamped', KLEIN = 'onnx-community/whisper-small_timestamped';
let hoer = null, was = null;

async function gpu() { try { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return a ? { f16: a.features.has('shader-f16') } : null; } catch { return null; } }
async function laden(genau) {
  const g = await gpu(), W = [];
  if (g) { if (genau) W.push([GROSS, 'webgpu', g.f16 ? 'q4f16' : 'q4']); W.push([KLEIN, 'webgpu', 'q4']); }
  W.push([KLEIN, 'wasm', 'q8']);
  let letzter; for (const [m, device, q] of W) {
    const teile = {}; try {
      const p = await pipeline('automatic-speech-recognition', m, { device, dtype: { encoder_model: q, decoder_model_merged: q }, progress_callback: e => { if (e.status === 'progress' && e.total) { teile[e.file] = [e.loaded, e.total]; const L = Object.values(teile); postMessage({ typ: 'laden', da: L.reduce((s, x) => s + x[0], 0), von: L.reduce((s, x) => s + x[1], 0) }); } } });
      // Kurz proben: Manche Grafikkarten rechnen Unsinn, dann nehmen wir die nächste Stufe
      const r = await p(new Float32Array(16000), { language: 'german', task: 'transcribe', max_new_tokens: 12 }); if (/(.)\1{7,}/.test(r.text || '')) throw new Error('Erkennung liefert Unsinn');
      hoer = p; was = { modell: m, device, q }; return was;
    } catch (e) { console.warn('Spracherkennung', m, device, e); letzter = e; }
  } throw letzter;
}
self.onmessage = async ({ data: d }) => {
  try {
    if (d.typ === 'laden') { postMessage({ typ: 'bereit', was: hoer ? was : await laden(d.genau) }); return; }
    if (d.typ === 'hoeren') {
      const r = await hoer(d.pcm, { language: 'german', task: 'transcribe', return_timestamps: 'word' });
      const worte = (r.chunks || []).map(c => ({ t: c.text.trim(), a: d.a + (c.timestamp[0] ?? 0), b: d.a + (c.timestamp[1] ?? (c.timestamp[0] ?? 0) + .3) })).filter(w => w.t);
      postMessage({ typ: 'worte', nr: d.nr, worte });
    }
  } catch (e) { console.error(e); postMessage({ typ: 'fehler', nr: d.nr, text: String(e?.message || e) }); }
};
