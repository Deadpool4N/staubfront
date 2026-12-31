// ───────────────────────── 3. Goldene Stunde, Himmel, Staub, Nachbearbeitung ─────────────────────────
const SUN = v3(.235, .262, -.935).normalize();
const SUNC = new THREE.Color(1, .585, .27);
const FOG = { dens: .0088, storm: 0, target: 0 };
const SKYF = NOISE + `
uniform vec3 uSun;uniform float uT,uStorm,uGold;
float nz(vec2 p){return .5+fbm(p,1024.,5)*.9;}
vec3 sky(vec3 d,float hi){
  float y=max(d.y,0.),s=max(dot(d,uSun),0.),sh=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.);
  vec3 hor=mix(vec3(.50,.33,.27),vec3(1.55,.80,.33),pow(sh,2.5)),mid=mix(vec3(.21,.23,.32),vec3(.62,.44,.32),pow(sh,3.)),zen=vec3(.035,.066,.135);
  vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,zen,smoothstep(.10,.62,y));
  c+=vec3(1.,.52,.2)*pow(s,7.)*.42+vec3(1.,.62,.3)*pow(s,48.)*1.3;
  if(hi>.5){
    c+=vec3(1.,.74,.42)*(smoothstep(.99955,.99985,s)*60.+pow(s,900.)*7.);
    vec2 p=d.xz/(d.y+.16);p=mat2(.86,.5,-.5,.86)*p;float cl=nz(vec2(p.x*.55+uT*.004,p.y*2.2)+nz(p*.8)*.9+40.);float c2=nz(vec2(p.x*1.6,p.y*4.6)+90.);
    float k=smoothstep(.50,.86,cl*.8+c2*.25)*smoothstep(.015,.16,d.y);vec3 cc=mix(vec3(.20,.17,.20),vec3(1.5,.72,.33),pow(sh,2.)*.75+.12)*(.65+.6*c2);cc+=vec3(1.,.6,.3)*pow(s,20.)*1.2;c=mix(c,cc,k*.82);
    float az=atan(d.x,-d.z);
    for(int i=0;i<4;i++){float f=float(i);float a0=i==0?-.42:i==1?.52:i==2?-1.9:2.4;float h=max(d.y,0.);float bend=h*h*1.5+h*.18;float x=az-a0-bend+(nz(vec2(h*9.-uT*.05,f*7.+3.))-.5)*.10*(.3+h*3.);float w=.012+h*(.17+.05*f);
      float dn=smoothstep(w,w*.15,abs(x))*smoothstep(.62+.1*f,.10,h);dn*=smoothstep(.25,.62,nz(vec2(az*16.,h*13.-uT*.06)+f*9.)+.18-h*.5);c=mix(c,mix(vec3(.05,.04,.042),hor*.35,.25+.3*pow(s,4.)),dn*.86);}
    float m=.030+.030*nz(vec2(az*3.+20.,1.))+.012*nz(vec2(az*14.+5.,2.));float mt=smoothstep(.003,-.003,d.y-m);c=mix(c,mix(hor*.62,vec3(.20,.15,.15),.35),mt*.8);
  }
  vec3 st=mix(vec3(.20,.10,.045),vec3(.50,.24,.085),pow(s,3.)*.8+.1);c=mix(c,st*(.75+.25*y),uStorm*.93);
  vec3 noon=mix(vec3(.62,.70,.78),vec3(.16,.32,.62),smoothstep(0.,.6,y));return mix(noon,c,uGold);
}`;
const skyU = { uSun: { value: SUN }, uT: U.uTime, uStorm: { value: 0 }, uGold: { value: 1 } };
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: 'varying vec3 d;' + SKYF + 'void main(){gl_FragColor=vec4(sky(normalize(d),1.),1.);}' });

