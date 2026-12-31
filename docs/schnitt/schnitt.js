// Schnittraum: Aufnahme lesen, Stimme verstehen, beste Stellen wählen, Video bauen
import { Input, Output, BlobSource, BufferTarget, Mp4OutputFormat, ALL_FORMATS, VideoSampleSink, CanvasSink, AudioBufferSink, CanvasSource, AudioBufferSource, getFirstEncodableVideoCodec, getFirstEncodableAudioCodec } from '../vendor/mediabunny.min.js';
import { clamp, sprechstellen, pakete, packen, auspacken, putzen, saetze, kandidaten, auswahl, reihenfolge, stuecke, happen, umtexten, menues, killText, killWert } from './auswahl.js?v=1f77dd4c';
const $ = id => document.getElementById(id), uhr = s => (s / 60 | 0) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), radio = n => document.querySelector(`input[name=${n}]:checked`)?.value, ruhe = () => new Promise(r => setTimeout(r, 0));
const merk = { get(k, d) { try { return localStorage.getItem('schnitt.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('schnitt.' + k, v); } catch { } } };
let A = null, lauf = 0, helfer = null; // A: alles zur geöffneten Aufnahme

// ── Aufnahme öffnen
async function anhang(blob) { // Block „STAUBFRONT1“ am Dateiende suchen: Momente und reine Stimme
  const M = [...'STAUBFRONT1'].map(c => c.charCodeAt(0)), W = 4 << 20;
  for (let e = blob.size, n = 0; e > 0 && n < 14; n++) { const a = Math.max(0, e - W), u = new Uint8Array(await blob.slice(a, Math.min(blob.size, e + 11)).arrayBuffer());
    for (let i = u.length - 11; i >= 0; i--) { if (u[i] !== 83) continue; let k = 1; while (k < 11 && u[i + k] === M[k]) k++; if (k < 11) continue; const p = a + i + 11; try { const l = new DataView(await blob.slice(p, p + 4).arrayBuffer()).getUint32(0); if (l > 5e6) continue; const j = JSON.parse(await blob.slice(p + 4, p + 4 + l).text()); return { ...j, ton: j.stimme && blob.size > p + 4 + l ? blob.slice(p + 4 + l, blob.size, j.stimme.split(';')[0]) : null }; } catch { } }
    e = a; } return null;
}
const oeffnen = b => new Input({ formats: ALL_FORMATS, source: new BlobSource(b) });
async function mono16(blob, melde) { // Ton auf 16 kHz mono, stückweise, damit lange Aufnahmen in den Speicher passen
  const inp = oeffnen(blob), t = await inp.getPrimaryAudioTrack(); if (!t) return null; const dauer = await inp.computeDuration(), out = new Float32Array(Math.ceil((dauer + 1) * 16000)); let ende = 0;
  for await (const { buffer: b, timestamp } of new AudioBufferSink(t).buffers()) { const f = b.sampleRate / 16000, n = Math.floor(b.length / f), o = Math.max(0, Math.round(timestamp * 16000)), ch = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i)); for (let i = 0; i < n; i++) { const x = Math.floor(i * f), y = Math.max(x + 1, Math.floor((i + 1) * f)); let s = 0; for (const c of ch) for (let k = x; k < y; k++) s += c[k]; if (o + i < out.length) out[o + i] = s / ((y - x) * ch.length); } ende = Math.max(ende, o + n); melde?.(timestamp / dauer); }
  return out.subarray(0, Math.min(ende, out.length));
}
function zeig(id, p, t = '') { const e = $(id); e.querySelector('i').style.setProperty('--p', p); e.classList.toggle('fertig', p >= 1); e.querySelector('small').textContent = t; }
function fehler(t) { const e = $(A ? 'rfehler' : 'wfehler'); e.textContent = t || ''; e.hidden = !t; }

async function start(blob, name) {
  fehler(); if (!('VideoEncoder' in window)) { fehler('Dein Browser kann keine Videos schneiden. Nimm Chrome oder Edge am PC.'); return; }
  const nr = ++lauf; let inp, v; try { inp = oeffnen(blob); v = await inp.getPrimaryVideoTrack(); if (!v) throw 0; if (!await v.canDecode()) { fehler('Dieses Videoformat kann dein Browser nicht lesen. Nimm die Aufnahme direkt aus dem Spiel.'); return; } } catch (e) { console.warn(e); fehler('Diese Datei ist kein Video, das ich lesen kann. Nimm die Aufnahme aus dem Spiel.'); return; }
  A = { blob, name, inp, v, ton: await inp.getPrimaryAudioTrack(), worte: [], saetze: [], stellen: [], momente: [] }; $('leer').hidden = true; $('raum').hidden = false; for (const i of ['knoepfe', 'wahl', 'drin', 'raus']) $(i).hidden = true; $('lauf').hidden = false; $('titel').textContent = 'Ich schaue mir deine Aufnahme an'; zeig('l1', 0); zeig('l2', 0); zeig('l3', 0); film(null); form();
  try {
    A.dauer = await inp.computeDuration(); const S = await v.computePacketStats(240); A.fps = S.averagePacketRate > 46 ? 60 : 30; A.b = v.displayWidth; A.h = v.displayHeight; vorschau(Math.min(3, A.dauer / 2));
    const an = await anhang(blob); A.momente = (an?.momente || []).filter(m => m.t <= A.dauer + 1); A.eigen = !!an; const kills = A.momente.filter(m => m.typ === 'abschuss').length; zeig('l1', 1, an ? `${kills} ${kills === 1 ? 'Kill' : 'Kills'} gefunden` : 'Keine Spieldaten, ich gehe nach der Stimme'); bandZeichnen();
    await stimme(an, nr); if (nr !== lauf) return;
    A.k = kandidaten(A.momente, A.saetze, A.dauer); if (!A.k.length) A.k = notnagel(); A.wahl = auswahl(A.k, +radio('lang')); bandZeichnen(); await schneiden();
  } catch (e) { if (nr !== lauf) return; console.error(e); fehler('Das hat nicht geklappt: ' + (e?.message || e)); $('knoepfe').hidden = false; $('speichern').hidden = true; }
}
// Weder Kills noch Stimme: gleichmäßig verteilte Stücke
function notnagel() { const M = menues(A.momente, A.dauer), n = Math.min(8, Math.max(1, Math.floor(A.dauer / 8))); return Array.from({ length: n }, (_, i) => { const a = A.dauer * (i + .3) / n; return { id: i, a, b: Math.min(A.dauer, a + 4), score: 1.2, kw: 0, kills: [], saetze: [], name: 'Ausschnitt' }; }).filter((k, i, L) => L.length < 2 || !M.some(m => k.a < m.b && k.b > m.a)); }

// ── Stimme verstehen
function fragen(d, uebergabe, was, nr) { return new Promise((ok, nein) => { const f = ({ data: m }) => { if (m.typ === 'laden') { zeig('l2', .05 + .45 * m.da / Math.max(m.von, 1), `Spracherkennung lädt, ${Math.round(m.da / 1e6)} von ${Math.round(m.von / 1e6)} MB. Nur beim ersten Mal.`); return; } if (m.nr !== undefined && m.nr !== nr) return; if (m.typ === was || m.typ === 'fehler') { helfer.removeEventListener('message', f); m.typ === 'fehler' ? nein(new Error(m.text)) : ok(m); } }; helfer.addEventListener('message', f); helfer.addEventListener('error', e => nein(new Error(e.message || 'Spracherkennung startet nicht')), { once: true }); helfer.postMessage(d, uebergabe || []); }); }
let ueber = null; $('ohne').onclick = () => ueber?.(); // Download überspringen
async function stimme(an, nr) {
  await wahlBereit;
  const g = +radio('genau'), q = an ? an.ton : A.blob; if (!q || !A.ton && !an) { zeig('l2', 1, 'Keine Stimme in der Aufnahme'); return; }
  zeig('l2', .01, 'Ton wird gelesen'); let pcm = null; try { pcm = await mono16(q, p => zeig('l2', .05 * p, 'Ton wird gelesen')); } catch (e) { console.warn(e); } if (nr !== lauf) return; if (!pcm?.length) { zeig('l2', 1, 'Keine Stimme in der Aufnahme'); return; }
  A.pcm = pcm; const s = sprechstellen(pcm); A.stellen = s.stellen; A.huell = s; bandZeichnen(); const B = pakete(s.stellen); if (!B.length) { zeig('l2', 1, 'Du sagst nichts in der Aufnahme'); return; }
  if (g < 0) { zeig('l2', 1, 'Ohne Untertitel'); stumm(); return; }
  try {
    if (window.STIMME_TEST) A.worte = await window.STIMME_TEST(B, pcm); else { helfer ||= new Worker('stimme.js?v=1f77dd4c', { type: 'module' }); const weg = new Promise(r => { ueber = () => r(1); }); $('ohne').hidden = false; const x = await Promise.race([weg, fragen({ typ: 'laden', genau: g === 1 }, null, 'bereit')]); $('ohne').hidden = true; if (nr !== lauf) return; if (x === 1) { helfer.terminate(); helfer = null; zeig('l2', 1, 'Ohne Untertitel'); stumm(); return; }
      for (let i = 0; i < B.length; i++) { zeig('l2', .5 + .5 * i / B.length, `Höre zu, ${uhr(B[i].teile[0].a)} von ${uhr(A.dauer)}`); const t = packen(B[i], pcm), r = await fragen({ typ: 'hoeren', nr: i, pcm: t }, [t.buffer], 'worte', i); if (nr !== lauf) return; A.worte.push(...auspacken(B[i], putzen(r.worte))); } }
    A.saetze = saetze(A.worte, A.stellen); const n = A.worte.length; zeig('l2', 1, n ? `${n} Wörter verstanden` : 'Nichts verstanden');
  } catch (e) { $('ohne').hidden = true; console.warn(e); zeig('l2', 1, 'Spracherkennung geht hier nicht, deshalb ohne Untertitel'); stumm(); }
}
function stumm() { A.saetze = A.stellen.filter(r => r.b - r.a > .8).map(r => ({ a: r.a, b: r.b, worte: [], text: '', laut: r.laut, wert: .6 + clamp(r.laut, 0, 2.5) * .9 })); }

// ── Übersicht über die ganze Aufnahme
function bandZeichnen() {
  const c = $('band'), w = c.clientWidth, h = c.clientHeight, d = devicePixelRatio || 1; if (!w || !A) return; c.width = w * d; c.height = h * d; const g = c.getContext('2d'); g.scale(d, d); const X = t => t / A.dauer * w, m = h / 2;
  const L = A.L || []; if (A.k) for (const k of A.k) if (A.wahl?.has(k.id)) { g.fillStyle = 'rgba(241,218,176,.17)'; g.fillRect(X(k.a), 0, Math.max(3, X(k.b) - X(k.a)), h); g.fillStyle = '#f1dab0'; g.fillRect(X(k.a), h - 4, Math.max(3, X(k.b) - X(k.a)), 4); }
  const H = A.huell; g.fillStyle = '#bfa179'; const n = Math.floor(w / 3); for (let i = 0; i < n; i++) { let v = 0; if (H) { v = -99; const a = Math.floor(i / n * A.dauer * 50), b = Math.max(a + 1, Math.floor((i + 1) / n * A.dauer * 50)); for (let k = a; k < b; k++) v = Math.max(v, H.db[k] ?? -90); v = clamp((v - H.schwelle) / 26); } const y = 1 + v * (h * .3); g.fillRect(i * 3, m + 6 - y, 2, y * 2); }
  for (const k of A.momente) if (k.typ === 'abschuss') { const s = 4 + killWert(k) * 1.1; g.save(); g.translate(X(k.t), 13); g.rotate(Math.PI / 4); g.fillStyle = '#f0561d'; g.fillRect(-s / 2, -s / 2, s, s); g.restore(); }
  g.font = '700 15px "Barlow Semi Condensed",sans-serif'; L.forEach((k, i) => { const b = g.measureText(i + 1).width + 10; g.fillStyle = '#f1dab0'; g.fillRect(X(k.a), h - 22, b, 22); g.fillStyle = '#1d130b'; g.fillText(i + 1, X(k.a) + 5, h - 6); });
}

// ── Bild für Bild zeichnen
const F = '"Barlow Semi Condensed","Arial Narrow",sans-serif', FS = '"Saira Stencil One",Impact,sans-serif';
function malen(g, W, H, bild, t, z) { // t: Zeit im Video, z: Schnittplan
  const p = z.p, s = p.a + (t - p.t) * p.v, hoch = H > W; let zoom = z.gross.get(p.c) || 1, sx = 0, sy = 0;
  for (const k of p.c.kills) { const d = s - k.t; if (d > -.06 && d < .7) { const e = d < 0 ? (d + .06) / .06 : Math.exp(-d * 6.5); zoom *= 1 + .1 * e; sx += Math.sin(d * 71) * 7 * e; sy += Math.cos(d * 83) * 6 * e; } } zoom *= 1 + .06 * Math.exp(-(t - z.anfang(p.c)) * 7);
  if (bild) { const B = A.b, Q = A.h; let w, h; if (W / H < B / Q) { h = Q / zoom; w = h * W / H; } else { w = B / zoom; h = w * H / W; } const k = w / W, x = clamp((B - w) / 2 + sx * k, 0, B - w), y = clamp((Q - h) / 2 + sy * k, 0, Q - h); bild.draw(g, x, y, w, h, 0, 0, W, H); } else { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
  if (hoch) { const v = g.createLinearGradient(0, H * .5, 0, H); v.addColorStop(0, 'rgba(20,10,4,0)'); v.addColorStop(1, 'rgba(20,10,4,.5)'); g.fillStyle = v; g.fillRect(0, H * .5, W, H * .5); }
  const u = Math.min(W, H) / 1080; g.textAlign = 'center'; g.lineJoin = 'round';
  // Schild beim Kill
  const K = p.c.kills.filter(k => s >= k.t && s < k.t + 1.15), k = K.at(-1); if (k && (p.c.kills.length > 1 || killWert(k) >= 1.9)) { const nr = p.c.kills.indexOf(k) + 1, tx = nr > 1 ? nr + ' Kills' : killText([k]), d = s - k.t, a = clamp(d < .9 ? 1 : (1.15 - d) / .25), q = 1 + .5 * Math.exp(-d * 16), px = (nr > 1 ? 118 : 88) * u; g.save(); g.globalAlpha = a; g.translate(W / 2, H * (A.momente.some(m => m.typ === 'tafel' && s > m.t - .1 && s < m.t + 4) ? .385 : hoch ? .235 : .27)); g.rotate(-.035); g.font = `400 ${px}px ${FS}`; const b = Math.min(1, W * .84 / g.measureText(tx).width); g.scale(q * b, q * b); g.lineWidth = 15 * u; g.strokeStyle = 'rgba(20,10,4,.92)'; g.strokeText(tx, 0, 0); g.fillStyle = '#ff6a2b'; g.fillText(tx, 0, 0); g.restore(); }
  // Untertitel
  const h = z.ut && z.H.find(h => t >= h.a && t < h.b); if (h) { const px = (hoch ? 100 : 78) * u, y = H * (hoch ? .665 : .77); g.font = `700 ${px}px ${F}`; const lk = g.measureText(' ').width, B = h.worte.map(w => g.measureText(w.t).width), max = W * (hoch ? .84 : .8), Z = [[]]; let b = 0; h.worte.forEach((w, i) => { if (Z.at(-1).length && b + lk + B[i] > max) { Z.push([]); b = 0; } b += (Z.at(-1).length ? lk : 0) + B[i]; Z.at(-1).push(i); });
    const e = 1 + .12 * Math.exp(-(t - h.a) * 22); g.save(); g.translate(W / 2, y); g.scale(e, e); g.textAlign = 'left'; let akt = 0; h.worte.forEach((w, i) => { if (t >= w.a - .02) akt = i; }); Z.forEach((z, r) => { const br = z.reduce((s, i) => s + B[i], 0) + lk * (z.length - 1), f = Math.min(1, max / br); g.save(); g.translate(0, (r - (Z.length - 1) / 2) * px * 1.12); g.scale(f, f); for (const farbe of [0, 1]) { let x = -br / 2; for (const i of z) { if (!farbe) { g.lineWidth = 20 * u; g.strokeStyle = '#140a04'; g.strokeText(h.worte[i].t, x, 0); } else { g.fillStyle = i === akt ? '#ffc21f' : '#fff'; g.fillText(h.worte[i].t, x, 0); } x += B[i] + lk; } } g.restore(); }); g.restore(); }
}
function plan() {
  const L = A.L = reihenfolge(A.k, A.wahl), { P, dauer } = stuecke(L, A.saetze), gross = new Map(); let n = 0; if (radio('form') === 'hoch') for (const c of L) if (!c.kills.length) gross.set(c, n++ % 2 ? 1.08 : 1.02); const an = new Map(); for (const p of P) if (!an.has(p.c)) an.set(p.c, p.t);
  return { L, P, dauer, gross, anfang: c => an.get(c), H: happen(L, A.saetze, P), ut: radio('ut') === '1' };
}

async function tonspur(z) { // Ton aus der Aufnahme holen, zusammensetzen, auf gleiche Lautstärke bringen
  const R = 48000, n = Math.ceil(z.dauer * R), O = [new Float32Array(n), new Float32Array(n)]; if (!A.ton || !await A.ton.canDecode()) return null; const sink = new AudioBufferSink(A.ton);
  for (const c of z.L) { const len = Math.ceil((c.b - c.a + .1) * R), Q = [new Float32Array(len), new Float32Array(len)]; for await (const { buffer: b, timestamp } of sink.buffers(c.a, c.b + .05)) { const f = b.sampleRate / R, o = (timestamp - c.a) * R; for (let k = 0; k < 2; k++) { const d = b.getChannelData(Math.min(k, b.numberOfChannels - 1)), m = Math.floor(b.length / f); for (let i = 0; i < m; i++) { const j = Math.round(o + i); if (j >= 0 && j < len) Q[k][j] = d[Math.floor(i * f)]; } } }
    for (const p of z.P) if (p.c === c) { const o = Math.round(p.t * R), m = Math.min(n - o, Math.round(p.d * R)), a = (p.a - c.a) * R; for (let k = 0; k < 2; k++) for (let i = 0; i < m; i++) { const x = a + i * p.v, j = Math.floor(x), f = x - j; O[k][o + i] = (Q[k][j] || 0) * (1 - f) + (Q[k][j + 1] || 0) * f; } } }
  let s = 0, m = 0; for (let i = 0; i < n; i += 7) { const v = O[0][i]; if (Math.abs(v) > .004) { s += v * v; m++; } } const v = clamp(.17 / Math.sqrt(s / (m || 1) + 1e-9), .6, 4), w = R * .012;
  for (const c of z.L) { const T = z.P.filter(p => p.c === c), a = Math.round(T[0].t * R), b = Math.min(n, Math.round((T.at(-1).t + T.at(-1).d) * R)); for (let i = 0; i < w; i++) for (const q of O) { if (a + i < n) q[a + i] *= i / w; if (b - 1 - i >= 0) q[b - 1 - i] *= i / w; } }
  for (const q of O) for (let i = 0; i < n; i++) { let x = q[i] * v; const y = Math.abs(x); if (y > .7) x = Math.sign(x) * (.7 + .29 * Math.tanh((y - .7) / .29)); q[i] = x; } for (let i = 0, e = R * .25; i < e; i++) for (const q of O) if (n - 1 - i >= 0) q[n - 1 - i] *= i / e;
  return O;
}

async function schneiden() {
  const nr = ++lauf, z = plan(); if (!z.L.length) { fehler('Wähl mindestens eine Stelle aus.'); return; } fehler(); film(null); form(); listen(); bandZeichnen(); $('titel').textContent = 'Ich schneide dein Video'; $('lauf').hidden = false; for (const i of ['knoepfe', 'wahl']) $(i).hidden = i === 'knoepfe'; sperren(true); zeig('l3', 0, 'Ton');
  const hoch = radio('form') === 'hoch', c = $('bild'), W = c.width = hoch ? 1080 : 1920, H = c.height = hoch ? 1920 : 1080, g = c.getContext('2d', { alpha: false }), t0 = performance.now(); await Promise.all([document.fonts.load('700 90px "Barlow Semi Condensed"'), document.fonts.load('400 90px "Saira Stencil One"')]).catch(() => 0);
  const vc = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width: W, height: H }); if (!vc) throw new Error('Dein Browser kann kein Video speichern. Nimm Chrome oder Edge.');
  const O = await tonspur(z); if (nr !== lauf) return; const ac = O && await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000 });
  const out = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() }), vs = new CanvasSource(c, { codec: vc, bitrate: A.fps > 46 ? 14e6 : 10e6, keyFrameInterval: 2 }); out.addVideoTrack(vs, { frameRate: A.fps }); const as = ac ? new AudioBufferSource({ codec: ac, bitrate: 192000 }) : null; if (as) out.addAudioTrack(as); await out.start();
  try {
    const n = Math.floor(z.dauer * A.fps), sink = new VideoSampleSink(A.v), erst = await A.v.getFirstTimestamp(); let i = 0, ton = 0, letztes = null, zeit = performance.now();
    const tonBis = async t => { while (as && ton < O[0].length && ton / 48000 < t) { const m = Math.min(24000, O[0].length - ton), b = new AudioBuffer({ length: m, numberOfChannels: 2, sampleRate: 48000 }); for (let k = 0; k < 2; k++) b.copyToChannel(O[k].subarray(ton, ton + m), k); ton += m; await as.add(b); } };
    for (const cl of z.L) { const T = z.P.filter(p => p.c === cl), F_ = []; for (; i < n; i++) { const t = (i + .5) / A.fps, p = T.find(p => t >= p.t && t < p.t + p.d); if (!p) break; F_.push({ i, p, s: Math.max(erst, p.a + (t - p.t) * p.v) }); }
      let k = 0; for await (const b of sink.samplesAtTimestamps(F_.map(f => f.s))) { const f = F_[k++]; if (b) { letztes?.close(); letztes = b; } malen(g, W, H, letztes, f.i / A.fps, { ...z, p: f.p }); await tonBis(f.i / A.fps + .5); await vs.add(f.i / A.fps, 1 / A.fps); if (nr !== lauf) { letztes?.close(); await out.cancel(); return; } if (performance.now() - zeit > 90) { zeit = performance.now(); zeig('l3', f.i / n, `${uhr(f.i / A.fps)} von ${uhr(z.dauer)}`); await ruhe(); } } }
    letztes?.close(); await tonBis(1e9); await out.finalize();
  } catch (e) { await out.cancel().catch(() => 0); throw e; }
  A.fertig = new Blob([out.target.buffer], { type: 'video/mp4' }); A.sek = z.dauer; A.dirty = false; zeig('l3', 1, ''); console.info('Schnitt', { sekunden: +z.dauer.toFixed(1), rechenzeit: +((performance.now() - t0) / 1000).toFixed(1), video: vc, ton: ac, fps: A.fps }); film(A.fertig); $('titel').textContent = 'Dein Video ist fertig'; $('lauf').hidden = true; sperren(false); knopf();
}

