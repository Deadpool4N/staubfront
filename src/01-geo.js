// ───────────────────────── 1. Werkzeuge und Geometrie-Baukasten ─────────────────────────
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
// Kleiner Speicher im Browser
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('staubfront.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('staubfront.' + k, JSON.stringify(v)); } catch { } } };
const PI = Math.PI, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (a, b, l, dt) => lerp(a, b, 1 - Math.exp(-l * dt));
const v3 = (x, y, z) => new V3(x, y, z);

// Fester Zufall, damit die Stadt bei jedem Start gleich aussieht
let _seed = 90210;
const R = () => { _seed |= 0; _seed = _seed + 0x6D2B79F5 | 0; let t = Math.imul(_seed ^ _seed >>> 15, 1 | _seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * R();
const pick = a => a[R() * a.length | 0];
const rnd = Math.random, rnr = (a, b) => a + (b - a) * rnd();

const hash3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z), h = (i, j, k) => hash3(X + i, Y + j, Z + k);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
const fbm3 = (x, y, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x = x * 2 + 13.7; y = y * 2 + 5.1; z = z * 2 + 9.2; a *= .5; } return s; };

const _p = v3(), _q = new Q4(), _s = v3(), _e = new THREE.Euler(), _c = new THREE.Color();

// Sammelt Dreiecke. aEdge = 1 an Kanten: daraus macht der Shader abgeplatzte Farbe und Rost.
class Geo {
  constructor(skinned) { this.P = []; this.N = []; this.C = []; this.E = []; this.I = []; this.m = new M4(); this.nm = new THREE.Matrix3(); this.c = [1, 1, 1]; this.base = null; if (skinned) { this.SI = []; this.SW = []; this.K = []; this.sk = [0, 1, 0, 0]; this.kind = 0; } }
  mat(m) { this.m.copy(m); if (this.base) this.m.premultiply(this.base); this.nm.setFromMatrix4(this.m).invert().transpose(); return this; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { return this.mat(_m1.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s))); }
  group(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) { this.base = x === null ? null : new M4().compose(v3(x, y, z), new Q4().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), v3(1, 1, 1)); return this.at(); }
  col(hex, vary = 0) { _c.setHex(hex); const k = 1 + rr(-vary, vary); this.c = [_c.r * k, _c.g * k, _c.b * k]; return this; }
  v(x, y, z, nx, ny, nz, e = 0) {
    const a = this.m.elements, n = this.nm.elements;
    this.P.push(a[0] * x + a[4] * y + a[8] * z + a[12], a[1] * x + a[5] * y + a[9] * z + a[13], a[2] * x + a[6] * y + a[10] * z + a[14]);
    let X = n[0] * nx + n[3] * ny + n[6] * nz, Y = n[1] * nx + n[4] * ny + n[7] * nz, Z = n[2] * nx + n[5] * ny + n[8] * nz; const l = Math.hypot(X, Y, Z) || 1;
    this.N.push(X / l, Y / l, Z / l); this.C.push(this.c[0], this.c[1], this.c[2]); this.E.push(e);
    if (this.SI) { const k = this.sk; this.SI.push(k[0], k[2], 0, 0); this.SW.push(k[1], k[3], 0, 0); this.K.push(this.kind); }
    return this.E.length - 1;
  }
  q(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  build(small) {
    const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)), Z = (n, a, k, T, m) => { const b = new T(a.length); for (let i = 0; i < b.length; i++) b[i] = Math.round(clamp(a[i], -1, 1) * m); g.setAttribute(n, new THREE.BufferAttribute(b, k, true)); };
    F('position', this.P, 3); if (small) { Z('normal', this.N, 3, Int8Array, 127); Z('color', this.C, 3, Uint16Array, 65535); Z('aEdge', this.E, 1, Uint8Array, 255); } else { F('normal', this.N, 3); F('color', this.C, 3); F('aEdge', this.E, 1); }
    if (this.SI) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4)); F('skinWeight', this.SW, 4); F('aKind', this.K, 1); }
    g.setIndex(this.E.length > 65535 ? new THREE.Uint32BufferAttribute(this.I, 1) : new THREE.Uint16BufferAttribute(this.I, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.P = this.N = this.C = this.E = this.I = null; return g;
  }
}
const _m1 = new M4();