const scene = new THREE.Scene(), gunScene = new THREE.Scene(), fxScene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, .06, 420), gunCam = new THREE.PerspectiveCamera(50, 1, .008, 6);
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skyMat); skyMesh.frustumCulled = false; skyMesh.renderOrder = 999; scene.add(skyMesh);
const sun = new THREE.DirectionalLight(SUNC, 7.4); sun.castShadow = true; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0x8fa3c4, 0x8a5a33, .42); scene.add(hemi);
const gunSun = new THREE.DirectionalLight(SUNC, 7.4), gunFill = new THREE.HemisphereLight(0xc2c8d8, 0xb07c4c, 1.5), gunFlash = new THREE.PointLight(0xffa850, 0, 3, 1.4); gunSun.castShadow = true; gunFlash.position.set(.05, -.02, -.95); gunScene.add(gunSun, gunSun.target, gunFill, gunFlash);
gunSun.shadow.mapSize.set(1024, 1024); Object.assign(gunSun.shadow.camera, { left: -.75, right: .75, top: .75, bottom: -.75, near: .1, far: 5 }); gunSun.shadow.bias = -.0012; gunSun.shadow.normalBias = .0025; gunSun.target.position.set(.05, -.15, -.45);
// Lichter für Blitze und Feuer: feste Anzahl, damit die Shader nicht neu übersetzt werden
const pLights = Array.from({ length: 3 }, () => { const l = new THREE.PointLight(0xff9a45, 0, 26, 1.7); scene.add(l); return l; });

let envRT = null;
function makeEnv() {
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;' + SKYF + 'void main(){vec3 n=normalize(d);vec3 c=sky(n,0.);vec3 g=mix(vec3(.27,.155,.08),vec3(.33,.19,.095),max(-uSun.z*-n.z,0.))*1.05;gl_FragColor=vec4(mix(c,g,smoothstep(.03,-.12,n.y)),1.);}' });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 20), m)); const old = envRT; envRT = pm.fromScene(s, .02, .1, 20); scene.environment = gunScene.environment = envRT.texture; scene.environmentIntensity = .72; gunScene.environmentIntensity = .85; old?.dispose(); pm.dispose(); m.dispose();
}

const HDR = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const RT = {}; let W = 2, H = 2; const RES = { value: new THREE.Vector2() };
function makeTargets(w, h, q) {
  W = Math.max(2, w | 0); H = Math.max(2, h | 0); RES.value.set(W, H); for (const k in RT) { RT[k].depthTexture?.dispose(); RT[k].dispose(); delete RT[k]; }
  RT.scene = new THREE.WebGLRenderTarget(W, H, { ...HDR, depthBuffer: true, samples: q.msaa }); RT.scene.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  const hw = W >> 1, hh = H >> 1; RT.ao = new THREE.WebGLRenderTarget(hw, hh, { depthBuffer: false }); RT.vol = new THREE.WebGLRenderTarget(hw, hh, HDR); RT.comp = new THREE.WebGLRenderTarget(W, H, HDR);
  RT.full = new THREE.WebGLRenderTarget(W, H, { ...HDR, depthBuffer: true, samples: q.msaa }); RT.ldr = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
  let a = hw, b = hh; for (let i = 0; i < 6; i++) { RT['d' + i] = new THREE.WebGLRenderTarget(Math.max(a, 1), Math.max(b, 1), HDR); if (i < 5) RT['u' + i] = new THREE.WebGLRenderTarget(Math.max(a, 1), Math.max(b, 1), HDR); a >>= 1; b >>= 1; }
}
const DEPTHF = `uniform sampler2D tD;uniform mat4 iP,iV;uniform vec2 res;
 vec3 vpos(vec2 u,float d){vec4 p=iP*vec4(vec3(u,d)*2.-1.,1.);return p.xyz/p.w;}
 float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n`;
const camU = { tD: { value: null }, iP: { value: new M4() }, iV: { value: new M4() }, res: RES };
const GL_ = { uL: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLc: { value: Array.from({ length: 8 }, () => v3()) } };
const aoMat = fsMat(DEPTHF + `vec3 F(ivec2 p){p=clamp(p,ivec2(0),ivec2(res)-1);return vpos((vec2(p)+.5)/res,texelFetch(tD,p,0).x);}
  void main(){ivec2 ip=ivec2(gl_FragCoord.xy)*2;vec2 vU=(vec2(ip)+.5)/res;float d=texelFetch(tD,ip,0).x;if(d>=.99999){gl_FragColor=vec4(1);return;}
  vec3 p=F(ip),r=F(ip+ivec2(2,0))-p,l=p-F(ip-ivec2(2,0)),t=F(ip+ivec2(0,2))-p,b=p-F(ip-ivec2(0,2));
  vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b;vec3 n=normalize(cross(dx,dy));float a=ign(gl_FragCoord.xy)*6.2832,s=0.;float R=clamp(.95/-p.z*.8,.004,.16);
  for(int i=0;i<11;i++){float f=(float(i)+.5)/11.;float g=a+float(i)*2.4;vec2 u=vU+vec2(cos(g)*res.y/res.x,sin(g))*R*f;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec3 v=F(ivec2(u*res))-p;float dd=dot(v,v);s+=max(0.,dot(v,n)-.025-.0022*-p.z)/(dd+.05)*step(dd,2.6);}
  gl_FragColor=vec4(pow(clamp(1.-s*.155,0.,1.),1.25));}`, camU);
