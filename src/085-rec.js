// ───────────────────────── 8b. Aufnahme: Spielbild mit Anzeige, Spielton und deine Stimme ─────────────────────────
// In einer Artefakt-Seite darf man den Bildschirm nicht abgreifen. Deshalb wird jedes Bild samt Anzeige auf eine zweite Leinwand gezeichnet und die aufgenommen.
const HUDV = { op: 0, g: 9, nade: null, foe: null, al: [], gun: null, use: '' }; // Werte, die hudFrame liefert
const REC_MAX = 30 * 60; // Sekunden
const rec = (() => {
  const can = !!(canvas.captureStream && window.MediaRecorder && navigator.mediaDevices);
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { alpha: false }); cv.width = cv.height = 2;
  let st = 'idle', R0 = null, V0 = null, parts = [], voice = [], mic = null, tap = null, an = null, buf = null, lvl = 0, t0 = 0, marks = [], clip = null, tick = 0, live = false, lastS = -1;
  const F = '"Barlow Semi Condensed","Arial Narrow",sans-serif', FS = '"Saira Stencil One",Impact,sans-serif', SAND = '#f0dcb9', DIM = '#c9ae87', FIRE = '#ff5a1f';
  const secs = () => (performance.now() - t0) / 1000, clock = s => (s / 60 | 0) + ':' + String(s % 60 | 0).padStart(2, '0');
  const micOpen = () => (document.permissionsPolicy || document.featurePolicy)?.allowsFeature?.('microphone') ?? true;

  function ui() {
    const b = $('rec'); $('recg').hidden = !can || !!clip; if (!can) return; b.className = st; const s = st === 'on' ? clock(secs()) : { idle: 'Aufnehmen', ask: 'Mikrofon erlauben', fin: 'Moment' }[st]; $('rect').textContent = s; b.setAttribute('aria-label', st === 'on' ? 'Aufnahme beenden, läuft seit ' + s : s); b.disabled = st === 'ask' || st === 'fin';
  }
  function note(t, btns = []) { if (t) micPanel(false); const n = $('recn'); n.hidden = !t; $('recp').textContent = t || ''; const r = $('recb'); r.textContent = ''; for (const [l, f] of btns) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sec'; b.textContent = l; b.onclick = f; r.append(b); } }

  const pickType = L => L.find(t => MediaRecorder.isTypeSupported(t)) || '';
  function size() { const w = innerWidth, h = innerHeight, k = Math.min(1920 / Math.max(w, h), 1080 / Math.min(w, h)) * (opt.qual === 0 ? .667 : 1); cv.width = Math.round(w * k / 2) * 2; cv.height = Math.round(h * k / 2) * 2; }
  async function start(silent) {
    if (!can || st !== 'idle' || clip) return; if (game.state === 'load') return; note(); micPanel(false); snd.init(); if (!silent && game.state === 'play' && !store.get('mic', false)) { pause(); try { document.exitPointerLock?.(); } catch { } }
    st = 'ask'; ui(); mic = null;
    if (!silent) try { store.set('micAsk', Date.now()); store.set('micWant', 'rec'); mic = await getMic(); store.set('mic', true); store.set('micAsk', 0); }
    catch (e) { st = 'idle'; ui(); store.set('mic', false); if (game.state === 'play') { pause(); try { document.exitPointerLock?.(); } catch { } } store.set('micAsk', e?.name === 'NotAllowedError' ? Date.now() : 0); const known = micErr(e), none = !!known;
      // Nach dem Erlauben lädt die Seite einmal neu. Darum erst kurz warten, bevor ein Hinweis kommt.
      setTimeout(() => { if (st !== 'idle' || game.state === 'play') return; note(known || NOMIC, [...(known ? [['Mikrofon wählen', () => micPanel(true)]] : []), ['Ohne Stimme aufnehmen', () => start(true)], ['Schließen', () => note()]]); }, none ? 0 : 1200); return; }
    try { begin(); } catch (e) { console.error(e); cleanup(); st = 'idle'; ui(); note('Dein Browser kann hier kein Video aufnehmen. Probier Chrome oder Edge.', [['Schließen', () => note()]]); }
  }
  // ── Mikrofon auswählen
  const NOMIC = 'Kein Zugriff aufs Mikrofon. In der Claude-App ist es oft gesperrt. Öffne das Spiel dann in Chrome oder Edge.';
  const micErr = e => ({ NotFoundError: 'Kein Mikrofon gefunden. Schließ eins an und versuch es noch mal.', Weg: `„${e?.label}“ ist nicht angeschlossen. Wähl ein anderes Mikrofon oder steck es wieder ein.`, NotReadableError: 'Das Mikrofon lässt sich nicht öffnen. Vielleicht nutzt es gerade ein anderes Programm.' })[e?.name];
  const gum = id => navigator.mediaDevices.getUserMedia({ audio: { ...(id ? { deviceId: { exact: id } } : {}), echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mics = async () => (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
  // Gemerkt werden Kennung und Name, weil Browser die Kennung ab und zu neu vergeben
  async function chosen() { const w = store.get('micDev', null); if (!w) return { id: '' }; const L = await mics(); if (!L.some(d => d.label)) return w; const d = L.find(d => d.deviceId === w.id) || L.find(d => d.label === w.label); return d ? { id: d.deviceId, label: d.label } : { gone: true, label: w.label }; }
  async function getMic() { const gone = w => Object.assign(new Error('Mikrofon fehlt'), { name: 'Weg', label: w.label }); let w = await chosen(); if (w.gone) throw gone(w); try { return await gum(w.id); } catch (e) { if (e?.name !== 'OverconstrainedError') throw e; const o = w.id; w = await chosen(); if (w.gone || w.id === o) throw gone(w); return gum(w.id); } }
  let test = null, tn = 0;
  function endTest() { tn++; if (test) { cancelAnimationFrame(test.raf); test.s?.getTracks().forEach(t => t.stop()); test.ac?.close(); test = null; } $('micm').style.setProperty('--l', 0); }
  async function runTest() {
    endTest(); const n = tn, T = { s: null, ac: null, raf: 0 }; let a = null, b = null, v = 0; $('micx').textContent = 'Sprich kurz. Der Balken muss sich bewegen.';
    if (st !== 'on') try { const s = await getMic(); if (n !== tn) { s.getTracks().forEach(t => t.stop()); return; } T.s = s; T.ac = new (window.AudioContext || window.webkitAudioContext)(); if (T.ac.state !== 'running') { T.ac.resume(); addEventListener('pointerdown', () => T.ac.state === 'suspended' && T.ac.resume(), { once: true }); } a = T.ac.createAnalyser(); a.fftSize = 1024; b = new Float32Array(1024); T.ac.createMediaStreamSource(s).connect(a); } catch (e) { if (n === tn) $('micx').textContent = micErr(e) || NOMIC; return; }
    test = T; const f = () => { if (test !== T) return; T.raf = requestAnimationFrame(f); if (a) { a.getFloatTimeDomainData(b); let q = 0; for (const x of b) q += x * x; v = Math.max(Math.sqrt(q / b.length), v * .9); } else v = lvl; $('micm').style.setProperty('--l', clamp(Math.sqrt(v) * 2.1).toFixed(2)); }; f();
  }
  async function fillMics() {
    const L = await mics(), ok = L.some(d => d.label), s = $('mics'), w = await chosen(); $('micl').hidden = !ok; $('mica').hidden = ok; if (!ok) { $('micx').textContent = 'Erlaube einmal das Mikrofon, dann siehst du hier alle deine Geräte.'; return false; }
    s.textContent = ''; const add = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; s.append(o); }, d = L.find(d => d.deviceId === 'default'); add('', 'Standard' + (d ? ` (${d.label.replace(/^[^-]{3,20} - /, '')})` : '')); for (const m of L) if (!['default', 'communications'].includes(m.deviceId)) add(m.deviceId, m.label); if (w.gone) add('weg', w.label + ' (nicht angeschlossen)'); s.value = w.gone ? 'weg' : w.id; return true;
  }
  async function micPanel(on) { $('micp').hidden = !on; $('recm').setAttribute('aria-expanded', !!on); if (!on) { endTest(); return; } note(); if (await fillMics()) runTest(); }
  async function allowMics() { const b = $('mica'); b.disabled = true; store.set('micAsk', Date.now()); store.set('micWant', 'liste'); try { (await gum()).getTracks().forEach(t => t.stop()); store.set('micAsk', 0); store.set('mic', true); if (await fillMics()) runTest(); } catch (e) { const t = micErr(e); setTimeout(() => { $('micx').textContent = t || NOMIC; }, t ? 0 : 1200); } b.disabled = false; }
  async function pickMic() { const s = $('mics'), v = s.value; if (v === 'weg') return; store.set('micDev', v ? { id: v, label: s.selectedOptions[0].textContent } : null); if (st === 'on' && mic) { try { const m = await getMic(); mic.getTracks().forEach(t => t.stop()); mic = m; wireMic(); } catch (e) { $('micx').textContent = micErr(e) || NOMIC; return; } } fillMics().then(ok => ok && runTest()); }
  // Mikrofon in Mischung, Pegel und Einzelspur stecken. Geht auch mitten in der Aufnahme.
  function wireMic() { const a = tap; if (!a) return; a.src?.disconnect(); a.src = a.ac.createMediaStreamSource(mic); a.src.connect(an); a.src.connect(a.mg); a.src.connect(a.vd); }

  function begin() {
    size(); renderer.info.reset(); renderFrame(); draw(true); const s = cv.captureStream(60), a = snd.tap(); tap = a;
    if (mic) { V0 = null; voice = []; if (a) { an = a.ac.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(an.fftSize); a.mg = a.ac.createGain(); a.mg.gain.value = 1.35; a.mg.connect(a.lim); a.vd = a.ac.createMediaStreamDestination(); wireMic(); }
      const vt = pickType(['audio/webm;codecs=opus', 'audio/mp4']); if (vt) try { V0 = new MediaRecorder(a ? a.vd.stream : mic, { mimeType: vt, audioBitsPerSecond: 64000 }); V0.ondataavailable = e => e.data.size && voice.push(e.data); V0.start(1000); } catch { V0 = null; } }
    const at = a ? a.dest.stream.getAudioTracks()[0] : mic?.getAudioTracks()[0]; if (at) s.addTrack(at);
    const type = pickType(['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'video/mp4;codecs=avc1.4D402A,mp4a.40.2', 'video/mp4;codecs=avc1.42E02A,mp4a.40.2', 'video/mp4;codecs=avc1.64002A,opus', 'video/mp4;codecs=avc1.42E01E,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']);
    parts = []; R0 = new MediaRecorder(s, { mimeType: type || undefined, videoBitsPerSecond: [5e6, 9e6, 14e6][opt.qual], audioBitsPerSecond: 192000 }); R0.ondataavailable = e => e.data.size && parts.push(e.data); R0.onerror = () => stop(); R0.start(1000);
    t0 = performance.now(); marks = []; mark('start', { welle: game.wave }); st = 'on'; lastS = -1; ui();
  }
  function cleanup() { mic?.getTracks().forEach(t => t.stop()); mic = null; tap?.off(); tap = null; an = null; lvl = 0; $('rec').style.setProperty('--l', 0); }
  const ended = r => new Promise(ok => { if (!r || r.state === 'inactive') return ok(); r.onstop = ok; r.stop(); setTimeout(ok, 8000); });
  async function stop(full) {
    if (st !== 'on') return; const dur = secs(); mark('ende', { punkte: game.score }); st = 'fin'; ui(); if (game.state === 'play') { pause(); try { document.exitPointerLock?.(); } catch { } }
    await Promise.all([ended(R0), ended(V0)]); cleanup(); const type = (R0.mimeType || parts[0]?.type || '').split(';')[0], mp4 = type.includes('mp4'); R0 = null;
    if (!parts.length) { st = 'idle'; ui(); note('Die Aufnahme ist leer. Versuch es noch mal.', [['Schließen', () => note()]]); return; }
    const d = new Date(), z = n => String(n).padStart(2, '0'), name = `Staubfront ${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}-${z(d.getMinutes())}.${mp4 ? 'mp4' : 'webm'}`;
    clip = { name, dur, mp4, blob: new Blob([...parts, ...tail(mp4, dur)], { type: type || 'video/webm' }), voice: voice.length > 0 }; parts = []; voice = []; V0 = null; st = 'idle'; ui(); panel(full);
  }
  // Hängt Schnittdaten und die reine Stimme unsichtbar hinten an die Videodatei. Abspieler überspringen diesen Block.
  function tail(mp4, dur) {
    const j = new TextEncoder().encode(JSON.stringify({ spiel: 'Staubfront', version: 1, dauer: +dur.toFixed(2), breite: cv.width, hoehe: cv.height, schwierigkeit: DIFF[opt.diff].n, stimme: voice.length ? voice[0].type || 'audio/webm' : null, momente: marks })), v = new Blob(voice), mg = new TextEncoder().encode('STAUBFRONT1'), n = mg.length + 4 + j.length + v.size, jl = new Uint8Array(4); new DataView(jl.buffer).setUint32(0, j.length);
    if (mp4) { const h = new Uint8Array(8); new DataView(h.buffer).setUint32(0, n + 8); h.set([102, 114, 101, 101], 4); return [h, mg, jl, j, v]; } // Box „free“
    const h = new Uint8Array(9), w = new DataView(h.buffer); h[0] = 0xEC; h[1] = 1; w.setUint32(5, n); return [h, mg, jl, j, v]; // EBML „Void“
  }
  const mark = (typ, o = {}) => { if (st === 'on' || typ === 'start') marks.push({ t: +secs().toFixed(2), typ, ...o }); };

  function panel(full) { const mb = clip.blob.size / 1e6; clip.url = URL.createObjectURL(clip.blob); const v = $('clipv'); v.src = clip.url; $('clipi').textContent = `${clock(clip.dur)} Minuten, ${mb < 10 ? mb.toFixed(1).replace('.', ',') : Math.round(mb)} MB, ${clip.voice ? 'mit deiner Stimme' : 'ohne Stimme'}` + (full ? '. Nach 30 Minuten automatisch beendet.' : ''); $('clips').textContent = 'Video speichern'; $('clips').disabled = false; $('clipx').textContent = 'Verwerfen'; $('clipm').textContent = ''; $('clip').hidden = false; ui(); $('clips').focus(); }
  async function save() {
    const b = $('clips'), m = $('clipm'); b.disabled = true; m.textContent = ''; let ok = false;
    try { if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) throw { code: 'unavailable' }; await d.save({ filename: clip.name, data: clip.blob }); } else { const a = document.createElement('a'); a.href = clip.url; a.download = clip.name; a.click(); } ok = true; }
    catch (e) { const k = e?.code; m.textContent = k === 'declined' ? 'Nicht gespeichert. Das Video ist noch da.' : k === 'rate_limited' ? 'Es ist schon ein Speicherfenster offen. Warte kurz und klick noch mal.' : k === 'host_unavailable' || k === 'unavailable' ? 'Speichern geht in dieser Ansicht nicht. Öffne das Spiel in Chrome oder Edge und nimm dort auf.' : 'Speichern hat nicht geklappt. Klick noch mal.'; }
    b.disabled = false; if (ok) { clip.saved = true; b.textContent = 'Noch mal speichern'; $('clipx').textContent = 'Fertig'; m.textContent = 'An deine Downloads übergeben.'; }
  }
  function close() { const x = $('clipx'); if (!clip.saved && x.textContent !== 'Wirklich löschen?') { x.textContent = 'Wirklich löschen?'; return; } const v = $('clipv'); v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(clip.url); clip = null; $('clip').hidden = true; ui(); }

  // ── Bild zusammensetzen: gleiche Anzeige wie auf der Seite, nur gezeichnet
  function txt(s, x, y, px, o = {}) { c.font = `${o.w || 500} ${px}px ${o.f || F}`; c.textAlign = o.a || 'left'; c.textBaseline = o.b || 'alphabetic'; if (o.sh !== 0) { c.fillStyle = 'rgba(20,10,4,.6)'; c.fillText(s, x + 1, y + 1.5); } c.fillStyle = o.c || SAND; c.fillText(s, x, y); return c.measureText(s).width; }
  let zu = false; function draw(force) {
    if (!force && st !== 'on') return; const w = innerWidth, h = innerHeight, k = Math.min(cv.width / w, cv.height / h), ox = (cv.width - w * k) / 2, oy = (cv.height - h * k) / 2;
    c.setTransform(1, 0, 0, 1, 0, 0); if (ox > 1 || oy > 1) { c.fillStyle = '#17110c'; c.fillRect(0, 0, cv.width, cv.height); } c.imageSmoothingQuality = 'high'; c.drawImage(canvas, ox, oy, w * k, h * k); c.setTransform(k, 0, 0, k, ox, oy);
    { const z = game.state !== 'play' || shop.open; if (force) zu = false; else if (z !== zu) { zu = z; mark(z ? 'menue' : 'weiter'); } } game.state === 'play' ? hudDraw(w, h) : overlay(w, h); if (force) return;
    if (an) { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; const r = Math.sqrt(s / buf.length); lvl = Math.max(r, lvl * .9); tap.game.gain.setTargetAtTime(lvl > .02 ? .45 : .85, tap.ac.currentTime, lvl > .02 ? .06 : .45); } // Spiel wird leiser, solange du redest
    if (tick++ % 4 === 0) { $('rec').style.setProperty('--l', clamp(Math.sqrt(lvl) * 2.1).toFixed(2)); const s = secs() | 0; if (s !== lastS) { lastS = s; ui(); if (s >= REC_MAX) stop(true); } }
  }
  function hudDraw(w, h) {
    const now = performance.now(), m = w < 700 || h < 480, L = m ? 14 : 28; c.save();
    { const cw = Math.min(330, w * .46), y = 36; for (let i = 0; i < 16; i++) { let d = i - (((-PL.yaw / TAU) % 1 + 1) % 1) * 16; d -= Math.round(d / 16) * 16; const x = d * 44, f = 1 - Math.abs(x) / (cw / 2); if (f <= 0) continue; c.globalAlpha = Math.min(1, f * 2); const big = CP[i].length === 1; txt(CP[i] || '·', w / 2 + x, y, big ? 19 : 15, { a: 'center', w: big ? 700 : 500, c: big ? SAND : DIM }); } c.globalAlpha = 1; c.fillStyle = FIRE; c.fillRect(w / 2 - 1, 42, 2, 5); }
    { const a = txt('Welle ', L, 42, 18); txt(String(game.wave || 1), L + a, 42, 24, { w: 700 }); const b = txt($('foes').textContent, L, 67, 18); txt('Gegner übrig', L + b + 5, 67, 18); }
    { const x = w - L; let y = m ? 82 : 44; txt($('score').textContent, x, y, 24, { a: 'right', w: 700 }); y += 12; for (const e of $('feed').children) { if (e.classList.contains('out')) continue; const p = e.lastChild.textContent, t = e.firstChild.textContent; c.font = `700 17px ${F}`; const pw = c.measureText(p).width; c.font = `500 17px ${F}`; const tw = c.measureText(t).width; c.fillStyle = 'rgba(20,13,8,.5)'; c.fillRect(x - pw - tw - 27, y, pw + tw + 27, 30); txt(p, x - 9, y + 21, 17, { a: 'right', w: 700, c: '#ffb27a' }); txt(t, x - 18 - pw, y + 21, 17, { a: 'right' }); y += 33; } }
    if (!$('gapbox').hidden) { const s = 'Nächste Welle in ' + $('gap').textContent + ' s'; c.font = `600 17px ${F}`; const q = c.measureText(s).width; c.fillStyle = 'rgba(20,13,8,.55)'; c.fillRect(w / 2 - q / 2 - 14, 62, q + 28, 34); txt(s, w / 2, 85, 17, { a: 'center', w: 600 }); }
    { const T = PL.tank, hv = T ? TK.hp / TK.max * 100 : PL.hp, low = hv < 38, y = h - 26 - (ST.arm && !T ? 9 : 0), bw = m ? 130 : 230; if (ST.arm && !T) { c.fillStyle = 'rgba(20,13,8,.55)'; c.fillRect(L, h - 31, bw, 5); c.fillStyle = '#7fb2e0'; c.fillRect(L, h - 31, bw * clamp(PL.ar / ST.arm), 5); } txt((T ? 'Panzer ' : '') + Math.ceil(hv), L, y - 14, 30, { w: 700, c: low ? FIRE : SAND }); c.fillStyle = 'rgba(20,13,8,.55)'; c.fillRect(L, y - 7, bw, 7); c.fillStyle = low ? FIRE : SAND; c.fillRect(L, y - 7, bw * clamp(hv / 100), 7); }
    { const x = w - (m ? 14 : 22), y = h - 18; c.fillStyle = 'rgba(20,13,8,.5)'; c.fillRect(x - 172, y - 130, 172, 130); if (PL.tank) { txt($('mag').textContent, x - 14, y - 46, 40, { a: 'right', w: 700, c: TK.cd > 0 ? FIRE : SAND }); txt('Kanone', x - 14, y - 16, 18, { a: 'right' }); } else { const a = txt(String(PL.res), x - 14, y - 46, 26, { a: 'right', c: DIM }); txt(String(PL.mag), x - 22 - a, y - 46, 62, { a: 'right', w: 700, c: PL.mag <= 8 ? FIRE : SAND }); txt(PL.gren + ' Granaten', x - 14, y - 16, 18, { a: 'right' }); txt(PL.wh ? 'Trillerpfeife' : wpn().n, x - 14, y - 106, 17, { a: 'right' }); } }
    for (const a of HUDV.al || []) { const col = a.m ? '#8fe36a' : a.f ? '#fff' : a.e ? FIRE : a.dn ? '#ffb27a' : '#7fc0ff'; c.globalAlpha = a.a ?? 1; c.fillStyle = col; c.beginPath(); c.moveTo(a.x - 5, a.y - 8); c.lineTo(a.x + 5, a.y - 8); c.lineTo(a.x, a.y - 1); c.fill(); if (a.h < .99 && !a.dn) c.fillRect(a.x - 13, a.y - 13, 26 * a.h, 3); if (a.t) txt(a.t, a.x + 9, a.y - 1, a.m ? 16 : 14, { w: 700, c: a.m ? '#d6ffc0' : a.dn ? '#ffc79a' : '#bfe0ff' }); c.globalAlpha = 1; }
    if (MAP.c) { const n = m ? 104 : 168; c.drawImage(MAP.c, m ? 12 : L, m ? 58 : 86, n, n); } if (HUDV.air) { const { x, y, d, lk } = HUDV.air; c.save(); c.translate(x, y); c.rotate(PI / 4); c.strokeStyle = lk ? '#fff' : FIRE; c.lineWidth = lk ? 4 : 2; c.strokeRect(-12, -12, 24, 24); c.restore(); txt(lk ? 'Ziel erfasst' : d, x, y + 34, 16, { a: 'center', w: 700, c: '#ff8a5c' }); }
    if (HUDV.ord) { const { x, y, n } = HUDV.ord; c.fillStyle = '#7fc0ff'; c.fillRect(x - 9, y - 30, 3, 30); c.beginPath(); c.moveTo(x - 6, y - 30); c.lineTo(x + 8, y - 23); c.lineTo(x - 6, y - 16); c.fill(); txt(n, x + 14, y - 18, 16, { w: 700, c: '#bfe0ff' }); }
    if (!m) { let y = 282; for (const t of HUDV.tm || []) { const q = txt(t.n, L, y, 16, { w: 700, c: t.s === 5 ? '#ffb27a' : SAND }); txt(t.x, L + q + 8, y, 15, { c: t.s === 5 ? '#ffb27a' : DIM }); c.fillStyle = 'rgba(20,13,8,.55)'; c.fillRect(L, y + 5, 210, 4); c.fillStyle = t.h < .4 ? FIRE : '#7fc0ff'; c.fillRect(L, y + 5, 210 * t.h, 4); y += 28; } if (HUDV.hh && !HUDV.use) { c.fillStyle = 'rgba(20,13,8,.66)'; c.fillRect(L, h - 114, 158, 36); txt('H  Heilen lassen', L + 10, h - 90, 18, { w: 600 }); } }
    { const S = SAY.filter(s => now - s.t < 4300); let y = h - 30; const mx = w > h ? h * .54 : w * .94; for (const s of S) { c.font = `700 19px ${F}`; const a = c.measureText(s.n).width; c.font = `500 19px ${F}`; const b = c.measureText(s.x).width, W0 = a + b + 32, q = Math.min(1, mx / W0); c.save(); c.translate(w / 2, y); c.scale(q, q); c.fillStyle = 'rgba(20,13,8,.62)'; c.fillRect(-W0 / 2, -33, W0, 33); txt(s.n, -W0 / 2 + 12, -10, 19, { w: 700, c: '#9fd0ff' }); txt(s.x, -W0 / 2 + 20 + a, -10, 19); c.restore(); y -= 37 * q; } }
    if (PL.wh && !m) { const N = cmdList(), H_ = 46 + N.length * 40, y = h - 104 - H_; c.fillStyle = 'rgba(20,13,8,.84)'; c.fillRect(L, y, 310, H_); txt('Trillerpfeife', L + 12, y + 28, 18, { w: 700 }); N.forEach((q, i) => { const Y = y + 40 + i * 40, on = i === PL.ws; c.fillStyle = on ? SAND : 'rgba(240,220,185,.08)'; c.fillRect(L + 12, Y, 286, 36); txt(String(i + 1), L + 30, Y + 24, 16, { a: 'center', w: 700, c: on ? '#17110c' : SAND, sh: on ? 0 : 1 }); txt(q.n, L + 50, Y + 24, 18, { w: 700, c: on ? '#17110c' : SAND, sh: on ? 0 : 1 }); }); }
    if (HUDV.use && !PL.tank) { c.fillStyle = 'rgba(20,13,8,.66)'; { c.font = `600 19px ${F}`; const uw = c.measureText('E  ' + HUDV.use).width + 28; c.fillRect(w / 2 - uw / 2, h * .64, uw, 40); } txt('E  ' + HUDV.use, w / 2, h * .64 + 27, 19, { a: 'center', w: 600 }); }
    if (RAD.open && !m) { const x = L, H_ = 46 + SUP.length * 54, y = h - 104 - H_; c.fillStyle = 'rgba(20,13,8,.84)'; c.fillRect(x, y, 340, H_); txt('Funk', x + 12, y + 28, 18, { w: 700 }); SUP.forEach((s, i) => { const q = y + 40 + i * 54, ok = !s.no() && eco.pts >= s.p; c.fillStyle = 'rgba(240,220,185,.08)'; c.fillRect(x + 12, q, 316, 50); txt(String(i + 1), x + 30, q + 31, 16, { a: 'center', w: 700 }); txt(s.n, x + 50, q + 21, 18, { w: 700, c: ok ? SAND : DIM }); txt(s.d, x + 50, q + 40, 15, { c: DIM }); txt(de(s.p), x + 318, q + 31, 17, { a: 'right', w: 700, c: ok ? '#ffb27a' : DIM }); }); }
    c.translate(w / 2, h / 2);
    if (PL.tank) { c.lineWidth = 2.5; c.strokeStyle = 'rgba(240,220,185,.25)'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.stroke(); c.strokeStyle = SAND; c.beginPath(); c.arc(0, 0, 22, -PI / 2, -PI / 2 + TAU * clamp(1 - TK.cd / 2.9)); c.stroke(); if (HUDV.gun) { c.strokeStyle = FIRE; c.lineWidth = 2; c.beginPath(); c.arc(HUDV.gun.x, HUDV.gun.y, 5, 0, TAU); c.stroke(); } }
    if (HUDV.op > .02) { c.globalAlpha = HUDV.op; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 2; const g = HUDV.g; c.fillRect(-1, -1, 2, 2); c.fillRect(-1, -g - 8.5, 2, 9); c.fillRect(-1, g - .5, 2, 9); c.fillRect(-g - 8.5, -1, 9, 2); c.fillRect(g - .5, -1, 9, 2); c.shadowBlur = 0; c.globalAlpha = 1; }
    { const q = $('mark').className; if (q) { const kl = q.includes('kill'), hd = q.includes('head'), l = kl ? 16 : 11, b = hd ? 4 : 2.5; c.fillStyle = kl ? FIRE : '#fff'; for (let i = 0; i < 4; i++) { c.save(); c.rotate(PI / 4 + i * PI / 2); c.fillRect(-b / 2, -14 - l / 2, b, l); c.restore(); } } }
    for (const e of $('arcs').children) { const f = (now - e._t) / 1300; c.globalAlpha = clamp(f < .35 ? .95 : .95 * (1 - (f - .35) / .65)); c.strokeStyle = FIRE; c.lineWidth = 7; const a = e._a + PL.yaw - PI / 2; c.beginPath(); c.arc(0, 0, 186, a - .36, a + .36); c.stroke(); } c.globalAlpha = 1;
    if (HUDV.nade) { const { x, y } = HUDV.nade; c.globalAlpha = .75 + .25 * Math.sin(now / 95); c.fillStyle = FIRE; c.fillRect(x - 44, y - 18, 88, 36); txt('Granate', x, y + 6, 17, { a: 'center', w: 700, c: '#1c0b03', sh: 0 }); c.globalAlpha = 1; }
    c.translate(-w / 2, -h / 2); if (HUDV.foe) { const { x, y, d } = HUDV.foe; c.fillStyle = FIRE; c.beginPath(); c.moveTo(x - 7, y - 12); c.lineTo(x + 7, y - 12); c.lineTo(x, y - 2); c.fill(); txt(d, x, y - 18, 16, { a: 'center', w: 700 }); }
    if ($('banner').className === 'on') { const y = h * .17, bs = Math.min(clamp(w * .05, 34, 64), (w > h ? h * .54 : w * .94) / Math.max(1, $('ban1').textContent.length) * 1.55), H_ = bs + 66, g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(20,13,8,0)'); g.addColorStop(.32, 'rgba(20,13,8,.62)'); g.addColorStop(.68, 'rgba(20,13,8,.62)'); g.addColorStop(1, 'rgba(20,13,8,0)'); c.fillStyle = g; c.fillRect(0, y, w, H_); txt($('ban1').textContent.toUpperCase(), w / 2, y + 14 + bs * .86, bs, { a: 'center', f: FS, w: 400 }); { const t2 = $('ban2').textContent; c.font = `500 21px ${F}`; const q = Math.min(1, (w > h ? h * .54 : w * .94) / c.measureText(t2).width); txt(t2, w / 2, y + H_ - 18, 21 * q, { a: 'center' }); } }
    c.restore();
  }
  function overlay(w, h) {
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(20,13,8,.86)'); g.addColorStop(.34, 'rgba(20,13,8,.6)'); g.addColorStop(.7, 'rgba(20,13,8,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const S0 = game.state, x = clamp(w * .045, 18, 64), big = clamp(w * .06, 38, 76), rows = S0 === 'end' ? [...$('stats').children].map(d => [d.children[0].textContent, d.children[1].textContent]) : [];
    let y = h / 2 - rows.length * 20 - 10; txt((S0 === 'end' ? $('endt').textContent : S0 === 'pause' ? 'Pause' : 'Staubfront').toUpperCase(), x, y, S0 === 'menu' ? big * 1.5 : big, { f: FS, w: 400 }); y += 34; if (S0 === 'end') txt($('ends').textContent, x, y, 19); y += 18; const cw = Math.min(440, w - 2 * x); for (const [a, b] of rows) { y += 38; txt(a, x, y, 19); txt(b, x + cw, y, 19, { a: 'right', w: 700 }); c.fillStyle = 'rgba(240,220,185,.28)'; c.fillRect(x, y + 11, cw, 1); }
  }
  function init() {
    ui(); $('rec').addEventListener('click', () => { $('rec').blur(); toggle(); }); $('recm').addEventListener('click', () => micPanel($('micp').hidden)); $('mica').addEventListener('click', allowMics); $('micc').addEventListener('click', () => { micPanel(false); $('recm').focus(); }); $('mics').addEventListener('change', pickMic); navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (!$('micp').hidden) fillMics().then(ok => ok && runTest()); }); $('clips').addEventListener('click', save); $('clipx').addEventListener('click', close);
    addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.target.closest?.('select') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && game.state !== 'load' && !clip) toggle(); });
  }
  const toggle = () => st === 'on' ? stop() : start();
  // Nach dem Erlauben hat sich die Seite neu geladen: sagen, dass es jetzt geht
  function ready() { live = true; ui(); const a = store.get('micAsk', 0); store.set('micAsk', 0); if (!can || !a || Date.now() - a > 90000 || !micOpen()) return; if (store.get('micWant') === 'liste') micPanel(true); else note('Mikrofon ist frei. Klick noch mal auf Aufnehmen.', [['Aufnehmen', () => start()]]); }
  return { init, ready, draw, hide() { note(); micPanel(false); }, mark, start, stop, get on() { return st === 'on'; }, get clip() { return clip; }, get lvl() { return lvl; } };
})();