// ── Oberfläche
let filmUrl = ''; function film(b) { const v = $('film'); v.pause(); if (filmUrl) URL.revokeObjectURL(filmUrl); filmUrl = b ? URL.createObjectURL(b) : ''; if (b) v.src = filmUrl; else { v.removeAttribute('src'); v.load(); } v.hidden = !b; }
function form() { $('buehne').classList.toggle('quer', radio('form') === 'quer'); }
function sperren(an) { document.querySelectorAll('#wahl input,.stellen button,.stellen textarea').forEach(e => e.disabled = an); }
function knopf() { $('knoepfe').hidden = false; $('speichern').hidden = A.dirty || !A.fertig; $('neu').hidden = !A.dirty; for (const i of ['wahl', 'drin', 'raus']) $(i).hidden = i === 'raus' && A.k.length <= A.wahl.size; $('utf').hidden = !A.worte.length; }
function geaendert() { A.dirty = true; A.L = reihenfolge(A.k, A.wahl); bandZeichnen(); listen(); knopf(); }
async function vorschau(t) { try { const c = $('bild'), hoch = radio('form') === 'hoch'; c.width = hoch ? 1080 : 1920; c.height = hoch ? 1920 : 1080; const s = await new VideoSampleSink(A.v).getSample(t); if (!s) return; const h = A.h, w = Math.min(A.b, h * c.width / c.height); s.draw(c.getContext('2d'), (A.b - w) / 2, 0, w, h, 0, 0, c.width, c.height); s.close(); } catch (e) { console.warn(e); } }
async function kleinbild(k, el) { try { if (!k.bild) { A.kl ||= new CanvasSink(A.v, { width: 272, height: 153, fit: 'cover' }); const c = await A.kl.getCanvas(k.kills.length ? k.kills[0].t : (k.a + k.b) / 2); k.bild = c ? c.canvas.toDataURL('image/jpeg', .7) : 'none'; } if (k.bild !== 'none') el.style.backgroundImage = `url(${k.bild})`; } catch { } }
function listen() {
  const zeile = (k, nr) => { const li = document.createElement('li'), b = document.createElement('button'), d = document.createElement('div'), r = document.createElement('button'), s = document.createElement('strong'), m = document.createElement('small'); b.className = 'bild'; b.type = 'button'; b.setAttribute('aria-label', nr ? 'Ab hier ansehen' : 'Stelle ansehen'); if (nr) { const q = document.createElement('b'); q.textContent = nr; b.append(q); } b.onclick = () => hin(k, nr); kleinbild(k, b); s.textContent = k.name; m.textContent = `Aufnahme ab ${uhr(k.a)}, ${(k.b - k.a).toFixed(0)} s`; d.append(s, m);
    for (const i of k.saetze) { const S = A.saetze[i]; if (!S.text && !S.weg) continue; const t = document.createElement('textarea'); t.rows = 1; t.value = S.text; t.setAttribute('aria-label', 'Untertitel ändern'); t.oninput = () => { umtexten(S, t.value.replace(/\n/g, ' ')); S.weg = !S.text; A.dirty = true; knopf(); }; d.append(t); }
    r.className = 'zwei rein'; r.type = 'button'; r.textContent = nr ? 'Rausnehmen' : 'Reinnehmen'; r.onclick = () => { nr ? A.wahl.delete(k.id) : A.wahl.add(k.id); geaendert(); }; li.append(b, d, r); return li; };
  $('ldrin').replaceChildren(...(A.L || []).map((k, i) => zeile(k, i + 1))); $('lraus').replaceChildren(...A.k.filter(k => !A.wahl.has(k.id)).map(k => zeile(k, 0))); $('drin').hidden = false; $('raus').hidden = A.k.length <= A.wahl.size;
}
function hin(k, nr) { const v = $('film'); if (nr && A.fertig && !A.dirty) { const { P } = plan(), p = P.find(p => p.c === k); v.hidden = false; v.currentTime = p.t + .02; v.play(); return; } if (!v.hidden) v.hidden = true; vorschau(k.kills.length ? k.kills[0].t : (k.a + k.b) / 2); }
$('band').onclick = e => { if (!A?.k || !A.wahl || $('knoepfe').hidden) return; const r = e.target.getBoundingClientRect(), t = (e.clientX - r.left) / r.width * A.dauer, k = A.k.find(k => t >= k.a - .4 && t <= k.b + .4); if (k) { A.wahl.has(k.id) ? A.wahl.delete(k.id) : A.wahl.add(k.id); geaendert(); } };
for (const i of document.querySelectorAll('#wahl input')) i.onchange = () => { if (i.name === 'lang') { A.wahl = auswahl(A.k, +i.value); } A.dirty = true; form(); geaendert(); };
$('neu').onclick = () => schneiden().catch(e => { console.error(e); fehler('Das hat nicht geklappt: ' + (e?.message || e)); sperren(false); knopf(); });
$('speichern').onclick = () => { const a = document.createElement('a'), d = new Date(), z = n => String(n).padStart(2, '0'); a.href = filmUrl; a.download = `Staubfront Clip ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}-${z(d.getMinutes())}.mp4`; a.click(); };
$('andere').onclick = () => { lauf++; film(null); A = null; $('raum').hidden = true; $('leer').hidden = false; $('datei').value = ''; $('waehlen').focus(); };
$('waehlen').onclick = () => $('datei').click(); $('datei').onchange = e => { const f = e.target.files[0]; if (f) start(f, f.name); };
addEventListener('dragover', e => { e.preventDefault(); $('wurf').classList.add('da'); }); addEventListener('dragleave', e => { if (!e.relatedTarget) $('wurf').classList.remove('da'); }); addEventListener('drop', e => { e.preventDefault(); $('wurf').classList.remove('da'); const f = e.dataTransfer.files[0]; if (f) start(f, f.name); });
addEventListener('resize', bandZeichnen); addEventListener('beforeunload', e => { if (A?.fertig && !A.weg) e.preventDefault(); }); $('speichern').addEventListener('click', () => { A.weg = true; });
// Untertitel-Stufe: ohne Grafikkarte im Browser nur die schnelle
const wahlBereit = (async () => { let gpu = false; try { gpu = !!await navigator.gpu?.requestAdapter(); } catch { } const r = document.querySelectorAll('input[name=genau]'), T = { 1: 'Lädt beim ersten Mal etwa 760 MB und versteht dich am besten.', 0: 'Lädt beim ersten Mal etwa 300 MB, verhört sich öfter.', '-1': 'Es wird nichts geladen und nichts eingeblendet.' }, txt = () => { $('genaut').textContent = T[radio('genau')] + (radio('genau') === '-1' ? '' : ' Deine Stimme bleibt auf deinem Rechner.'); }; const w = merk.get('genau', gpu ? '1' : '0'); for (const x of r) { x.checked = x.value === (w === '1' && !gpu ? '0' : w); if (x.value === '1') x.parentElement.hidden = !gpu; x.onchange = () => { merk.set('genau', x.value); txt(); }; } txt(); })();
// Übergabe direkt aus dem Spiel
addEventListener('message', e => { if (e.origin === location.origin && e.data?.aufnahme instanceof Blob && !A) start(e.data.aufnahme, e.data.name); }); if (window.opener) try { window.opener.postMessage('schnittraum-bereit', location.origin); } catch { }
window.SCHNITT = { get A() { return A; }, start, plan, tonspur };
