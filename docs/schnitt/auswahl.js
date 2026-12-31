// Entscheidet, was ins Video kommt: Kills aus dem Spiel, Sprüche aus der Stimme.
// Alle Zeiten sind Sekunden in der Aufnahme.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Sprechstellen finden: Lautstärke in 20-ms-Schritten, Schwelle richtet sich nach dem Grundrauschen
export function sprechstellen(pcm, sr = 16000) {
  const h = sr / 50, n = Math.floor(pcm.length / h), db = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = i * h, e = k + h; k < e; k++) s += pcm[k] * pcm[k]; db[i] = 10 * Math.log10(s / h + 1e-10); }
  const q = Float32Array.from(db).sort(), p = x => q[Math.min(n - 1, Math.floor(n * x))] ?? -90, leise = Math.max(p(.15), -75), laut = p(.97);
  const an = Math.max(leise + Math.max(9, (laut - leise) * .38), -55), aus = an - 5, R = [];
  let a = -1; for (let i = 0; i <= n; i++) { const v = i < n ? db[i] : -99; if (a < 0 && v > an) a = i; else if (a >= 0 && v < aus) { R.push({ a: a / 50, b: i / 50 }); a = -1; } }
  const M = []; for (const r of R) { const l = M.at(-1); if (l && r.a - l.b < .32) l.b = r.b; else if (r.b - r.a >= .06) M.push(r); }
  const out = M.filter(r => r.b - r.a > .16).map(r => ({ a: Math.max(0, r.a - .1), b: Math.min(n / 50, r.b + .16) }));
  for (const r of out) { let s = 0, c = 0; for (let i = Math.floor(r.a * 50); i < r.b * 50 && i < n; i++) if (db[i] > an) { s += db[i]; c++; } r.db = c ? s / c : an; }
  const m = out.reduce((s, r) => s + r.db, 0) / (out.length || 1); for (const r of out) r.laut = clamp((r.db - m) / 5, -1.5, 2.5);
  return { stellen: out, db, schwelle: an };
}

// Sprechstellen ohne die Pausen dazwischen hintereinanderpacken, höchstens 27 Sekunden je Paket. So muss die Erkennung selten ran.
const LUECKE = .4;
export function pakete(stellen) {
  const T = stellen.flatMap(r => { const L = []; for (let a = r.a; a < r.b; a += 24) L.push({ a, b: Math.min(r.b, a + 24) }); return L; }), B = [];
  for (const r of T) { let l = B.at(-1); if (!l || l.len + LUECKE + r.b - r.a > 27) B.push(l = { teile: [], len: 0 }); const o = l.len ? l.len + LUECKE : 0; l.teile.push({ a: r.a, b: r.b, o }); l.len = o + r.b - r.a; } return B;
}
export function packen(p, pcm, sr = 16000) { const out = new Float32Array(Math.ceil(p.len * sr)); for (const t of p.teile) { const q = pcm.subarray(Math.floor(t.a * sr), Math.floor(t.b * sr)); out.set(q.subarray(0, Math.max(0, out.length - Math.floor(t.o * sr))), Math.floor(t.o * sr)); } return out; }
// Zeiten im Paket zurück in Zeiten der Aufnahme
export function auspacken(p, worte) { let l = -1; return worte.map(w => { const m = (w.a + w.b) / 2; let t = p.teile[0]; for (const x of p.teile) if (m >= x.o - LUECKE / 2) t = x; const a = clamp(t.a + w.a - t.o, Math.max(l, t.a), t.b), b = clamp(t.a + w.b - t.o, a + .05, t.b + .1); l = a; return { t: w.t, a, b }; }); }

