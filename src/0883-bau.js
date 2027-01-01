
// ───────────────────────── 8d3. Stellungen: Stacheldraht, Sandsäcke, Minen, Fässer, Geschütz ─────────────────────────
// Kaufen im Shop oder direkt beim Aufstellen. Im Koop rechnet der Gastgeber, alle anderen sehen dasselbe.
const BAUT = [
  { k: 'draht', n: 'Stacheldraht', d: 'Bremst Gegner und verletzt sie', p: 250, hp: 260, r: 1.6 },
  { k: 'sack', n: 'Sandsäcke', d: 'Deckung für dich und deinen Trupp', p: 300, hp: 640, r: 1.25 },
  { k: 'mine', n: 'Mine', d: 'Geht hoch, wenn ein Gegner drauftritt', p: 350, hp: 20, r: .35 },
  { k: 'fass', n: 'Sprengfass', d: 'Schieß drauf, wenn Gegner daneben stehen', p: 200, hp: 45, r: .4 },
  { k: 'mg', n: 'Geschütz', d: 'Feuert von allein, 250 Schuss pro Welle', p: 2500, hp: 340, r: .6 },
], BAUMAX = 40;
const BAU = { on: false, i: 0, rot: 0, L: [], id: 1, gh: {}, ok: false, why: '', x: 0, z: 0, yaw: 0, IM: {}, nah: null, msg: 0 };
const bauN = k => eco.bau?.[k] | 0;

