// ───────────────────────── 5. Partikel, Lichtblitze, Einschüsse, Explosionen ─────────────────────────
const PMAX = 1500, PP = []; for (let i = 0; i < PMAX; i++) PP.push({ on: false, p: v3(), v: v3(), c: [1, 1, 1] }); let pCur = 0;
const pGeo = new THREE.InstancedBufferGeometry(); pGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); pGeo.setIndex([0, 1, 2, 0, 2, 3]);
const PA = {}; for (const [n, k] of [['iP', 3], ['iA', 4], ['iC', 4], ['iV', 4]]) { PA[n] = new THREE.InstancedBufferAttribute(new Float32Array(PMAX * k), k).setUsage(THREE.DynamicDrawUsage); pGeo.setAttribute(n, PA[n]); }
const pU = { ...camU, tPf: { value: null }, tSh: volU.tSh, sM: volU.sM, uSun: skyU.uSun, uDens: volU.uDens, uStorm: skyU.uStorm, uGold: skyU.uGold, uFl: { value: v3(0, -99, 0) }, uFlC: { value: v3() } };
const pMat = new THREE.ShaderMaterial({ uniforms: pU, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `#include <packing>
  attribute vec3 iP;attribute vec4 iA,iC,iV;uniform sampler2D tSh;uniform mat4 sM;varying vec2 q;varying vec4 vC;varying vec4 vI;varying vec3 vV;varying float vS;
  void main(){vec4 c=viewMatrix*vec4(iP,1.);q=position.xy;vI=vec4(iA.z,iA.w,iV.w,iA.y);vC=iC;vec3 o;
   if(iA.z>4.5||iA.z>1.5&&iA.z<2.5){vec3 a=(viewMatrix*vec4(iV.xyz,0.)).xyz;vec3 s=normalize(cross(a,c.xyz)+1e-6);float w=max(iA.x,-c.z*(iA.z>4.5?.0017:.0011));o=a*position.y*.5+s*position.x*w;}
   else{float k=cos(iA.y),l=sin(iA.y);o=vec3(position.x*k-position.y*l,position.x*l+position.y*k,0.)*iA.x;}
   if(iA.z>3.5)o*=clamp(-c.z*.85,.05,1.);vec3 v=c.xyz+o;vV=v;vec4 s=sM*vec4(iP,1.);vS=1.;if(iA.z<.5&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)vS=.18+.82*step(s.z-.003,unpackRGBAToDepth(texture2D(tSh,s.xy)));
   gl_Position=projectionMatrix*vec4(v,1.);}`,
  fragmentShader: DEPTHF + `uniform sampler2D tPf;uniform vec3 uSun,uFl,uFlC;uniform float uDens,uStorm,uGold;uniform mat4 viewMatrix_;varying vec2 q;varying vec4 vC;varying vec4 vI;varying vec3 vV;varying float vS;
  void main(){float zs=-vpos(vec2(.5),texture2D(tD,gl_FragCoord.xy/res).x).z,z=-vV.z;if(zs<z-.02)discard;float ty=vI.x,di=length(vV);vec3 vd=vV/di;vec3 L=(viewMatrix*vec4(uSun,0.)).xyz;
   float T=exp(-di*uDens*.62);vec3 fc=mix(vec3(.75,.8,.86),vec3(1.05,.58,.27)*(.34+.8*pow(max(dot(vd,L),0.),3.))+.06,uGold)*mix(1.,.42,uStorm);
   if(ty<.5){vec2 cell=vec2(mod(vI.y,2.),floor(vI.y*.5));vec4 t=texture2D(tPf,(q*.5+.5+cell)*.5);float er=vI.z;float a=smoothstep(er*.75,er*.75+.42,t.z)*vC.a;a*=clamp((zs-z)*1.6,0.,1.)*smoothstep(.08,.7,z);if(a<.004)discard;
     float k=cos(vI.w),l=sin(vI.w);vec2 n2=(t.xy*2.-1.)*1.5+q*.75;n2=vec2(n2.x*k-n2.y*l,n2.x*l+n2.y*k);vec3 n=normalize(vec3(n2,.8));float df=clamp(dot(n,L)*.62+.42,0.,1.);float tr=pow(max(dot(vd,L),0.),5.)*(1.-t.z*.75)*2.1;
     vec3 sc=mix(vec3(1.9),vec3(2.5,1.38,.60),uGold)*(1.-uStorm*.75);vec3 fl=(viewMatrix*vec4(uFl,1.)).xyz-vV;float fd=dot(fl,fl);vec3 c=vC.rgb*(sc*(df+tr)*vS+mix(vec3(.55,.6,.68),vec3(.24,.23,.27),uGold)+uFlC*(.5+.5*dot(n,normalize(fl)))/(1.+fd*.8));
     gl_FragColor=vec4(mix(fc,c,T)*a,a);}
   else if(ty<1.5){vec2 cell=vec2(mod(vI.y,2.),floor(vI.y*.5));vec4 t=texture2D(tPf,(q*.5+.5+cell)*.5);float er=vI.z;float h=t.z*1.15-er;float a=smoothstep(.0,.26,h)*vC.a*clamp((zs-z)*2.,0.,1.);if(a<.004)discard;float w=clamp(h*1.5,0.,1.);vec3 c=mix(vec3(.9,.16,.02),vec3(1.,.56,.14),smoothstep(0.,.45,w));c=mix(c,vec3(1.,.86,.52),smoothstep(.4,1.,w));float ag=clamp(er,0.,1.);c=mix(c,vec3(1.,.27,.035),ag*.75);gl_FragColor=vec4(c*vC.rgb*(.35+3.2*w*w)*mix(1.35,.16,ag)*a*T,a*(.35+.4*(1.-w)));}
   else if(ty<2.5){float a=(1.-q.x*q.x);a*=a*smoothstep(-1.,.7,q.y)*smoothstep(1.,.86,q.y);gl_FragColor=vec4(vC.rgb*a*vC.a*T,0.);}
   else if(ty<3.5){float r=dot(q,q);if(r>1.)discard;float a=(1.-r)*(1.-r);gl_FragColor=vec4(vC.rgb*a*vC.a*T*clamp((zs-z)*3.+.4,0.,1.),0.);}
   else if(ty>4.5){float w=1.-pow(abs(q.y),2.6);float r=abs(q.x)/max(w,.05);if(r>1.)discard;float a=smoothstep(1.,.72,r)*vC.a*clamp((zs-z)*6.+.3,0.,1.);float li=(.35+.9*max(0.,.45+q.x*L.x+L.y*.5));vec3 c=vC.rgb*li*mix(1.,1.9,uGold)+vec3(1.,.72,.5)*pow(max(0.,1.-abs(q.x+.35*L.x)*3.2),4.)*.16*w;gl_FragColor=vec4(mix(fc,c,T)*a,a);}
   else{vec2 g=abs(q);float a=step(max(g.x*1.1,g.y+g.x*.4),.8)*vC.a;if(a<.01)discard;gl_FragColor=vec4(mix(fc,vC.rgb*(.35+1.3*vS*max(0.,.4+q.x*L.x+q.y*L.y)),T)*a,a);}
  }`.replace('uniform mat4 viewMatrix_;', '') });
