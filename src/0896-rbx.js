// ───────────────────────── 8i. Roblox-Raum: mit Leuten spielen, die Staubfront auf Roblox spielen ─────────────────────────
// Der Roblox-Server rechnet wie ein Gastgeber. Der Vermittler reicht 5-mal pro Sekunde ein Lagebild durch. Hier wird es
// in das Format vom normalen Koop übersetzt. Es gehen nur Spieldaten hin und her, keine Namen und kein Chat.
const RBX = {
  url: String(WEB?.relais || '').replace(/^http/, 'ws').replace(/\/+$/, ''), ws: null, ev: [], tm: null, sq: 0, fl: null,
  OK: new Set(['go', 'wv', 'wc', 'win', 'ov', 'sh', 'ps', 'die', 'km', 'kt', 'hurt', 'ex', 'bn', 'bx', 'bz', 'bd', 'rv', 'aw', 'ac', 'sf', 'pj', 'bs', 'cr', 'td', 'tw', 'tx']),
  async go() {
    NET.leave(); NET.say('Suche einen Roblox-Server'); const ws = new WebSocket(this.url + '/spiel');
    const id = await new Promise((r, j) => { const T = setTimeout(() => { ws.close(); j(new Error('zeit2')); }, 12000), x = f => a => { clearTimeout(T); f(a); }; ws.onmessage = m => { let d; try { d = JSON.parse(m.data); } catch { return; } if (d.t === 'da') x(r)(d.id); else if (d.t === 'leer') x(j)(new Error('leer')); }; ws.onerror = x(() => j(new Error('relais'))); ws.onclose = x(() => j(new Error('relais'))); });
    this.ws = ws; this.ev = []; Object.assign(NET, { on: true, cl: true, host: false, rb: true, iv: .22, id, name: 'Du', code: 'ROBLOX', last: -1, heard: performance.now(), q: [] }); NET.up = { e: { open: true, send: L => { this.ev.push(...L); } }, s: { open: true, send() { } } }; opt.diff = 1;
    ws.onmessage = m => { let d; try { d = JSON.parse(m.data); } catch { return; } if (d.t === 's' && d.s) this.lage(d.s); else if (d.t === 'weg') this.zu(String(d.g || '').slice(0, 80)); }; ws.onclose = () => this.zu('Die Verbindung zum Roblox-Server ist weg.'); ws.onerror = null;
    this.tm = setInterval(() => this.sende(), 100); NET.say(''); lobby();
  },
  zu(t) { if (this.ws && NET.rb) NET.lost(t || 'Die Verbindung zum Roblox-Server ist weg.'); },
  ab() { const w = this.ws; this.ws = null; clearInterval(this.tm); this.ev = []; NET.rb = false; NET.iv = .058; if (w) { w.onclose = w.onmessage = null; try { w.close(); } catch { } } },
  sende() {
    const w = this.ws; if (!w || w.readyState !== 1) return; const c = x => Math.round(x * 100), p = [c(PL.pos.x), c(PL.pos.y), c(PL.pos.z), c(PL.vel.x), c(PL.vel.z), Math.round(angTo(0, PL.yaw, 1) * 1000), Math.round(PL.pitch * 1000), (PL.crouch ? 1 : 0) | (PL.ads ? 2 : 0) | (PL.dead ? 4 : 0) | (PL.lie ? 8 : 0), PL.w | 0, Math.round(PL.hp)];
    if (PL.tank) { p[0] = c(TK.pos.x); p[1] = c(TK.pos.y); p[2] = c(TK.pos.z); this.ev.push(['tk', [p[0], p[2], Math.round(angTo(0, TK.h, 1) * 1000), Math.round(angTo(0, TK.ty, 1) * 1000), Math.round(TK.tp * 1000), c(TK.v), Math.round(TK.w * 1000)]]); } const d = {}; if (game.state === 'play') d.p = p; if (this.ev.length) d.e = this.ev.splice(0, 30).filter(x => ['hit', 'ps', 'nd', 'pj', 'kh', 'bh', 'bq', 'sk', 'ah', 'bt', 'ti', 'tk', 'th', 'cr'].includes(x[0])); if (d.p || d.e?.length) w.send(JSON.stringify(d));
  },
  lage(s) {
    const A = x => Array.isArray(x) ? x : [], P = A(s.p).filter(p => p[0] !== NET.id).slice(0, 30), U_ = A(s.u).slice(0, 60), da = new Set(P.map(p => p[0]));
    for (const p of P) if (!NET.mates.has(p[0])) { const m = new Mate(p[0], p[0] > 99 ? 'Web-Spieler ' + p[0] % 100 : 'Roblox-Spieler ' + p[0]); NET.mates.set(p[0], m); feed(m.name + ' ist dabei', 0, ''); lobby(); } for (const i of [...NET.mates.keys()]) if (!da.has(i)) { NET.mates.get(i).bye(); NET.mates.delete(i); lobby(); }
    for (const e of A(s.e)) if (Array.isArray(e) && (!e[0] || e[0] === NET.id) && this.OK.has(e[1])) { let a = e[2]; if (e[1] === 'go') { a = { ...a, tk: Array.isArray(a?.tk) ? a.tk : 0, info: [], digs: [], flat: A(a?.flat), bau: A(a?.bau), bar: A(a?.bar) }; } NET.got(e[1], a); }
    const T = Array.isArray(s.t) && s.t.length > 8 ? s.t.map(x => +x || 0) : null; if (T && !TK.on && game.state === 'play') tankPlace(T[0] / 100, T[1] / 100, T[2] / 1000); if (T && T[8] && !TK.dead) CLEV.td(); // Panzer vom Roblox-Server: Ort, Winkel, Tempo, Leben, Fahrer, kaputt
    // Lagebild im Format vom normalen Koop zusammensetzen
    const b = new Buf(4096), n = x => +x || 0, o = (x, y, z) => { const q = v3(n(x) / 100, n(y) / 100, n(z) / 100), g = groundY(q.x, q.z); if (Math.abs(q.y - g) < .55) q.y = g; return q; };
    b.u8(2); b.u16(this.sq = this.sq + 1 & 65535); b.u8(n(s.w)); b.u8(n(s.z)); b.u8(n(s.g) * 8); b.u8(P.length); for (const p of P) { b.u8(p[0]); b.p(o(p[1], p[2], p[3])); b.f(400, n(p[4]) / 100); b.f(400, n(p[5]) / 100); b.a(n(p[6]) / 1000); b.a(n(p[7]) / 1000); b.u8(n(p[8])); b.u8(n(p[9])); b.u8(n(p[10])); }
    if (T) { b.u8(1 | (T[8] ? 2 : 0)); b.u8(T[7] || 255); b.u16(Math.max(0, T[6])); b.p(v3(T[0] / 100, groundY(T[0] / 100, T[1] / 100), T[1] / 100)); b.a(T[2] / 1000); b.a(T[3] / 1000); b.a(T[4] / 1000); b.f(400, T[5] / 100); b.f(4000, 0); } else { b.u8(0); b.u8(255); b.u16(0); b.p(v3()); b.a(0); b.a(0); b.a(0); b.f(400, 0); b.f(4000, 0); }
    b.u8(U_.length); for (const u of U_) { const y = n(u[6]) / 1000 + PI; b.u16(n(u[0])); b.u8((u[1] ? 1 : 0) | clamp(n(u[2]), 0, KINDS.length - 1) << 1); b.p(o(u[3], u[4], u[5])); b.a(y); b.a(y); b.u8((clamp(n(u[7]) / 1000, -1.5, 1.5) + 1.6) * 79); b.u8(0); b.u8(u[8] ? 255 : 40); b.u8(u[8] ? 2 : 0); b.u8(n(u[9])); b.u8(0); } const J = A(s.j).slice(0, 6); b.u8(J.length); for (const j of J) { b.u16(n(j[0])); b.u8(n(j[1])); b.p(v3(n(j[2]) / 100, n(j[3]) / 100, n(j[4]) / 100), 50); for (const k of [5, 6, 7]) b.a(n(j[k]) / 1000); b.u8(n(j[8])); b.u8(n(j[9])); } NET.read(b.out);
  },
};
function rbxInit() { $('rbxj').hidden = !RBX.url; $('rbxgo').addEventListener('click', async () => { const k = $('rbxgo'); k.disabled = true; try { await RBX.go(); } catch (e) { NET.leave(); NET.say({ leer: 'Gerade spielt niemand auf Roblox. Versuch es später noch mal.', zeit2: 'Keine Antwort vom Vermittler. Versuch es gleich noch mal.' }[e.message] || 'Der Vermittler ist gerade nicht erreichbar.'); lobby(); } k.disabled = false; }); }
