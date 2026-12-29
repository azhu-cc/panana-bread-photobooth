/*
  FILTER ENGINE
  One small WebGL program draws every filter. The live camera, the filter
  tiles, the strip preview and the printed file all go through renderFilter(),
  so what you see is what prints. The looks live in src/config/filters.js.
*/
import { getFilter, EXTRAS } from "../config/filters.js";
import { BLUE_NOISE } from "./blueNoise.js";

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

const BLUR = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 d;
void main(){vec4 c=texture2D(t,v)*.1964;
c+=(texture2D(t,v+d*1.4117)+texture2D(t,v-d*1.4117))*.2969;
c+=(texture2D(t,v+d*3.2941)+texture2D(t,v-d*3.2941))*.0945;
c+=(texture2D(t,v+d*5.1765)+texture2D(t,v-d*5.1765))*.0104;gl_FragColor=c;}`;

/* Starlight. First keep only small bright points, then smear them into rays. */
const STAR = `precision highp float;varying vec2 v;uniform sampler2D t,tSoft;uniform vec2 d;uniform float k,gain;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
  if(k<0.){
    vec3 c=.25*(texture2D(t,v+d).rgb+texture2D(t,v-d).rgb+texture2D(t,v+vec2(d.x,-d.y)).rgb+texture2D(t,v+vec2(-d.x,d.y)).rgb)*gain;
    /* a point is brighter than everything in a ring around it, so edges and white shirts don't count */
    float l=lum(c),w=0.;
    for(int i=0;i<8;i++){float a=float(i)*.7854;w=max(w,lum(texture2D(tSoft,v+vec2(cos(a),sin(a))*d*36.).rgb)*gain);}
    float m=smoothstep(.45,.85,l)*smoothstep(-k,-k+.2,l-w);
    gl_FragColor=vec4(mix(vec3(l),c,.7)*m,1.);return;
  }
  vec3 s=vec3(0.);float a=1.;
  for(int i=0;i<4;i++){s+=texture2D(t,v+d*float(i)).rgb*a;a*=k;}
  gl_FragColor=vec4(s*(1.-k)/(1.-a),1.);
}`;

const MAIN = (dots) => `#define DOTS ${dots}
precision highp float;varying vec2 v;
uniform sampler2D tImg,tSoft,tWide,tStar,tNoise;uniform vec2 res;uniform float seed,leakSeed;
uniform float gain,exposure,contrast,fade,warmth,saturation,flash,vignette,soft,glow,halation,grain,leak,dust,paper,dotSize,star,toner,splitAmt,useMono,useTones;
uniform vec3 glowTint,splitA,splitB,mono,toneA,toneB,toneC,ink0,ink1,ink2;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 shoulder(vec3 c){vec3 x=max(c-.78,0.);return min(c,.78)+.22*(1.-exp(-x/.22));}
float scurve(float x,float k){float s=x*x*(3.-2.*x);return mix(x,mix(s,s*s*(3.-2.*s),.35),k);}
vec3 grade(vec2 uv){
  float asp=res.x/res.y;
  vec3 c=texture2D(tImg,uv).rgb,s=texture2D(tSoft,uv).rgb,w=texture2D(tWide,uv).rgb;
  c=mix(c,max(s,c*.55+s*.45),soft);
#if DOTS>0
  c=max(c+(c-s)*1.5+(c-w)*.3,0.);
#endif
  c*=gain*exp2(exposure*1.7);w*=gain*exp2(exposure*1.2);s*=gain;
  vec2 q=(uv-vec2(.5,.56))*vec2(asp,1.);
  float fall=exp(-dot(q,q)*3.1);
  c*=mix(1.,.5+.86*fall,flash);w*=mix(1.,.6+.6*fall,flash);
  vec3 hl=w*smoothstep(.2,.86,lum(w));
  c=1.-(1.-min(c,1.))*(1.-min(hl*glow*glowTint*.72,.92))+max(c-1.,0.);
  float ring=smoothstep(.62,.98,lum(s))*(1.-smoothstep(.35,.95,lum(c)));
  c+=halation*ring*vec3(.62,.2,.07);
  c*=vec3(1.+.17*warmth,1.+.015*warmth,1.-.24*warmth);
  if(leak>0.){
    float side=h1(vec2(leakSeed,3.7)),k=h1(vec2(leakSeed,9.1));
    vec2 u=side>.5?uv:vec2(1.-uv.x,uv.y);
    float n=fbm(vec2(u.y*1.6+k*9.,leakSeed*2.3))-.5;
    float a=u.x*1.15+(u.y-.5)*(k-.5)*1.1+n*.5;
    float core=exp(-pow(max(a,0.)/.13,1.5)),mid=exp(-pow(max(a,0.)/.3,1.7)),far=exp(-pow(max(a,0.)/.56,1.9));
    vec3 L=vec3(1.,.93,.66)*core*.85+vec3(1.,.5,.16)*mid*.62+vec3(.86,.16,.14)*far*.42;
    float band=exp(-pow((u.y-(.15+.7*k)-u.x*.18)/.1,2.))*smoothstep(.95,.1,u.x)*.34;
    L+=vec3(1.,.42,.2)*band;
    c=1.-(1.-min(c,1.))*(1.-min(L*leak,.96));
  }
#if DOTS==0
  if(star>0.){vec3 r=texture2D(tStar,uv).rgb;c+=r*(.35+min(lum(r)*5.,1.))*star*3.4*vec3(1.,.95,.88);}
#endif
  c=shoulder(c);
  return c;
}
vec3 look(vec2 uv){
  vec3 c=grade(uv);
  if(useMono>.5)c=vec3(dot(c,mono));
  c=vec3(scurve(c.r,contrast),scurve(c.g,contrast),scurve(c.b,contrast));
  float l=lum(c);
  c=mix(vec3(l),c,useMono>.5?1.:saturation);
  if(splitAmt>0.){
    vec3 a=1.-(1.-c)*(1.-splitA*.55),b=c*mix(vec3(1.),splitB,.9);
    c=mix(c,mix(a,b,smoothstep(.05,.75,l)),splitAmt);
  }
  return clamp(c,0.,1.);
}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
/* tone 0..1 (1 = full ink) -> coverage, as a round-dot screen */
float screen(vec2 px,float cell,float ang,float tone){
  vec2 g=rot(ang)*px/cell;vec2 f=abs(fract(g)-.5);
  float d=length(f);
  float r=tone<.7?sqrt(tone/3.14159)*1.06:mix(.5,.74,(tone-.7)/.3);
  if(tone<.03)r*=tone/.03;
  float aa=.75/cell;
  return smoothstep(r+aa,r-aa,d);
}
vec2 cellUv(vec2 px,float cell,float ang){mat2 m=rot(ang);vec2 g=m*px/cell;vec2 c=(floor(g)+.5)*cell;return (c*m)/res;}
void main(){
  vec2 uv=v,px=v*res;float asp=res.x/res.y;
  vec3 c,N=look(uv);
#if DOTS==0
  c=N;
#elif DOTS==4
  vec3 pap=ink0;
#else
  float cell=max(dotSize*res.y,3.);vec3 pap=ink0;
#endif
#if DOTS==1
  float a=.7854,mid=look(cellUv(px,cell,a)).r,l0=mix(mid,N.r,.62);
  l0=clamp(l0+(N.r-mid)*.5,0.,1.);
  c=mix(pap,ink1,screen(px,cell,a,1.-l0));
#elif DOTS==2
  float A=mix(look(cellUv(px,cell,.262)).r,N.r,.5),B=mix(look(cellUv(px,cell,1.309)).g,N.g,.5),C=mix(look(cellUv(px,cell,0.)).b,N.b,.5);
  vec3 K=mix(look(cellUv(px,cell,.7854)),N,.5);
  float k=1.-max(K.r,max(K.g,K.b));k=smoothstep(.42,1.,k);k*=k*.35+.65;
  float cy=screen(px,cell,.262,clamp((1.-A)*.96-k*.35,0.,1.));
  float ma=screen(px,cell,1.309,clamp((1.-B)*.9-k*.35,0.,1.));
  float ye=screen(px,cell,0.,clamp((1.-C)*.9-k*.3,0.,1.));
  c=pap*mix(vec3(1.),vec3(.12,.66,.88),cy)*mix(vec3(1.),vec3(.93,.2,.47),ma)*mix(vec3(1.),vec3(1.,.88,.16),ye);
  c=mix(c,vec3(.17,.12,.12),screen(px,cell,.7854,k)*.92);
#elif DOTS==3
  vec2 off=vec2(.006,-.004)*vec2(1./asp,1.);
  float a=1.309,b=.262;
  float la=mix(look(cellUv(px,cell,a)).r,N.r,.5),lb=mix(look(cellUv(px+off*res,cell,b)).r,look(uv+off).r,.5);
  float ta=screen(px,cell,a,smoothstep(.24,1.,1.-la));
  float tb=screen(px+off*res,cell,b,clamp(1.14-lb*1.1,0.,1.)*.86);
  float m1=.88+.2*vn(px/res.y*90.+3.),m2=.86+.22*vn(px/res.y*70.+31.);
  c=pap*mix(vec3(1.),ink2,tb*min(m2,1.))*mix(vec3(1.),ink1,ta*min(m1,1.));
#elif DOTS==4
  if(toner>0.){
    /* photocopy: solid blacks, clean paper, speckle only where they meet */
    vec2 g=px/max(res.y/340.,1.);
    float n=.6*h1(floor(g)+seed*7.)+.4*vn(g*.55+seed*3.)-.5;
    float t=(.5-N.r)+n*toner;
    float ink=smoothstep(-.05,.05,t)*(.93+.12*(fbm(px/res.y*34.)-.2));
    ink=max(ink,step(.9986,h1(floor(g*.7)+31.)));
    c=mix(pap,ink1,min(ink,1.));
  }else{
    /* thermal printer: every dot is burned or it isn't */
    float cell=max(floor(dotSize*res.y+.5),1.);vec2 q=floor(px/cell);
    float t=texture2D(tNoise,(q+.5)/64.).r,g=look((q+.5)*cell/res).r;
    float ink=step(g,t*.94+.03);
    ink*=.93+.07*vn(vec2(q.x*.9,3.))-.05*step(.93,h1(vec2(q.y,5.)));
    c=mix(pap,ink1,ink);
  }
#endif
  float l=lum(c);
  if(useTones>.5){
    float t=l;
    if(paper>.4)t=clamp(t+(fbm(uv*vec2(asp,1.)*5.+seed*.0)-.47)*.13*paper,0.,1.);
    c=t<.5?mix(toneA,toneB,t*2.):mix(toneB,toneC,t*2.-1.);
  }
  if(fade>0.)c=c*(1.-fade)+fade*mix(vec3(.62,.55,.5),vec3(.6),useMono);
  if(grain>0.){
    float sc=res.y/300.;vec2 g=px/max(sc,.72)+seed*vec2(37.,17.);
    float n=(h1(floor(g))+vn(g*.83+5.)+vn(g*.5+11.))/3.-.5;
    float amt=grain*.42*(1.-.55*abs(l*2.-1.))*mix(.7,1.,step(l,.9));
    vec3 cn=useMono>.5?vec3(n):n+.22*(vec3(h1(g+1.3),h1(g+7.7),h1(g+4.1))-.5);
    c+=cn*amt;
  }
  if(dust>0.){
    vec2 a=uv*vec2(asp,1.);float m=0.;
    for(int i=0;i<9;i++){float f=float(i);vec2 p=vec2(h1(vec2(f,leakSeed))*asp,h1(vec2(f+20.,leakSeed)));float r=.0016+.0034*h1(vec2(f+40.,leakSeed));
      m+=step(h1(vec2(f+60.,leakSeed)),dust)*smoothstep(r,r*.4,length((a-p)*vec2(1.,.7+.6*h1(vec2(f,1.)))));}
    for(int i=0;i<3;i++){float f=float(i);float x=h1(vec2(f+80.,leakSeed))*asp+.012*sin(uv.y*3.+f*2.)+.004*(vn(vec2(uv.y*20.,f))-.5);
      float seg=smoothstep(.35,.6,vn(vec2(uv.y*3.+f*7.,leakSeed)));
      m+=step(h1(vec2(f+90.,leakSeed)),dust*.9)*seg*.55*smoothstep(.0016,.0004,abs(a.x-x));}
    c=mix(c,vec3(.98,.95,.88),clamp(m,0.,1.)*.85);
  }
  if(vignette>0.){
    vec2 q=(uv-.5)*vec2(1.,.92);float r=smoothstep(.34,.86,length(q)*1.16);
    c*=mix(vec3(1.),mix(vec3(.3,.16,.17),vec3(.16),useMono),r*vignette);
  }
  if(paper>0.){
    float f=(vn(vec2(px.x*.5,px.y*.13)/max(res.y/420.,.7))-.5)*.5+(fbm(px/res.y*46.)-.5);
    c*=1.+f*.13*paper;
  }
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;

const NUM = ["exposure", "contrast", "fade", "warmth", "saturation", "flash", "vignette", "soft", "glow", "halation", "grain", "leak", "dust", "paper", "dotSize", "star", "toner"];
/* Average brightness, weighted to the middle where faces are. */
const tiny = document.createElement("canvas");
tiny.width = 16; tiny.height = 12;
const tctx = tiny.getContext("2d", { willReadFrequently: true });
function brightness(c) {
  tctx.drawImage(c, 0, 0, 16, 12);
  const d = tctx.getImageData(0, 0, 16, 12).data;
  let s = 0, n = 0;
  for (let i = 0; i < 192; i++) {
    const dx = ((i % 16) - 7.5) / 8, dy = (Math.floor(i / 16) - 5) / 6, k = Math.exp(-(dx * dx + dy * dy) * 1.6);
    s += k * (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11); n += k;
  }
  return s / n / 255;
}
/* Dim rooms get lifted so the look still works. meter keeps live video steady. */
function autoGain(prep, amount, meter) {
  if (!amount) return 1;
  let b;
  if (meter) {
    if (!meter.n || meter.n > 14) { const now = brightness(prep); meter.b = meter.b ? meter.b * 0.6 + now * 0.4 : now; meter.n = 0; }
    meter.n++;
    b = meter.b;
  } else b = brightness(prep);
  return Math.pow(2, Math.max(-0.15, Math.min(1.5, Math.log2(0.47 / Math.max(b, 0.05)))) * amount);
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a + (b - a) * t;

/* Turns a filter + slider position + switches into one flat list of numbers. */
function resolveLook(id, dial, extras = {}) {
  const f = getFilter(id);
  const look = { saturation: 1, dotSize: 0.016, auto: 0.45, ...f.look };
  if (f.dial) {
    const t = dial ?? f.dial.start;
    for (const k in f.dial.from) look[k] = mix(f.dial.from[k], f.dial.to[k], t);
  }
  for (const x of EXTRAS) if (extras[x.id] && x.add) for (const k in x.add) look[k] = Math.max(look[k] || 0, x.add[k]);
  return look;
}

/*
  Graphics drivers can take seconds to build these programs. warmFilters()
  starts them in the background from the landing page, and the curtain waits
  for filtersReady() before it opens, so nobody sees a freeze.
*/
let G = null; // null = not started, false = no WebGL here
function start() {
  if (G !== null) return G;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return (G = false);
  const build = (fs) => {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => {
      const x = gl.createShader(type);
      gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x);
      return x;
    });
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    return { p, sh, u: null };
  };
  G = { canvas, gl, ext: gl.getExtension("KHR_parallel_shader_compile"), blur: build(BLUR), star: build(STAR), mains: [0, 1, 2, 3, 4].map((n) => build(MAIN(n))), set: false };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); G = null; });
  return G;
}
/* Waits for one program, then looks up its settings. */
function use(o) {
  const { gl } = G;
  if (o.u) return o;
  if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error(o.sh.map((x) => gl.getShaderInfoLog(x)).join("\n") || "link failed");
  o.u = {};
  for (let i = 0; i < gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(o.p, i).name; o.u[n] = gl.getUniformLocation(o.p, n); }
  return o;
}
function boot() {
  if (!start() || G.set) return G;
  const { gl } = G;
  try {
    use(G.blur); use(G.star);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      return t;
    };
    const target = () => ({ t: tex(), f: gl.createFramebuffer(), w: 0, h: 0 });
    G.size = (o, w, h) => {
      if (o.w === w && o.h === h) return o;
      o.w = w; o.h = h;
      gl.bindTexture(gl.TEXTURE_2D, o.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
      return o;
    };
    G.img = tex(); G.rt = [target(), target(), target(), target()]; G.stars = [target(), target(), target(), target()];
    G.noise = tex();
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, Uint8Array.from(atob(BLUE_NOISE), (c) => c.charCodeAt(0)));
    G.prep = document.createElement("canvas"); G.pctx = G.prep.getContext("2d");
    G.set = true;
  } catch (err) {
    console.error("Filters need WebGL:", err);
    G = false;
  }
  return G;
}
let warm;
export function warmFilters() {
  return (warm = warm || new Promise((done) => {
    const g = start(), t0 = performance.now();
    if (!g) return done();
    const all = [g.blur, g.star, ...g.mains];
    const look = () => {
      if (G !== g) return done();
      if (g.ext && performance.now() - t0 < 20000 && !all.every((o) => g.gl.getProgramParameter(o.p, g.ext.COMPLETION_STATUS_KHR))) return setTimeout(look, 60);
      // one tiny picture each, so the driver's first-use work happens now too
      const src = Object.assign(document.createElement("canvas"), { width: 16, height: 12 }), to = Object.assign(document.createElement("canvas"), { width: 16, height: 12 }).getContext("2d");
      src.getContext("2d").fillRect(0, 0, 16, 12);
      const ids = ["starlight", "halftone", "comic-dots", "two-ink", "receipt"];
      const next = () => { const id = ids.shift(); if (!id) return done(); renderFilter(to, src, 0, 0, 16, 12, { filter: id }); setTimeout(next, 16); };
      next();
    };
    look();
  }));
}
export const filtersReady = warmFilters;

