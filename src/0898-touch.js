
// ───────────────────────── 8h. Handy-Steuerung ─────────────────────────
// Links laufen, rechts umschauen. Knöpfe erscheinen nur, wenn sie gerade etwas tun.
const tt = (pc, handy) => touch ? handy : pc;
const TIC = { // Symbole auf 24 x 24
  kn: '<path d="M4 20l4.500-4.500M7 13l4 4M8.500 14.500L18 5c1.200 2.700 1 5.500-1 7.500l-5.500 5"/>',
  fire: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>', ads: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2"/>',
  rel: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.6 3.2v4.4h-4.4"/>', gren: '<circle cx="11.5" cy="14.5" r="6"/><path d="M9.5 8.7V6h4v2.7M13.5 6h2.7l2.3 3.4"/>', cr: '<path d="M12 4v11M7.500 10.700l4.500 4.500 4.500-4.500M5 20h14"/>',
  lg: '<circle cx="19" cy="12.500" r="2"/><path d="M2.500 17.500h19M3 14.500l6-.500 6.500-1.500M12 13.300l3 3.200M9 6.500l3 3 3-3M12 3v6"/>',
  jump: '<path d="M12 15V4M7.5 8.3L12 3.8l4.500 4.500M5 20h14"/>', arm: '<path d="M4 9h12.500l3 3M4 9l3-3M4 9l3 3M20 15.500H7.500l-3-3M20 15.500l-3-3M20 15.500l-3 3"/>', fun: '<rect x="7" y="8" width="10" height="13" rx="1.500"/><path d="M9.500 8V2.500M10 12h4M10 15h4"/>', pfe: '<circle cx="9" cy="14" r="5.500"/><path d="M9 8.500h12v4.500h-6.700M9 5.500V3M4.500 7L3 5.400"/><circle cx="9" cy="14" r="1.500"/>',
  bau: '<path d="M13.500 6.500l4 4M15 3.500l5.500 5.500-3 3L12 6.500zM13.800 9.700L4.500 19l1.500 1.500 9.300-9.300"/>', pause: '<path d="M8.500 5v14M15.500 5v14"/>', heal: '<path d="M12 5v14M5 12h14"/><rect x="2.800" y="2.800" width="18.400" height="18.400" rx="4"/>', shop: '<path d="M4 8h16l-1.400 11.500H5.400zM8.500 8a3.500 3.500 0 0 1 7 0"/>', turn: '<path d="M4.500 12a7.500 7.500 0 0 1 13-5M19.500 12a7.500 7.500 0 0 1-13 5M17.800 2.800V7h-4.200M6.200 21.200V17h4.200"/>', pack: '<path d="M4 8l8-4 8 4v8.500l-8 4-8-4zM4 8l8 4 8-4M12 12v8.500"/>', set: '<path d="M5 12.500l4.700 4.700L19.500 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', out: '<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>', mg: '<path d="M3 11h11v3.500H3zM14 12.700h7M7 14.500L5 20M9.500 14.500l2 5.500"/>', gl: '<circle cx="12" cy="9" r="4.500"/><path d="M12 13.500V21M9 18l3 3 3-3"/>',
};
// name, Text, Abstand vom Rand rechts und unten in Einheiten, Größe, sichtbar in: f zu Fuß, t Panzer, b Bauen, p Pfeife. „l“ zählt von links, „o“ von oben
const TBT = [
  ['fire', 'Feuer', 2.2, 2.25, 1.75, 'ftp'], ['ads', 'Zielen', .8, 3.35, 1.25, 'f'], ['jump', 'Springen', .75, .95, 1.1, 'fpb'], ['cr', 'Ducken', 2.15, .68, 1.05, 'fp'], ['rel', 'Nachladen', 3.65, 1.05, 1.1, 'f'], ['gren', 'Granate', 3.95, 2.45, 1.1, 'f'], ['gl', 'Granatwerfer', 5.15, 1.75, 1.0, 'f'], ['arm', 'Waffe', 3.05, 3.72, 1.1, 'f'],
  ['kn', 'Messer', 1.95, 4.05, 1.2, 'f'], ['lg', 'Hinlegen', 3.55, .75, 1.0, 'f', 'l'],
  ['mg', 'MG', .85, 3.35, 1.25, 't'], ['out', 'Aussteigen', 3.8, 1.1, 1.15, 't'],
  ['set', 'Hinstellen', 2.2, 2.25, 1.75, 'b'], ['turn', 'Drehen', 3.95, 2.45, 1.15, 'b'], ['pack', 'Einpacken', 3.65, 1.05, 1.1, 'b'], ['x', 'Fertig', .8, 3.35, 1.2, 'b'],
  ['pause', 'Pause', .62, .62, .92, 'ftbp', 'o'], ['fun', 'Funk', 1.68, .62, .92, 'ftbp', 'o'], ['pfe', 'Pfeife', 2.74, .62, .92, 'fbp', 'o'], ['bau', 'Bauen', 3.8, .62, .92, 'fbp', 'o'],
  ['heal', 'Heilen', 3.6, 2.75, 1.05, 'fbp', 'l'],
];
const TT = { u: 54, b: {}, mode: '', use: '', mv: null, lk: null }, AIM = { e: null, t: 0, f: 0 };
const buzz = n => { try { navigator.vibrate?.(n); } catch { } };
function touchAct(a, on) { // Was ein Knopf tut
  if (a === 'set') { if (on) bauPlace(); return; } if (a === 'fire') { AIM.f = 0; const n = TT.n = (TT.n || 0) + 1, t = performance.now(); if (on) { PL.fire = true; TT.ft = t; } else if (t - TT.ft > 70) PL.fire = false; else setTimeout(() => { if (TT.n === n) PL.fire = false; }, 70); return; } // Auch ein ganz kurzer Tipper gibt einen Schuss ab
   if (a === 'mg') { PL.ads = on; return; } if (a === 'use') { if (on) HELP.t ? key.KeyE = true : PL.tank ? tankExit() : tankEnter(); else key.KeyE = false; return; } if (!on) return;
  ({ ads() { PL.ads = !PL.ads; if (PL.ads) tch.sprint = TT.run = false; }, rel: reload, gren: throwNade, gl: launch, jump() { key.Space = true; }, cr() { PL.crouch = !PL.crouch || PL.lie; PL.lie = false; }, lg() { lieg(); }, arm() { cycleArm(1); }, out: tankExit, turn: bauTurn, pack: bauPack, kn: messer, x() { bauUI(false); }, pause, fun() { bauUI(false); whistle(false); radioUI(!RAD.open); }, pfe() { bauUI(false); whistle(!PL.wh); }, bau() { bauUI(!BAU.on); }, heal: callHelp, skip: skipGap, shop() { shop.show(); } })[a]?.();
}
function makeTouch() {
  const T0 = $('touch'), st = $('stick'), kn = $('knob'), add = (a, t, cls, style) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.b = a; b.className = cls; b.setAttribute('aria-label', t); if (style) b.style.cssText = style; if (TIC[a]) b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${TIC[a]}</svg>`; T0.append(b); TT.b[a] = b; return b; };
  for (const [a, t, x, y, s, m, w = ''] of TBT) add(a, t, 'k ' + w + (s > 1.5 ? ' big' : ''), `--x:${x};--y:${y};--s:${s}`).dataset.m = m;
  for (const [a, t] of [['use', 'Benutzen'], ['skip', 'Jetzt starten'], ['shop', 'Shop']]) { const b = add(a, t, 'pill'); b.dataset.m = 'ftbp'; const s = document.createElement('span'); s.textContent = t; b.append(s); }
  const size = () => { TT.u = clamp(Math.min(innerWidth, innerHeight) * .138, 44, 72); if (innerWidth < innerHeight) TT.u = Math.min(TT.u, innerWidth / 7.7); document.documentElement.style.setProperty('--u', TT.u + 'px'); }; size(); addEventListener('resize', size);
  const look = (t, k) => { const dx = t.clientX - k.x, dy = t.clientY - k.y, a = 2.0 * opt.tsens * (1 + Math.min(.9, Math.hypot(dx, dy) / 24)); mdx += dx * a; mdy += dy * a; k.x = t.clientX; k.y = t.clientY; };
  const stick = (x, y, px, py) => { st.style.transform = `translate(${x}px,${y}px)`; kn.style.transform = `translate(${px}px,${py}px)`; }, home = () => { st.classList.remove('an'); st.style.transform = kn.style.transform = ''; tch.mx = tch.my = 0; tch.sprint = false; };
  T0.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { const b = t.target.closest?.('[data-b]'); if (b) { const a = b.dataset.b; b.classList.add('ge'); b._id = t.identifier; touchAct(a, true); buzz(8); if ((a === 'fire' || a === 'ads' || a === 'mg') && !TT.lk) TT.lk = { id: t.identifier, x: t.clientX, y: t.clientY }; continue; }
    if (t.clientX < innerWidth * .44 && !TT.mv) { const r = st.getBoundingClientRect(), hx = r.left + r.width / 2, hy = r.top + r.height / 2; TT.mv = { id: t.identifier, x: t.clientX, y: t.clientY, ox: t.clientX - hx, oy: t.clientY - hy }; st.classList.add('an'); stick(TT.mv.ox, TT.mv.oy, 0, 0); } else if (!TT.lk) TT.lk = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: false });
  T0.addEventListener('touchmove', e => { e.preventDefault(); const R0 = TT.u * 1.02; for (const t of e.changedTouches) { const m = TT.mv; if (m?.id === t.identifier) { let x = (t.clientX - m.x) / R0, y = (t.clientY - m.y) / R0; const l = Math.hypot(x, y); tch.sprint = l > 1.28 && y < -.75 * l; if (l > 1) { x /= l; y /= l; } const q = Math.hypot(x, y) < .14 ? 0 : 1; tch.mx = x * q; tch.my = y * q; st.classList.toggle('renn', tch.sprint); stick(m.ox, m.oy, x * R0 * .78, y * R0 * .78); } if (TT.lk?.id === t.identifier) look(t, TT.lk); } }, { passive: false });
  const ende = e => { for (const t of e.changedTouches) { if (TT.mv?.id === t.identifier) { TT.mv = null; home(); } if (TT.lk?.id === t.identifier) TT.lk = null; for (const a in TT.b) { const b = TT.b[a]; if (b._id === t.identifier) { b._id = undefined; b.classList.remove('ge'); touchAct(a, false); } } } }; T0.addEventListener('touchend', ende); T0.addEventListener('touchcancel', ende);
  TT.off = () => { TT.mv = TT.lk = null; home(); for (const a in TT.b) { TT.b[a]._id = undefined; TT.b[a].classList.remove('ge'); } PL.fire = false; };
  // Erst der Finger macht daraus ein Handy, eine echte Maus schaltet zurück
  addEventListener('pointerdown', e => { const f = e.pointerType === 'touch'; if (f === touch || e.pointerType === 'pen') return; touch = f; document.body.classList.toggle('finger', f); if (!f) $('touch').hidden = true; else if (game.state === 'play') $('touch').hidden = false; hints(); }, { capture: true });
  if (matchMedia('(pointer:coarse)').matches) { touch = true; document.body.classList.add('finger'); } hints();
  for (const [id, k, n] of [['zh', 'assist', 1], ['auto', 'auto', 0]]) { seg(id, opt[k] ? 0 : 1, i => { opt[k] = i ? 0 : 1; store.set(k, opt[k]); }); } const e = $('tsens'); e.value = opt.tsens; e.addEventListener('input', () => { opt.tsens = +e.value; store.set('tsens', opt.tsens); });
}
function hints() { $('hinweis').textContent = tt('', 'Links läufst du, rechts schaust du dich um. Schieb den Stick weit nach oben zum Rennen. Quer hast du am meisten Platz.'); }
// Beim Start: ganzer Bildschirm und quer, wo der Browser das erlaubt
function touchGo() { if (!touch) return; $('touch').hidden = false; touchMode(); if (window.__test || document.fullscreenElement) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); } catch { } }
function touchMode() {
  if (!touch || !TT.b.fire) return; const m = PL.tank ? 't' : BAU.on ? 'b' : PL.wh ? 'p' : 'f', liv = AL.some(aliveU), pan = PL.wh || BAU.on || RAD.open, zeig = { heal: !PL.dead && PL.hp < 92 && liv && !helped(PL) && !HELP.t, gl: !!ST.gl, pack: !!BAU.nah, use: !PL.dead && !PL.tank && !!HUDV.use && !BAU.on, skip: game.gap > 1.5 && !pan, shop: game.gap > 1.5 && !pan, arm: !PL.dead, kn: !!HUDV.kn || KN.t > 0 }, s = m + PL.dead + Object.values(zeig).join() + PL.ads + PL.crouch + PL.lie + PL.wh + BAU.on + RAD.open + HUDV.use; if (s === TT.mode) return; TT.mode = s;
  for (const a in TT.b) TT.b[a].hidden = PL.dead && a !== 'pause' || !TT.b[a].dataset.m.includes(m) || zeig[a] === false; const on = { ads: PL.ads, cr: PL.crouch, lg: PL.lie, pfe: PL.wh, bau: BAU.on, fun: RAD.open }; for (const a in on) TT.b[a].classList.toggle('on', !!on[a]); TT.b.use.lastChild.textContent = HUDV.use;
}
// Zielhilfe: bremst auf dem Gegner und zieht sanft hin. Auf Wunsch schießt sie auch von allein.
function touchAim(dt) {
  if (!touch || PL.tank || PL.dead || PL.bu || PL.wh || game.state !== 'play' || !opt.assist && !opt.auto) return; const o = camera.position, f = camera.getWorldDirection(_d);
  if ((AIM.t -= dt) < 0) { AIM.t = .07; let best = null, bs = .17; for (const e of EN) { if (e.b.dead) continue; const k = _k.copy(e.b.J.N).sub(o), l = k.length(), a = Math.acos(clamp(k.dot(f) / l, -1, 1)), s = a + l * .0007; if (l > 75 || s > bs || !clear(o, e.b.J.N) && !clear(o, e.b.J.W)) continue; bs = s; best = e; } AIM.e = best; }
  const e = AIM.e; if (!e || e.b.dead) { if (AIM.f) { PL.fire = false; AIM.f = 0; } return; } const p = e.b.J.N, dx = p.x - o.x, dy = p.y - .05 - o.y, dz = p.z - o.z, l = Math.hypot(dx, dy, dz), y = ((Math.atan2(-dx, -dz) - PL.yaw + PI) % TAU + TAU) % TAU - PI, q = Math.asin(clamp(dy / l, -1, 1)) - PL.pitch, a = Math.hypot(y, q), w = .30 / l;
  if (opt.assist) { if (a < w * 2.4 + .015) { mdx *= .58; mdy *= .58; } const act = PL.fire || PL.ads || Math.hypot(mdx, mdy) > .5 || Math.hypot(tch.mx, tch.my) > .3; if (act && a < .13) { const k = 1 - Math.exp(-dt * (PL.ads ? 4.6 : 2.8)); PL.yaw += y * k * .55; PL.pitch += q * k * .4; } }
  if (opt.auto) { const an = a < w && G_.rel <= 0 && G_.sw <= 0; if (an && !PL.fire) { AIM.f = 1; PL.fire = PL.trig = true; } else if (!an && AIM.f) { PL.fire = false; AIM.f = 0; } }
}