// Volumetrischer Staub: Strahl durch die Luft, an jedem Punkt Schatten und Dichte abfragen
const volU = { ...camU, ...GL_, tSh: { value: null }, tN: U.tN, sM: { value: new M4() }, uSun: skyU.uSun, uT: U.uTime, uDens: { value: .01 }, uStorm: skyU.uStorm, uGold: skyU.uGold, uSteps: { value: 14 }, cP: { value: v3() } };
const volMat = fsMat('#include <packing>\n' + DEPTHF + `uniform sampler2D tSh,tN;uniform mat4 sM;uniform vec3 uSun,cP;uniform float uT,uDens,uStorm,uGold;uniform int uSteps;uniform vec4 uL[8];uniform vec3 uLc[8];
  float dens(vec3 p){float n=texture2D(tN,p.xz*.017+vec2(uT*.006,uT*-.002)+p.y*.021).x*1.3+texture2D(tN,vec2(p.x-p.z*.6,p.y*1.7)*.043+vec2(uT*.013,0.)).y-.62;n=max(n,.04);
    float low=exp(-max(p.y,0.)*mix(.17,.045,uStorm));return uDens*low*mix(.35+1.25*n,.12+1.9*n*n+.5*n,uStorm);}
  float shd(vec3 p){vec4 s=sM*vec4(p,1.);s.xyz/=s.w;if(any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998)))||s.z>1.)return 1.;return step(s.z-.0008,unpackRGBAToDepth(texture2D(tSh,s.xy)));}
  void main(){float d=texture2D(tD,vUv).x;vec3 vp=vpos(vUv,min(d,.99999)),wd=(iV*vec4(vp,0.)).xyz;float L=length(wd);vec3 rd=wd/L;float M=min(L,75.);
    float c=dot(rd,uSun),g=.72,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25+.30+.10*c*c;
    ph=mix(ph,.42+ph*.22,uStorm);vec3 sc=mix(vec3(1.),mix(vec3(1.,.545,.235),vec3(1.,.44,.15),uStorm),uGold)*mix(1.5,.42,uStorm),amb=mix(vec3(.30,.33,.38),mix(vec3(.150,.118,.112),vec3(.135,.062,.024),uStorm),uGold);
    float T=1.;vec3 S=vec3(0);float j=ign(gl_FragCoord.xy),N=float(uSteps),pt=0.;
    for(int i=0;i<uSteps;i++){float f=(float(i)+j)/N;float t=M*pow(f,1.6);float t1=M*pow((float(i)+1.)/N,1.6);float st=t1-pt;pt=t1;vec3 p=cP+rd*t;float k=dens(p)*st;float a=exp(-k);S+=T*(1.-a)*(sc*ph*shd(p)+amb);T*=a;}
    if(L>75.){float dl=d>=.99999?0.:min(L-75.,300.);float a=exp(-dl*uDens*.42*exp(-max(cP.y+rd.y*110.,0.)*.03));S+=T*(1.-a)*(sc*ph*.55+amb);T*=a;}
    float dg=uDens*(.4+.6*uStorm)+.0035;
    for(int i=0;i<8;i++){vec3 q=uL[i].xyz-cP;float b=dot(q,rd),h2=max(dot(q,q)-b*b,.004);float h=sqrt(h2);float I=(atan((L-b)/h)+atan(b/h))/h;S+=uLc[i]*I*dg*exp(-length(q)*uDens*.55);}
    gl_FragColor=vec4(S,T);}`, volU);
