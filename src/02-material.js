// ───────────────────────── 2. Texturen und geschichtete Materialien ─────────────────────────
// Alle Texturen rechnet die Grafikkarte beim Start aus. Keine Fotos.
const NOISE = `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec2 gr(vec2 i,float per){float a=h21(mod(i,per)+per*1.7)*6.2832;return vec2(cos(a),sin(a));}
float gn(vec2 p,float per){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.),o=vec2(0,1);
 return mix(mix(dot(gr(i,per),f),dot(gr(i+o.yx,per),f-o.yx),u.x),mix(dot(gr(i+o.xy,per),f-o.xy),dot(gr(i+o.yy,per),f-o.yy),u.x),u.y)*1.5;}
float fbm(vec2 p,float per,int n){float a=.5,s=0.;for(int i=0;i<n;i++){s+=a*gn(p,per);p=p*2.+vec2(3,7);per*=2.;a*=.5;}return s;}
vec4 vor(vec2 p,float per){vec2 i=floor(p),f=p-i;float a=9.,b=9.;vec2 id=vec2(0);vec2 ra=vec2(0);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 r=g+h22(c+per)*.86+.07-f;float d=length(r);if(d<a){b=a;a=d;id=c;ra=r;}else if(d<b)b=d;}
 return vec4(a,b-a,h21(id+9.),h21(id+31.));}
`;
const quadGeo = new THREE.PlaneGeometry(2, 2), quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene(), quadMesh = new THREE.Mesh(quadGeo); quadMesh.frustumCulled = false; quadScene.add(quadMesh);
const FSV = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fsMat = (frag, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, ...extra });
function blit(mat, target) { quadMesh.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

const PRE = new Map(), NRM = new Map();
function bakeMats(body, bump = 0) {
  if (!PRE.has(body)) PRE.set(body, fsMat(NOISE + `vec4 M(vec2 u){${body}} void main(){gl_FragColor=M(vUv);}`));
  if (!NRM.has(bump)) NRM.set(bump, fsMat(`uniform sampler2D t;void main(){ivec2 s=textureSize(t,0),p=ivec2(vUv*vec2(s));
   #define H(X,Y) texelFetch(t,(p+ivec2(X,Y)+s)%s,0).r
   vec4 c=texelFetch(t,p,0);${bump ? `vec2 n=vec2(H(-1,0)-H(1,0),H(0,-1)-H(0,1))*float(s.x)*${bump.toFixed(4)};n/=sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,c.y,c.x);` : 'gl_FragColor=c;'}}`, { t: { value: null } }));
  return [PRE.get(body), NRM.get(bump)];
}
function bake(size, body, bump) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: 1000, wrapT: 1000, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), [m, n] = bakeMats(body, bump); blit(m, rt);
  const out = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  n.uniforms.t.value = rt.texture; blit(n, out); renderer.setRenderTarget(null); rt.dispose(); return out.texture;
}
// Übersetzt Shader im Hintergrund, damit der Ladebildschirm nicht einfriert
async function warm(mats) { const s = new THREE.Scene(); for (const m of new Set(mats)) s.add(new THREE.Mesh(quadGeo, m)); try { await renderer.compileAsync(s, quadCam); } catch (e) { console.warn(e); } }
// Kanäle: xy = Normale, z = Helligkeit, w = Höhe
const TEX = {
  tN: [1024, 0, `vec2 w=vec2(fbm(u*5.,5.,3),fbm(u*5.+2.5,5.,3));float cr=vor(u*9.+w*1.1,9.).y;float c2=vor(u*21.+w*2.6,21.).y;
    vec4 v=vor(u*13.+w*.25,13.);float pk=step(.62,v.z)*(1.-smoothstep(.05,.10+.3*v.w,v.x+.10*gn(u*90.,90.)));
    return vec4(.5+.75*fbm(u*4.,4.,7),.5+.8*fbm(u*7.+3.,7.,7),max(1.-smoothstep(0.,.035,cr),.7*(1.-smoothstep(0.,.04,c2))*step(.5,.5+fbm(u*3.,3.,3)*1.6)),pk);`],
  tPl: [1024, .0042, `float a=fbm(u*6.,6.,6),g=fbm(u*70.,70.,4);float s=fbm(vec2(u.x*5.,u.y*22.),5.,4);vec4 v=vor(u*48.,48.);float pit=step(.8,v.z)*(1.-smoothstep(.1,.34,v.x));
    return vec4(a*.9+s*.35+g*.35-pit*.35,.5+a*.45+g*.35-pit*.3,0,1);`],
  tBr: [1024, .011, `vec2 g=u*vec2(4.,8.);float r=floor(g.y);g.x+=.5*mod(r,2.);vec2 i=vec2(mod(floor(g.x),4.),r),f=fract(g);f+=.03*vec2(gn(u*24.,24.),gn(u*24.+5.,24.));
    vec2 e=min(f,1.-f)*vec2(2.,1.);float d=min(e.x,e.y),n=fbm(u*40.,40.,4);float b=smoothstep(.035,.13,d+n*.05);float id=h21(i+3.);
    return vec4(b*(.8+.25*id)+n*.35*b+n*.15,mix(.86,.32+.36*id+n*.3,b),0,1);`],
  tCo: [1024, .008, `float a=fbm(u*9.,9.,6);vec4 v=vor(u*34.+a,34.);vec4 w=vor(u*80.,80.);float st=smoothstep(.62,.1,v.x)*step(.35,v.z);float s2=smoothstep(.6,.1,w.x)*.4;
    return vec4(a*.9+st*.55*v.w+s2*.5,.5+a*.4+st*(v.w-.5)*.7+s2*(w.z-.5)*.5,0,1);`],
  tSa: [1024, .0062, `vec2 w=vec2(fbm(u*3.,3.,4),fbm(u*3.+1.5,3.,4));float y=u.y*30.+w.x*5.+u.x*4.;float rp=sin(y*6.2832*.5+w.y*4.);rp=pow(.5+.5*rp,1.6);float m=smoothstep(-.15,.3,fbm(u*4.+7.,4.,3));
    float g=fbm(u*120.,120.,3);vec4 v=vor(u*26.,26.);float pb=step(.74,v.z)*smoothstep(.12+.25*v.w,.0,v.x);vec4 v2=vor(u*70.,70.);float p2=step(.7,v2.z)*smoothstep(.36,.05,v2.x);
    return vec4(rp*.28*m+w.x*.5+g*.22+pb*1.3+p2*.42,.55+g*.4+w.y*.3-rp*.06*m+(pb*.55+p2*.35)*(v.w-.72),0,1);`],
  tAs: [1024, .0068, `float a=fbm(u*6.,6.,5);vec2 w=vec2(a,fbm(u*6.+3.,6.,5));float cr=vor(u*7.+w*.9,7.).y,c2=vor(u*19.+w*2.,19.).y;float k=max(1.-smoothstep(.0,.05,cr),(1.-smoothstep(0.,.07,c2))*step(.1,a));vec4 v=vor(u*110.,110.);float s=smoothstep(.6,.1,v.x);
    return vec4(a*.4+s*.32*v.z-k*.9,.42+a*.3+s*(v.w-.5)*.6-k*.36,0,1);`],
  tMe: [1024, .0016, `float a=fbm(u*5.,5.,5),g=fbm(u*90.,90.,3);float sc=0.;for(int i=0;i<3;i++){float f=float(i);vec2 q=u*mat2(1.,f-1.,1.-f,1.);float per=6.+f*4.;vec4 v=vor(vec2(q.x*per,q.y*per*9.),per*9.*4.);sc=max(sc,step(.86,v.z)*smoothstep(.1,.02,abs(v.x-.28)));}
    vec4 v=vor(u*60.+a,60.);return vec4(a*1.2+g*.5-sc*.9,.5+a*.4+g*.25+sc*.35,0,1);`],
  tCl: [512, .010, `vec2 g=u*110.;float wv=.5+.5*sin(g.x*6.2832)*sin(g.y*6.2832);vec2 w=vec2(fbm(u*3.,3.,4),fbm(u*3.+2.,3.,4));float wr=fbm(u*vec2(4.,7.)+w*1.6,28.,5);float fo=abs(gn(u*5.+w*2.,5.));
    return vec4(wv*.10+wr*1.1+fo*.7,.5+wr*.5+(wv-.5)*.2,0,1);`],
};
const U = { uBx: { value: Array.from({ length: 8 }, () => new THREE.Vector4(999, 999, 999, 999)) }, uBh: { value: new Float32Array(8) }, uTime: { value: 0 }, uLayers: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uTintM: { value: 0 }, uClay: { value: new THREE.Vector3(.46, .46, .46) }, uWear: { value: 1 }, uSoot: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -99, 0, .01)) } };
for (const k in TEX) U[k] = { value: null };
async function bakeAll(tick) { await warm(Object.values(TEX).flatMap(t => bakeMats(t[2], t[1]))); let i = 0; for (const k in TEX) { U[k].value = bake(TEX[k][0], TEX[k][2], TEX[k][1]); await tick?.(++i / 8); } }

