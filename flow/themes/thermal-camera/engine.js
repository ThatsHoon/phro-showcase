// Adapted from Lemo-Opuscar styles/thermal-camera/demo (MIT).
// The demo keeps its camera engine tangled with its film (a snowy apartment block, a cat, a retrofit report). This file
// cuts the reusable parts out of it into one module:
//   from src/glsl.js    NOISE, the radiometric model (apparent temperature, reflected environment), the iron palette
//   from src/thermal.js the thermal materials TM / TMC, the picture/thermal mesh registry, setPass
//   from src/post.js    render targets, the sensor simulation, bloom, the composite (split line, isotherm, palette)
//   from src/film.js    the two-pass render of one frame (`shoot`)
//   from src/hud.js     the camera's own screen: colour scale, crosshair, readings, labels, boxes, time stamp, read-back
// Changes: the facade layout and building constants are gone; the reflected environment is three uniforms instead of a
// fixed winter sky; the sensor size is a parameter; the HUD draws on the flow's own canvas and registers text through
// the flow's `read`; fonts are the installed ones. The demo's scenes, cat, words, timeline and sound are not here.
import * as THREE from 'three';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const eo3 = (k) => 1 - Math.pow(1 - k, 3);
const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------------------------------------ GLSL
export const NOISE = `
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float h31(vec3 p3){ p3=fract(p3*.1031); p3+=dot(p3,p3.zyx+31.32); return fract((p3.x+p3.y)*p3.z); }
vec2 h22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float vn2(vec2 x){ vec2 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm2(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn2(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
float fbm3(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn3(p); p=p*2.03+vec3(1.7,9.2,4.1); a*=.5; } return s; }
`;

// what the camera reads off a surface: emissivity falls at grazing angles, the rest is the reflected surroundings
export const THERMO = `
uniform float uEnvH, uEnvZ, uEnvG;
float envT(vec3 R){
  if(R.y>0.){ float k=pow(clamp(R.y,0.,1.),.55); return mix(uEnvH,uEnvZ,k); }
  return uEnvG;
}
float apparent(float T, float eps, vec3 N, vec3 V){
  float ndv=clamp(abs(dot(N,V)),0.,1.);
  float e=eps*(1.-.55*pow(1.-ndv,5.));
  vec3 R=reflect(-V,N);
  return e*T+(1.-e)*envT(R);
}
`;

export const IRON = `
vec3 iron(float v){
  v=clamp(v,0.,1.);
  vec3 c0=vec3(0.0,0.0,0.03), c1=vec3(0.07,0.02,0.33), c2=vec3(0.30,0.03,0.58), c3=vec3(0.60,0.07,0.58), c4=vec3(0.86,0.20,0.32), c5=vec3(0.98,0.47,0.07), c6=vec3(1.0,0.75,0.13), c7=vec3(1.0,0.98,0.86);
  if(v<0.10) return mix(c0,c1,v/0.10);
  if(v<0.25) return mix(c1,c2,(v-0.10)/0.15);
  if(v<0.40) return mix(c2,c3,(v-0.25)/0.15);
  if(v<0.55) return mix(c3,c4,(v-0.40)/0.15);
  if(v<0.70) return mix(c4,c5,(v-0.55)/0.15);
  if(v<0.86) return mix(c5,c6,(v-0.70)/0.16);
  return mix(c6,c7,(v-0.86)/0.14);
}
`;
export const IRON_STOPS = [[0, [0, 0, 8]], [0.10, [18, 5, 84]], [0.25, [77, 8, 148]], [0.40, [153, 18, 148]], [0.55, [219, 51, 82]], [0.70, [250, 120, 18]], [0.86, [255, 191, 33]], [1, [255, 250, 219]]];
export function ironCss(v) {
  v = clamp(v, 0, 1);
  for (let i = 1; i < IRON_STOPS.length; i++) if (v <= IRON_STOPS[i][0]) { const a = IRON_STOPS[i - 1], b = IRON_STOPS[i], f = (v - a[0]) / (b[0] - a[0]); return `rgb(${a[1].map((c, k) => Math.round(c + (b[1][k] - c) * f)).join(',')})`; }
  return 'rgb(255,250,219)';
}
export const ISO = '#2bd14a', VERDICT = '#7dffa0';