// ── Modelle
function makeBau() {
  const G = {}; let g = new Geo(); g.col(0x9a958a); { const p = [], n = 13 * 12; for (let i = 0; i <= n; i++) { const a = i / 12 * TAU; p.push(v3(-1.6 + 3.2 * i / n, .42 + Math.sin(a) * .40, Math.cos(a) * .40)); } tube(g, p, .013, 4, 0); g.col(0xb0aa9c); for (let i = 3; i < n; i += 4) { const q = p[i]; for (const r of [.7, 2.2]) { g.at(q.x, q.y, q.z, r + i, i * 1.7, r); box(g, .075, .008, .008, 0, 0); } } }
  g.col(0x5a4630, .06); for (const x of [-1.45, 0, 1.45]) { g.at(x, .44, 0, 0, x * 3, x * .05); box(g, .055, 1.02, .055, .006, .1); } g.col(0x9a958a); for (const y of [.30, .62, .90]) wire(g.at(), v3(-1.45, y, 0), v3(1.45, y - .03, 0), .05, .0075, 8); G.draht = g.build();
  g = new Geo(); g.col(0x57553a); lathe(g, [[.15, 0], [.17, .02], [.165, .055], [.12, .07], [.06, .072], [.055, .092], [0, .092]], 22, .01); g.col(0x8a2f1c); g.at(0, .09, 0); lathe(g, [[.03, 0], [.03, .012], [0, .014]], 10, .002); G.mine = g.build();
  g = new Geo(); g.col(0x3d382f); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .52; tube(g.at(), [v3(0, .74, 0), v3(Math.cos(a) * .28, .40, Math.sin(a) * .28), v3(Math.cos(a) * .56, .02, Math.sin(a) * .56)], .024, 8, 3); g.at(Math.cos(a) * .57, .015, Math.sin(a) * .57); lathe(g, [[.05, 0], [.05, .02], [0, .03]], 10); } g.at(0, .66, 0); lathe(g, [[.05, 0], [.07, .02], [.07, .1], [.05, .13], [0, .13]], 14); g.col(0x5c5a3c); g.at(.30, .17, .1, 0, .3); box(g, .32, .24, .18, .012, .06); g.col(0x3d382f); g.at(.30, .30, .1, 0, .3); box(g, .12, .02, .05, .004); G.mgb = g.build();
  g = new Geo(); g.col(0x35322b); g.at(0, .05, -.05); box(g, .13, .17, .66, .014, .05); g.col(0x2a2824); tube(g.at(), [v3(0, .07, .26), v3(0, .07, .98)], .019, 10, 3); g.at(0, .07, .94, PI / 2); lathe(g, [[.028, 0], [.032, .01], [.032, .09], [.024, .1], [0, .1]], 12); g.at(0, .07, .30, PI / 2); lathe(g, [[.04, 0], [.042, .01], [.042, .34], [.03, .36], [0, .36]], 14); g.col(0x5c5a3c, .04); for (const s of [-1, 1]) { g.at(s * .23, .10, .16, 0, s * .18); box(g, .27, .44, .016, .004, .08); } g.at(0, .30, .17); box(g, .20, .06, .016, .004, .08); g.col(0x57553a); g.at(-.15, -.02, -.05); box(g, .13, .16, .24, .01, .05); g.col(0x2a2824); g.at(0, .20, -.05); box(g, .09, .10, .14, .01, .05); g.col(0xb02a14); g.at(0, .20, .03, PI / 2); lathe(g, [[.03, 0], [.03, .01], [0, .016]], 12); G.mgh = g.build();
  const metal = worldMat('metal'), bk = Object.keys(IM).find(k => k.startsWith('bag')), sack = IM[bk], im = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  BAU.G = G; BAU.metal = metal; BAU.IM.draht = im(G.draht, metal, BAUMAX); BAU.IM.mine = im(G.mine, metal, BAUMAX); BAU.IM.sack = im(sack.geometry, sack.material, BAUMAX * 26); BAU.IM.sack.setColorAt(0, _c.setHex(0xffffff)); BAU.IM.draht.setColorAt(0, _c.setHex(0xffffff)); BAU.IM.mine.setColorAt(0, _c.setHex(0xffffff));
  // Vorschau beim Aufstellen
  const mat = BAU.gm = new THREE.MeshBasicMaterial({ color: 0x9fe07a, transparent: true, opacity: .5, depthWrite: false, depthTest: false }), S1 = new THREE.Group(), gm = geo => new THREE.Mesh(geo, mat); for (const m of bauSacks(0, 0, 0, 0, 1)) { const q = gm(sack.geometry); q.applyMatrix4(m); S1.add(q); }
  const mg = new THREE.Group(), h = gm(G.mgh); h.position.y = .8; h.rotation.y = PI; mg.add(gm(G.mgb), h); BAU.gh = { draht: gm(G.draht), sack: S1, mine: gm(G.mine), fass: gm(BARRELS[0].m.geometry), mg }; for (const k in BAU.gh) { BAU.gh[k].visible = false; BAU.gh[k].traverse(o => { o.renderOrder = 9; o.frustumCulled = false; }); fxScene.add(BAU.gh[k]); }
}
// Lage der einzelnen Säcke einer Mauer
function bauSacks(x, y, z, yaw, flat) { const L = []; let q = 7; const r = () => { q = q * 16807 % 2147483647; return q / 2147483647 - .5; }; for (let k = 0; k < 5; k++) { const n = k % 2 ? 3 : 4; for (let i = 0; i < n; i++) for (let d = 0; d < (k < 2 ? 2 : 1); d++) { const u = (i - (n - 1) / 2) * .585, w = k < 2 ? d ? -.15 : .15 : 0, X = x + Math.cos(yaw) * u + Math.sin(yaw) * w, Z = z - Math.sin(yaw) * u + Math.cos(yaw) * w; L.push(new M4().compose(v3(X, (flat ? 0 : (groundY(X, Z) + y) / 2) + .1 + k * .185, Z), new Q4().setFromEuler(new THREE.Euler(r() * .1, yaw + r() * .2, r() * .1, 'YXZ')), v3(1 + r() * .1, 1 + r() * .1, 1))); } } return L; }
function bauDraw() {
  const n = { draht: 0, sack: 0, mine: 0 }, I = BAU.IM; NAVW.fill(0); for (const b of BAU.L) {
    if (b.k === 'draht') { I.draht.setMatrixAt(n.draht++, _m1.compose(_p.set(b.x, b.y, b.z), _q.setFromEuler(_e.set(b.tz, b.yaw, b.tx, 'YXZ')), _s.setScalar(1))); for (let u = -1.5; u <= 1.5; u += .5) for (const w of [-.35, .35]) NAVW[nidx(b.x + Math.cos(b.yaw) * u + Math.sin(b.yaw) * w, b.z - Math.sin(b.yaw) * u + Math.cos(b.yaw) * w)] = 1; }
    else if (b.k === 'mine') I.mine.setMatrixAt(n.mine++, _m1.compose(_p.set(b.x, b.y - .02, b.z), _q.setFromEuler(_e.set(0, b.yaw, 0)), _s.setScalar(1)));
    else if (b.k === 'sack') b.sm.forEach((m, i) => { I.sack.setMatrixAt(n.sack, m); I.sack.setColorAt(n.sack++, _c.setHex([0xffffff, 0xe8dccb, 0xd8ccb8][(i * 7 + b.id) % 3])); });
  }
  for (const k in n) { I[k].count = n[k]; I[k].instanceMatrix.needsUpdate = true; if (I[k].instanceColor) { if (k !== 'sack') for (let i = 0; i < n[k]; i++) I[k].setColorAt(i, _c.setHex(0xffffff)); I[k].instanceColor.needsUpdate = true; } }
}