const COMMON = `
varying vec3 vWp;varying vec3 vWn;varying float vEdge;
uniform sampler2D tN,tPl,tBr,tCo,tSa,tAs,tMe,tCl;uniform float uTime,uLayers,uWear,uTintM;uniform vec3 uClay,uTint;uniform vec4 uSoot[10];
vec2 gU,gX,gY;int gA;float gRough,gMetal;vec3 gN;
vec4 T(sampler2D t,float s){return textureGrad(t,gU*s,gX*s,gY*s);}
vec4 T2(sampler2D t,vec2 s){return textureGrad(t,gU*s,gX*s,gY*s);}
vec2 un(vec4 t){return t.xy*2.-1.;}
void pickAxis(vec3 P,vec3 N){vec3 a=abs(N),x=dFdx(P),y=dFdy(P);if(a.y>max(a.x,a.z)){gA=1;gU=P.xz;gX=x.xz;gY=y.xz;}else if(a.x>a.z){gA=0;gU=P.zy;gX=x.zy;gY=y.zy;}else{gA=2;gU=P.xy;gX=x.xy;gY=y.xy;}}
vec3 pert(vec3 N,vec2 n){return normalize(N+(gA==0?vec3(0.,n.y,n.x):gA==1?vec3(n.x,0.,n.y):vec3(n.x,n.y,0.)));}
float soot(vec3 P){float s=0.;for(int i=0;i<10;i++){vec3 d=P-uSoot[i].xyz;d.y*=d.y>0.?.45:1.4;s=max(s,1.-smoothstep(.15,1.,length(d)/uSoot[i].w));}return s;}
uniform vec4 uBx[8];uniform float uBh[8];
float inside(vec3 P,vec3 N){vec3 q=P+N*.75;float k=0.;for(int i=0;i<8;i++){vec4 b=uBx[i];float d=min(min(q.x-b.x,b.y-q.x),min(q.z-b.z,b.w-q.z));k=max(k,smoothstep(.1,1.5,d)*step(q.y,uBh[i]));}return mix(1.,.3,k);}
const vec3 DUST=vec3(.47,.31,.175);
`;
// Jede Schicht ist einzeln: Farbe → Risse → Einschüsse → Ziegel → Ruß → Staub
const KIND = {
  wall: `
    vec4 m1=T(tN,.041),m2=T(tN,.23),pl=T(tPl,.45),br=T(tBr,.55),co=T(tCo,.5);
    vec3 base=vColor*(.74+.52*pl.z)*mix(.8,1.12,m1.x);
    float dF=(m2.x-.5)*.95+(m1.y-.5)*1.5+.31+vEdge*uWear*(.14+.55*m2.y);
    float d=smoothstep(.5,.525,dF),rim=smoothstep(.44,.5,dF)*(1.-d);
    float pk=T(tN,.36).w*smoothstep(.4,.56,m1.x);float pw=smoothstep(.15,.5,pk);
    vec3 cB=mix(vec3(.30,.235,.17),vec3(.43,.33,.235),br.z)*(.55+.75*br.z);
    vec3 cC=vec3(.36,.31,.26)*(.55+.9*co.z);
    float isB=smoothstep(.47,.53,m1.z*.0+m1.y*.6+.24);
    vec3 cD=mix(cC,cB,isB);vec2 nD=mix(un(co)*1.1,un(br)*1.1,isB);
    base*=1.-.5*m2.z*(1.-d)*smoothstep(.45,.6,m1.x*.5+m2.y*.5);
    float st=T2(tN,vec2(.75,.05)).x;base*=mix(1.,.76,smoothstep(.5,.8,st)*step(.5,float(gA!=1)));
    vec3 c=mix(mix(base,base*1.18,rim),cD,d);c=mix(c,cC*1.25,pw*(1.-d*.6));vec2 n=mix(un(pl)*.85,nD,d);n=mix(n,un(co)*1.3,pw);
    vec2 g=vec2(dFdx(d+pw*.8),dFdy(d+pw*.8));
    float gr=smoothstep(1.7,.0,P.y+(m2.x-.5)*1.4);c=mix(c,DUST*(.8+.4*pl.z),gr*.62);
    float up=smoothstep(.45,.85,N.y);c=mix(c,DUST*(.75+.5*co.z),up*.8);
    float s=soot(P)*smoothstep(-.1,.35,m2.x-.12+soot(P)*.6);c=mix(c,vec3(.018,.015,.013),s*.93);
    gRough=mix(.93,.86,d);gMetal=0.;c*=1.-.35*smoothstep(.0,.5,d*(1.-br.w)*isB);gN=pert(N,n);`,
  conc: `
    vec4 m1=T(tN,.07),m2=T(tN,.31),co=T(tCo,.62),pl=T(tPl,.8);
    vec3 c=vColor*(.6+.8*mix(pl.z,co.z,.55))*mix(.8,1.15,m1.x);
    float e=smoothstep(.42,.6,vEdge*uWear*.75+(m2.x-.5)*.9);c=mix(c,vec3(.42,.36,.30)*(.5+co.z),e*.8);
    c*=1.-.45*m2.z*smoothstep(.45,.6,m1.y);float pk=T(tN,.45).w*smoothstep(.45,.6,m1.y);c=mix(c,vec3(.36,.31,.26),pk*.6);
    float st=T2(tN,vec2(.9,.07)).y;c=mix(c,c*vec3(.72,.55,.4),smoothstep(.56,.75,st)*.7*float(gA!=1));
    float up=smoothstep(.35,.8,N.y+(m2.y-.5)*.5);c=mix(c,DUST*(.75+.5*co.z),up*.72);
    c=mix(c,DUST*.9,smoothstep(.7,.0,P.y+(m2.x-.5)*.8)*.45);
    float s=soot(P);c=mix(c,vec3(.02,.017,.015),s*.9);
    gRough=.92;gMetal=0.;gN=pert(N,un(co)*mix(.7,1.4,e)+un(pl)*.5);`,
  rock: `
    vec4 m2=T(tN,.43),co=T(tCo,.9);vec3 c=vColor*(.55+.9*co.z)*(.75+.5*m2.x);c=mix(c,c*1.45,vEdge*uWear*.6*m2.y);
    c=mix(c,DUST*(.7+.5*co.z),smoothstep(.25,.8,N.y+(m2.y-.5)*.6)*.75);c=mix(c,vec3(.02),soot(P)*.8);gRough=.95;gMetal=0.;gN=pert(N,un(co)*1.2);`,
  metal: `
    vec4 m1=T(tN,.16),m2=T(tN,.75),me=T(tMe,1.1),co=T(tCo,2.2);
    float ch=smoothstep(.5,.54,vEdge*uWear*.42+(m2.x-.5)*.8+(m1.y-.5)*1.1+.24);
    vec3 paint=vColor*(.7+.55*me.z)*(.85+.3*m1.x);vec3 rust=mix(vec3(.055,.022,.012),vec3(.235,.088,.033),smoothstep(.3,.7,co.z*.6+m2.y*.4));
    float bare=smoothstep(.72,.95,vEdge*uWear+(m2.y-.5)*.7)*ch;
    vec3 c=mix(paint,rust,ch);c=mix(c,vec3(.30,.27,.24),bare*.6);
    float rn=smoothstep(.55,.72,T2(tN,vec2(1.6,.12)).x)*float(gA!=1);c=mix(c,rust*1.2,rn*.55*smoothstep(.4,.6,m1.y));
    float up=smoothstep(.3,.85,N.y+(m2.x-.5)*.5);c=mix(c,DUST*(.7+.4*co.z),up*.6);c=mix(c,DUST*.8,smoothstep(.7,0.,P.y)*.4*m1.x);
    float s=soot(P);c=mix(c,vec3(.022,.019,.017),s*.82);
    gRough=mix(mix(.52,.9,ch),.45,bare*.7);gRough=mix(gRough,.95,max(up*.6,s));gMetal=mix(mix(.15,.25,ch),.85,bare*.7)*(1.-s*.7);gN=pert(N,un(me)*.7+un(co)*ch*.7);`,
  wood: `
    vec4 a=T2(tMe,gA==1?vec2(.3,3.):vec2(3.,.3)),m=T(tN,.5);vec3 c=vColor*(.5+1.*a.z)*(.7+.6*m.x);c=mix(c,vec3(.30,.24,.18),vEdge*uWear*.5*m.y);c=mix(c,DUST*.8,smoothstep(.4,.9,N.y)*.6);c=mix(c,vec3(.02),soot(P)*.9);
    gRough=.88;gMetal=0.;gN=pert(N,un(a)*1.3);`,
  cloth: `
    vec4 a=T(tCl,1.7),m=T(tN,.3),b=T(tCl,7.);vec3 c=vColor*(.55+.9*a.z)*(.7+.55*m.x)*(.8+.4*b.z);c=mix(c,DUST*.95,smoothstep(.2,.9,N.y)*.5+vEdge*.15);c=mix(c,vec3(.02),soot(P)*.85);
    gRough=.96;gMetal=0.;gN=pert(N,un(a)*1.25+un(b)*.3);`,
  leaf: `
    vec4 m=T(tN,.6);vec3 c=vColor*(.6+.8*m.x);c=mix(c,DUST,.35*m.y);gRough=.8;gMetal=0.;gN=N;`,
  ground: `
    vec4 m1=T(tN,.029),m2=T(tN,.13),sa=T(tSa,.27),s2=T(tSa,.9),as=T(tAs,.3),pv=T(tBr,.36),co=T(tCo,.7);
    float jt=(m2.x-.5)*.3,road=1.-smoothstep(4.9,5.3,abs(P.x)+jt);road*=step(-70.,P.z);road=max(road,(1.-smoothstep(3.3,3.7,abs(abs(P.x)-40.5)+jt))*step(-61.,P.z));road=max(road,1.-smoothstep(3.6,4.,abs(P.z+57.)+jt));float rw=(1.-smoothstep(7.6,8.,abs(P.z+82.)+jt))*smoothstep(-6.,-5.6,P.x);road=max(road,rw);float plaza=(1.-smoothstep(18.5,19.,abs(P.x+1.)))*smoothstep(-11.5,-11.,P.z)*(1.-smoothstep(16.5,17.,P.z));float walk=(1.-smoothstep(7.2,7.4,abs(P.x)))*(1.-road)*step(-53.,P.z);
    float hard=max(road,max(plaza,walk)),tile=max(plaza,walk);
    vec3 cA=vec3(.085,.077,.070)*(.5+1.25*as.z),cT=mix(vec3(.30,.235,.17),vec3(.22,.165,.12),pv.z)*(.55+.7*co.z);float mk=rw*max((1.-smoothstep(.16,.22,abs(P.z+82.)))*step(.45,fract(P.x*.125)),1.-smoothstep(.12,.18,abs(abs(P.z+82.)-6.9)));cA=mix(cA,vec3(.46,.43,.37)*(.6+.7*as.z),mk*smoothstep(.25,.6,m2.y+as.w*.4));vec3 cH=mix(cA,cT,tile);vec2 nH=mix(un(as),un(pv)*.7+un(co)*.4,tile);float hH=mix(as.w,pv.w,tile);
    vec3 cS=vec3(.50,.315,.165)*(.62+.72*sa.z)*(.82+.36*s2.z)*mix(.78,1.12,m1.x);
    float tr=0.;for(int i=0;i<2;i++){float o=(i==0?-1.9:2.2)+sin(P.z*.06+float(i))*.7;float d=abs(abs(P.x-o)-.78);tr=max(tr,(1.-smoothstep(.13,.24,d))*(.5+.28*sin(P.z*31.+(P.x-o)*9.))*smoothstep(.36,.6,m2.y+m1.x*.3));}
    float cover=smoothstep(.40,.62,m1.x*.75+m2.x*.52+vEdge*.9-.10-(1.-hH)*-.12-hH*.20-tr*.06);cover=mix(1.,cover,hard);
    vec3 c=mix(cH,cS,cover);c=mix(c,DUST*.62,(1.-cover)*.30);c*=1.-.28*max(tr,0.)*cover;
    float cr=smoothstep(.0,.7,-vEdge);c=mix(c,vec3(.12,.085,.06)*(.6+.8*co.z),cr*.75);float s=soot(P);c=mix(c,vec3(.016,.014,.012),s*.9*smoothstep(.2,.6,m2.y+s*.5));
    vec2 n=mix(nH*.9,un(sa)*.85+un(s2)*.45,cover);n=mix(n,un(co)*1.6,cr);n.y+=tr*.25*cover;
    gRough=mix(mix(.78,.9,tile),.97,cover);gMetal=0.;gN=pert(N,n);`,
};
function worldMat(kind, o = {}) {
  const obj = o.obj, burn = o.burn; delete o.obj; delete o.burn; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); if (obj) s.uniforms.uBurn = burn;
    s.vertexShader = 'attribute float aEdge;varying float vEdge;varying vec3 vWp;varying vec3 vWn;varying vec3 vRp;varying vec3 vRn;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;mat3 iq=mat3(instanceMatrix);wn/=vec3(dot(iq[0],iq[0]),dot(iq[1],iq[1]),dot(iq[2],iq[2]));wn=iq*wn;
      #endif
      ${obj ? 'vWp=wq.xyz;vWn=wn;' : 'vWp=(modelMatrix*wq).xyz;vWn=mat3(modelMatrix)*wn;'}vRp=(modelMatrix*wq).xyz;vRn=mat3(modelMatrix)*wn;vEdge=aEdge;`);
    s.fragmentShader = COMMON + 'varying vec3 vRp;varying vec3 vRn;' + (obj ? 'uniform float uBurn;uniform mat3 normalMatrix;\n' : '\n') + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 P=vWp,N=normalize(vWn);if(!gl_FrontFacing)N=-N;pickAxis(P,N);{${obj ? KIND[kind].replaceAll('soot(P)', 'uBurn') : KIND[kind]}diffuseColor.rgb=mix(uClay,c,uLayers);gN=mix(N,gN,uLayers);gRough=mix(.9,gRough,uLayers);gMetal*=uLayers;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', obj ? 'normal=normalize(normalMatrix*gN);' : 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'float oc=inside(vRp,normalize(vRn));reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc;');
  };
  m.customProgramCacheKey = () => (obj ? 'o' : 'w') + kind; return m;
}
// Waffe und Hände: gleiche Idee, aber in Objekt-Koordinaten und viel feiner
const GKIND = `
  int k=int(vKind+.5);vec4 m1=T(tN,3.1),m2=T(tN,11.),me=T(tMe,9.),co=T(tCo,26.),f=T(tCl,9.);vec3 c;vec2 n;
  if(k==0){ // lackiertes Metall
    vec4 m3=T(tN,31.);float ed=vEdge*vEdge;float w=ed*uWear*.40+(m2.x-.5)*1.25+(m1.y-.5)*.8+(m3.x-.5)*.6;float ch=smoothstep(.44,.47,w)*uWear,rim=smoothstep(.36,.44,w)*(1.-ch);
    vec3 paint=vColor*uTint*(.80+.36*me.z)*(.86+.28*m1.x);paint=mix(paint,vec3(.20,.125,.07),smoothstep(.52,.74,m1.y+m2.y*.25-.1)*.55*uWear);
    vec3 under=mix(vec3(.115,.078,.055),vec3(.25,.12,.06),smoothstep(.42,.6,m2.y));float bare=smoothstep(.56,.70,w)*uWear;under=mix(under,vec3(.42,.39,.36),bare);
    c=mix(mix(paint,paint*1.2,rim),under,ch);n=un(me)*.45+un(co)*.25*ch;gRough=mix(mix(.58,.27,uTintM),mix(.72,.34,bare),ch);gMetal=mix(uTintM,mix(.55,1.,bare),ch);
    c=mix(c,DUST*.8,smoothstep(.6,1.,N.y)*.22*m1.x);
  }else if(k==1){ // brünierter Stahl
    float b=smoothstep(.45,.75,vEdge*vEdge*uWear*.5+(m2.x-.5)*1.1);c=vColor*(.6+.8*me.z);c=mix(c,vec3(.40,.375,.35),b*uWear);n=un(me)*.5;gRough=mix(.46,.3,b)+.15*(m1.x-.5);gMetal=mix(.75,1.,b);c=mix(c,vec3(.16,.09,.05),smoothstep(.56,.7,m1.y)*.45*uWear);
  }else if(k==2){ // Kunststoff
    c=vColor*(.8+.4*co.z);float b=vEdge*uWear*m2.y;c=mix(c,vColor*2.6+.03,b*.55);n=un(co)*.38;gRough=.66;gMetal=0.;c=mix(c,DUST*.6,smoothstep(.5,.75,m1.y)*.28);
  }else if(k==3){ // Stoff und Tarnmuster
    float a=T(tN,1.9).x,b=T(tN,2.6).y;vec3 A=vColor,B=vColor*vec3(.42,.44,.46),C=vColor*vec3(1.75,1.6,1.4);c=mix(A,B,smoothstep(.50,.53,a));c=mix(c,C,smoothstep(.57,.6,b)*.8);
    vec4 fw=T(tCl,3.2);c*=(.55+.9*f.z)*(.7+.6*fw.z);c=mix(c,DUST,.16+.25*m1.y*smoothstep(-.2,.9,N.y));n=un(f)*.8+un(fw)*1.1;gRough=.95;gMetal=0.;
  }else if(k==4){ // Handschuhleder
    c=vColor*(.6+.8*co.z)*(.75+.5*m1.x);c=mix(c,vec3(.30,.18,.09),smoothstep(.5,.66,m1.y)*.4);c=mix(c,vColor*2.4,vEdge*.3);n=un(co)*.55+un(f)*.5;gRough=.8;gMetal=0.;
  }else{c=vColor;n=vec2(0);gRough=.25;gMetal=0.;}
  gN=pert(N,n);`;
const GVERT = 'attribute float aEdge,aKind;varying float vEdge;varying float vKind;varying vec3 vWp;varying vec3 vWn;\n';
const UG = { uOcc: { value: 1 }, uBl: { value: 0 } };
function gunMat(o = {}, bl = UG.uBl) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uOcc: UG.uOcc, uBl: bl });
    s.vertexShader = GVERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=position;vWn=normal;vEdge=aEdge;vKind=aKind;');
    s.fragmentShader = COMMON + 'varying float vKind;uniform mat3 normalMatrix;uniform float uBl;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 P=vWp,N=normalize(vWn);pickAxis(P,N);{${GKIND}if(uBl>.004){vec4 b1=T(tN,4.3),b2=T(tN,17.);float bz=b1.x*.55+b1.y*.30+b2.x*.28,th=mix(.98,.42,pow(uBl,.7)),bw=smoothstep(th,th+.035,bz);c=mix(c,vec3(.085,.003,.0025)*(.55+.9*b2.y),bw*.94);gRough=mix(gRough,.24,bw);gMetal*=1.-bw;}diffuseColor.rgb=mix(vec3(.42),c,uLayers);gN=mix(N,gN,uLayers);gRough=mix(.8,gRough,uLayers);gMetal*=uLayers;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normalMatrix*gN);');
  };
  m.customProgramCacheKey = () => 'gun'; return m;
}

// Soldaten: wie Waffe, aber mit Knochen. Normale über Ableitungen, weil sich die Haut verformt.
const BUMPN = `vec3 bumpN(vec3 p,vec3 N,vec2 uv,vec2 n){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 q=cross(b,N),r=cross(N,a);vec3 T3=q*s.x+r*t.x,B3=q*s.y+r*t.y;float d=max(dot(T3,T3),dot(B3,B3));float k=d==0.?0.:inversesqrt(d);return normalize(T3*(n.x*k)+B3*(n.y*k)+N);}\n`;
function skinMat(uW, uH) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uW, uH });
    s.vertexShader = GVERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=position;vWn=normal;vEdge=aEdge;vKind=aKind;');
    s.fragmentShader = COMMON + 'varying float vKind;uniform vec4 uW[10];uniform float uH;\n' + BUMPN + s.fragmentShader
      .replace('#include <color_fragment>', `vec3 P=vWp,N=normalize(vWn);if(uH>.5&&P.y>1.60&&(length((P.xz-vec2(0.,.010))/vec2(.084,.106))>1.||P.y>1.808))discard;pickAxis(P,N);vec2 gn2;{
        int k=int(vKind+.5);vec4 m1=T(tN,.7),m2=T(tN,2.9),f=T(tCl,2.4),fw=T(tCl,.95),co=T(tCo,7.);vec3 c;vec2 n;
        if(k==3){float a=T(tN,.62).x,b=T(tN,.9).y;vec3 A=vColor,B=vColor*vec3(.58,.60,.60),C=vColor*vec3(1.42,1.32,1.16);c=mix(A,B,smoothstep(.49,.515,a));c=mix(c,C,smoothstep(.56,.585,b)*.85);c*=(.6+.8*f.z)*(.62+.76*fw.z);n=un(f)*.6+un(fw)*1.35;gRough=.95;gMetal=0.;}
        else if(k==1){c=vColor*(.7+.6*m2.x);c=mix(c,vec3(.33,.30,.27),vEdge*.5*m2.y);n=un(co)*.3;gRough=.5;gMetal=.6;}
        else if(k==5){c=vColor;n=vec2(0);gRough=.12;gMetal=.2;}
        else{c=vColor*(.65+.7*co.z)*(.75+.5*m1.x);c=mix(c,vColor*2.2+.02,vEdge*.35*m2.y);n=un(co)*.6+un(f)*.35;gRough=.86;gMetal=0.;}
        c=mix(c,DUST*.85,clamp(smoothstep(.75,.0,P.y+(m1.x-.5)*.5)*.62+smoothstep(.3,1.,N.y)*.22,0.,.75));
        float wd=0.,hd=9.;for(int i=0;i<10;i++){vec3 q=P-uW[i].xyz;if(uW[i].w>0.)hd=min(hd,length(q));q.y*=q.y<0.?.55:1.;wd=max(wd,uW[i].w>0.?1.-smoothstep(uW[i].w*.35,uW[i].w,length(q)+(m2.x-.5)*uW[i].w*1.1):0.);}c=mix(c,vec3(.115,.004,.004)*(.6+.8*co.z),wd*.94);gRough=mix(gRough,.24,wd);
        if(hd<.07&&P.y<1.52&&k!=5){float h=hd+(f.z-.5)*.016+(m2.y-.5)*.012,rg=smoothstep(.054,.033,h)*(1.-smoothstep(.028,.019,h)),ho=1.-smoothstep(.016,.025,h);c=mix(c,vColor*(.55+1.5*co.z)+vec3(.05,.01,.008),rg*.72);c=mix(c,vec3(.010,.0025,.0022),ho);gRough=mix(gRough,.9,rg);n+=(co.xy-.5)*rg*3.;}
        gn2=n*uLayers;diffuseColor.rgb=mix(vec3(.42),c,uLayers);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>', 'normal=bumpN(-vViewPosition,normal,gU,gn2);');
  };
  m.customProgramCacheKey = () => 'skin'; return m;
}