/* Rays are drawn at one fixed size, so they look the same on a tile and in print. */
const STAR_H = 300, TILT = 0.2, RAYS = [0, 1, 2, 3].map((n) => [Math.cos(TILT + (n * Math.PI) / 2), Math.sin(TILT + (n * Math.PI) / 2)]);
function starPass(g, soft, W, H, gain, star) {
  const { gl, size, star: { p, u }, stars: [src, a, b, sum] } = g, h = STAR_H, w = Math.round((h * W) / H);
  [src, a, b, sum].forEach((o) => size(o, w, h));
  gl.useProgram(p);
  gl.uniform1i(u.t, 0); gl.uniform1i(u.tSoft, 1); gl.uniform1f(u.gain, gain);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, soft);
  gl.activeTexture(gl.TEXTURE0);
  const pass = (from, to, dx, dy, k) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, from.t);
    gl.uniform2f(u.d, dx, dy); gl.uniform1f(u.k, k);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  pass({ t: g.img }, src, 0.25 / w, 0.25 / h, -Math.max(0.04, 0.3 - 0.18 * star)); // more sparkle = softer shine counts too
  gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  for (const [x, y] of RAYS) {
    pass(src, a, x / w, y / h, 0.955);
    pass(a, b, (x * 4) / w, (y * 4) / h, 0.83);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    pass(b, sum, (x * 16) / w, (y * 16) / h, 0.47);
    gl.disable(gl.BLEND);
  }
}