// ── In die Welt stellen und wieder wegnehmen. Läuft auf jedem Rechner gleich.
function delCol(c) { const i = COL.indexOf(c); if (i >= 0) COL.splice(i, 1); for (const a of CG.values()) { const j = a.indexOf(c); if (j >= 0) a.splice(j, 1); } }
function bauAdd(id, k, x, z, yaw, by) {
  const T = BAUT.find(t => t.k === k); if (!T) return null; const y = groundY(x, z), b = { id, k, T, x, y, z, yaw, by, pos: v3(x, y, z), hp: T.hp, t: 0, cols: [] }; BAU.id = Math.max(BAU.id, id + 1); const c = Math.cos(yaw), s = Math.sin(yaw);
  if (k === 'draht') { b.tx = Math.atan2(groundY(x + c * 1.4, z - s * 1.4) - groundY(x - c * 1.4, z + s * 1.4), 2.8); b.tz = 0; }
  if (k === 'sack') { b.sm = bauSacks(x, y, z, yaw); b.cols.push(addCol(x, y + .44, z, 2.4, .98, .5, yaw, 'sand')); }
  if (k === 'mg') { b.cols.push(addCol(x, y + .48, z, .5, .98, .5, yaw, 'metal')); const o = new THREE.Group(), h = new THREE.Mesh(BAU.G.mgh, BAU.metal), f = new THREE.Mesh(BAU.G.mgb, BAU.metal); for (const m of [h, f]) m.castShadow = m.receiveShadow = true; h.position.y = .8; h.rotation.order = 'YXZ'; o.add(f, h); o.position.set(x, y, z); f.rotation.y = yaw; scene.add(o); b.o = o; b.h = h; b.am = 250; b.hy = yaw + PI; b.hp_ = 0; h.rotation.y = b.hy; }
  if (k === 'fass') { const m = new THREE.Mesh(BARRELS[0].m.geometry, BARRELS[0].m.material); m.position.set(x, y - .02, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; scene.add(m); const q = { m, x, y: y - .02, z, hp: 45, bau: b, by, col: addCol(x, y + .43, z, .5, .9, .5, 0, 'metal') }; q.col.barrel = q; BARRELS.push(q); b.bar = q; }
  for (const q of b.cols) q.bau = b; BAU.L.push(b); bauDraw(); if (k === 'sack' || k === 'mg' || k === 'fass') navDirty = Math.max(navDirty, .05); snd.play(k === 'draht' || k === 'mg' ? 'magin' : 'cloth', { p: b.pos, g: .9 }); for (let i = 0; i < 6 * Q.part; i++) part(0, v3(x + rnr(-.6, .6), y + .1, z + rnr(-.6, .6)), v3(rnr(-.6, .6), .5, rnr(-.6, .6)), 1.4, .1, .6, PDUST, .35, { dr: 3 }); return b;
}
function bauWeg(b, how, net) { // how 1: zerstört
  const i = BAU.L.indexOf(b); if (i < 0) return; BAU.L.splice(i, 1); for (const c of b.cols) delCol(c); if (b.o) scene.remove(b.o); if (b.bar) { b.bar.m.visible = false; b.bar.hp = 0; b.bar.col.y = -50; b.bar.weg = 1; } bauDraw(); if (b.cols.length || b.bar) navDirty = Math.max(navDirty, .05);
  if (how) { if (b.k !== 'mine') { snd.crush(b.pos); for (let i = 0; i < 16 * Q.part; i++) part(0, v3(b.x + rnr(-1, 1), b.y + rnr(.1, .8), b.z + rnr(-1, 1)), v3(rnr(-2, 2), rnr(.5, 2.4), rnr(-2, 2)), rnr(1, 2.4), .2, rnr(.6, 1.4), b.k === 'sack' ? PDUST : PCONC, .6, { dr: 2.6 }); } if (b.by === PL && b.k !== 'mine' && b.k !== 'fass') feed(b.T.n + ' zerstört', 0, ''); }
  if (NET.host && !net) NET.ev('bx', [b.id, how ? 1 : 0]);
}
function bauReset() { for (const b of BAU.L.slice()) { for (const c of b.cols) delCol(c); if (b.o) scene.remove(b.o); } BAU.L.length = 0; for (let i = BARRELS.length - 1; i >= 0; i--) if (BARRELS[i].bau) { scene.remove(BARRELS[i].m); delCol(BARRELS[i].col); BARRELS.splice(i, 1); } BAU.id = 1; bauDraw(); navDirty = .05; bauUI(false); }
function bauHurt(b, d) { if (NET.cl || b.hp <= 0) return; b.hp -= d; if (b.hp <= 0) bauWeg(b, 1); }
function bauBlast(p, r, o) { for (const b of BAU.L.slice()) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (b.k === 'fass' || d > r * 1.05 || Math.abs(p.y - b.y) > 2.6) continue; const k = (1 - d / (r * 1.25)) * (o.foe ? 1 : .55); if (b.k === 'mine') { if (d < r * .6) b.zu = .12 + rnd() * .15; } else bauHurt(b, { draht: 300, sack: 330, mg: 230 }[b.k] * k); } }
// Nach einer Explosion ist der Boden tiefer: alles sackt mit
function bauBoden(p, r) { let n = 0; for (const b of BAU.L) if (Math.hypot(b.x - p.x, b.z - p.z) < r + 2) { const y = groundY(b.x, b.z), d = y - b.y; b.y = b.pos.y = y; for (const c of b.cols) c.y += d; if (b.k === 'sack') b.sm = bauSacks(b.x, y, b.z, b.yaw); if (b.o) b.o.position.y = y; if (b.bar && b.bar.hp > 0) { b.bar.y += d; b.bar.m.position.y += d; b.bar.col.y += d; } n = 1; } if (n) bauDraw(); }
// Steht hier jemand im Draht?
function drahtAt(x, z) { for (const b of BAU.L) if (b.k === 'draht') { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz < 3.4) { const c = Math.cos(b.yaw), s = Math.sin(b.yaw); if (Math.abs(dx * c - dz * s) < 1.65 && Math.abs(dx * s + dz * c) < .5) return b; } } return null; }
// Ein Gegner hängt im Draht: langsam, blutet, der Draht nutzt sich ab
function drahtBiss(u, b, dt) { if ((u.bt = (u.bt || 0) - dt) > 0) return; u.bt = .42; u.stuck = 0; u.lp.copy(u.b.pos); const p = v3(u.b.pos.x, u.b.pos.y + .5, u.b.pos.z), d = rdir(v3(0, .1, 0), 1).normalize(); bleed(p, d, false); u.b.wound(p, .07); if (u.b.pos.distanceTo(camera.position) < 26) snd.play('cloth', { p: u.b.pos, g: .6 }); if (NET.host) NET.ev('bl', [u.id, r3(d.x), r3(d.y), r3(d.z), r2(p.x), r2(p.y), r2(p.z), 0]); u.hurt(14, 'limb', d, p, { bau: 'draht', own: b.by, pos: b.pos }); bauHurt(b, 7); }