const area2 = L => { let a = 0; for (let i = 0, n = L.length; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const perim = L => { let a = 0; for (let i = 0, n = L.length; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; a += Math.hypot(p[0] - q[0], p[1] - q[1]); } return a; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ngon = (n, rx, ry = rx, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + i / n * TAU) * rx, Math.sin(a0 + i / n * TAU) * ry]);
const rrect = (w, h, r, n = 3) => { const o = []; for (let c = 0; c < 4; c++) { const cx = (c === 0 || c === 3 ? 1 : -1) * (w / 2 - r), cy = (c < 2 ? 1 : -1) * (h / 2 - r); for (let i = 0; i <= n; i++) { const a = (c + i / n) * PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } } return o; };

function inset(L, d) { // nach innen versetzter Rand
  const n = L.length, o = [];
  for (let i = 0; i < n; i++) {
    const a = L[(i + n - 1) % n], b = L[i], c = L[(i + 1) % n];
    let ax = b[0] - a[0], ay = b[1] - a[1], bx = c[0] - b[0], by = c[1] - b[1]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
    const k = Math.min(1 / Math.max(.18, 1 + ax * bx + ay * by), 3);
    o.push([b[0] + (-ay - by) * k * d, b[1] + (ax + bx) * k * d]);
  }
  return o;
}

// Prisma mit gerundeten Kanten und beliebigen Löchern: Grundbaustein für fast alles
let LODK = 1; // unter 1: sparsame Fassung für weit entfernte Soldaten
function prism(g, outline, z0, z1, b = .02, k = .1, holes = []) {
  if (LODK < 1) b = k = 0;
  const loops = [area2(outline) < 0 ? outline.slice().reverse() : outline, ...holes.map(h => area2(h) > 0 ? h.slice().reverse() : h)];
  let A = 0, U = 0; for (const L of loops) { A += area2(L); U += perim(L); }
  const th = 2 * Math.abs(A) / U; b = Math.min(b, th * .25, (z1 - z0) * .3); k = Math.min(k, th * .4, th * .44 - b, (z1 - z0) * .3); if (k < 1e-5) k = 0;
  const inner = [], K1 = k > 0 ? 1 : 0;
  for (const L of loops) {
    const n = L.length, dir = [], len = [];
    for (let i = 0; i < n; i++) { const p = L[i], q = L[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1e-6; dir.push([dx / l, dy / l]); len.push(l); }
    const sm = []; for (let i = 0; i < n; i++) { const a = dir[(i + n - 1) % n], c = dir[i]; sm.push(a[0] * c[0] + a[1] * c[1] > .8); }
    const Q = b > 0 ? inset(L, b) : L, Ri = k > 0 ? inset(L, b + k) : Q; inner.push(Ri);
    const vn = (i, e) => { const d = dir[e]; if (!sm[i]) return [d[1], -d[0]]; const f = dir[(i + n - 1) % n], h = dir[i], x = f[1] + h[1], y = -f[0] - h[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = L[i], q = L[j], d = dir[i], l = len[i], na = vn(i, i), nb = vn(j, i), e0 = sm[i] ? 0 : K1, e1 = sm[j] ? 0 : K1;
      const ts = k > 0 && l > 2.6 * k ? [[0, e0], [k, 0], [l - k, 0], [l, e1]] : [[0, e0], [l, e1]];
      const zs = k > 0 && z1 - z0 > 2 * b + 2.6 * k ? [[z0 + b, 1], [z0 + b + k, 0], [z1 - b - k, 0], [z1 - b, 1]] : [[z0 + b, K1], [z1 - b, K1]];
      let prev = null;
      for (const [t, et] of ts) {
        const f = t / l, nx = lerp(na[0], nb[0], f), ny = lerp(na[1], nb[1], f), row = zs.map(([z, ez]) => g.v(p[0] + d[0] * t, p[1] + d[1] * t, z, nx, ny, 0, Math.max(et, ez)));
        if (prev) for (let s = 0; s < row.length - 1; s++) g.q(prev[s], row[s], row[s + 1], prev[s + 1]);
        prev = row;
      }
      if (b > 0) for (const [s, zo, zi] of [[1, z1 - b, z1], [-1, z0 + b, z0]]) {
        const a0 = g.v(p[0], p[1], zo, na[0], na[1], 0, K1), a1 = g.v(q[0], q[1], zo, nb[0], nb[1], 0, K1), a2 = g.v(Q[j][0], Q[j][1], zi, 0, 0, s, K1), a3 = g.v(Q[i][0], Q[i][1], zi, 0, 0, s, K1);
        s > 0 ? g.q(a0, a1, a2, a3) : g.q(a1, a0, a3, a2);
      }
      if (k > 0) for (const [s, z] of [[1, z1], [-1, z0]]) {
        const a0 = g.v(Q[i][0], Q[i][1], z, 0, 0, s, 1), a1 = g.v(Q[j][0], Q[j][1], z, 0, 0, s, 1), a2 = g.v(Ri[j][0], Ri[j][1], z, 0, 0, s, 0), a3 = g.v(Ri[i][0], Ri[i][1], z, 0, 0, s, 0);
        s > 0 ? g.q(a0, a1, a2, a3) : g.q(a1, a0, a3, a2);
      }
    }
  }
  const V = inner.map(L => L.map(p => new THREE.Vector2(p[0], p[1]))), flat = inner.flat(), tr = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1));
  const e = 0, f = flat.map(p => g.v(p[0], p[1], z1, 0, 0, 1, e)), h = flat.map(p => g.v(p[0], p[1], z0, 0, 0, -1, e));
  for (const [a, b2, c] of tr) { g.I.push(f[a], f[b2], f[c]); g.I.push(h[a], h[c], h[b2]); }
  return g;
}
const box = (g, w, h, d, b = .01, k = .05) => prism(g, rect(-w / 2, -h / 2, w / 2, h / 2), -d / 2, d / 2, b, k);

// Haut über Ringe: Gliedmaßen, Hände, Schläuche. Ring: {p,x,y,rx,ry,e,sk,pw,col}
function loft(g, rings, seg = 12, cap = 3, f = null) {
  if (LODK < 1) { seg = Math.max(5, Math.round(seg * LODK)); if (rings.length > 9) rings = rings.filter((r, i) => i === rings.length - 1 || i % 2 === 0); }
  const n = rings.length, W = seg + 1, pos = [];
  for (let i = 0; i < n; i++) { const r = rings[i]; for (let j = 0; j <= seg; j++) {
    const a = j / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), pw = r.pw || 1, cx = Math.sign(ca) * Math.abs(ca) ** pw, sy = Math.sign(sa) * Math.abs(sa) ** pw, k = f ? f(j / seg, i / (n - 1), a) : 1;
    pos.push(v3().copy(r.p).addScaledVector(r.x, cx * r.rx * k).addScaledVector(r.y, sy * (r.ry ?? r.rx) * k)); } }
  const at = (i, j) => pos[clamp(i, 0, n - 1) * W + (j + seg) % seg], du = v3(), dv = v3(), id = [];
  for (let i = 0; i < n; i++) { const r = rings[i]; if (r.sk) g.sk = r.sk; if (r.col) g.c = r.col; for (let j = 0; j <= seg; j++) {
    du.subVectors(at(i, j + 1), at(i, j - 1)); dv.subVectors(at(i + 1, j), at(i - 1, j)); du.cross(dv).normalize(); const p = pos[i * W + j]; id.push(g.v(p.x, p.y, p.z, du.x, du.y, du.z, r.e || 0)); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) g.q(id[i * W + j], id[i * W + j + 1], id[(i + 1) * W + j + 1], id[(i + 1) * W + j]);
  for (const [bit, i, s] of [[1, 0, -1], [2, n - 1, 1]]) if (cap & bit) {
    const r = rings[i]; if (r.sk) g.sk = r.sk; const d = v3().crossVectors(r.x, r.y).normalize().multiplyScalar(s), c = g.v(r.p.x, r.p.y, r.p.z, d.x, d.y, d.z, 0), o = []; for (let j = 0; j <= seg; j++) { const p = pos[i * W + j]; o.push(g.v(p.x, p.y, p.z, d.x, d.y, d.z, 0)); }
    for (let j = 0; j < seg; j++) s > 0 ? g.I.push(c, o[j], o[j + 1]) : g.I.push(c, o[j + 1], o[j]);
  }
  return g;
}
// Schlauch entlang einer Linie
function tube(g, pts, r, seg = 8, cap = 3, smooth = 0) {
  if (smooth) pts = new THREE.CatmullRomCurve3(pts).getPoints(smooth);
  const rings = [], t = v3(), x = v3(), y = v3(); let px = null;
  for (let i = 0; i < pts.length; i++) {
    t.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize();
    if (!px) px = Math.abs(t.y) < .9 ? v3(0, 1, 0) : v3(1, 0, 0);
    x.copy(px).addScaledVector(t, -px.dot(t)).normalize(); px = x.clone(); y.crossVectors(t, x);
    rings.push({ p: pts[i], x: x.clone(), y: y.clone(), rx: typeof r === 'function' ? r(i / (pts.length - 1)) : r });
  }
  return loft(g, rings, seg, cap);
}
const wire = (g, a, b, sag, r = .012, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push(v3().lerpVectors(a, b, t).add(v3(0, -sag * 4 * t * (1 - t), 0))); } return tube(g, p, r, 5, 0); };
// Drehkörper um die y-Achse. prof: [[r,y],...] von unten nach oben
function lathe(g, prof, seg = 16, k = .01) {
  if (LODK < 1) { seg = Math.max(5, Math.round(seg * LODK)); k = 9; }
  const n = prof.length, N = []; for (let i = 0; i < n - 1; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; N.push([dy / l, -dr / l, l]); }
  for (let i = 0; i < n - 1; i++) {
    const s = N[i], a = prof[i], b = prof[i + 1], soft = (o) => o && o[0] * s[0] + o[1] * s[1] > .75, m = o => { const x = o[0] + s[0], y = o[1] + s[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const n0 = soft(N[i - 1]) ? m(N[i - 1]) : s, n1 = soft(N[i + 1]) ? m(N[i + 1]) : s, e0 = soft(N[i - 1]) ? 0 : 1, e1 = soft(N[i + 1]) ? 0 : 1;
    const ts = s[2] > 3 * k ? [[0, e0], [k / s[2], 0], [1 - k / s[2], 0], [1, e1]] : [[0, e0], [1, e1]]; let prev = null;
    for (const [t, e] of ts) { const r = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), nr = lerp(n0[0], n1[0], t), ny = lerp(n0[1], n1[1], t), row = [];
      for (let j = 0; j <= seg; j++) { const w = j / seg * TAU, c = Math.cos(w), d = Math.sin(w); row.push(g.v(c * r, y, d * r, c * nr, ny, d * nr, e)); }
      if (prev) for (let j = 0; j < seg; j++) g.q(prev[j + 1], prev[j], row[j], row[j + 1]); prev = row; }
  }
  return g;
}
// Fels: Kugel, von Ebenen abgeschnitten und verrauscht
function rockGeo(detail, cuts, rough, seed, sq = [1, .8, 1]) {
  const s = new THREE.IcosahedronGeometry(1, detail), a = s.attributes.position, map = new Map(), P = [], I = [];
  for (let i = 0; i < a.count; i++) { const k = [a.getX(i), a.getY(i), a.getZ(i)].map(x => Math.round(x * 1e4)).join(); let j = map.get(k); if (j === undefined) { j = P.length; map.set(k, j); P.push(v3().fromBufferAttribute(a, i).normalize()); } I.push(j); }
  const pl = []; for (let i = 0; i < cuts; i++) pl.push([v3(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize(), rr(.5, .86)]);
  for (const p of P) { const o = p.clone(); for (const [n, d] of pl) { const t = p.dot(n); if (t > d) p.addScaledVector(n, d - t); } p.multiplyScalar(1 + rough * fbm3(o.x * 2 + seed, o.y * 2, o.z * 2, 4) + rough * .5 * Math.abs(noise3(o.x * 5, o.y * 5 + seed, o.z * 5))); p.x *= sq[0]; p.y *= sq[1]; p.z *= sq[2]; }
  const N = P.map(() => v3()), A = v3(), B = v3(); for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [P[I[i]], P[I[i + 1]], P[I[i + 2]]]; A.subVectors(y, x).cross(B.subVectors(z, x)); for (let j = 0; j < 3; j++) N[I[i + j]].add(A); }
  N.forEach(n => n.normalize()); const E = P.map(() => [0, 0]);
  for (let i = 0; i < I.length; i += 3) for (let j = 0; j < 3; j++) { const u = I[i + j], w = I[i + (j + 1) % 3]; A.subVectors(P[u], P[w]).normalize(); E[u][0] += N[u].dot(A); E[u][1]++; }
  const g = new Geo(); P.forEach((p, i) => g.v(p.x, p.y, p.z, N[i].x, N[i].y, N[i].z, clamp((E[i][0] / Math.max(1, E[i][1]) - .12) * 4))); g.I = I; return g.build();
}
const _loft = loft, _tube = tube;