// ------------------------------------------------------------------------------------------------ thermal materials
// uniforms shared by every material (picture and thermal). uEnvH/uEnvZ: reflected °C at the horizon and the zenith; uEnvG: below
export const U = { uTime: { value: 0 }, uEnvH: { value: -11 }, uEnvZ: { value: -26 }, uEnvG: { value: -8 } };

export const THERM_VS = `
varying vec3 vW; varying vec3 vN; varying vec3 vL;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vL=p.xyz; vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
export const THERM_HEAD = NOISE + THERMO + `
uniform float uTime;
varying vec3 vW; varying vec3 vN; varying vec3 vL;
vec3 NN(){ vec3 n=normalize(vN); return gl_FrontFacing? n : -n; }
vec3 VV(){ return normalize(cameraPosition-vW); }
`;

// Generic: T = base + gradient + up to 6 gaussian hot spots [x,y,z,r,amp] + a warm top + surface noise; emissivity eps.
// The returned material's uniforms (uBase, uAmp[i], ...) may be animated from t.
export function TM(o = {}) {
  const hot = (o.hot || []).slice(0, 6); while (hot.length < 6) hot.push([0, 0, 0, 1, 0]);
  return new THREE.ShaderMaterial({
    vertexShader: THERM_VS, side: o.side ?? THREE.FrontSide,
    fragmentShader: THERM_HEAD + `
uniform float uBase, uEps, uNoise, uNs, uWorld, uTop; uniform vec3 uGrad; uniform vec4 uHot[6]; uniform float uAmp[6];
void main(){
  vec3 P=mix(vL,vW,uWorld);
  float T=uBase+dot(P,uGrad);
  for(int i=0;i<6;i++){ vec3 d=P-uHot[i].xyz; float r=uHot[i].w; T+=uAmp[i]*exp(-dot(d,d)/(r*r)); }
  vec3 N=NN();
  T+=uTop*smoothstep(.55,.9,N.y);
  T+=uNoise*(vn3(vW*uNs)-.5)+.4*uNoise*(vn3(vW*uNs*3.1)-.5);
  gl_FragColor=vec4(apparent(T,uEps,N,VV()),0.,0.,1.);
}`,
    uniforms: {
      ...U,
      uBase: { value: o.T ?? -6 }, uEps: { value: o.eps ?? 0.93 },
      uNoise: { value: o.noise ?? 0.25 }, uNs: { value: o.ns ?? 3 }, uWorld: { value: o.world ? 1 : 0 },
      uTop: { value: o.top ?? 0 }, uGrad: { value: new THREE.Vector3(...(o.grad || [0, 0, 0])) },
      uHot: { value: hot.map((h) => new THREE.Vector4(h[0], h[1], h[2], h[3])) }, uAmp: { value: hot.map((h) => h[4]) },
    },
  });
}
// custom thermal shader from a body `T=...; eps=...;` (vW, vL, N, V and uTime available).
// extra: { uName: { glsl: 'float', value } } or { ref: an existing uniform object }; o.vhead/o.vbody/o.fhead add varyings and code
export function TMC(body, extra = {}, side = THREE.FrontSide, o = {}) {
  const vs = THERM_VS.replace('varying vec3 vW;', (o.vhead || '') + '\nvarying vec3 vW;').replace('vL=p.xyz;', 'vL=p.xyz;\n' + (o.vbody || ''));
  return new THREE.ShaderMaterial({
    vertexShader: vs, side, transparent: !!o.transparent, depthWrite: !o.transparent,
    fragmentShader: THERM_HEAD + Object.keys(extra).map((k) => (extra[k].glsl.includes('[') ? `uniform ${extra[k].glsl};` : `uniform ${extra[k].glsl} ${k};`)).join('\n') + '\n' + (o.fhead || '') + `
