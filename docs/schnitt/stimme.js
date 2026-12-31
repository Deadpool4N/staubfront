// Spracherkennung im Hintergrund. Das Modell läuft komplett im Browser, der Ton verlässt den Rechner nicht.
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.4.0/dist/transformers.min.js';
env.allowLocalModels = false;
const GROSS = 'onnx-community/whisper-large-v3-turbo_timestamped', KLEIN = 'onnx-community/whisper-small_timestamped';
let hoer = null, was = null, stufen = null;

async function gpu() { try { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return a ? { f16: a.features.has('shader-f16') } : null; } catch { return null; } }
// Manche Grafikkarten rechnen Unsinn: ein Zeichen oder Wort in Dauerschleife oder gar keine Buchstaben
const unsinn = t => /(.)\1{9,}/.test(t) || /(\S+)(\s+\1){7,}/i.test(t) || t.length > 3 && !/\p{L}/u.test(t);
async function laden() { // nimmt die nächste Stufe, die funktioniert
  let letzter = new Error('Keine Stufe übrig');
  while (stufen.length) {
    const [m, device, q] = stufen.shift(), teile = {}; try {
      try { await hoer?.dispose(); } catch { } hoer = null;
      const p = await pipeline('automatic-speech-recognition', m, { device, dtype: { encoder_model: q, decoder_model_merged: q }, progress_callback: e => { if (e.status === 'progress' && e.total) { teile[e.file] = [e.loaded, e.total]; const L = Object.values(teile); postMessage({ typ: 'laden', da: L.reduce((s, x) => s + x[0], 0), von: L.reduce((s, x) => s + x[1], 0) }); } } });
      const r = await p(new Float32Array(16000), { language: 'german', task: 'transcribe', max_new_tokens: 12 }); if (/(.)\1{7,}/.test(r.text || '')) throw new Error('Erkennung liefert Unsinn');
      hoer = p; was = { modell: m, device, q }; console.info('Spracherkennung', was); return was;
    } catch (e) { console.warn('Spracherkennung', m, device, e); letzter = e; }
  } throw letzter;
}
async function hoeren(pcm) {
  for (;;) try { const r = await hoer(pcm, { language: 'german', task: 'transcribe', return_timestamps: 'word' }); if (unsinn(r.text || '') && stufen.length) throw new Error('Erkennung liefert Unsinn'); return r; }
  catch (e) { if (!stufen.length) throw e; console.warn('Spracherkennung wechselt die Stufe', e); await laden(); }
}
self.onmessage = async ({ data: d }) => {
  try {
    if (d.typ === 'laden') { if (!hoer) { const g = await gpu(); stufen = []; if (g) { if (d.genau) stufen.push([GROSS, 'webgpu', g.f16 ? 'q4f16' : 'q4']); stufen.push([KLEIN, 'webgpu', 'q4']); } stufen.push([KLEIN, 'wasm', 'q8']); await laden(); } postMessage({ typ: 'bereit', was }); return; }
    if (d.typ === 'hoeren') {
      const r = await hoeren(d.pcm), worte = (r.chunks || []).map(c => ({ t: c.text.trim(), a: c.timestamp[0] ?? 0, b: c.timestamp[1] ?? (c.timestamp[0] ?? 0) + .3 })).filter(w => w.t);
      postMessage({ typ: 'worte', nr: d.nr, worte });
    }
  } catch (e) { console.error(e); postMessage({ typ: 'fehler', nr: d.nr, text: String(e?.message || e) }); }
};