// ── Minen und Geschütz. Rechnet nur der Gastgeber.
function bauTick(dt) {
  if (TK.on && Math.abs(TK.v) > .6 && (!NET.on || TK.drv === PL || NET.host && !TK.drv)) for (const b of BAU.L.slice()) if ((b.k === 'draht' || b.k === 'mine') && Math.hypot(b.x - TK.pos.x, b.z - TK.pos.z) < 2.3) bauRoll(b);
  for (const b of BAU.L) if (b.k === 'mg') { b.lt = (b.lt || 0) - dt; if (b.lt < 0) { b.lt = 1.1; if (b.am > 0) part(3, v3(b.x, b.y + 1.0, b.z), v3(), .09, .05, .06, [4, .3, .1], 1, { fi: .001 }); } b.h.position.z = damp(b.h.position.z, 0, 14, dt); }
  if (NET.cl) return;
  for (const b of BAU.L.slice()) { b.t += dt;
    if (b.k === 'mine') { if (b.zu > 0 && (b.zu -= dt) <= 0 || b.t > 1 && EN.some(e => !e.b.dead && e.st !== 'window' && Math.abs(e.b.pos.x - b.x) < .7 && Math.abs(e.b.pos.z - b.z) < .7 && Math.abs(e.b.pos.y - b.y) < 1)) { bauWeg(b, 0); explode(v3(b.x, b.y + .2, b.z), 4.8, { by: b.by === PL ? undefined : b.by, mine: 1 }); } }
    else if (b.k === 'mg') mgTick(b, dt); }
}
const mgO = b => v3(b.x, b.y + .87, b.z);
function mgTick(b, dt) {
  const o = mgO(b); if ((b.st = (b.st || 0) - dt) < 0) { b.st = .22; let best = null, bd = 38; for (const e of EN) { if (e.b.dead) continue; const d = e.b.pos.distanceTo(b.pos) * (e === b.tg ? .7 : 1); if (d < bd && clear(o, e.b.J.W)) { bd = d; best = e; } } b.tg = best; if (best) best.spT = Math.max(best.spT, .5); }
  const e = b.tg; if (!e || e.b.dead) { b.hy += Math.sin(b.t * .6) * dt * .5; b.h.rotation.set(0, b.hy, 0); return; }
  const d = v3().copy(e.b.J.N).add(v3(0, -.16, 0)).sub(o), L = d.length(); d.divideScalar(L); const y = Math.atan2(d.x, d.z), dy = ((y - b.hy + PI) % TAU + TAU) % TAU - PI; b.hy += clamp(dy, -3.4 * dt, 3.4 * dt); b.h.rotation.set(-Math.asin(d.y), b.hy, 0);
  if ((b.back = (b.back ?? 1) - dt) < 0) { b.back = rnr(.7, 1.5); if (e.st !== 'run' && e.st !== 'window' && L < 34) { const m = v3().copy(e.b.J.G), q = o.clone().sub(m), l = q.length(); q.divideScalar(l); shotFx(e.b, m, q, l, 1, false, ''); if (NET.host) NET.ev('sh', [e.id, r2(m.x), r2(m.y), r2(m.z), r3(q.x), r3(q.y), r3(q.z), r2(l), 1, 0]); bauHurt(b, 13 * DIFF[opt.diff].dmg); if (b.hp <= 0) return; } }
  b.cd = (b.cd || 0) - dt; if (Math.abs(dy) > .09 || b.am <= 0 || b.cd > 0) return; if (friendWay(b, o, d, L)) { b.cd = .15; return; }
  b.n = (b.n || 0) + 1; b.cd = b.n % 7 ? .105 : .55; b.am--; const hit = rnd() < clamp(.62 - L * .0095, .16, .6); if (!hit) { d.x += rnr(-.045, .045); d.y += rnr(-.03, .03); d.z += rnr(-.045, .045); d.normalize(); } mgShot(b, d, hit ? L : 60, hit ? 2 : 1); if (NET.host) NET.ev('bs', [b.id, r3(d.x), r3(d.y), r3(d.z), r2(hit ? L : 60), hit ? 2 : 1]);
  if (hit) { const q = o.clone().addScaledVector(d, L - .1); e.b.wound(q, .09, d); e.hurt(17, 'body', d.clone(), q, { bau: 'mg', own: b.by, pos: b.pos }); } if (b.am === 0 && b.by === PL) feed('Geschütz ist leer', 0, 'bis zur nächsten Welle');
}
function mgShot(b, d, L, k) { const m = mgO(b).addScaledVector(d, 1.05); b.h.position.set(-d.x * .03, .8, -d.z * .03); if (k === 2) { const p = m.clone().addScaledVector(d, L - 1.1); bleed(p, d, false); snd.flesh(p); } shotFx({ rec: 0 }, m, d, L, k === 1 ? 1 : 0, true, 'mg'); }
function bauWelle() { for (const b of BAU.L) { if (b.k === 'mg') { b.am = 250; } b.hp = Math.min(b.T.hp, b.hp + b.T.hp * .4); } }
function bauRoll(b) { if (b.rl) return; b.rl = 1; if (NET.cl) NET.send('bt', b.id); else bauWeg(b, 1); }