void main(){
  vec3 N=NN(); vec3 V=VV(); float T=-6.; float eps=.93; float A=1.;
  ${body}
  gl_FragColor=vec4(apparent(T,eps,N,V),0.,0.,A);
}`,
    uniforms: { ...U, ...Object.fromEntries(Object.entries(extra).map(([k, v]) => [k, v.ref || { value: v.value }])) },
  });
}

// registry: every mesh carries a picture material and a thermal material (null: absent from that pass)
export const MESHES = [];
export function add(parent, geo, photo, therm, opt = {}) {
  const m = new THREE.Mesh(geo, photo || therm);
  m.userData.photo = photo; m.userData.therm = therm;
  m.castShadow = opt.cast ?? true; m.receiveShadow = opt.recv ?? true;
  if (opt.order !== undefined) m.renderOrder = opt.order;
  parent.add(m); MESHES.push(m); return m;
}
export function setPass(pass) {
  for (const m of MESHES) {
    const mat = pass === 'photo' ? m.userData.photo : m.userData.therm;
    m.visible = !!mat && m.userData.on !== false;
    if (mat) m.material = mat;
  }
}

// ------------------------------------------------------------------------------------------------ passes
// W, H: the GL frame. sensor: the detector grid (the demo used 640×360, a 640×480 core cropped to 16:9); the thermal
// pass renders at 3× the grid and is integrated down with an optics blur.
export function makePost(renderer, W, H, sensor = { w: 640, h: 360 }) {
  const SW = sensor.w, SH = sensor.h;
  const rtPhoto = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  rtPhoto.depthTexture = new THREE.DepthTexture(W, H); rtPhoto.depthTexture.type = THREE.FloatType;
  const TW = SW * 3, TH = SH * 3;
  const rtThermHi = new THREE.WebGLRenderTarget(TW, TH, { type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  rtThermHi.depthTexture = new THREE.DepthTexture(TW, TH); rtThermHi.depthTexture.type = THREE.FloatType;
  const rtSensor = new THREE.WebGLRenderTarget(SW, SH, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const bw = Math.round(W / 4), bh = Math.round(H / 4);
  const rtB = [0, 1, 2, 3].map((i) => new THREE.WebGLRenderTarget(i < 2 ? bw : bw / 2, i < 2 ? bh : bh / 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new THREE.PlaneGeometry(2, 2);
  const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  function pass(fs, uniforms) { const m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false }); const s = new THREE.Scene(); s.add(new THREE.Mesh(quadGeo, m)); return { s, m }; }
  const run = (p, rt) => { renderer.setRenderTarget(rt); renderer.render(p.s, quadCam); };

  const copy = pass('uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor=texture2D(tSrc,vUv); }', { tSrc: { value: null } });
  // sensor: optics blur from the 3× render, integrate, temporal noise, column fixed-pattern noise, row noise, lens shading
  const sensorPass = pass(NOISE + `
uniform sampler2D tHi; uniform vec2 uHiRes; uniform float uFrame, uNoise;
varying vec2 vUv;
void main(){
  vec2 px=vUv*uHiRes; float T=0., w=0.;
  for(int y=-3;y<=3;y++) for(int x=-3;x<=3;x++){ vec2 o=vec2(x,y); float k=exp(-dot(o,o)/7.); T+=texture2D(tHi,(px+o)/uHiRes).r*k; w+=k; }
  T/=w;
  vec2 sp=floor(vUv*vec2(${SW}.,${SH}.));
  float fr=uFrame;
  float n1=h21(sp+vec2(fr*17.31,fr*3.17))+h21(sp*1.7+vec2(fr*5.1,fr*11.9))-1.;
  float col=(h11(sp.x*.731+3.)-.5)*.10+(h11(floor(sp.x/8.)*1.37)-.5)*.05;
  float row=(h11(sp.y*.913+fr*.37)-.5)*.05;
  vec2 c=vUv-.5; float shade=-.35*dot(c,c)*2.;
  T+=uNoise*(n1*.11+col+row)+shade;
  gl_FragColor=vec4(T,0.,0.,1.);
}`, { tHi: { value: rtThermHi.texture }, uHiRes: { value: new THREE.Vector2(TW, TH) }, uFrame: { value: 0 }, uNoise: { value: 1 } });

  const bright = pass(`uniform sampler2D tSrc; uniform float uThr; varying vec2 vUv;