/* The part of the source that fills a w:h box. crop = {x, y, zoom}, 0..1 */
export function cropRect(sw, sh, w, h, crop = {}) {
  const { x = 0.5, y = 0.5, zoom = 1 } = crop;
  const k = Math.min(sw / w, sh / h) / zoom;
  const cw = w * k, ch = h * k;
  return [(sw - cw) * x, (sh - ch) * y, cw, ch];
}

/*
  Draws src (video, image or canvas) through a filter onto ctx at x, y, w, h.
  opts: { filter, dial, extras, crop, mirror, seed, leakSeed, scale, meter }
*/
export function renderFilter(ctx, src, x, y, w, h, opts = {}) {
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height;
  if (!sw || !sh) return;
  const W = Math.round(w * (opts.scale || 1)), H = Math.round(h * (opts.scale || 1));
  const g = boot();
  const rect = cropRect(sw, sh, W, H, opts.crop);
  const paint = (c, dx, dy, dw, dh) => {
    c.save();
    c.imageSmoothingQuality = "high";
    if (opts.mirror) { c.translate(dx * 2 + dw, 0); c.scale(-1, 1); }
    c.drawImage(src, ...rect, dx, dy, dw, dh);
    c.restore();
  };
  if (!g || !opts.filter || (opts.filter === "none" && !opts.extras?.leak && !opts.extras?.dust)) {
    if (!g && opts.filter && opts.filter !== "none") {
      const L = resolveLook(opts.filter, opts.dial, opts.extras);
      ctx.save();
      ctx.filter = `${L.mono ? "grayscale(1)" : `saturate(${L.saturation})`} contrast(${1 + (L.contrast || 0) * 0.5}) brightness(${1 + (L.exposure || 0)}) sepia(${L.mono ? 0 : Math.max(0, L.warmth || 0) * 0.4})`;
      paint(ctx, x, y, w, h);
      ctx.restore();
    } else paint(ctx, x, y, w, h);
    return;
  }
  const { gl, blur, prep, pctx, rt, size } = g, L = resolveLook(opts.filter, opts.dial, opts.extras);
  let main;
  try { main = use(g.mains[{ one: 1, cmyk: 2, two: 3, bit: 4 }[L.dots] || 0]); } catch (err) { console.error("A filter could not start:", err); G = false; return renderFilter(ctx, src, x, y, w, h, opts); }
  if (prep.width !== W || prep.height !== H) { prep.width = W; prep.height = H; }
  paint(pctx, 0, 0, W, H);
  if (g.canvas.width !== W || g.canvas.height !== H) { g.canvas.width = W; g.canvas.height = H; }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, g.img);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, prep);

  const pass = (from, to, dx, dy) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
    gl.viewport(0, 0, to.w, to.h);
    gl.bindTexture(gl.TEXTURE_2D, from);
    gl.uniform2f(blur.u.d, dx, dy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const sw2 = Math.max(8, W >> 1), sh2 = Math.max(8, H >> 1), ww = Math.max(8, W >> 3), wh = Math.max(8, H >> 3);
  const [s1, s2, w1, w2] = rt;
  size(s1, sw2, sh2); size(s2, sw2, sh2); size(w1, ww, wh); size(w2, ww, wh);
  gl.useProgram(blur.p);
  gl.uniform1i(blur.u.t, 0);
  const a = H / W;
  pass(g.img, s1, 0.0048 * a, 0); pass(s1.t, s2, 0, 0.0048);
  pass(s2.t, s1, 0.0032 * a, 0); pass(s1.t, s2, 0, 0.0032);
  pass(s2.t, w1, 0.016 * a, 0); pass(w1.t, w2, 0, 0.016);
  pass(w2.t, w1, 0.03 * a, 0); pass(w1.t, w2, 0, 0.03);

  const gain = autoGain(prep, L.auto, opts.meter);
  if (L.star) starPass(g, s2.t, W, H, gain, L.star);

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H);
  gl.useProgram(main.p);
  const u = main.u, f = (n, x) => u[n] && gl.uniform1f(u[n], x), c3 = (n, h) => u[n] && gl.uniform3fv(u[n], Array.isArray(h) ? h : rgb(h));
  [[g.img, "tImg"], [s2.t, "tSoft"], [w2.t, "tWide"], [g.stars[3].t, "tStar"], [g.noise, "tNoise"]].forEach(([t, n], i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (u[n]) gl.uniform1i(u[n], i);
  });
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(u.res, W, H);
  NUM.forEach((n) => f(n, L[n] || 0));
  f("gain", gain); f("seed", opts.seed ?? 1); f("leakSeed", opts.leakSeed ?? 1);
  f("useMono", L.mono ? 1 : 0); c3("mono", L.mono || [0.3, 0.59, 0.11]);
  f("useTones", L.tones ? 1 : 0);
  const t = L.tones || ["#000000", "#808080", "#ffffff"];
  c3("toneA", t[0]); c3("toneB", t[1]); c3("toneC", t[2]);
  const sp = L.split || ["#000000", "#ffffff", 0];
  c3("splitA", sp[0]); c3("splitB", sp[1]); f("splitAmt", sp[2]);
  c3("glowTint", L.glowTint || "#ffffff");
  const ink = L.inks || [];
  c3("ink0", ink[0] || "#ffffff"); c3("ink1", ink[1] || "#000000"); c3("ink2", ink[2] || "#ff0000");
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(g.canvas, x, y, w, h);
}