const pMesh = new THREE.Mesh(pGeo, pMat); pMesh.frustumCulled = false; fxScene.add(pMesh);
// ty: 0 Rauch, 1 Feuer, 2 Funke/Leuchtspur, 3 Glühen, 4 Krümel, 5 Blutfaden
function part(ty, p, v, life, s0, s1, col, a = 1, o = {}) { const q = PP[pCur]; pCur = (pCur + 1) % PMAX; q.on = true; q.ty = ty; q.p.copy(p); q.v.copy(v); q.t = 0; q.life = life; q.s0 = s0; q.s1 = s1; q.c = col; q.a = a; q.g = o.g || 0; q.dr = o.dr ?? .9; q.rot = o.rot ?? rnd() * TAU; q.vr = o.vr ?? rnr(-.4, .4); q.seed = rnd() * 4 | 0; q.len = o.len || .03; q.er = o.er ?? .55; q.fi = o.fi ?? .08; q.buoy = o.buoy || 0; q.bounce = o.bounce || 0; q.wind = o.wind ?? 1; q.drip = o.drip || 0; return q; }
const LIGHTS = []; function light(p, col, i, dur, o = {}) { const l = { p: p.clone(), col, i, t: 0, dur, ...o }; LIGHTS.push(l); return l; }
const WIND = v3(-.55, 0, .3), _d = v3(), _k = v3(), _o = v3(); const _order = [];
function updateParts(dt) {
  _order.length = 0; const cp = camera.position;
  for (const q of PP) { if (!q.on) continue; q.t += dt; if (q.t >= q.life) { q.on = false; continue; }
    const k = Math.exp(-q.dr * dt); q.v.multiplyScalar(k); q.v.y += (q.buoy - q.g) * dt; q.p.addScaledVector(q.v, dt); if (q.ty < 2) q.p.addScaledVector(WIND, dt * q.wind * Math.min(1, q.t)); q.rot += q.vr * dt;
    if (q.bounce) { const y = groundY(q.p.x, q.p.z) + .015; if (q.p.y < y) { q.p.y = y; if (q.drip) { q.on = false; if (rnd() < .55) dec.blood.add(q.p, gNorm(q.p.x, q.p.z, _k), rnr(.05, .15) * q.drip); continue; } q.v.y *= -.32; q.v.x *= .55; q.v.z *= .55; q.vr *= .3; } } q.d = _d.subVectors(q.p, cp).lengthSq(); _order.push(q); }
  _order.sort((a, b) => b.d - a.d); let n = 0; const P = PA.iP.array, A = PA.iA.array, C = PA.iC.array, V = PA.iV.array;
  for (const q of _order) { const f = q.t / q.life, s = lerp(q.s0, q.s1, 1 - (1 - f) * (1 - f)), a = q.a * Math.min(1, f / q.fi) * (q.ty === 2 || q.ty >= 4 ? Math.min(1, (1 - f) * 3) : (1 - f) ** .9);
    P[n * 3] = q.p.x; P[n * 3 + 1] = q.p.y; P[n * 3 + 2] = q.p.z; A[n * 4] = s; A[n * 4 + 1] = q.rot; A[n * 4 + 2] = q.ty; A[n * 4 + 3] = q.seed; C[n * 4] = q.c[0]; C[n * 4 + 1] = q.c[1]; C[n * 4 + 2] = q.c[2]; C[n * 4 + 3] = a; V[n * 4] = q.v.x * q.len; V[n * 4 + 1] = q.v.y * q.len; V[n * 4 + 2] = q.v.z * q.len; V[n * 4 + 3] = q.ty === 1 ? f * 1.05 : f * q.er; n++; }
  pGeo.instanceCount = n; for (const k in PA) { PA[k].clearUpdateRanges(); PA[k].addUpdateRange(0, n * PA[k].itemSize); PA[k].needsUpdate = true; }
  // Lichter
  for (let i = LIGHTS.length - 1; i >= 0; i--) { const l = LIGHTS[i]; l.t += dt; if (l.dur && l.t > l.dur) { LIGHTS.splice(i, 1); continue; } const f = l.dur ? (1 - l.t / l.dur) ** 2 : 1; l.now = l.i * f * (l.flick ? .8 + .22 * Math.sin(U.uTime.value * 17 + l.p.x) * Math.sin(U.uTime.value * 23.7) + .1 * rnd() : 1); l.rank = l.now * (l.lamp ? .02 : 1) / (4 + l.p.distanceToSquared(cp)); }
  LIGHTS.sort((a, b) => b.rank - a.rank); let j = 0; for (const l of LIGHTS) { if (j >= 3) break; if (l.lamp) continue; const p = pLights[j++]; p.position.copy(l.p); p.color.setRGB(...l.col); p.intensity = l.now * (l.k ?? 1); } for (; j < 3; j++) pLights[j].intensity = 0;
  const g = LIGHTS.slice().sort((a, b) => b.now / (2 + b.p.distanceTo(cp)) - a.now / (2 + a.p.distanceTo(cp))); for (let i = 0; i < 8; i++) { const l = g[i]; if (l) { GL_.uL.value[i].set(l.p.x, l.p.y, l.p.z, 1); GL_.uLc.value[i].set(l.col[0], l.col[1], l.col[2]).multiplyScalar(l.now * (l.glow ?? 1) * .34); } else GL_.uLc.value[i].set(0, 0, 0); }
  const b = g[0]; if (b) { pU.uFl.value.copy(b.p); pU.uFlC.value.set(b.col[0], b.col[1], b.col[2]).multiplyScalar(b.lamp ? 0 : b.now * .12); } else pU.uFlC.value.set(0, 0, 0);
}
// Schwebender Staub direkt vor der Kamera
const moteGeo = new THREE.BufferGeometry(); { const n = 420, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = R(); moteGeo.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
const motes = new THREE.Points(moteGeo, new THREE.ShaderMaterial({ uniforms: { ...pU, uT: U.uTime, cP: volU.cP }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `uniform float uT,uStorm;uniform vec3 cP,uSun;uniform vec2 res;varying float a;varying float z;void main(){vec3 b=vec3(13.,7.,13.);float s=mix(1.,9.,uStorm);vec3 p=position*b+vec3(-uT*.42*s+sin(uT*.7+position.y*40.)*.25,sin(uT*.5+position.x*50.)*.2-uT*.03,uT*.22*s);p=mod(p-cP,b)-b*.5;vec4 v=viewMatrix*vec4(cP+p,1.);z=-v.z;float f=pow(max(dot(normalize(p),uSun),0.),3.);a=(.10+1.5*f)*smoothstep(6.4,3.,length(p))*smoothstep(.25,.8,z)*(.4+.6*fract(position.x*91.));gl_PointSize=clamp(res.y*.0042/max(z,.3)*(.5+fract(position.z*57.)),1.,7.);gl_Position=projectionMatrix*v;}`, fragmentShader: DEPTHF + `uniform float uGold;varying float a;varying float z;void main(){if(-vpos(vec2(.5),texture2D(tD,gl_FragCoord.xy/res).x).z<z)discard;vec2 q=gl_PointCoord*2.-1.;float r=1.-dot(q,q);if(r<0.)discard;gl_FragColor=vec4(vec3(1.,.64,.32)*a*r*.55*uGold,1.);}` })); motes.frustumCulled = false; fxScene.add(motes);

// Feste Trümmer und Hülsen mit einfacher Physik
class Pool { constructor(geoms, mat, n, sc) { this.m = new THREE.InstancedMesh(geoms, mat, n); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.a = Array.from({ length: n }, () => ({ p: v3(0, -50, 0), v: v3(), r: v3(), w: v3(), s: 0, t: 0, rest: true })); this.i = 0; this.sc = sc; for (let i = 0; i < n; i++) this.m.setMatrixAt(i, _m1.makeScale(0, 0, 0)); scene.add(this.m); }
  add(p, v, s, w = 14) { const o = this.a[this.i]; this.i = (this.i + 1) % this.a.length; o.p.copy(p); o.v.copy(v); o.r.set(rnd() * 6, rnd() * 6, rnd() * 6); o.w.set(rnr(-w, w), rnr(-w, w), rnr(-w, w)); o.s = s; o.t = 0; o.rest = false; o.n = 0; return o; }
  step(dt, cb) { let d = false; this.a.forEach((o, i) => { if (o.rest) return; d = true; o.t += dt; o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); o.r.addScaledVector(o.w, dt); const y = floorY(o.p.x, o.p.z, o.p.y, .12) + o.s * this.sc; if (o.p.y < y) { o.p.y = y; if (Math.abs(o.v.y) > 1.1) { if (o.n++ < 1) cb?.(o); o.v.y *= -.34; o.v.x *= .55; o.v.z *= .55; o.w.multiplyScalar(.5); } else { o.rest = true; if (this.flat) o.r.x = PI / 2; } } this.m.setMatrixAt(i, _m1.compose(o.p, _q.setFromEuler(_e.set(o.r.x, o.r.y, o.r.z)), _s.setScalar(o.s))); }); if (d) this.m.instanceMatrix.needsUpdate = true; } }
