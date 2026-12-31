// ───────────────────────── 4b. Flugplatz: Jets, Halle, Wasserturm ─────────────────────────
// Kampfjet, Nase zeigt nach -Z, rund 15 m lang. g liefert zu jeder Materialart den Geo-Sammler.
function jetInto(g, col, dark = 0x23262b) {
  const m = g('metal'), ring = (z, y, rx, ry, pw = .9) => ({ p: v3(0, y, z), x: v3(1, 0, 0), y: v3(0, 1, 0), rx, ry, pw });
  m.col(col, .02).at(); loft(m, [ring(-8.2, -.12, .03, .03), ring(-7.6, -.10, .20, .18), ring(-6.6, -.02, .42, .38), ring(-5.4, .06, .60, .55), ring(-4, .10, .78, .70), ring(-2, .08, 1.0, .74, .8), ring(0, .04, 1.25, .72, .75), ring(3, .02, 1.32, .68, .7), ring(5.4, .02, 1.22, .58, .7), ring(6.7, .02, 1.08, .48, .7)], 26, 3);
  m.col(dark).at(); loft(m, [ring(-5.7, .52, .10, .06), ring(-5.2, .66, .33, .26), ring(-4.4, .74, .42, .40), ring(-3.4, .74, .42, .38), ring(-2.4, .70, .30, .22), ring(-1.4, .66, .08, .06)], 18, 3);
  for (const s of [-1, 1]) {
    m.col(col, .03).at(s * 1.18, -.12, .2); box(m, .82, .86, 4.4, .06, .08); m.col(0x14100d).at(s * 1.18, -.12, -2.01); box(m, .62, .66, .04, .01, 0);
    m.col(col, .03); const fl = L => L.map(([x, z]) => [s * x, -z]); m.at(0, -.02, 0, -PI / 2); prism(m, fl([[1.2, -1.6], [5.3, 2.7], [5.3, 3.7], [1.2, 4.1]]), -.07, .07, .025, .12); prism(m, fl([[.85, -4.2], [1.35, -1.6], [1.2, -.4], [.7, -.4]]), -.04, .05, .015, .05); m.at(0, -.08, 0, -PI / 2); prism(m, fl([[1.0, 4.9], [3.0, 6.7], [3.0, 7.5], [1.0, 7.2]]), -.05, .05, .02, .08);
    m.at(s * 1.0, .42, 0, 0, PI / 2, 0); m.group && 0; m.mat(new M4().compose(v3(s * 1.0, .42, 0), new Q4().setFromEuler(new THREE.Euler(0, 0, -s * .30)).multiply(new Q4().setFromEuler(new THREE.Euler(0, PI / 2, 0))), v3(1, 1, 1))); prism(m, [[-4.1, 0], [-6.9, 0], [-7.3, 2.35], [-6.2, 2.35]], -.05, .05, .02, .08);
    m.col(0x2a2622).at(s * .55, .02, 6.6, PI / 2); lathe(m, [[.50, 0], [.52, .25], [.44, .95], [.38, .95], [.44, .3], [0, .22]], 20, .02);
    for (const [x, z, r, l] of [[2.4, 1.5, .13, 2.6], [3.7, 2.5, .10, 2.2]]) { m.col(0x4b4c40, .06).at(s * x, -.38, z - l * .5, PI / 2); lathe(m, [[0, -.3], [r * .6, -.14], [r, .1], [r, l - .1], [r * .7, l], [0, l]], 12, .02); m.at(s * x, -.38, z + l * .42); box(m, r * 5, .02, .3, .004, 0); box(m, .02, r * 5, .3, .004, 0); m.col(col).at(s * x, -.18, z); box(m, .07, .26, 1.1, .01, .03); }
  }
  m.col(0x3a3632).at(0, .60, -6.9); lathe(m, [[.012, 0], [.008, .22]], 6);
}
function jetParked(x, z, yaw, col, wreck) {
  sec(x, z); const y = groundY(x, z), B = new M4().compose(v3(x, y + (wreck ? .72 : 1.55), z), new Q4().setFromEuler(new THREE.Euler(wreck ? .07 : 0, yaw, wreck ? .16 : 0, 'YXZ')), v3(1, 1, 1)); jetInto(k => { const g = geo(k); g.base = B; return g; }, col); const g = geo('metal'); g.base = B;
  if (!wreck) for (const [a, b] of [[0, -4.4], [-1.25, 1.6], [1.25, 1.6]]) { g.col(0x8d8a80).at(a, -.9, b); lathe(g, [[.05, -.5], [.05, .6]], 8); const r = geo('rock'); r.base = B; r.col(0x1c1a18).at(a, -1.28, b, 0, 0, PI / 2); lathe(r, [[0, -.09], [.2, -.09], [.26, -.05], [.26, .05], [.2, .09], [0, .09]], 16, .02); r.base = null; }
  g.base = null; const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b) => [x + a * c + b * s, z - a * s + b * c]; const k = (a, b, w, h, d, yy) => { const [px, pz] = P(a, b); addCol(px, y + yy, pz, w, h, d, yaw, 'metal'); }; const u = wreck ? 0 : .8; k(0, -.6, 2.3, 1.5, 13.4, .75 + u); k(0, 2.2, 10.2, .3, 2.6, .75 + u); if (!wreck) for (const [a, b] of [[0, -4.4], [-1.25, 1.6], [1.25, 1.6]]) k(a, b, .4, 1, .4, .5); if (wreck) sootAt(...P(0, 2).slice(0, 1), y + 1.2, P(0, 2)[1], 4);
}
function hangar(x, z, w, h, d) { // Rundbogen aus Wellblech, vorne offen nach +Z
  sec(x, z); const g = geo('metal'), y = groundY(x, z) - .1, n = 44, o = [], q = []; for (let i = 0; i <= n; i++) { const a = PI * i / n, b = i % 2 ? .05 : 0; o.push([Math.cos(a) * (w / 2 + b), Math.sin(a) * (h + b)]); q.push([Math.cos(a) * (w / 2 - .09 + b), Math.sin(a) * (h - .09 + b)]); }
  const seg = 6; for (let k = 0; k < seg; k++) { if (k === 3) { // ein getroffenes Stück mit Loch
      for (const [a, b] of [[0, 15], [24, n]]) { g.col(0x8b8676, .05).at(x, y, z - d / 2 + k * d / seg); prism(g, [...o.slice(a, b + 1), ...q.slice(a, b + 1).reverse()], .01, d / seg - .01, .008, .04); } continue; }
    g.col(pick([0x8b8676, 0x7f7c70, 0x948a74]), .05).at(x, y, z - d / 2 + k * d / seg); prism(g, [...o, ...q.slice().reverse()], .01, d / seg - .01, .008, .04); }
  g.col(0x4c4438, .04).at(); for (let k = 0; k <= seg; k++) { const p = []; for (let i = 0; i <= 24; i++) { const a = PI * i / 24; p.push(v3(x + Math.cos(a) * (w / 2 - .22), y + Math.sin(a) * (h - .22), z - d / 2 + .1 + k * (d - .2) / seg)); } tube(g, p, .08, 7); }
  for (const s of [-.45, 0, .45]) tube(g, [v3(x + s * w * .7, y + h * Math.sqrt(1 - (s * 1.4) ** 2) - .25, z - d / 2), v3(x + s * w * .7, y + h * Math.sqrt(1 - (s * 1.4) ** 2) - .25, z + d / 2)], .06, 6);
  g.col(0x77705f, .04).at(x, y, z - d / 2 + .05); prism(g, [...o.map(p => [p[0] * .985, p[1] * .985])], -.05, .05, .01, .1, [rect(-1.2, .06, 1.2, 2.5)]);
  for (const s of [-1, 1]) { addCol(x + s * (w / 2 - .1), y + 1.5, z, .4, 3.2, d, 0, 'metal'); addCol(x + s * (w / 2 - .8), y + 4, z, .9, 2.2, d, 0, 'metal'); addCol(x + s * (w / 2 - 2.6), y + h * .82, z, 3, 1.6, d, 0, 'metal'); addCol(x + s * (w * .25 + .6), y + 1.7, z - d / 2 + .05, w * .5 - 1.2, 3.6, .3, 0, 'metal'); }
  addCol(x, y + 4.3, z - d / 2 + .05, w * .9, 3.4, .3, 0, 'metal'); addCol(x + w * .24, y + h - .05, z, w * .2, .5, d, 0, 'metal'); addCol(x - w * .24, y + h - .05, z, w * .2, .5, d, 0, 'metal');
}
function waterTower(x, z) { sec(x, z); const g = geo('metal'), y = groundY(x, z), H = 11; g.col(0x5c5648, .04); for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { g.at(); tube(g, [v3(x + a * 2.1, y - .3, z + b * 2.1), v3(x + a * 1.5, y + H, z + b * 1.5)], .13, 8); addCol(x + a * 1.95, y + 1.5, z + b * 1.95, .34, 3.4, .34, 0, 'metal'); for (const k of [0, 1, 2]) { const h0 = y + .6 + k * 3.4, h1 = h0 + 3.3, r = t => 2.1 - .6 * (t - y) / H, c = a * b > 0 ? [-a, b] : [a, -b]; tube(g, [v3(x + a * r(h0), h0, z + b * r(h0)), v3(x + c[0] * r(h1), h1, z + c[1] * r(h1))], .035, 6); } } g.col(0x9c8f78, .04).at(x, y + H - .2, z); lathe(g, [[0, 0], [2.5, .1], [2.6, .25], [2.6, 3.6], [2.45, 3.75], [1.2, 4.5], [0, 4.7]], 30, .05); g.at(x, y, z); lathe(g, [[.14, 0], [.14, H]], 10); addCol(x, y + H + 1.8, z, 4.6, 4, 4.6, 0, 'metal'); }
function airfield() {
  hangar(45, -91, 18, 7.4, 20); jetParked(45, -90, PI + .04, 0x8a8f86); jetParked(18, -84, 1.9, 0x6d6a5c, 1); jetParked(4.5, -92.5, -.6, 0x8a8f86); waterTower(37.5, -52); waterTower(-52, -58);
  const g = k => geo(k); for (let x = -4; x <= 62; x += 6) for (const s of [-1, 1]) { const z = -82 + s * 8.7; sec(x, z); const y = groundY(x, z); g('metal').col(0x6e675a, .06).at(x, y, z); lathe(g('metal'), [[.07, -.05], [.07, .22], [.10, .24], [.09, .36], [0, .40]], 10); }
  const x = 60, z = -71; sec(x, z); const p = geo('metal').col(0x8d8a80); p.at(x, groundY(x, z), z); lathe(p, [[.06, -.2], [.04, 6]], 8); const c = geo('cloth').col(0xc4561f, .03); c.at(x - .1, groundY(x, z) + 5.7, z, 0, 0, PI / 2 + .35); lathe(c, [[.30, 0], [.27, .5], [.20, 1.5], [.14, 2.1]], 14); addCol(x, 2, z, .2, 5, .2, 0, 'metal');
}