void main(){ vec3 s=vec3(0.); for(int y=0;y<2;y++) for(int x=0;x<2;x++) s+=texture2D(tSrc,vUv+(vec2(x,y)-.5)/vec2(${bw}.,${bh}.)).rgb; s/=4.;
  if(any(isnan(s))||any(isinf(s))) s=vec3(0.); s=min(s,vec3(60.)); float l=max(max(s.r,s.g),s.b); gl_FragColor=vec4(s*smoothstep(uThr,uThr*2.5,l),1.); }`, { tSrc: { value: rtPhoto.texture }, uThr: { value: 0.9 } });
  const blur = pass(`uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); s+=texture2D(tSrc,vUv+uDir*float(i)).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });

  const final = pass(NOISE + IRON + `
uniform sampler2D tPhoto, tDepth, tSensor, tB0, tB1, tTDepth; uniform vec2 uRes; uniform float uNear, uFar, uFocus, uAper, uFrame;
uniform float uLo, uHi, uIso, uIsoOn, uMsx, uExpo, uFlash, uSplitGlow, uDiv, uDde, uPhotoOnly, uThermOnly, uBloom;
uniform vec2 uA, uB;
varying vec2 vUv;
float lin(float d){ float z=d*2.-1.; return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }
float coc(vec2 uv){ float d=lin(texture2D(tDepth,uv).x); return clamp(uAper*abs(d-uFocus)/max(d,.01),0.,22.); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 photo(vec2 uv){
  float c0=coc(uv); vec3 acc=vec3(0.); float ws=0.;
  if(c0<.6){ acc=texture2D(tPhoto,uv).rgb; if(any(isnan(acc))) acc=vec3(0.); ws=1.; }
  else for(int i=0;i<48;i++){
    float fi=float(i); float r=sqrt((fi+.5)/48.); float a=fi*2.39996;
    vec2 su=uv+vec2(cos(a),sin(a))*r*c0/uRes; float cs=coc(su);
    float w=(cs>=c0*r*.8)?1.:.12; vec3 c=texture2D(tPhoto,su).rgb; if(any(isnan(c))) c=vec3(0.); c=min(c,vec3(40.)); w*=1.+1.5*smoothstep(1.,3.,dot(c,vec3(.3,.6,.1)));
    acc+=c*w; ws+=w;
  }
  vec3 col=acc/ws;
  col+=(texture2D(tB0,uv).rgb*.6+texture2D(tB1,uv).rgb*.9)*uBloom;
  col*=uExpo; col=aces(col); col=pow(col,vec3(1./2.2));
  float l=dot(col,vec3(.3,.59,.11));
  col=mix(col*vec3(.92,.98,1.08), col*vec3(1.04,1.0,.94), smoothstep(.15,.7,l));
  float vig=smoothstep(1.3,.35,length((uv-.5)*vec2(1.,.8)));
  return col*mix(.72,1.,vig);
}
float sensorT(vec2 uv){
  vec2 res=vec2(${SW}.,${SH}.);
  vec2 p=uv*res-.5; vec2 i=floor(p), f=p-i;
  vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f);
  float s=0.;
  for(int y=0;y<4;y++){ float wy= y==0?w0.y: y==1?w1.y: y==2?w2.y: w3.y;
    for(int x=0;x<4;x++){ float wx= x==0?w0.x: x==1?w1.x: x==2?w2.x: w3.x;
      s+=wx*wy*texture2D(tSensor,(i+vec2(float(x)-1.,float(y)-1.)+.5)/res).r; } }
  return s;
}
float ldT(vec2 uv){ return log(lin(texture2D(tTDepth,uv).x)); }
vec3 thermal(vec2 uv){
  float T=sensorT(uv);
  float Tb=0.; vec2 tp=1./vec2(${SW}.,${SH}.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) Tb+=texture2D(tSensor,uv+vec2(x,y)*tp*1.5).r; Tb/=9.;
  T+=uDde*(T-Tb);
  float v=(T-uLo)/(uHi-uLo);
  vec2 e=2./vec2(${TW}.,${TH}.); float l0=ldT(uv);
  float hp=l0-.25*(ldT(uv+vec2(e.x,0.))+ldT(uv-vec2(e.x,0.))+ldT(uv+vec2(0.,e.y))+ldT(uv-vec2(0.,e.y)));
  v+=clamp(-hp*5.,-.06,.06)*uMsx;
  vec3 th=iron(v);
  if(uIsoOn>.5 && T>uIso){ float k=clamp((T-uIso)/6.,0.,1.); th=mix(vec3(.10,.78,.22),vec3(.72,1.,.55),k)*(.85+.15*v); }
  th*=mix(.88,1.,smoothstep(1.3,.4,length((uv-.5)*vec2(1.,.75))));
  return th;
}
void main(){
  vec2 uv=vUv; vec2 px=uv*uRes;
  vec2 d=normalize(uB-uA); vec2 n=vec2(d.y,-d.x); float side=dot(px-uA,n);
  float m=smoothstep(-.7,.7,side);
  if(uPhotoOnly>.5) m=0.; if(uThermOnly>.5) m=1.;
  vec3 col=vec3(0.);
  if(m<.999) col=photo(uv);
  if(m>.001) col=mix(col,thermal(uv),m);
  float line=(1.-smoothstep(1.,2.2,abs(side)))*(1.-uPhotoOnly)*(1.-uThermOnly);
  col=mix(col,vec3(1.),line*.92);
  col+=vec3(1.,.55,.2)*.10*uSplitGlow*exp(-max(side,0.)/26.)*step(0.,side)*(1.-uThermOnly);
  if(uDiv>0.){ float dv=1.-smoothstep(1.,2.4,abs(px.x-uDiv)); col=mix(col,vec3(1.),dv*.95); }
  col=mix(col,vec3(1.),uFlash);
  col+=(h21(px+uFrame*7.13)-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`, {
    tPhoto: { value: rtPhoto.texture }, tDepth: { value: rtPhoto.depthTexture }, tSensor: { value: rtSensor.texture },
    tB0: { value: rtB[1].texture }, tB1: { value: rtB[3].texture }, tTDepth: { value: rtThermHi.depthTexture },
    uRes: { value: new THREE.Vector2(W, H) }, uNear: { value: .1 }, uFar: { value: 400 }, uFocus: { value: 20 }, uAper: { value: 0 }, uFrame: { value: 0 },
    uLo: { value: -10 }, uHi: { value: 8 }, uIso: { value: 8 }, uIsoOn: { value: 0 }, uMsx: { value: .5 }, uExpo: { value: 1 }, uFlash: { value: 0 }, uSplitGlow: { value: 0 },
    uDiv: { value: -1 }, uDde: { value: .55 }, uPhotoOnly: { value: 0 }, uThermOnly: { value: 0 }, uBloom: { value: 1 },
    uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() },
  });

  const sbuf = new Float32Array(SW * SH * 4);
  return {
    rtPhoto, rtThermHi, rtSensor, final, sbuf, TW, TH, SW, SH, F: final.m.uniforms,
    bloom() {
      bright.m.uniforms.tSrc.value = rtPhoto.texture; run(bright, rtB[0]);
      blur.m.uniforms.tSrc.value = rtB[0].texture; blur.m.uniforms.uDir.value.set(1 / bw, 0); run(blur, rtB[1]);
      blur.m.uniforms.tSrc.value = rtB[1].texture; blur.m.uniforms.uDir.value.set(0, 1 / bh); run(blur, rtB[0]);
      copy.m.uniforms.tSrc.value = rtB[0].texture; run(copy, rtB[1]);
      blur.m.uniforms.tSrc.value = rtB[1].texture; blur.m.uniforms.uDir.value.set(2 / (bw / 2), 0); run(blur, rtB[2]);
      blur.m.uniforms.tSrc.value = rtB[2].texture; blur.m.uniforms.uDir.value.set(0, 2 / (bh / 2)); run(blur, rtB[3]);
    },
    // after the thermal pass: the sensor, then read it back so every number on screen comes from the same buffer as the colours
    sense(frame, noise = 1) {
      sensorPass.m.uniforms.uFrame.value = frame; sensorPass.m.uniforms.uNoise.value = noise; run(sensorPass, rtSensor);
      renderer.readRenderTargetPixels(rtSensor, 0, 0, SW, SH, sbuf);
    },
    composite() { run(final, null); },
  };
}