let chunks, shells, dec = {};
// Abdruck auf Flächen: Farbe und Tiefe kommen aus einer Höhenkarte (x,y = Normale, z = Deckkraft, w = Höhe)
const RCOL = {
  sand: 'mix(vec3(.085,.048,.024),vec3(.66,.43,.235),smoothstep(.16,.86,h))', dirt: 'mix(vec3(.055,.036,.022),vec3(.56,.36,.19),smoothstep(.05,.8,h))', conc: 'mix(vec3(.022,.019,.016),mix(vec3(.50,.42,.33),vec3(.16,.13,.10),smoothstep(.62,.8,h)),smoothstep(.06,.34,h))',
  metal: 'mix(vec3(.006),mix(vec3(.62,.58,.52),vec3(.10,.085,.07),smoothstep(.55,.8,h)),smoothstep(.05,.3,h))', wood: 'mix(vec3(.02,.014,.01),vec3(.46,.31,.17),smoothstep(.1,.6,h))', blood: 'mix(vec3(.112,.0040,.0022),vec3(.030,.0015,.0009),smoothstep(.1,.85,h))',
};
function reliefMat(tex, col, o = {}) {
  const m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: o.off ?? -3, polygonOffsetUnits: o.off ?? -3, roughness: o.rough ?? .95, metalness: 0 }), t = { value: tex };
  m.onBeforeCompile = s => { s.uniforms.tK = t; s.uniforms.uLayers = U.uLayers;
    s.vertexShader = 'attribute float iF;varying float vF;varying vec2 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=iF;vQ=uv;');
    s.fragmentShader = 'varying float vF;varying vec2 vQ;uniform sampler2D tK;uniform float uLayers;vec4 kT;\n' + BUMPN + s.fragmentShader.replace('#include <color_fragment>', `kT=texture2D(tK,vQ);{float h=kT.w;diffuseColor=vec4(${RCOL[col]},kT.z*vF*uLayers);if(diffuseColor.a<.01)discard;}`).replace('#include <normal_fragment_maps>', `normal=bumpN(-vViewPosition,normal,vQ,(kT.xy*2.-1.)*${(o.bump ?? 1).toFixed(2)});`); };
  m.customProgramCacheKey = () => 'rel' + col + (o.bump ?? 1); return m;
}
const _dx = v3(), _dy = v3(), _dz = v3(), ZERO = new M4().makeScale(0, 0, 0);
class Decals {
  constructor(mat, n) { const g = new THREE.PlaneGeometry(1, 1); this.f = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); g.setAttribute('iF', this.f); this.m = new THREE.InstancedMesh(g, mat, n); this.n = n; this.i = 0; this.top = 0; this.m.count = 0; this.m.receiveShadow = true; this.m.frustumCulled = false; this.m.renderOrder = 5; for (let i = 0; i < n; i++) this.m.setMatrixAt(i, ZERO); scene.add(this.m); }
  // dir gibt an, wohin die Oberkante zeigt (Fußspitze, Fahrtrichtung). Ohne dir wird zufällig gedreht.
  add(p, n, s, dir, fade = 1) {
    _dz.copy(n).normalize(); if (dir) _dy.copy(dir); else _dy.set(rnd() - .5, rnd() - .5, rnd() - .5); _dy.addScaledVector(_dz, -_dy.dot(_dz)); if (_dy.lengthSq() < 1e-6) _dy.set(_dz.z, _dz.x, _dz.y).addScaledVector(_dz, -_dz.x * _dz.z - _dz.y * _dz.x - _dz.z * _dz.y); _dy.normalize(); _dx.crossVectors(_dy, _dz);
    const [sx, sy] = Array.isArray(s) ? s : [s, s], i = this.i; _m1.makeBasis(_dx.multiplyScalar(sx), _dy.multiplyScalar(sy), _dz).setPosition(p.x + n.x * .006, p.y + n.y * .006, p.z + n.z * .006); this.m.setMatrixAt(i, _m1); this.f.array[i] = fade; this.touch(i); this.i = (i + 1) % this.n; this.top = Math.max(this.top, i + 1); this.m.count = this.top; return i;
  }
  // Denselben Abdruck größer noch einmal setzen. i < 0 legt ihn neu an.
  redo(i, p, n, s, dir) { if (i < 0) return this.add(p, n, s, dir); const o = this.i, t = this.top; this.i = i; this.add(p, n, s, dir); this.i = o; this.top = t; this.m.count = t; return i; }
  touch(i) { this.m.instanceMatrix.addUpdateRange(i * 16, 16); this.m.instanceMatrix.needsUpdate = true; this.f.addUpdateRange(i, 1); this.f.needsUpdate = true; }
  wipe(x, z, r) { const A = this.m.instanceMatrix.array; for (let i = 0; i < this.top; i++) { const dx = A[i * 16 + 12] - x, dz = A[i * 16 + 14] - z; if (dx * dx + dz * dz < r * r) { this.m.setMatrixAt(i, ZERO); this.touch(i); } } }
  clear() { for (let i = 0; i < this.top; i++) this.m.setMatrixAt(i, ZERO); this.i = this.top = this.m.count = 0; this.m.instanceMatrix.needsUpdate = true; }
}
const gNorm = (x, z, o = v3()) => o.set(groundY(x - .25, z) - groundY(x + .25, z), .5, groundY(x, z - .25) - groundY(x, z + .25)).normalize();
const FXT = {
  puff: `vec2 c=floor(u*2.),q=fract(u*2.)*2.-1.;float s=c.x+c.y*2.;float r=length(q);vec2 w=vec2(fbm(q*1.6+s*11.+20.,512.,4),fbm(q*1.6+s*7.+50.,512.,4));float n=fbm(q*2.4+w*1.5+s*5.+30.,512.,6);float d=clamp(1.18-r*1.28+n*.95,0.,1.);d*=smoothstep(1.,.72,r);return vec4(d*.55+n*.25,d,0,1);`,
  // Einschussloch in Putz: Trichter, abgeplatzter Rand, Risse
  conc: `vec2 q=u*2.-1.;float a=atan(q.y,q.x),r=length(q);float n=fbm(q*3.+9.,99.,4);float e=r*(1.+.35*fbm(vec2(cos(a),sin(a))*1.7+20.,99.,3))+n*.13;float hole=smoothstep(.09,.20,e),chip=smoothstep(.36,.50,e);float cr=(1.-smoothstep(.0,.05+.03*r,abs(sin(a*2.5+n*3.+1.)*r*.6+n*.10)))*smoothstep(.86,.4,r)*step(.3,e);float h=.34*hole+.22*smoothstep(.12,.36,e)+.44*chip;h-=cr*.34*chip;float al=max(1.-smoothstep(.40,.56,e),max(cr*.8,(1.-smoothstep(.3,.95,r+n*.3))*.28));return vec4(h,al,0,1);`,
  metal: `vec2 q=u*2.-1.;float r=length(q),a=atan(q.y,q.x);float n=fbm(q*4.+9.,99.,3);float e=r+n*.05+.03*sin(a*7.);float h=smoothstep(.12,.20,e)*.45+smoothstep(.34,.5,e)*.5+.25*exp(-pow((e-.27)/.05,2.));return vec4(h,max(1.-smoothstep(.36,.46,e),(1.-smoothstep(.3,.9,r+n*.4))*.4),0,1);`,
  dirt: `vec2 q=u*2.-1.;float r=length(q);float n=fbm(q*3.+30.,99.,5),e=r+n*.22;float h=smoothstep(.0,.42,e)*.62+.42*exp(-pow((e-.52)/.13,2.))+n*.18;return vec4(h,1.-smoothstep(.55,.88,e),0,1);`,
  wood: `vec2 q=u*2.-1.;float n=fbm(vec2(q.x*7.+20.,q.y*1.4+9.),99.,4);float e=length(q*vec2(1.5,.72))+n*.22;return vec4(smoothstep(.08,.42,e)+n*.3,1.-smoothstep(.38,.6,e),0,1);`,
  burn: `vec2 q=u*2.-1.;float r=length(q),a=atan(q.y,q.x);float n=fbm(vec2(a*2.5+9.,r*1.5+4.),99.,5);float d=smoothstep(1.,.12,r+n*.6);return vec4(vec3(.018,.015,.012),d*.93);`,
  // Stiefelsohle mit Profil: Ballen, Absatz, Rillen, aufgeworfener Rand
  boot: `vec2 q=(u*2.-1.)*vec2(.62,1.16);float n=fbm(q*5.+9.,99.,4);float w=.255-.055*smoothstep(-.1,-.55,q.y);float a=length(vec2(q.x/w,(q.y-.42)/.50));float b=length(vec2(q.x/(w*.86),(q.y+.62)/.30));float m=min(length(vec2(q.x/(w*.66),(q.y+.18)/.42))+.06,min(a,b));float e=m+n*.09;float inn=1.-smoothstep(.86,1.02,e);float tr=smoothstep(-.15,.35,sin(q.y*46.+abs(q.x)*22.))*smoothstep(.98,.80,m);tr*=step(.06,abs(q.y+.29));float h=.72-inn*(.60-.30*tr)+.26*exp(-pow((e-1.14)/.10,2.))+n*.12;return vec4(h,(1.-smoothstep(1.22,1.5,e))*.95,0,1);`,
  // Kettenglied
  track: `vec2 q=u*2.-1.;float n=fbm(q*4.+50.,99.,4);float ex=max(abs(q.x)+n*.05,0.);float inn=1.-smoothstep(.84,.90,ex);float bar=smoothstep(.0,.5,sin(u.y*6.2832*4.+n*.7));bar*=smoothstep(.05,.09,abs(abs(q.x)-.42));float h=.74-inn*(.62-.42*bar)+.22*exp(-pow((ex-.94)/.035,2.))+n*.12;return vec4(h,smoothstep(1.,.95,ex)*smoothstep(1.,.90,abs(q.y)+n*.05)*.92,0,1);`,
  // Blut: Spritzer mit Tropfen und Fahnen, dazu eine glatte Lache
  blood: `vec2 q=u*2.-1.;float n=fbm(q*2.6+13.,99.,5);float r=length(q),a=atan(q.y,q.x);float ray=pow(abs(gn(vec2(a*3.2+40.,3.),99.)),1.4)*1.5;float e=r+n*.55-ray*.42;float m=1.-smoothstep(.26,.31,e);vec4 v=vor(u*13.,13.);float dr=(1.-smoothstep(.10+.24*v.w,.14+.26*v.w,v.x))*step(.52,v.z)*smoothstep(1.,.45,r+n*.2);vec4 v2=vor(u*31.,31.);dr=max(dr,(1.-smoothstep(.18,.3,v2.x))*step(.72,v2.z)*smoothstep(.98,.3,r));float al=max(m,dr);return vec4(.5+n*.6-.35*al,al*.96,0,1);`,
  // Gerichteter Spritzer: unten der Einschlag, nach oben hin auseinandergezogene Tropfen
  spray: `vec2 q=u*2.-1.;float y=u.y,n=fbm(q*3.+21.,99.,5),x=q.x/(.12+.78*y);float cone=smoothstep(1.,.62,abs(x)+n*.35)*smoothstep(1.,.80,y+n*.12)*smoothstep(0.,.05,y);vec4 v=vor(vec2(u.x*13.,u.y*4.6),99.);float dr=(1.-smoothstep(.10+.22*v.w,.14+.24*v.w,v.x))*step(.30+.42*y,v.z)*cone;vec4 v2=vor(vec2(u.x*34.,u.y*13.),99.);dr=max(dr,(1.-smoothstep(.16,.28,v2.x))*step(.55+.2*y,v2.z)*cone);float st=fbm(vec2(q.x*13./(.35+y),y*1.6+5.),99.,4);float m=(1.-smoothstep(.30,.36,length(vec2(q.x*1.5,(y-.17)*2.4))+n*.42));m=max(m,smoothstep(.16,.24,st+.20-y*.42)*cone*smoothstep(.72,.35,y));float al=max(m,dr);return vec4(.5+n*.6-.35*al,al*.96,0,1);`,
  // Läuft an der Wand herunter: oben breit, unten Nasen mit dickem Tropfen
  run: `float t=1.-u.y,al=0.,h=.5;for(int i=0;i<7;i++){float f=float(i),r=h21(vec2(f,3.)),l=.22+.76*h21(vec2(f,7.))*(1.-.5*abs(f-3.)/3.),c=(f+.5+(r-.5)*.8)/7.+.012*gn(vec2(t*5.+f*9.,f),99.),w=.010+.013*r;if(h21(vec2(f,11.))>.82)continue;float d=abs(u.x-c);float a=(1.-smoothstep(w*.7,w,d*(1.+.5*t)))*step(t,l);float b=1.-smoothstep(.8,1.,length(vec2(d/(w*1.7),(t-l)/.035)));a=max(a,b);al=max(al,a);h=min(h,.5-.4*a);}float n=fbm(u*vec2(9.,30.)+5.,99.,4);al=max(al,(1.-smoothstep(.02,.07,t+n*.06+abs(u.x-.5)*.10)));return vec4(h+n*.25,al*.94,0,1);`,
  // Sohle, die durch Blut gelaufen ist
  bsole: `vec2 q=(u*2.-1.)*vec2(.62,1.16);float n=fbm(q*7.+9.,99.,5);float w=.255-.055*smoothstep(-.1,-.55,q.y);float a=length(vec2(q.x/w,(q.y-.42)/.50));float b=length(vec2(q.x/(w*.86),(q.y+.62)/.30));float m=min(length(vec2(q.x/(w*.62),(q.y+.18)/.42))+.10,min(a,b));float inn=1.-smoothstep(.88,.98,m+n*.10);float tr=smoothstep(-.1,.25,sin(q.y*46.+abs(q.x)*22.));float al=inn*mix(.18,1.,tr)*smoothstep(-.42,.05,n+.12);return vec4(.45+n*.5,al*.92,0,1);`,
  pool: `vec2 q=u*2.-1.;float n=fbm(q*1.7+33.,99.,4);float e=length(q)+n*.42;float m=1.-smoothstep(.62,.70,e);float n2=fbm(q*5.+70.,99.,5);return vec4(.30+n2*.55+.42*smoothstep(.44,.68,e)-.25*(1.-smoothstep(.0,.5,e)),m*.97,0,1);`,
};
function makeFx() {
  pU.tPf.value = bake(512, FXT.puff, .008);
  const rel = (k, b) => bake(256, FXT[k], b), K = Q.part < .6 ? .5 : 1, D = (n, m) => new Decals(m, n * K | 0), burn = bake(256, FXT.burn, 0);
  dec.conc = D(1400, reliefMat(rel('conc', .010), 'conc', { bump: 1.2 })); dec.metal = D(400, reliefMat(rel('metal', .008), 'metal', { rough: .5 })); dec.dirt = D(700, reliefMat(rel('dirt', .012), 'dirt', { bump: 1.2 })); dec.wood = D(200, reliefMat(rel('wood', .008), 'wood'));
  dec.burn = new Decals(new THREE.MeshStandardMaterial({ map: burn, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .95 }), 60); dec.burn.m.renderOrder = 4;
  dec.boot = D(1100, reliefMat(rel('boot', .010), 'sand', { bump: 1.3, off: -2 })); dec.track = D(1100, reliefMat(rel('track', .010), 'sand', { bump: 1.2, off: -2 })); dec.boot.m.renderOrder = dec.track.m.renderOrder = 3;
  const bt = rel('blood', .004); dec.blood = D(700, reliefMat(bt, 'blood', { rough: .74, bump: .6, off: -4 })); dec.pool = new Decals(reliefMat(rel('pool', .003), 'blood', { rough: .17, bump: .5, off: -4 }), 44);
  dec.spray = D(260, reliefMat(rel('spray', .004), 'blood', { rough: .78, bump: .6, off: -4 })); dec.run = D(90, reliefMat(rel('run', .004), 'blood', { rough: .60, bump: .7, off: -5 })); dec.sole = D(320, reliefMat(rel('bsole', .002), 'blood', { rough: .34, bump: .4, off: -5 })); for (const k of BLUTD) dec[k].m.renderOrder = 6;
  chunks = new Pool(rockGeo(1, 6, .15, 4), worldMat('rock'), 150, .5); for (let i = 0; i < 150; i++) chunks.m.setColorAt(i, _c.setRGB(.42, .34, .26));
  const s = new Geo(); s.col(0xc08a3a); lathe(s, [[0, -.5], [.10, -.5], [.10, -.44], [.085, -.42], [.105, -.38], [.10, .22], [.065, .34], [.065, .5], [.05, .5], [.05, .3]], 9, .02); shells = new Pool(s.build(), new THREE.MeshStandardMaterial({ color: 0xd09a48, metalness: 1, roughness: .28 }), 70, .1); shells.flat = true;
}
const rdir = (n, sp) => _d.set(n.x + rnr(-sp, sp), n.y + rnr(-sp, sp), n.z + rnr(-sp, sp)).normalize().clone();
const PDUST = [.62, .46, .31], PCONC = [.60, .52, .43], PSMOKE = [.10, .088, .08], PDARK = [.045, .04, .038];
function impact(p, n, mat, big = 1) {
  const d = p.distanceTo(camera.position), k = (d < 25 ? 1 : .55) * Q.part;
  if (mat === 'metal') { for (let i = 0; i < 9 * k; i++) part(2, p, rdir(n, .8).multiplyScalar(rnr(2, 9)), rnr(.12, .45), .006, .003, [9, 4.6, 1.6], 1, { g: 12, dr: 1.2, len: .035, bounce: 1 }); light(p, [1, .6, .25], 1.6, .07); part(0, p, rdir(n, .3).multiplyScalar(.7), .7, .04, .26, [.4, .36, .32], .4); dec.metal.add(p, n, rnr(.07, .10)); }
  else { const c = mat === 'dirt' || mat === 'sand' ? PDUST : mat === 'wood' ? [.42, .3, .2] : PCONC; for (let i = 0; i < 4 * k; i++) part(0, p, rdir(n, .35).multiplyScalar(rnr(.5, 3.4)), rnr(.7, 1.7), .05, rnr(.32, .75) * big, c, rnr(.45, .75), { dr: 3.4, er: .8 }); if (mat === 'dirt') part(0, p, v3(n.x, n.y, n.z).multiplyScalar(4.4), .8, .06, .34, c, .8, { dr: 4 }); for (let i = 0; i < 7 * k; i++) part(4, p, rdir(n, .75).multiplyScalar(rnr(1.4, 5.5)), rnr(.5, 1.1), rnr(.006, .02), .01, c.map(x => x * .7), 1, { g: 11, dr: .3, vr: rnr(-14, 14), bounce: 1 }); if (mat === 'dirt') dec.dirt.add(p, n, rnr(.16, .30)); else if (mat === 'sand') dec.dirt.add(p, n, rnr(.06, .09)); else if (mat === 'wood') dec.wood.add(p, n, rnr(.09, .14), UP); else dec.conc.add(p, n, rnr(.22, .40) * big); }
}
function fire(p, s, dt, o) { o.a = (o.a || 0) + dt * 11 * Q.part; while (o.a > 1) { o.a--; const q = _o.set(p.x + rnr(-.6, .6) * s, p.y + rnr(-.1, .2), p.z + rnr(-.6, .6) * s).clone(); part(1, q, v3(rnr(-.2, .2), rnr(.7, 1.5), rnr(-.2, .2)), rnr(.5, .95), .22 * s, .55 * s, [2.2, 1.8, 1.4], .85, { dr: .4, buoy: 1.4, fi: .2 }); if (rnd() < .42) part(0, q.setY(q.y + .7 * s), v3(rnr(-.15, .15), rnr(1.4, 2.2), rnr(-.15, .15)), rnr(4.5, 7), .4 * s, 2.7 * s, PDARK, .62, { dr: .1, buoy: .1, er: .7, wind: 1.5, vr: rnr(-.25, .25) }); if (rnd() < .16) part(2, q, v3(rnr(-.5, .5), rnr(1.5, 3.2), rnr(-.5, .5)), rnr(.8, 1.8), .007, .004, [7, 2.6, .6], 1, { dr: .3, buoy: .4, len: .03 }); } }
const FIRES = [];
let shake = 0;
function explode(p, r = 5, o = {}) {
  if (NET.on && !o.net && !o.fake) { if (NET.cl) return; NET.boom(p, r, o); } if (o.burn !== 0) NET.digs?.push([r2(p.x), r2(p.y), r2(p.z), r2(r)]);
  const k = Q.part, d = p.distanceTo(camera.position); let g = groundY(p.x, p.z); if (o.burn !== 0 && p.y - g < 1.6) { for (const n of ['boot', 'track', 'dirt', ...BLUTD]) dec[n].wipe(p.x, p.z, r * .42); for (let i = LAKEN.length - 1; i >= 0; i--) if (Math.hypot(LAKEN[i].x - p.x, LAKEN[i].z - p.z) < r * .42) LAKEN.splice(i, 1); dig(p.x, p.z, r * .30, r * .065); g = groundY(p.x, p.z); }
  if (o.burn !== 0) { if (p.y - g < 2.2) dec.burn.add(v3(p.x, g + .05, p.z), gNorm(p.x, p.z), r * 1.05); for (let i = 0; i < 7; i++) { const w = rdir(v3(0, .15, 0), 1); if (rayWorld(p, w, r * .55, false) && Math.abs(HIT.n.y) < .5 && !HIT.col?.dyn) { const q = v3().copy(p).addScaledVector(w, HIT.t), n = HIT.n.clone(); if (i < 2) dec.burn.add(q, n, r * .5); dec.conc.add(q, n, rnr(.35, .9)); } } }
  light(v3(p.x, p.y + .8, p.z), [1, .58, .24], 260, .5, { glow: .34 }); part(3, p, v3(), .11, r * .4, r * .9, [7, 3.9, 1.7], 1, { fi: .01 });
  for (let i = 0; i < 26 * k; i++) { const v = rdir(v3(0, .55, 0), .9), s = rnr(2, 9) * r / 5; part(1, _o.copy(p).addScaledVector(v, .3).clone(), v.multiplyScalar(s), rnr(.45, 1.25), .5 * r / 5, rnr(1.2, 2.3) * r / 5, [3.4, 2.7, 2.1], 1, { dr: 3.2, buoy: 2.4, fi: .03, vr: rnr(-1, 1) }); }
  for (let i = 0; i < 24 * k; i++) { const v = rdir(v3(0, .9, 0), .8); part(0, _o.copy(p).addScaledVector(v, .8).clone(), v.multiplyScalar(rnr(1.5, 7) * r / 5), rnr(3.4, 7.5), .7 * r / 5, rnr(2.2, 4.2) * r / 5, i % 3 ? PSMOKE : [.24, .19, .15], .88, { dr: 1.9, buoy: .75, er: .72, fi: .05, vr: rnr(-.4, .4), wind: 1.4 }); }
  for (let i = 0; i < 20 * k; i++) { const a = i / 20 * TAU + rnd() * .3, v = v3(Math.cos(a), .10, Math.sin(a)); part(0, v3(p.x + v.x, g + .25, p.z + v.z), v.multiplyScalar(rnr(5, 12) * r / 5), rnr(1.8, 3.8), .5, rnr(1.6, 2.9) * r / 5, PDUST, .62, { dr: 2.7, buoy: .12, er: .7 }); }
  for (let i = 0; i < 46 * k; i++) part(2, p, rdir(v3(0, .7, 0), 1).multiplyScalar(rnr(5, 24)), rnr(.5, 1.6), .016, .006, [12, 5, 1.4], 1, { g: 9, dr: .8, len: .034, bounce: 1 });
  for (let i = 0; i < 24; i++) chunks.add(_o.copy(p).add(v3(rnr(-.5, .5), .2, rnr(-.5, .5))), rdir(v3(0, 1, 0), .9).multiplyScalar(rnr(4, 13)), .035 + .13 * rnd() ** 3); for (let i = 0; i < 26 * k; i++) part(4, p, rdir(v3(0, .8, 0), .9).multiplyScalar(rnr(4, 13)), rnr(1, 2.2), rnr(.015, .05), .02, [.3, .22, .15], 1, { g: 11, dr: .3, vr: rnr(-15, 15), bounce: 1 });
  shake = Math.min(1.6, shake + clamp(1.9 - d / 16, 0, 1.4) * (o.sh ?? 1)); snd.boom(p, r); if (!o.fake) blast(p, r, o);
}