const compMat = fsMat(DEPTHF + `uniform sampler2D tC,tA,tV;uniform float uAO;float lz(float d){return -vpos(vec2(.5),d).z;}
  void main(){vec4 c=texture2D(tC,vUv);float d=texture2D(tD,vUv).x,z=lz(d);vec4 v=vec4(0);float a=0.,w=0.;vec2 e=2./res;
    for(int y=0;y<3;y++)for(int x=0;x<3;x++){vec2 u=vUv+(vec2(x,y)-1.)*e*1.34;float k=1./(.02+abs(lz(texture2D(tD,u).x)-z)/z*9.);v+=texture2D(tV,u)*k;a+=texture2D(tA,u).x*k;w+=k;}
    v/=w;a=mix(1.,a/w,uAO*step(d,.99999));gl_FragColor=vec4(min(c.rgb,vec3(60.))*mix(vec3(a),vec3(1),.12*a)*v.a+v.rgb,1.);}`, { ...camU, tC: { value: null }, tA: { value: null }, tV: { value: null }, uAO: { value: 1 } });
// Hintergrund der Waffen-Ebene, zugleich Bewegungsunschärfe beim Umsehen
const mbU = { ...camU, tC: { value: null }, pVP: { value: new M4() }, uMB: { value: .5 } };
const mbMat = fsMat(DEPTHF + `uniform sampler2D tC;uniform mat4 pVP;uniform float uMB;void main(){float d=texture2D(tD,vUv).x;vec4 w=iV*vec4(vpos(vUv,d),1.);vec4 q=pVP*w;vec2 v=(vUv-(q.xy/q.w*.5+.5))*uMB;float l=length(v);v*=min(l,.045)/max(l,1e-5);
  vec3 c=texture2D(tC,vUv).rgb;if(l>.0012){float j=ign(gl_FragCoord.xy)-.5;for(int i=1;i<7;i++)c+=texture2D(tC,vUv+v*((float(i)+j)/7.-.5)).rgb;c/=7.;}gl_FragColor=vec4(c,1.);}`, mbU);
const bgQuad = new THREE.Mesh(quadGeo, mbMat); bgQuad.frustumCulled = false; bgQuad.renderOrder = -1000; gunScene.add(bgQuad);
const downMat = fsMat(`uniform sampler2D t;uniform vec2 e;uniform float first;vec3 S(float x,float y){vec3 c=texture2D(t,vUv+vec2(x,y)*e).rgb;return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.06):c;}
  void main(){vec3 c=S(0.,0.)*.125+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.125+(S(-2.,0.)+S(2.,0.)+S(0.,-2.)+S(0.,2.))*.0625+(S(-2.,-2.)+S(2.,-2.)+S(-2.,2.)+S(2.,2.))*.03125;gl_FragColor=vec4(min(c,vec3(40.)),1.);}`, { t: { value: null }, e: { value: new THREE.Vector2() }, first: { value: 0 } });