// one frame of world: sp is 'photo', 'therm' or a split [A, B] in GL pixels (y up), thermal where dot(px-A, perp(B-A)) > 0
export function shoot(renderer, scene, camera, post, t, sp) {
  const F = post.F, frame = Math.floor(t * 30 + 1e-4);
  U.uTime.value = t;
  const photoOnly = sp === 'photo', thermOnly = sp === 'therm';
  F.uPhotoOnly.value = photoOnly ? 1 : 0; F.uThermOnly.value = thermOnly ? 1 : 0;
  if (Array.isArray(sp)) { F.uA.value.copy(sp[0]); F.uB.value.copy(sp[1]); F.uSplitGlow.value = sp[2] ?? 1; } else F.uSplitGlow.value = 0;
  F.uNear.value = camera.near; F.uFar.value = camera.far; F.uFrame.value = frame;
  if (!thermOnly) {
    setPass('photo');
    renderer.setRenderTarget(post.rtPhoto); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    post.bloom();
  }
  if (!photoOnly) {
    setPass('therm');
    const sh = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
    renderer.setRenderTarget(post.rtThermHi); renderer.setClearColor(new THREE.Color(U.uEnvH.value, 0, 0), 1); renderer.clear(); renderer.render(scene, camera);
    renderer.shadowMap.enabled = sh;
    post.sense(frame, 1);
  }
  post.composite();
}