// ── Aufstellen
function bauUI(on) {
  if (on && (game.state !== 'play' || PL.dead || PL.tank)) return; if (on === BAU.on) return; BAU.on = on; PL.bu = on; BAU.msg = 0; $('bau').hidden = !on; if (on) { whistle(false); radioUI(false); G_.insp = 0; if (G_.rel > 0) { G_.rel = 0; PL.relAt = 0; } PL.fire = PL.ads = false; PL.trig = false; if (!bauN(BAUT[BAU.i].k)) { const i = BAUT.findIndex(t => bauN(t.k)); if (i >= 0) BAU.i = i; } snd.play('cloth', { g: .35, wet: .02 }); bauList(); } else for (const k in BAU.gh) BAU.gh[k].visible = false; hud(); touchMode();
}
function bauList() { const b = $('baul'); b.textContent = ''; BAUT.forEach((t, i) => { const r = document.createElement('button'), k = document.createElement('kbd'), a = document.createElement('b'), e = document.createElement('em'), n = bauN(t.k); r.type = 'button'; r.className = (i === BAU.i ? 'on' : '') + (!n && eco.pts < t.p ? ' off' : ''); k.textContent = i + 1; a.textContent = t.n; e.textContent = n ? n + ' da' : de(t.p); r.append(k, a, e); r.onclick = () => bauPick(i); b.append(r); }); }
function bauPick(i) { if (!BAUT[i]) return; BAU.i = i; BAU.msg = 0; snd.play('cloth', { g: .25, wet: .02 }); bauList(); }
const bauTurn = () => { BAU.rot = (BAU.rot + PI / 4) % TAU; snd.play('cloth', { g: .2, wet: .02 }); };
const bauSay = t => { BAU.msg = 2.2; $('baum').textContent = t; snd.dry(); };
function bauSpot() { const o = camera.position.clone(), d = camera.getWorldDirection(v3()); let L = 7; if (rayWorld(o, d, L)) L = Math.max(.5, HIT.t - (HIT.col ? .5 : 0)); let x = o.x + d.x * L - PL.pos.x, z = o.z + d.z * L - PL.pos.z, l = Math.hypot(x, z) || 1, r = clamp(l, BAUT[BAU.i].k === 'mine' ? 1 : 1.5, 6); if (l < .3) { x = -Math.sin(PL.yaw); z = -Math.cos(PL.yaw); l = 1; } return [PL.pos.x + x / l * r, PL.pos.z + z / l * r]; }
function bauWhy(k, x, z, yaw, P = PL) { // Warum geht es hier nicht? Leer heißt: geht.
  const T = BAUT.find(t => t.k === k), c = Math.cos(yaw), s = Math.sin(yaw), y = groundY(x, z); if (x < X0 + 1.5 || x > X1 - 1.5 || z < Z0 + 1.5 || z > Z1 - 4) return 'Hier endet die Karte.'; if (Math.abs(P.pos.y - groundY(P.pos.x, P.pos.z)) > .8) return 'Das geht nur unten auf dem Boden.';
  if (BAU.L.length >= BAUMAX) return `Mehr als ${BAUMAX} Sachen gehen nicht.`; const W = k === 'draht' ? [-1.1, 0, 1.1] : k === 'sack' ? [-.7, 0, .7] : [0]; for (const u of W) if (blocked(x + c * u, z - s * u, .16)) return 'Hier steht schon etwas.'; if (W.length > 1 && Math.abs(groundY(x + c * 1.1, z - s * 1.1) - groundY(x - c * 1.1, z + s * 1.1)) > 1.1) return 'Zu schräg.';
  for (const b of BAU.L) { const d = Math.hypot(b.x - x, b.z - z); if (d < (T.r + b.T.r) * (b.k === k && T.r > 1 ? .72 : .6)) return 'Hier steht schon etwas.'; } if (k !== 'draht' && k !== 'mine') for (const u of [P, ...EN.map(e => e.b)]) { const dx = u.pos.x - x, dz = u.pos.z - z; if (Math.abs(dx * c - dz * s) < (k === 'sack' ? 1.55 : .62) && Math.abs(dx * s + dz * c) < .62) return 'Da steht jemand im Weg.'; } return y > 90 ? 'Zu hoch.' : '';
}
// Mauern dürfen dich nicht komplett einschließen, sonst kämen die Gegner nie an
function bauZu(k, x, z, yaw, P) { if (k !== 'sack') return false; const c = Math.cos(yaw), s = Math.sin(yaw), set = []; for (let u = -1.4; u <= 1.4; u += .35) for (const w of [-.5, 0, .5]) { const n = nidx(x + c * u + s * w, z - s * u + c * w); if (!NAV[n]) { NAV[n] = 1; set.push(n); } } const L = SPN.filter(q => { const d = Math.hypot(q[0] - P.pos.x, q[1] - P.pos.z); return d > 16 && d < 40; }).sort(() => rnd() - .5).slice(0, 5), ok = !L.length || L.some(q => findPath(q[0], q[1], P.pos.x, P.pos.z)); for (const n of set) NAV[n] = 0; return !ok; }
function bauPlace() {
  const T = BAUT[BAU.i], { x, z, yaw } = BAU; if (NET.rb && BAU.i > 2) { bauSay('Das gibt es im Roblox-Raum nicht.'); return; } if (!BAU.ok) { bauSay(BAU.why || 'Hier geht das nicht.'); return; } const n = bauN(T.k); if (!n && eco.pts < T.p) { bauSay(`Dir fehlen ${de(T.p - eco.pts)} Punkte.`); return; } if (!NET.cl && bauZu(T.k, x, z, yaw, PL)) { bauSay('Damit mauerst du dich ein.'); return; }
  if (n) { eco.bau[T.k]--; ecoSave(true); } else spend(T.p); rec.mark('gebaut', { was: T.n }); if (NET.cl) NET.send('bq', [BAU.i, r2(x), r2(z), r3(yaw)]); else bauSet(BAU.i, x, z, yaw, PL); bauList(); hud();
}
function bauSet(i, x, z, yaw, by) { const id = BAU.id; bauAdd(id, BAUT[i].k, x, z, yaw, by); if (NET.host) NET.ev('bn', [id, i, r2(x), r2(z), r3(yaw), by === PL ? 0 : by.id]); }
// Eigene Sachen wieder einpacken
function bauPack() { const b = BAU.nah; if (!b) return; if (b.by !== PL) { bauSay('Das gehört dir nicht.'); return; } if (b.hp < b.T.hp * .5) { bauSay('Zu kaputt zum Einpacken.'); return; } eco.bau[b.k] = bauN(b.k) + 1; ecoSave(true); if (NET.cl) NET.send('bp', b.id); else bauWeg(b, 0); BAU.nah = null; snd.pick(); bauList(); }
function bauFrame(dt) {
  if (!BAU.on) return; if (PL.dead || PL.tank) { bauUI(false); return; } const T = BAUT[BAU.i], [x, z] = bauSpot(), yaw = PL.yaw + BAU.rot; BAU.x = x; BAU.z = z; BAU.yaw = yaw; BAU.why = bauWhy(T.k, x, z, yaw); BAU.ok = !BAU.why; let nb = null, nd = 1.5; for (const b of BAU.L) { const d = Math.hypot(b.x - x, b.z - z); if (d < nd && b.by === PL) { nd = d; nb = b; } } BAU.nah = nb;
  for (const k in BAU.gh) { const m = BAU.gh[k]; m.visible = k === T.k; if (m.visible) { m.position.set(x, groundY(x, z), z); m.rotation.y = yaw; } } BAU.gm.color.setHex(BAU.ok ? 0x9fe07a : 0xff5a3a); if (BAU.msg > 0) BAU.msg -= dt; else { const t = nb ? tt('F packt es wieder ein.', 'Einpacken holt es zurück.') : BAU.ok ? T.d + '.' : BAU.why; if ($('baum').textContent !== t) $('baum').textContent = t; }
}