const upMat = fsMat(`uniform sampler2D t,b;uniform vec2 e;void main(){vec3 c=texture2D(t,vUv).rgb*4.;for(int i=0;i<4;i++){float s=i<2?-1.:1.,r=(i&1)==0?-1.:1.;c+=texture2D(t,vUv+vec2(s,r)*e).rgb+texture2D(t,vUv+(i<2?vec2(s*float((i&1)*2-1),0.):vec2(0.,s*float((i&1)*2-1)))*e).rgb*2.;}gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.,1.);}`, { t: { value: null }, b: { value: null }, e: { value: new THREE.Vector2() } });
const finU = { tC: { value: null }, tB: { value: null }, res: RES, uT: U.uTime, uHurt: { value: 0 }, uLow: { value: 0 }, uFlash: { value: 0 }, uAds: { value: 0 }, uExp: { value: 1.02 }, uSunS: { value: v3() }, uGold: skyU.uGold, uScope: { value: 0 }, uBlut: { value: 0 }, uBs: { value: new THREE.Vector2() } };
const finMat = fsMat(`uniform sampler2D tC,tB;uniform vec2 res;uniform float uT,uHurt,uLow,uFlash,uAds,uExp,uGold,uScope,uBlut;uniform vec2 uBs;uniform vec3 uSunS;float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
  void main(){vec2 q=vUv-.5;float r2=dot(q,q);vec2 ca=q*r2*(.006+uHurt*.03);vec3 c=vec3(texture2D(tC,vUv+ca).r,texture2D(tC,vUv).g,texture2D(tC,vUv-ca).b);vec3 b=texture2D(tB,vUv).rgb/6.;
    c=mix(c,b,.085)+b*.05;float asp=res.x/res.y;vec2 sd=(vUv-uSunS.xy)*vec2(asp,1.);c+=vec3(1.,.5,.2)*uSunS.z*.11*exp(-dot(sd,sd)*2.6);
    c+=vec3(1.,.8,.55)*uFlash;c*=uExp;
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,mix(1.,1.08,uGold));c=pow(max(c,0.),mix(vec3(1.),vec3(1.0,1.03,.985),uGold));
    c=aces(c*1.28);l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(.86,.96,1.16),(1.-smoothstep(0.,.42,l))*.55*uGold);c+=vec3(.004,.006,.014)*(1.-l)*uGold;
    c*=1.-smoothstep(.16,.72,r2*1.35)*.62;l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l)*vec3(1.05,.86,.8),uLow*.6);
    c=mix(c,vec3(.32,.03,.015)*(.4+l),clamp(uHurt*smoothstep(.06,.36,r2),0.,.85)+uLow*.45*smoothstep(.12,.42,r2));
    if(uBlut>.01){vec2 p=(vUv-.5)*vec2(asp,1.);float m=0.,hi=0.;for(int i=0;i<3;i++){float f=float(i),s=1.9+f*f*2.6;vec2 g=p*s+uBs*(f+1.),id=floor(g),w=fract(g)-.5;float r=hs(id+f*17.);if(r<.62-.13*f)continue;vec2 e=w-(vec2(hs(id+3.1),hs(id+7.7))-.5)*.44;float an=atan(e.y,e.x),h1=hs(id+11.)*6.28,ra=(.035+.17*pow(hs(id+5.),2.2))*(.45+.55*min(1.,uBlut*1.5)),d=length(e);d*=1.+.13*sin(an*2.+h1)+.10*sin(an*3.-h1*2.)+.06*sin(an*7.+h1*3.);d-=ra*.55*pow(max(0.,sin(an*4.+h1*5.)*sin(an*9.+h1)),6.);float a=smoothstep(ra,ra*.86,d);vec2 t=e+vec2(0.,ra*.6);if(hs(id+19.)>.55)a=max(a,smoothstep(ra*.20,ra*.13,abs(e.x+.02*sin(e.y*30.)))*step(e.y,0.)*smoothstep(-ra*(1.2+3.*(1.-uBlut)),-ra*(1.1+3.*(1.-uBlut)),e.y)*step(ra,.5));m=max(m,a);hi=max(hi,a*smoothstep(ra*.34,0.,length(e-ra*vec2(-.3,.34))));}m*=smoothstep(.20,.56,length(p*vec2(.74,1.)))*min(1.,uBlut*2.4);c=mix(c,vec3(.050,.0015,.001)+c*vec3(.20,.010,.007)+hi*.035,m*.95);}
    if(uScope>.5){vec2 p=(vUv-.5)*vec2(asp,1.);float r=length(p),px=1./res.y;float a=min(abs(p.x),abs(p.y)),m=max(abs(p.x),abs(p.y));float ln=smoothstep(px*1.6,px*.4,a)*step(.012,m);ln=max(ln,smoothstep(px*4.,px*2.6,a)*step(.20,m));float tk=smoothstep(px*1.6,px*.5,abs(fract(m*20.+.5)-.5)/20.)*step(a,.007)*step(.03,m)*step(m,.2);ln=max(ln,tk);c=mix(c,vec3(.004),ln*.92);c+=vec3(1.6,.05,.02)*smoothstep(px*2.6,px*1.2,r);c*=smoothstep(.455,.43,r);c*=mix(1.,.55,smoothstep(.28,.45,r));c+=vec3(.02,.016,.012)*smoothstep(.008,.0,abs(r-.462));}
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,l);}`, finU);
const fxaaMat = fsMat(`uniform sampler2D t;uniform vec2 res;uniform float uT;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec2 e=1./res;vec3 m=texture2D(t,vUv).rgb;float a=L(texture2D(t,vUv+vec2(-1,-1)*e).rgb),b=L(texture2D(t,vUv+vec2(1,-1)*e).rgb),c=L(texture2D(t,vUv+vec2(-1,1)*e).rgb),d=L(texture2D(t,vUv+vec2(1,1)*e).rgb),k=L(m);
    float lo=min(k,min(min(a,b),min(c,d))),hi=max(k,max(max(a,b),max(c,d)));vec3 o=m;
    if(hi-lo>max(.03,hi*.1)){vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03,.0078);v=clamp(v/(min(abs(v.x),abs(v.y))+r),-8.,8.)*e;vec3 A=.5*(texture2D(t,vUv-v/6.).rgb+texture2D(t,vUv+v/6.).rgb),B=A*.5+.25*(texture2D(t,vUv-v*.5).rgb+texture2D(t,vUv+v*.5).rgb);float q=L(B);o=q<lo||q>hi?A:B;}
    else{vec3 n=(texture2D(t,vUv+vec2(e.x,0)).rgb+texture2D(t,vUv-vec2(e.x,0)).rgb+texture2D(t,vUv+vec2(0,e.y)).rgb+texture2D(t,vUv-vec2(0,e.y)).rgb)*.25;o=max(m+(m-n)*.28,0.);}
    o+=(h(gl_FragCoord.xy+fract(uT)*vec2(91.,57.))-.5)*.034*(1.-L(o)*.6);gl_FragColor=vec4(o,1.);}`, { t: { value: null }, res: RES, uT: U.uTime });