// ------------------------------------------------------------------------------------------------ the camera's screen
export const FONT = { mono: '"DejaVu Sans Mono"', kr: '"Noto Sans KR", "Noto Sans CJK KR"', latin: '"Noto Sans", "DejaVu Sans"' };
export const fmt = (v) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
// displayed reading: the measured value with the meter's own ±0.1 refresh jitter at 6 Hz
export const jit = (t, id) => (hash1(Math.floor(t * 6) * 7.3 + id * 13.1) - 0.5) * 0.22;

// g: the flow's 2D canvas (W×H); post: the passes (for read-back). Every helper that draws must-read text takes `read`.
export function makeHud(g, W, H, post) {
  const S = W / 1920;
  function txt(s, x, y, size, o = {}) {
    g.save();
    g.font = `${o.w || 500} ${size * S}px ${o.font || FONT.mono}`; g.textAlign = o.align || 'left'; g.textBaseline = o.base || 'middle';
    g.globalAlpha = o.a ?? 1;
    if (o.halo !== false) { g.lineJoin = 'round'; g.lineWidth = (o.hw || 5) * S; g.strokeStyle = o.haloC || 'rgba(8,4,20,0.55)'; g.strokeText(s, x, y); }
    g.fillStyle = o.color || '#fff'; g.fillText(s, x, y);
    const w = g.measureText(s).width; g.restore(); return w;
  }
  const measure = (s, size, font = FONT.mono, w = 500) => { g.save(); g.font = `${w} ${size * S}px ${font}`; const m = g.measureText(s).width; g.restore(); return m; };
  // draw and register (only when fully shown)
  function say(read, id, s, x, y, size, o = {}) {
    const w = txt(s, x, y, size, o);
    if (read && (o.a ?? 1) >= 0.999) { const x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x; read(id, s, x0, y - size * S * 0.6, w, size * S * 1.2); }
    return w;
  }
  // read-back: canvas pixels (y down) to the sensor buffer
  const SW = post.SW, SH = post.SH, sb = post.sbuf;
  function sensorAt(px, py, r = 1) {
    const sx = Math.round(px / W * SW), sy = Math.round((1 - py / H) * SH); let s = 0, n = 0;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const xx = clamp(sx + i, 0, SW - 1), yy = clamp(sy + j, 0, SH - 1); s += sb[(yy * SW + xx) * 4]; n++; }
    return s / n;
  }
  function boxStat(x0, y0, x1, y1) {
    const a = { s: 0, n: 0, max: -1e9, mx: 0, my: 0 };
    const sx0 = Math.max(0, Math.floor(x0 / W * SW)), sx1 = Math.min(SW - 1, Math.ceil(x1 / W * SW));
    const sy0 = Math.max(0, Math.floor((1 - y1 / H) * SH)), sy1 = Math.min(SH - 1, Math.ceil((1 - y0 / H) * SH));
    for (let y = sy0; y <= sy1; y++) for (let x = sx0; x <= sx1; x++) { const v = sb[(y * SW + x) * 4]; a.s += v; a.n++; if (v > a.max) { a.max = v; a.mx = x; a.my = y; } }
    return { avg: a.s / Math.max(1, a.n), max: a.max, maxAt: [(a.mx + 0.5) / SW * W, (1 - (a.my + 0.5) / SH) * H] };
  }
  // spot-meter crosshair; k 0→1 collapses it onto its point
  function cross(x, y, k, big = 1) {
    const r = 14 * S * big, grow = 1 + 2.2 * (1 - k) ** 2, a = Math.min(1, k * 3);
    g.save(); g.globalAlpha = a; g.lineWidth = 2 * S;
    const d = () => { const R = r * grow; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.moveTo(x - R * 1.6, y); g.lineTo(x - R * 0.9, y); g.moveTo(x + R * 0.9, y); g.lineTo(x + R * 1.6, y); g.moveTo(x, y - R * 1.6); g.lineTo(x, y - R * 0.9); g.moveTo(x, y + R * 0.9); g.lineTo(x, y + R * 1.6); g.stroke(); };
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.save(); g.translate(1.4 * S, 1.4 * S); d(); g.restore(); g.strokeStyle = '#fff'; d();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 1.8 * S, 0, 7); g.fill(); g.restore();
  }
  // a label on a leader line from a world point (ax, ay) to (lx, ly)
  function leader(ax, ay, lx, ly, k) {
    if (k <= 0) return;
    g.save(); g.globalAlpha = Math.min(1, k * 2.5);
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4 * S; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lx, ly); g.stroke();
    const p = eo3(Math.min(1, k * 1.6)); g.strokeStyle = '#fff'; g.lineWidth = 1.8 * S; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lerp(ax, lx, p), lerp(ay, ly, p)); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ax, ay, 4 * S, 0, 7); g.fill(); g.restore();
  }
  function boxFrame(x0, y0, x1, y1, a, col = '#fff') {
    g.save(); g.globalAlpha = a; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4 * S; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = col; g.lineWidth = 2 * S; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    const c = 14 * S; g.lineWidth = 4 * S;
    for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.beginPath(); g.moveTo(x, y + sy * c); g.lineTo(x, y); g.lineTo(x + sx * c, y); g.stroke(); }
    g.restore();
  }
  // colour scale on the right edge, its ends as texture (24 px); a pointer for one reading
  const BX = 1838 * S, Y0 = 170 * S, Y1 = 880 * S, BW = 18 * S;
  function scale(lo, hi, a) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    for (let y = Y0; y < Y1; y++) { g.fillStyle = ironCss(1 - (y - Y0) / (Y1 - Y0)); g.fillRect(BX, y, BW, 1.3); }
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2 * S; g.strokeRect(BX, Y0, BW, Y1 - Y0);
    const step = (hi - lo) > 30 ? 10 : (hi - lo) > 14 ? 2 : 1;
    for (let v = Math.ceil(lo); v <= hi; v++) { if (v % step) continue; const y = Y1 - (v - lo) / (hi - lo) * (Y1 - Y0); const maj = v % (step * 5) === 0; g.strokeStyle = '#fff'; g.lineWidth = 1.3 * S; g.beginPath(); g.moveTo(BX - (maj ? 11 : 5) * S, y); g.lineTo(BX, y); g.stroke(); }
    g.restore();
    txt(fmt(hi).replace('.0', ''), BX + BW / 2, Y0 - 26 * S, 24, { align: 'center', a });
    txt(fmt(lo).replace('.0', ''), BX + BW / 2, Y1 + 26 * S, 24, { align: 'center', a });
    txt('°C', BX + BW / 2, Y0 - 58 * S, 20, { align: 'center', a, w: 400 });
  }
  function scalePointer(lo, hi, v, a) {
    const y = Y1 - clamp((v - lo) / (hi - lo), 0, 1) * (Y1 - Y0);
    g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(BX + BW + 3 * S, y); g.lineTo(BX + BW + 14 * S, y - 7 * S); g.lineTo(BX + BW + 14 * S, y + 7 * S); g.closePath(); g.fill(); g.restore();
  }
  // isotherm legend top left; time stamp bottom left (texture unless registered by the caller)
  function isoLegend(thr, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = ISO; g.fillRect(46 * S, 52 * S, 22 * S, 22 * S); g.restore(); txt(`Isotherm > ${thr.toFixed(1)} °C`, 80 * S, 63 * S, 24, { a, color: '#b5ffbf' }); }
  function stamp(s, a = 1) { txt(s, 46 * S, 1028 * S, 22, { a, w: 400, color: 'rgba(255,255,255,.92)' }); }
  return { S, txt, say, measure, sensorAt, boxStat, cross, leader, boxFrame, scale, scalePointer, isoLegend, stamp };
}

// world point → frame pixels (y down) for a camera and a frame size
const _p = new THREE.Vector3();
export function proj(camera, v, W, H) { _p.copy(v).project(camera); return [(_p.x * 0.5 + 0.5) * W, (1 - (_p.y * 0.5 + 0.5)) * H, _p.z < 1]; }