const QUATSCH = /untertitel(ung)?( der| von| im auftrag|:)|amara\.org|copyright|zdf|swr \d|vielen dank fürs zuschauen/i;
const NAMEN = [[/\bstaub[\s-]?fronts?\b/gi, 'Staubfront'], [/\bdigger\b/gi, 'Digga'], [/\bko-?op\b/gi, 'Koop'], [/^Brand(?=[,!.]?$)/, 'Brandt'], [/^Ok\b/, 'Okay']];
export function putzen(worte) { const t = worte.map(w => w.t).join(' '); if (QUATSCH.test(t)) return []; const L = []; for (const w of worte) { const a = L.slice(-3).map(x => x.t.toLowerCase()); if (a.length === 3 && a.every(x => x === w.t.toLowerCase())) continue; let s = w.t; for (const [r, e] of NAMEN) s = s.replace(r, e); if (/^(Du|Dir|Dich|Dein\w*)\b/.test(s) && L.length && !/[.!?…]$/.test(L.at(-1).t)) s = s[0].toLowerCase() + s.slice(1); L.push({ ...w, t: s }); } return L; }

// Worte zu Sätzen: neue Zeile bei Pause oder Satzzeichen
export function saetze(worte, stellen) {
  const S = []; let c = null;
  for (const w of worte) { const p = c?.worte.at(-1); if (!c || w.a - p.b > .55 || /[.!?…]$/.test(p.t) && (w.a - p.b > .12 || c.worte.length > 3) || w.b - c.a > 11) S.push(c = { a: w.a, b: w.b, worte: [] }); c.worte.push(w); c.b = Math.max(c.b, w.b); }
  for (const s of S) { const i = worte.indexOf(s.worte[0]); if (!i || /[.!?…]$/.test(worte[i - 1].t)) s.worte[0].t = s.worte[0].t.replace(/^./, x => x.toUpperCase()); s.text = s.worte.map(w => w.t).join(' '); const r = stellen.filter(r => r.b > s.a && r.a < s.b); if (r.length) { if (s.a - r[0].a < .5) s.a = Math.min(s.a, r[0].a + .06); if (r.at(-1).b - s.b < .5) s.b = Math.max(s.b, r.at(-1).b - .1); } // Keine Silbe abschneiden
    s.laut = r.length ? Math.max(...r.map(r => r.laut)) : 0; s.wert = wert(s.text, s.laut); }
  return S;
}
const ZAHL = '(\\d+|null|eins|ein|eine|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|hundert)';
const NOTE = new RegExp(`${ZAHL}\\s*(von|/)\\s*${ZAHL}|\\bpunkten?\\b|bewert|\\bnote\\b|\\bfazit\\b|finde ich|ich finde|fand ich|gefällt|mag ich|ich mag|richtig (gut|krass|geil|schlecht|cool)|\\b(das|dem|mein\\w*( eigenes)?) (spiel|game)\\b|\\bbeste[srn]?\\b|schlechteste`, 'i');
const FREUDE = /\b(alter|digga|diggah|bruder|bro|boah|krass\w*|heftig\w*|geil\w*|wow|junge|oh mein gott|nein nein|was zum|hast du (das|den|die)|let'?s go|oha|omg|scheiße|holy|haha\w*|easy|bam|boom|tot|kopf|headshot|voll in)\b/gi;
export const istNote = t => NOTE.test(t), istAufruf = t => /kommentar|abonnier|\bfolg(t|en)?\b|\blikes?\b|schreibt/i.test(t);
export function wert(t, laut = 0) { const n = t.split(/\s+/).length; let s = .35 + Math.min(n, 9) * .07 + clamp(laut, -.5, 2.5) * .55; s += Math.min(2, (t.match(FREUDE) || []).length) * 1.1; if (NOTE.test(t)) s += 2.4; if (istAufruf(t)) s += 1.6; if (/^(äh+m?|hm+|ja|so|okay)\b/i.test(t) && n < 12) s -= .5; if (n < 3) s -= .5; if (/nichts? (so viel )?los|langweilig|warte(t)? mal|moment/i.test(t)) s -= .8; return Math.max(.05, s); }

const ART = { kopf: 'Kopfschuss', flugzeug: 'Jet abgeschossen', explosion: 'Weggesprengt', ueberrollt: 'Überrollt', schuss: 'Abschuss' };
export const killWert = k => ({ kopf: 2, flugzeug: 5, explosion: 2.2, ueberrollt: 2.6, schuss: 1 }[k.art] || 1) + (k.meter > 45 ? 1.2 : k.meter > 30 ? .5 : 0) + (k.leben < 30 ? 1.2 : 0) + (k.waffe === 'pi' ? .5 : 0);
export function killText(K) { const n = K.length; if (n > 1) return `${n} auf einmal`; const k = K[0]; return ART[k.art] + (k.meter >= 20 && k.art !== 'ueberrollt' ? `, ${Math.round(k.meter)} m` : ''); }

// Zeiten, in denen Menü, Pause oder Shop offen waren
export function menues(momente, dauer) { const M = []; for (const m of momente) { if (m.typ === 'menue') M.push({ a: m.t, b: dauer }); else if (m.typ === 'weiter' && M.length) M.at(-1).b = m.t; } return M; }

// Aus Momenten und Sätzen werden zusammenhängende Stellen
export function kandidaten(momente, S, dauer) {
  const A = [], K = momente.filter(m => m.typ === 'abschuss'); let g = [];
  const zu = () => { if (g.length) A.push({ a: g[0].t - 1.5, b: g.at(-1).t + .95, score: g.reduce((s, k) => s + killWert(k), 0) * (1 + .3 * (g.length - 1)), kills: g, saetze: [], titel: '' }); g = []; };
  for (const k of K) { if (g.length && k.t - g.at(-1).t > 2.4) zu(); g.push(k); } zu();
  const E = { tot: [1.6, 1.6, 2.4, 'Du gehst zu Boden'], welle_geschafft: [1.4, 1.6, 1.8, 'Welle geschafft'] };
  for (const m of momente) if (E[m.typ]) { const [v, n, s, t] = E[m.typ]; A.push({ a: m.t - v, b: m.t + n, score: s, kills: [], saetze: [], titel: m.typ === 'welle_geschafft' ? `Welle ${m.nr} geschafft` : t }); }
  const M = menues(momente, dauer), imMenue = (a, b) => M.some(m => a < m.b && b > m.a);
  S.forEach((s, i) => A.push({ a: s.a - .12, b: s.b + .22, score: s.wert * (imMenue(s.a, s.b) ? .6 : 1), kills: [], saetze: [i], titel: '' }));
  A.sort((x, y) => x.a - y.a); const C = [];
  for (const x of A) { const l = C.at(-1); if (l && x.a < l.b) { const ueber = l.b - x.a, sx = x.saetze.length, sl = l.saetze.length;
      if (ueber < .7 && !!sx !== !!sl) { if (sx) l.b = Math.max(l.a + .8, x.a); else x.a = Math.min(x.b - .8, l.b); C.push(x); continue; } // Streift nur: Satz bleibt ganz, das andere wird gekürzt
      if (Math.max(l.b, x.b) - l.a < 15) { l.b = Math.max(l.b, x.b); l.score += x.score; l.kills.push(...x.kills); l.saetze.push(...x.saetze); l.titel ||= x.titel; continue; } x.a = l.b; if (x.b - x.a < .8) continue; } C.push(x); }
  C.forEach((c, i) => { c.id = i; c.a = Math.max(0, c.a); c.b = Math.min(dauer, c.b); c.kills.sort((x, y) => x.t - y.t); c.name = c.kills.length ? killText(c.kills) : c.titel || 'Spruch'; c.note = c.saetze.some(i => istNote(S[i].text)); c.ende = c.saetze.some(i => istAufruf(S[i].text)); c.kw = c.kills.reduce((s, k) => s + killWert(k), 0) * (1 + .3 * Math.max(0, c.kills.length - 1)); });
  return C.filter(c => c.b - c.a > .5);
}

// Die besten Stellen nehmen, bis das Video voll ist
export function auswahl(C, ziel) {
  const len = c => c.b - c.a, wahl = new Set(); let t = 0; const nimm = c => { if (c && !wahl.has(c.id) && t + len(c) <= ziel * 1.12) { wahl.add(c.id); t += len(c); } }, nach = f => [...C].sort((x, y) => f(y) - f(x)), bis = (f) => nach(f)[0];
  const k = bis(c => c.kw); if (k?.kw) nimm(k); const n = nach(c => c.score).find(c => c.note); nimm(n);
  for (const c of nach(c => c.score / Math.pow(len(c) + .8, .62))) if (c.score >= 1.05 && t < ziel * .95) nimm(c);
  if (!wahl.size) nimm(bis(c => c.score));
  return wahl;
}
// Der krasseste Kill kommt nach vorn, danach geht es der Reihe nach
export function reihenfolge(C, wahl) { const L = C.filter(c => wahl.has(c.id)).sort((x, y) => x.a - y.a); if (L.length < 3) return L; const b = [...L].sort((x, y) => y.kw - x.kw)[0]; return b.kw >= 2 ? [b, ...L.filter(c => c !== b)] : L; }

// Stücke mit Tempo: Der beste Kill läuft kurz in Zeitlupe, wenn du dabei nichts sagst
export function stuecke(L, S, zeitlupe = true) {
  const spricht = (a, b) => S.some(s => s.worte.some(w => w.b > a && w.a < b)), top = zeitlupe ? L.flatMap(c => c.kills.map(k => ({ c, k, w: killWert(k) + (k === c.kills.at(-1) ? c.kills.length : 0) }))).filter(x => x.w >= 3 && !spricht(x.k.t - .1, x.k.t + .5) && x.k.t + .4 < x.c.b).sort((x, y) => y.w - x.w).slice(0, 2) : [];
  const P = []; let t = 0; const add = (c, a, b, v) => { if (b - a > .01) { P.push({ c, a, b, v, t, d: (b - a) / v }); t += (b - a) / v; } };
  for (const c of L) { let a = c === L[0] && c.kills.length && !c.saetze.length ? Math.max(c.a, c.kills[0].t - .8) : c.a; // Aufhänger ohne Anlauf
     for (const x of top.filter(x => x.c === c).sort((x, y) => x.k.t - y.k.t)) { const s = Math.max(a, x.k.t - .08); add(c, a, s, 1); add(c, s, s + .42, .42); a = s + .42; } add(c, a, c.b, 1); }
  return { P, dauer: t };
}
export const ziel = (P, s, c) => { const p = P.find(p => (!c || p.c === c) && s >= p.a - 1e-6 && s < p.b + 1e-6); return p ? p.t + (s - p.a) / p.v : null; };

// Untertitel in kleine Häppchen, höchstens drei Worte
export function happen(L, S, P) {
  const H = []; for (const c of L) for (const i of c.saetze) { let h = null; for (const w of S[i].worte) { const a = ziel(P, Math.max(w.a, c.a), c), b = ziel(P, Math.min(w.b, c.b), c); if (a === null || b === null) continue; const p = h?.worte.at(-1), n = h ? h.worte.reduce((s, w) => s + w.t.length + 1, 0) + w.t.length : 0; if (!h || h.worte.length >= (n <= 20 && /[.!?…,]$/.test(w.t) ? 4 : 3) || n > (h.worte.length === 3 ? 20 : 17) || a - p.b > .45 || /[.!?…,]$/.test(p.t)) H.push(h = { a, b, worte: [] }); h.worte.push({ t: w.t, a, b }); h.b = b; } }
  H.sort((x, y) => x.a - y.a); H.forEach((h, i) => { const n = H[i + 1]; h.b = Math.min(h.b + .3, n ? n.a : 1e9); if (n && n.a - h.b < .25) h.b = n.a; }); return H;
}
// Geänderter Text: Zeiten der Worte behalten oder neu verteilen
export function umtexten(s, text) { const T = text.trim().split(/\s+/).filter(Boolean); if (!T.length) { s.worte = []; s.text = ''; return; } if (T.length === s.worte.length) s.worte.forEach((w, i) => { w.t = T[i]; }); else { const n = T.reduce((a, t) => a + t.length + 1, 0); let p = 0; s.worte = T.map(t => { const a = s.a + (s.b - s.a) * p / n; p += t.length + 1; return { t, a, b: s.a + (s.b - s.a) * p / n }; }); } s.text = T.join(' '); }