const _sv = v3(), prevVP = new M4(), _vp = new M4();
function renderFrame() {
  const fg = FOG.dens * (1 - FOG.storm) + .062 * FOG.storm; volU.uDens.value = fg * FOG_ON.value; skyU.uStorm.value = FOG.storm;
  camera.updateMatrixWorld(); camU.iP.value.copy(camera.projectionMatrixInverse); camU.iV.value.copy(camera.matrixWorld); volU.cP.value.setFromMatrixPosition(camera.matrixWorld);
  if (!sun.shadow.map || !gunSun.shadow.map) renderer.shadowMap.needsUpdate = shUp = true;
  renderer.autoClear = true; renderer.setRenderTarget(RT.scene); renderer.render(scene, camera);
  camU.tD.value = RT.scene.depthTexture; volU.tSh.value = sun.shadow.map.texture; volU.sM.value.copy(sun.shadow.matrix);
  if (Q.ao) blit(aoMat, RT.ao); blit(volMat, RT.vol);
  compMat.uniforms.tC.value = RT.scene.texture; compMat.uniforms.tA.value = RT.ao.texture; compMat.uniforms.tV.value = RT.vol.texture; compMat.uniforms.uAO.value = Q.ao ? 1 : 0; blit(compMat, RT.comp);
  renderer.autoClear = false; renderer.setRenderTarget(RT.comp); renderer.render(fxScene, camera);
  _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); mbU.pVP.value.copy(prevVP); prevVP.copy(_vp); mbU.tC.value = RT.comp.texture;
  renderer.setRenderTarget(RT.full); renderer.clear(true, true, false); if (!renderer.shadowMap.autoUpdate) renderer.shadowMap.needsUpdate = shUp; renderer.render(gunScene, gunCam);
  let src = RT.full.texture; for (let i = 0; i < 6; i++) { const t = RT['d' + i]; downMat.uniforms.t.value = src; downMat.uniforms.first.value = i ? 0 : 1; const im = src.image; downMat.uniforms.e.value.set(1 / im.width, 1 / im.height); blit(downMat, t); src = t.texture; }
  let up = RT.d5; for (let i = 4; i >= 0; i--) { upMat.uniforms.t.value = up.texture; upMat.uniforms.b.value = RT['d' + i].texture; upMat.uniforms.e.value.set(1 / up.width, 1 / up.height); blit(upMat, RT['u' + i]); up = RT['u' + i]; }
  _sv.copy(SUN).multiplyScalar(100).add(volU.cP.value).project(camera); const fr = camera.getWorldDirection(_p).dot(SUN); finU.uSunS.value.set(_sv.x * .5 + .5, _sv.y * .5 + .5, fr > 0 ? sstep(.2, .9, fr) * sunVis * (1 - FOG.storm * .7) * skyU.uGold.value : 0);
  finU.tC.value = RT.full.texture; finU.tB.value = up.texture; blit(finMat, RT.ldr); fxaaMat.uniforms.t.value = RT.ldr.texture; blit(fxaaMat, null); renderer.autoClear = true;
}
let shUp = true, sunVis = 1; const FOG_ON = { value: 1 };