// ── Spuren im Sand
function footprint(x, z, dx, dz, left, big = 1, own) {
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const s = left ? 1 : -1, px = x + dz * .10 * s, pz = z - dx * .10 * s, y = groundY(px, pz), fy = floorY(px, pz, y + .3, .3), hart = fy > y + .04;
  if (own && GORE) { for (const q of LAKEN) if (Math.hypot(q.x - px, q.z - pz) < q.r * .36) { own.bf = 11; break; } if (own.bf > 0) { own.bf--; dec.sole.add(v3(px, hart ? fy + .004 : y, pz), hart ? UP : gNorm(px, pz, _k), [.275 * s * big, .49 * big], v3(dx + dz * .10 * s, 0, dz - dx * .10 * s), Math.min(1, .12 + own.bf / 9)); } }
  if (hart) return false; dec.boot.add(v3(px, y, pz), gNorm(px, pz, _k), [.275 * s * big, .49 * big], v3(dx + dz * .10 * s, 0, dz - dx * .10 * s), Math.abs(px) < 7.3 ? rnr(.62, .85) : rnr(.85, 1)); return true;
}
// ── Blut. GORE: 0 aus, 1 normal, 2 brutal
const POOLS = [], RUNS = [], SPURTS = [], LAKEN = [], BLUTD = ['blood', 'pool', 'spray', 'run', 'sole'];
let GORE = 2;
const BLUTC = [.115, .0035, .003], BLUTH = [.145, .005, .004];
// Faden und Tropfen aus einem Punkt in eine Richtung
function drops(p, d, n, v0, v1, sp = .5, big = 1) { for (let i = 0; i < n; i++) { const v = rdir(d, sp).multiplyScalar(rnr(v0, v1)); v.y += rnr(0, 1.4); if (i % 3 && Q.part > .5) part(5, p, v, rnr(.5, 1.0), rnr(.005, .013) * big, .004, i % 2 ? BLUTC : BLUTH, 1, { g: 10.5, dr: .5, len: rnr(.018, .034), bounce: 1, drip: big, fi: .01 }); else part(4, p, v, rnr(.7, 1.3), rnr(.005, .017) * big, .006, BLUTC, 1, { g: 10.5, dr: .35, vr: 0, bounce: 1, drip: big, fi: .01 }); } }
// Liegt der Punkt noch auf derselben Fläche? Sonst hinge der Fleck an Mauerkanten in der Luft
const _w0 = v3(), _w1 = v3(), aufWand = (q, n, d, l) => rayWorld(_w0.copy(q).addScaledVector(n, .08).addScaledVector(d, l), _w1.copy(n).negate(), .16) && !(HIT.col?.top < _w0.y);
// Fleck auf der Fläche, die ein Spritzer in Richtung d trifft
function klecks(p, d, max, s, spray) {
  if (!rayWorld(p, d, max) || HIT.col?.dyn) return; const q = v3().copy(p).addScaledVector(d, HIT.t); if (HIT.col?.top < q.y) return; const n = HIT.n.clone(), k = 1.15 - HIT.t / max * .5, wand = Math.abs(n.y) < .45;
  if (spray) { const dir = v3().copy(d).addScaledVector(n, -d.dot(n)); if (dir.lengthSq() < .02) dir.set(rnd() - .5, wand ? .6 : 0, rnd() - .5); dir.normalize(); let L = s * k * rnr(1.1, 1.6); const sd = v3().crossVectors(n, dir); while (L > .15 && !(aufWand(q, n, dir, L * .8) && aufWand(q, n, sd, L * .26) && aufWand(q, n, sd, -L * .26))) L *= .6; if (L > .15) dec.spray.add(q.addScaledVector(dir, L * .34), n, [L * rnr(.55, .8), L], dir); q.addScaledVector(dir, -L * .34); } else { let S = s * k; if (wand) { const sd = v3().crossVectors(n, UP).normalize(); while (S > .12 && !(aufWand(q, n, UP, S * .4) && aufWand(q, n, sd, S * .4) && aufWand(q, n, sd, -S * .4))) S *= .6; } dec.blood.add(q, n, S); s = Math.min(s, S); }
  if (wand && GORE > 1 && s > .3 && q.y - groundY(q.x, q.z) > .5 && RUNS.length < 24) RUNS.push({ p: q.clone(), n, t: -rnr(0, .5), L: Math.min(q.y - groundY(q.x, q.z) - .05, rnr(.35, .95)), w: s * rnr(.40, .65), i: -1, v: rnr(1.6, 3.4) });
}
function bleed(p, d, head, k0 = 1) {
  if (!GORE) { for (let i = 0; i < 4 * Q.part; i++) part(0, p, rdir(_k.copy(d).negate(), .6).multiplyScalar(rnr(.4, 1.8)), rnr(.35, .8), .03, rnr(.14, .26), [.46, .36, .26], .55, { dr: 3, er: .8 }); return; }
  const B = GORE > 1, k = Math.max(.4, Q.part) * k0, n = (head ? 2 : 1) * (B ? 1.35 : 1), D = d.clone();
  for (let i = 0; i < (B ? 9 : 6) * k * n; i++) part(0, p, rdir(_k.copy(D).multiplyScalar(i % 3 ? 1 : -.5), .55).multiplyScalar(rnr(.5, 3.2)), rnr(.3, B ? .95 : .75), .02, rnr(.12, .30) * (head ? 1.4 : 1) * (B ? 1.2 : 1), B ? [.150, .0040, .003] : [.135, .004, .003], B ? .80 : .70, { dr: 3.6, er: .74, g: .8 });
  drops(p, D, 17 * k * n, 1, B ? 7 : 5.5, .55, B ? 1.25 : 1); drops(p, D.clone().negate(), 6 * k * n, .6, 3, .7);
  for (let i = 0; i < 2 + n; i++) klecks(p, rdir(D, .30), B ? 5.5 : 4.2, rnr(.35, .95) * (head ? 1.25 : 1), B && i < 2);
  const x = p.x + D.x * rnr(.1, .7), z = p.z + D.z * rnr(.1, .7); dec.blood.add(v3(x, groundY(x, z), z), gNorm(x, z), rnr(.3, .75)); if (B) { const a = v3(D.x, 0, D.z).normalize(), L = rnr(.8, 1.7) * (head ? 1.25 : 1), X = p.x + a.x * (L * .5 + .2), Z = p.z + a.z * (L * .5 + .2); if (floorY(X, Z, p.y, .3) < groundY(X, Z) + .1) dec.spray.add(v3(X, groundY(X, Z), Z), gNorm(X, Z), [L * rnr(.5, .75), L], a); }
  const c = p.distanceTo(camera.position); if (B && c < 3.4) { const f = 1 - c / 3.4; nass(.16 * f * n); if (c < 2.4) lens(.55 * f * n); }
}
// Blut an Händen und Waffe
function nass(k, max = .5) { if (GORE > 1) UG.uBl.value = Math.max(UG.uBl.value, Math.min(max, UG.uBl.value + k)); }
// Spritzer auf dem Bildschirm
function lens(k) { if (GORE < 2) return; if (finU.uBlut.value < .25) finU.uBs.value.set(rnd() * 40, rnd() * 40); finU.uBlut.value = Math.min(1, finU.uBlut.value + k); }
// Pulsierende Wunde: hängt am Knochen und spritzt im Herzschlag, bis nichts mehr kommt
function spurt(b, p, d, T = 2.2, k = 1) { if (GORE < 2 || p.distanceTo(camera.position) > 45) return; const i = b.boneAt(p), m = _m1.copy(b.bones[i].matrixWorld).invert(); if (SPURTS.length > 7) SPURTS.shift(); SPURTS.push({ b, i, p: p.clone().applyMatrix4(m), d: d.clone().transformDirection(m), t: 0, T, k, a: 0, id: b.lifeId }); }
function stepBlut(dt) {
  for (let i = SPURTS.length - 1; i >= 0; i--) { const q = SPURTS[i]; q.t += dt; if (q.t > q.T || !q.b.mesh.visible || q.id !== q.b.lifeId) { SPURTS.splice(i, 1); continue; } const f = 1 - q.t / q.T, pu = Math.max(0, Math.sin(q.t * 11.5)) ** 2; q.a += dt * (14 + 70 * pu) * f * Math.max(.4, Q.part) * q.k; if (q.a < 1) continue; const M = q.b.bones[q.i].matrixWorld, p = q.p.clone().applyMatrix4(M), d = q.d.clone().transformDirection(M); d.y += .25; while (q.a > 1) { q.a--; drops(p, d, 1, .5 + 1.6 * pu * f, 1.2 + 2.6 * pu * f, .16, 1.15); } }
  for (let i = RUNS.length - 1; i >= 0; i--) { const q = RUNS[i]; q.t += dt; if (q.t < 0) continue; const L = Math.max(.03, q.L * (1 - Math.exp(-q.t / q.v))), c = _o.copy(q.p); c.y -= L * .5 - .02; q.i = dec.run.redo(q.i, c, q.n, [q.w, L], UP); if (q.t > q.v * 4) RUNS.splice(i, 1); }
  UG.uBl.value = Math.max(0, UG.uBl.value - dt * .017); finU.uBlut.value = Math.max(0, finU.uBlut.value - dt * (.16 + finU.uBlut.value * .30));
}
// Tropfspur eines Verwundeten
function tropf(p, k = 1) { if (!GORE) return; const x = p.x + rnr(-.12, .12), z = p.z + rnr(-.12, .12), g = groundY(x, z), y = floorY(x, z, p.y + .3, .3); dec.blood.add(v3(x, Math.max(g, y), z), y > g + .03 ? UP : gNorm(x, z), rnr(.05, .17) * k); }
function poolAt(b) { if (!GORE || b.floor !== null) return; const J = b.J, h = b.kopf ? 1 : .6, w = b.kopf ? J.HT : J.N, x = w.x * h + J.P.x * (1 - h), z = w.z * h + J.P.z * (1 - h), y = floorY(x, z, J.P.y + .1, .2), s = GORE > 1 ? rnr(1.35, 2.15) : rnr(.95, 1.5); POOLS.push({ p: v3(x, y, z), n: y > groundY(x, z) + .03 ? UP.clone() : gNorm(x, z), t: 0, s, i: -1, d: v3(rnr(-1, 1), 0, rnr(-1, 1)) }); LAKEN.push({ x, z, r: s }); if (LAKEN.length > 40) LAKEN.shift(); }
function stepPools(dt) { stepBlut(dt); const T = GORE > 1 ? 6 : 3.2; for (let k = POOLS.length - 1; k >= 0; k--) { const q = POOLS[k]; q.t += dt; q.i = dec.pool.redo(q.i, q.p, q.n, Math.max(.02, q.s * (1 - Math.exp(-q.t / T))), q.d); if (q.t > T * 4) POOLS.splice(k, 1); } }
function blutWeg() { for (const k of BLUTD) dec[k]?.clear(); POOLS.length = RUNS.length = SPURTS.length = LAKEN.length = 0; UG.uBl.value = finU.uBlut.value = 0; }
