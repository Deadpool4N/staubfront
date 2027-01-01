// ───────────────────────── 8c. Kampfmesser ─────────────────────────
// F sticht zu. Von vorne ein schneller Schnitt oder Stich, von hinten ein lautloser Griff.
const KN = { t: 0, art: 0, e: null, near: null, back: false, st: 0, alt: 0, hit: 0, cd: 0, bl: { value: 0 }, T: [.56, .66, 1.38], H: [.19, .20, .36] }, KNR = 2.25;
function makeKnife() {
  const h = kg(), K = (k, c) => { h.kind = k; h.col(c); }, G = GUN.kn = new THREE.Group(), mk = (g, m, o) => { const b = g.build(); b.deleteAttribute('skinIndex'); b.deleteAttribute('skinWeight'); const q = new THREE.Mesh(b, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; o.add(q); return q; };
  // Griff mit Rillen, Knauf und Parierstange. Die Klinge zeigt nach +Y, die Schneide nach +X
  const pr = (g, poly, a, b, k = .002, e = .004) => { g.at(); prism(g, poly, a, b, k, e); };
  K(2, 0x1d1b18); pr(h, [[-.0125, -.058], [.0115, -.058], [.0150, -.040], [.0125, -.018], [.0155, .006], [.0125, .030], [.0150, .052], [-.0135, .052], [-.0150, .020], [-.0125, -.030]], -.0095, .0095, .0045, .004); for (let i = 0; i < 7; i++) { h.at(0, -.040 + i * .0135, 0); box(h, .0305, .0030, .0205, .0010, .001); }
  K(1, 0x3a3937); pr(h, [[-.0140, -.070], [.0135, -.070], [.0150, -.062], [.0130, -.056], [-.0135, -.056], [-.0155, -.062]], -.0105, .0105, .0025, .003); pr(h, [[-.0220, .052], [.0290, .052], [.0310, .058], [.0270, .063], [-.0200, .063], [-.0240, .058]], -.0085, .0085, .0020, .003);
  // Linke Faust um den Griff
  K(4, 0x6a5640); loft(h, handRings(h, [[[-.034, -.100, -.042], .029, .024], [[-.036, -.070, -.040], .035, .025], [[-.031, -.030, -.034], .041, .021], [[-.021, .004, -.028], .041, .017], [[-.004, .022, -.025], .036, .012]], v3(1, .1, 0)), 22, 3, wrinkle(4, .025)); h.at(); for (let i = 0; i < 4; i++) { const y = .036 - i * .0218; finger(h, [[-.002, y, -.027], [.021, y, -.0265], [.0315, y - .001, -.006], [.0230, y - .002, .0185], [.0010, y - .003, .0225], [-.0120, y - .003, .0160]], .0106); }
  finger(h, [[-.030, -.014, -.028], [-.036, .014, -.010], [-.028, .034, .010], [-.010, .042, .0175], [.008, .043, .0160]], .0122); K(2, 0x2c2721); for (let i = 0; i < 4; i++) { h.at(.0165, .036 - i * .0218, -.0370, 0, .5, 0); box(h, .022, .016, .008, .003, .003); } mk(h, GUN.mat, G);
  // Der Unterarm hängt am Handgelenk und zeigt immer nach links unten zur Schulter
  { const a = kg(); arm(a, [0, 0, 0], [0, -.42, 0], -1, v3(1, 0, 0)); KN.arm = new THREE.Group(); KN.arm.position.set(-.034, -.092, -.041); mk(a, GUN.mat, KN.arm); G.add(KN.arm); }
  // Klinge: Hohlkehle, Sägezahn am Rücken, heller Schliff
  const c = kg(), B = KN.blade = new THREE.Group(); B.position.y = .063; c.kind = 1; c.col(0x6f6d69); c.at(); prism(c, [[-.0135, 0], [.0135, 0], [.0150, .030], [.0150, .118], [.0120, .146], [.0030, .172], [-.0040, .180], [-.0090, .150], [-.0135, .122]], -.0021, .0021, .0014, .0045); c.col(0xb9b5ac); for (const s of [-1, 1]) { c.at(); prism(c, [[.0105, .006], [.0148, .006], [.0149, .118], [.0118, .146], [.0032, .170], [.0065, .142], [.0100, .116]], s > 0 ? .0012 : -.0024, s > 0 ? .0024 : -.0012, .0007, .002); }
  c.col(0x2a2928); for (const s of [-1, 1]) { c.at(0, .062, s * .0021); box(c, .0034, .088, .0007, .0002, 0); } c.col(0x55534f); for (let i = 0; i < 7; i++) { c.at(-.0136, .016 + i * .0085, 0, 0, 0, .55); box(c, .0040, .0050, .0038, .0006, 0); }
  mk(c, gunMat({}, KN.bl), B); G.add(B); G.visible = false; gunScene.add(G);
}
// Wer steht in Reichweite, und schaut er weg?
function messerZiel() {
  let b = null, bs = 9; const f = v3(-Math.sin(PL.yaw), 0, -Math.cos(PL.yaw)); for (const e of EN) { if (e.b.dead) continue; const p = e.b.pos, x = p.x - PL.pos.x, z = p.z - PL.pos.z, l = Math.hypot(x, z), a = l < .35 ? 1 : (x * f.x + z * f.z) / l; if (l > (ST.kn ? 3.1 : KNR) || a < .62 || Math.abs(p.y - PL.pos.y) > 1.1) continue; const s = l - a * 1.4; if (s < bs && clear(eyeP(), _o.copy(e.b.J.N).clone())) { bs = s; b = e; } }
  KN.near = b; KN.back = !!b && !b.held && (Math.sin(b.b.ay) * (b.b.pos.x - PL.pos.x) + Math.cos(b.b.ay) * (b.b.pos.z - PL.pos.z)) / (Math.hypot(b.b.pos.x - PL.pos.x, b.b.pos.z - PL.pos.z) || 1) > .30; return b;
}
function messerHold(e, T, at) { e.held = game.t + T; e.hd = v3(at.x - e.b.pos.x, 0, at.z - e.b.pos.z).normalize(); if (e.st !== 'window') e.path = null; }
function messer() {
  if (KN.t > 0 || PL.dead || PL.tank || PL.bu || game.state !== 'play' || G_.gren > 0 || G_.rad > 0 || G_.sw > 0) return; if (PL.wh) whistle(false); if (G_.rel > 0) { G_.rel = 0; PL.relAt = 0; } G_.insp = G_.pump = 0; PL.ads = PL.fire = false; PL.trig = false;
  const e = KN.e = messerZiel(); KN.art = e && KN.back ? 2 : (KN.alt ^= 1); KN.t = .001; KN.hit = 0; KN.tw = rnr(-.1, .1); KN.gy = PL.yaw; if (KN.art === 2) { if (NET.cl) NET.send('kh', [e.id, 1.3]); else messerHold(e, 1.3, PL.pos); snd.play('cloth', { g: .6, wet: .03 }); } else snd.play('schwung', { g: .5, wet: .04, t: .07 }); snd.play('klinge', { g: .16, wet: .05 }); hud();
}
function messerTick(dt) {
  if (!(KN.t > 0)) { KN.bl.value = Math.max(0, KN.bl.value - dt * .008); if ((KN.st -= dt) < 0) { KN.st = .09; if (EN.length && !PL.tank && !PL.dead) messerZiel(); else KN.near = null; } return; }
  const e = KN.e, a = KN.art, T = KN.T[a], H = KN.H[a]; KN.t += dt * (ST.kn && a < 2 ? 1.3 : 1); PL.crouchK = 0;
  if (e && !(KN.hit && a < 2)) { // Blick und Schritt gehen zum Gegner
    const b = e.b, q = a === 2 ? b.J.N : b.J.W, p = _o.copy(q); if (a === 2) p.y -= .02; else p.y += .22; const x = p.x - camera.position.x, y = p.y - camera.position.y, z = p.z - camera.position.z, k = 1 - Math.exp(-dt * 15); PL.yaw += (((Math.atan2(-x, -z) - PL.yaw + PI) % TAU + TAU) % TAU - PI) * k; PL.pitch += (Math.atan2(y, Math.hypot(x, z)) - PL.pitch) * k; if (!b.dead || a === 2 && KN.t < H + .5) { const dx = b.pos.x - PL.pos.x, dz = b.pos.z - PL.pos.z, l = Math.hypot(dx, dz) || 1, w = a === 2 ? .74 : .98, s = clamp((l - w) * 11, -2, 7.5); if (Math.abs(l - w) > .04) { PL.vel.x = dx / l * s; PL.vel.z = dz / l * s; } else { PL.vel.x *= .5; PL.vel.z *= .5; } } }
  if (!KN.hit && KN.t >= H) { KN.hit = 1; messerHit(); }
  if (a === 2 && KN.hit === 1 && KN.t >= .92) { KN.hit = 2; if (e && KN.ok) { const p = KN.p.copy(e.b.J.N).add(v3(0, -.02, 0)), d = _d.set(PL.pos.x - p.x, .35, PL.pos.z - p.z).normalize().clone(); if (GORE) drops(p, d, 26, .8, 3.6, .5, 1.2); snd.play('stich', { g: .5, r: 1.25, wet: .04 }); if (!e.b.dead) { bleed(p, d.clone().negate(), false, .7); e.hurt(999, 'leise', d.clone().negate().setY(0), p.clone(), PL, .5); nass(.2); } } }
  if (KN.t > T) { KN.t = 0; KN.e = null; PL.cd = Math.max(PL.cd, .08); hud(); }
}
function messerHit() {
  let e = KN.e; KN.ok = 0; if (!e || e.b.dead || !EN.includes(e)) e = KN.e = messerZiel(); const d = camera.getWorldDirection(v3()), o = camera.position.clone(); game.shots++; if (!e || Math.hypot(e.b.pos.x - PL.pos.x, e.b.pos.z - PL.pos.z) > (ST.kn ? 3.1 : KNR) + .25) { game.shots--; if (rayWorld(o, d, 1.5) && !HIT.col?.dyn) { const q = o.addScaledVector(d, HIT.t), n = HIT.n.clone(), m = HIT.mat; if (m === 'metal') impact(q, n, m, .5); else for (let i = 0; i < 6; i++) part(4, q, rdir(n, .8).multiplyScalar(rnr(.8, 3)), .7, .008, .006, PCONC, 1, { g: 11, bounce: 1 }); snd.play(m === 'metal' ? 'imetal' : 'iconc', { g: .35, r: 1.3 }); shake += .1; } return; }
  KN.ok = 1; game.hits++; const b = e.b, back = KN.art === 2, p = KN.p = v3().copy(back ? b.J.N : b.J.W); if (!back) { p.y += .20; p.addScaledVector(v3(o.x - p.x, 0, o.z - p.z).normalize(), .15); } const w = v3(b.pos.x - PL.pos.x, 0, b.pos.z - PL.pos.z).normalize(); KN.bl.value = GORE ? .72 : 0; snd.play('stich', { g: back ? .85 : .95, wet: .05 }); G_.vz += 2; shake = Math.min(1, shake + (back ? .12 : .22)); buzz(30);
  if (GORE) { const seit = v3(-w.z, .1, w.x).multiplyScalar(KN.art ? 1 : -1); if (KN.art === 0) { drops(p, seit, 34, 1.4, 6, .38, 1.25); klecks(p, rdir(seit, .15), 4, .8, 1); klecks(p, rdir(seit, .25), 4, .6, 1); for (let i = 0; i < 3; i++) b.wound(_k.copy(p).addScaledVector(seit, (i - 1) * .10).clone().setY(p.y + (i - 1) * .05), .075); } else b.wound(p, back ? .10 : .13); }
  bleed(p, back ? w : _k.copy(w).multiplyScalar(-.4).setY(.2).normalize().clone(), false, back ? .35 : .9); nass(back ? .18 : .34); if (!back) { lens(.55); e.hurt(150, 'messer', w, p.clone(), PL, KN.art ? 2.2 : 1.8); snd.hit(); if (!NET.on && !EN.length) return; } else { snd.play('uff', { p: b.J.HT, g: .5, r: 1.1 }); if (!NET.on) game.slow = .55; }
}
// Haltung der Hand mit dem Messer
function messerPose() {
  const G = GUN.kn; if (!G) return; const t = KN.t; G.visible = t > 0 && !PL.dead; if (!G.visible) return; const a = KN.art; let x, y, z, ti, tw = 0, ro, bl = 1; const in_ = KN.ok || !KN.hit && KN.e ? 1 : 0;
  if (a === 0) { x = kf(t, 0, -.34, .10, -.31, .24, .10, .34, .17, .56, .05); y = kf(t, 0, -.42, .10, -.03, .24, -.15, .34, -.24, .56, -.52); z = kf(t, 0, -.30, .10, -.34, .19, -.50, .34, -.42, .56, -.34); ti = kf(t, 0, -.4, .10, -.62, .20, -1.25, .34, -1.05, .56, -.6); ro = kf(t, 0, .5, .10, .95, .20, .05, .34, -1.0, .56, -1.1); tw = -.35; }
  else if (a === 1) { x = kf(t, 0, -.26, .10, -.21, .20, -.045, .36, -.05, .50, -.18, .66, -.26); y = kf(t, 0, -.48, .10, -.24, .20, -.115, .36, -.125, .50, -.28, .66, -.55); z = kf(t, 0, -.20, .10, -.20, .20, -.54, .36, -.53, .50, -.30, .66, -.24); ti = kf(t, 0, -.8, .10, -1.10, .20, -1.42, .36, -1.40, .50, -1.0, .66, -.7); ro = kf(t, 0, .2, .10, .34, .20, .10, .36, -.10, .66, .1); tw = kf(t, .20, 0, .34, .5, .5, .2); if (in_) bl = kf(t, .165, 1, .205, .22, .36, .22, .43, 1); }
  else { x = kf(t, 0, -.30, .20, -.24, .36, -.035, .92, -.03, 1.06, -.16, 1.38, -.26); y = kf(t, 0, -.50, .20, .02, .36, -.045, .92, -.075, 1.06, -.16, 1.38, -.58); z = kf(t, 0, -.26, .20, -.28, .36, -.50, .92, -.48, 1.06, -.34, 1.38, -.26); ti = kf(t, 0, -.5, .20, -.85, .36, -1.36, .92, -1.30, 1.06, -.95, 1.38, -.6); ro = kf(t, 0, .4, .20, .62, .36, .22, .92, .12, 1.38, .3); tw = kf(t, .36, 0, .62, .15, .86, .95, 1.1, .3) + (t > .36 && t < .9 ? Math.sin(t * 46) * .012 : 0); bl = kf(t, .31, 1, .37, .16, .92, .16, 1.0, 1); }
  G.position.set(x, y, z); G.rotation.set(ti, PI / 2 + tw + (KN.tw || 0), ro, 'ZXY'); KN.blade.scale.set(ST.kn ? 1.7 : 1, bl * (ST.kn ? 1.75 : 1), 1);
  G.updateMatrix(); _m1.copy(G.matrix).invert(); const w = KN.arm.position, e = _d.set(lerp(-.27, x - .10, .35), y - .30, z + .46).applyMatrix4(_m1).sub(w).normalize(); KN.arm.quaternion.setFromUnitVectors(_k.set(0, -1, 0), e);
}
