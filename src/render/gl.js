// WebGL2: atlas indexado, instancias de 16 bytes, framebuffer nativo (índice + modo de luz) y composición con tabla de color × nivel.
import { ATLAS, ATLAS_PNG, OFFSET_PNG } from '../data/atlas.gen.js';
export const PAL = {}; ATLAS.pal.forEach(([r, t], i) => PAL[r + t] = i + 1);
export const HEX = {}; ATLAS.pal.forEach(([r, t, h]) => HEX[r + t] = h);
const EMIT = new Set(['flame1', 'flame2', 'flame3', 'ok0', 'warn0', 'danger0', 'energy0', 'energy1', 'select0', 'crystal2', 'crystal3', 'helio2', 'helio3', 'uran2', 'uran3']);
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const LV = 8, STRIDE = 16;
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No se pudo leer el atlas')); i.src = src; });

const VS = `#version 300 es
layout(location=0) in vec2 p; layout(location=1) in vec2 uv; layout(location=2) in vec4 sz; layout(location=3) in vec4 md;
uniform vec2 cam, res; out vec2 t; flat out vec4 m; out vec2 wp;
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 q=p+c*sz.xy; wp=q; int f=int(md.z); vec2 u=c; if((f&1)==1)u.x=1.-u.x; t=uv+u*sz.zw; m=md; vec2 s=(q-cam)/res*2.-1.; gl_Position=vec4(s,0,1);} `;
const FS = `#version 300 es
precision highp float; precision highp int; uniform sampler2D atlas; in vec2 t; flat in vec4 m; in vec2 wp; layout(location=0) out vec4 o;
void main(){ vec4 a=texelFetch(atlas,ivec2(floor(t)),0); if(a.a<.5)discard; int f=int(m.z); ivec2 w=ivec2(floor(wp)); if((f&2)==2&&((w.x+w.y)&1)==1)discard; if((f&4)==4&&((w.x&1)+(w.y&1))!=0)discard; float ix=(f&8)==8?m.w/255.:a.r; o=vec4(ix,m.x/255.,m.y/255.,1);} `;
const QV = `#version 300 es
out vec2 v; void main(){ vec2 c=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=c; gl_Position=vec4(c*2.-1.,0,1);} `;
const HEAD = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o; uniform sampler2D scene, lut, light, offs, bloom; uniform vec2 cam, res, lorg, lsize; uniform float time, sun, day, storm, shake; uniform vec3 sky, view; uniform float horizon, reveal;
`;
const LIGHT = `
vec2 lightAt(vec2 w){ return texture(light,((w/16.)-lorg)/lsize).rg; }
float level(ivec2 px, vec4 s, out float warm){ int g=int(s.g*255.+.5); vec2 w=cam+vec2(px)+.5; warm=0.; if(g>=11)return 5.; if(g>=3){ warm=lightAt(w).g; return float(g-3);} 
  int mt=int(s.b*255.+.5); ivec2 iw=ivec2(floor(w)); ivec2 c; vec4 q; vec2 ctr; if(g==2){ ivec2 h=ivec2(floor(vec2(iw)/2.))+ivec2(13,5); c=((h%48)+48)%48; q=texelFetch(offs,ivec2(c.x+mt*48,c.y),0); ctr=w+2.*(vec2(q.rg)*255.-64.);} else { c=((iw%48)+48)%48; q=texelFetch(offs,ivec2(c.x+mt*48,c.y),0); ctr=w+(vec2(q.rg)*255.-64.);} 
  vec2 l=lightAt(ctr); warm=l.g; float x=l.r*(g==2?.62:1.)+(q.b-.5)*.05; return clamp(floor(x*6.6),0.,g==2?(mt==4?3.:4.):6.); }
`;
const EM = HEAD + `void main(){ ivec2 p=ivec2(v*res); p.y=int(res.y)-1-p.y; vec4 s=texelFetch(scene,p,0); int i=int(s.r*255.+.5); vec4 c=texelFetch(lut,ivec2(i,0),0); o=vec4(i>0&&c.a>.7?c.rgb*(int(s.g*255.+.5)==0?0.:1.):vec3(0),1);} `;
const BL = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D scene; uniform vec2 dir; void main(){ vec3 c=texture(scene,v).rgb*.227; c+=(texture(scene,v+dir*1.38).rgb+texture(scene,v-dir*1.38).rgb)*.316; c+=(texture(scene,v+dir*3.23).rgb+texture(scene,v-dir*3.23).rgb)*.07; o=vec4(c,1);} `;
const CP = HEAD + LIGHT + `
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float ns(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);} 
float ridge(float x,float s){return ns(x*s)*.6+ns(x*s*2.3+9.)*.28+ns(x*s*5.1+3.)*.12;}
vec3 skyc(vec2 px){ float y=px.y/res.y; float hy=(px.y+cam.y-horizon)/210.; float b=floor(clamp(-hy,0.,1.)*9.)/9.; float dusk=smoothstep(.0,.35,sun)*(1.-smoothstep(.35,.8,sun)); vec3 nt=vec3(.055,.065,.135), top=mix(nt,sky*vec3(.52,.6,.78),sun), bot=mix(nt*1.7,sky*1.06,sun); bot=mix(bot,vec3(.93,.52,.33),dusk*.7); vec3 c=mix(bot,top,b);
 if(storm>0.)c=mix(c,vec3(.56,.42,.33)*(.3+.7*sun),storm*.8); vec2 w=floor(px); float a=6.2832*day; vec2 sp=vec2(res.x*(.5-.42*cos(a)),res.y*.5-sin(a)*res.y*.36); if(length(w-sp)<11.&&sun>.05)c=mix(c,vec3(1.,.93,.7),.95); vec2 mp=vec2(res.x*(.5+.42*cos(a)),res.y*.5+sin(a)*res.y*.36); if(length(w-mp)<8.&&length(w-mp-vec2(4,-3))>7.&&sun<.75)c=vec3(.86,.88,.8);
 if(sun<.45){vec2 g=floor((w+cam*.04)/3.);float s=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);if(s>.9965)c+=vec3(.55)*(1.-sun*2.2);} 
 for(int k=0;k<3;k++){float f=float(k),pr=.10+.11*f;float x=floor(w.x+cam.x*pr);float base=horizon-cam.y*(1.)+ (cam.y-horizon+res.y*.5)*(1.-pr*2.4)*.35; float hh=base-(74.-f*21.)*ridge(x+f*911.,.011+.006*f)-8.+f*10.; if(w.y>hh){vec3 mc=mix(sky*vec3(.46,.5,.66),sky*vec3(.26,.28,.42),f/2.)*(.16+.84*sun)+vec3(.02,.025,.05); c=mix(mc,c,.24-.1*f);} } 
 for(int k=0;k<2;k++){ float f=float(k),cx=w.x+cam.x*(.05+.05*f)+time*(1.6+f*1.3)+f*400.,by=horizon-cam.y-(150.+f*46.); float cc=floor(cx/150.),h=h1(cc+f*37.); if(h>.35){ float x=mod(cx,150.)-75.-(h-.5)*30.; float y=by+h*34.-w.y; float r=0.; for(int j=0;j<5;j++){ float g=float(j)-2., R=(9.+7.*h1(cc*7.+g+f*3.))*(1.-abs(g)*.17); vec2 d=vec2(floor(x)-g*13.,floor(y)); d.y=max(d.y,0.)*1.25; if(y>=0.&&length(d)<R) r=max(r,d.y>R*.55?1.:.72); } if(r>0.) c=mix(c,mix(vec3(.98,.96,.93),bot,.25)*(.14+.86*sun)*mix(.88,1.,r),.55+.25*f); } } return c; }
void main(){ vec2 uv=v; ivec2 p=ivec2(floor(uv*res)); p.y=int(res.y)-1-p.y; vec4 s=texelFetch(scene,p,0); int i=int(s.r*255.+.5); vec3 c; float warm=0.; if(i==0){ c=skyc(vec2(p)); } else { float l=level(p,s,warm); vec4 q=texelFetch(lut,ivec2(i,int(l)),0); c=q.rgb; if(q.a<.5)c=mix(c,c*vec3(1.16,.98,.78)+vec3(.02,.006,0.),clamp(warm*1.1,0.,.85)); }
 c+=texture(bloom,uv).rgb*.42; vec2 z=uv-.5; c*=1.-dot(z,z)*.28; o=vec4(c,1); } `;

export class GL {
  static async make(cv) {
    const gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('Este juego necesita WebGL 2. Actualiza el navegador o activa la aceleración gráfica.');
    const [a, f] = await Promise.all([load(ATLAS_PNG), load(OFFSET_PNG)]); return new GL(cv, gl, a, f);
  }
  constructor(cv, gl, atlas, offs) {
    this.cv = cv; this.gl = gl; this.src = [atlas, offs]; this.scale = 3; this.init(); this.rgba = this.icons(atlas); this.lost = false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.onrestore?.(); });
  }
  init() {
    const gl = this.gl; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    this.pr = { scene: this.prog(VS, FS), em: this.prog(QV, EM), bl: this.prog(QV, BL), cp: this.prog(QV, CP) }; this.tAtlas = this.tex(this.src[0]); this.tOff = this.tex(this.src[1]);
    const n = ATLAS.pal.length + 1, D = new Uint8Array(n * LV * 4), ink = [7, 8, 15], SH = [-9, -3, -2, -1, 0, 0, 1, 2], len = {}; for (const [r, t] of ATLAS.pal) len[r] = Math.max(len[r] || 0, t + 1);
    ATLAS.pal.forEach(([r, t, h], i) => { const e = EMIT.has(r + t); for (let l = 0; l < LV; l++) { let c; if (e) c = rgb(h); else if (len[r] === 1) c = rgb(h).map((v, k) => v * (.25 + .15 * l) + ink[k] * .2); else { const q = t + SH[l]; if (l === 0) c = ink; else if (q >= 0) c = rgb(HEX[r + Math.min(len[r] - 1, q)]); else { const d = rgb(HEX[r + 0]), m = Math.pow(.5, -q); c = d.map((v, k) => v * m + ink[k] * (1 - m)); } } const o = (l * n + i + 1) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = e ? 255 : 0; } });
    this.tLut = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tLut); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, LV, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); this.np(gl.NEAREST);
    this.tLight = gl.createTexture(); this.vq = gl.createVertexArray(); this.dyn = gl.createBuffer(); this.dynVao = this.vao(this.dyn); this.w = 0; this.ls = '';
  }
  np(f) { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  tex(img) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); this.np(gl.NEAREST); return t; }
  prog(vs, fs) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; }
  vao(buf) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf); const A = (l, n, t, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, false, STRIDE, o); gl.vertexAttribDivisor(l, 1); }; A(0, 2, gl.SHORT, 0); A(1, 2, gl.UNSIGNED_SHORT, 4); A(2, 4, gl.UNSIGNED_BYTE, 8); A(3, 4, gl.UNSIGNED_BYTE, 12); gl.bindVertexArray(null); return v; }
  fbo(w, h, lin) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); this.np(lin ? gl.LINEAR : gl.NEAREST); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  resize(W, H, scale) { const w = Math.ceil(W / scale), h = Math.ceil(H / scale); this.scale = scale; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; } if (w === this.w && h === this.h) return; const gl = this.gl; for (const f of [this.fs, this.f1, this.f2]) if (f) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); } this.w = w; this.h = h; this.fs = this.fbo(w, h); this.f1 = this.fbo(w >> 1, h >> 1, 1); this.f2 = this.fbo(w >> 1, h >> 1, 1); }
  setLight(D, w, h, x, y) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tLight); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, w, h, 0, gl.RG, gl.UNSIGNED_BYTE, D); this.np(gl.LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); this.lo = [x, y, w, h]; }
  chunk(c, bytes, n) { const gl = this.gl; if (!c.buf) { c.buf = gl.createBuffer(); c.vao = this.vao(c.buf); } gl.bindBuffer(gl.ARRAY_BUFFER, c.buf); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW); c.n = n; }
  free(c) { if (c.buf) { this.gl.deleteBuffer(c.buf); this.gl.deleteVertexArray(c.vao); } }
  begin(cx, cy) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs.f); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND); const P = this.pr.scene; gl.useProgram(P.p); gl.uniform2f(P.u.cam, cx, cy); gl.uniform2f(P.u.res, this.w, this.h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tAtlas); gl.uniform1i(P.u.atlas, 0); this.cx = cx; this.cy = cy; }
  drawVao(v, n) { if (!n) return; const gl = this.gl; gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  drawDyn(b) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.dyn); gl.bufferData(gl.ARRAY_BUFFER, b.u8.subarray(0, b.n * STRIDE), gl.STREAM_DRAW); this.drawVao(this.dynVao, b.n); }
  quad(P, target, w, h, tx, set) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.useProgram(P.p); let i = 0; for (const [n, t] of tx) { if (!P.u[n]) continue; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], i++); } set(gl, P.u); gl.bindVertexArray(this.vq); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  end(E) {
    const { fs, f1, f2 } = this, com = (g, u) => { u.res && g.uniform2f(u.res, this.w, this.h); };
    if (E.bloom) { this.quad(this.pr.em, f1.f, f1.w, f1.h, [['scene', fs.t], ['lut', this.tLut]], com); for (let i = 0; i < 2; i++) { this.quad(this.pr.bl, f2.f, f2.w, f2.h, [['scene', f1.t]], (g, u) => g.uniform2f(u.dir, (1 + i) / f1.w, 0)); this.quad(this.pr.bl, f1.f, f1.w, f1.h, [['scene', f2.t]], (g, u) => g.uniform2f(u.dir, 0, (1 + i) / f1.h)); } }
    else { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f1.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    this.quad(this.pr.cp, null, this.w * this.scale, this.h * this.scale, [['scene', fs.t], ['lut', this.tLut], ['light', this.tLight], ['offs', this.tOff], ['bloom', f1.t]], (g, u) => { g.viewport(0, this.cv.height - this.h * this.scale, this.w * this.scale, this.h * this.scale); com(g, u); g.uniform2f(u.cam, this.cx, this.cy); g.uniform2f(u.lorg, this.lo[0], this.lo[1]); g.uniform2f(u.lsize, this.lo[2], this.lo[3]); for (const k of ['time', 'sun', 'day', 'storm', 'horizon']) u[k] && g.uniform1f(u[k], E[k]); g.uniform3f(u.sky, ...E.sky); });
  }
  /** Atlas en color real para iconos del DOM y la capa 2D. */
  icons(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data, L = ATLAS.pal.map(q => rgb(q[2])); for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const q = L[p[i] - 1]; if (q) { p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; } } x.putImageData(d, 0, 0); return c; }
}
/** Lote de instancias con memoria reutilizada. */
export class Batch {
  constructor(n = 4096) { this.cap = n; this.alloc(); this.n = 0; }
  alloc() { const o = this.u8; this.buf = new ArrayBuffer(this.cap * STRIDE); this.i16 = new Int16Array(this.buf); this.u16 = new Uint16Array(this.buf); this.u8 = new Uint8Array(this.buf); if (o) this.u8.set(o); }
  raw(x, y, u, v, dw, dh, sw, sh, mode, mat, flag, extra) { if (this.n >= this.cap) { this.cap *= 2; this.alloc(); } const a = this.n * 8, b = this.n++ * 16; this.i16[a] = x; this.i16[a + 1] = y; this.u16[a + 2] = u; this.u16[a + 3] = v; const q = this.u8; q[b + 8] = dw; q[b + 9] = dh; q[b + 10] = sw; q[b + 11] = sh; q[b + 12] = mode; q[b + 13] = mat; q[b + 14] = flag; q[b + 15] = extra || 0; }
  spr(name, frame, x, y, mode = 11, flag = 0, row = '_', mat = 0, extra = 0) { const s = ATLAS.spr[name]; if (!s) return; const r = s.r[row] || s.r._ || s.r.inactiva; const f = (frame % (r.length / 2)) * 2; this.raw(x, y, r[f], r[f + 1], s.w, s.h, s.w, s.h, mode, mat, flag, extra); }
  rect(ix, x, y, w, h, mode = 11, flag = 0) { const r = ATLAS.spr.solid.r._; while (w > 0) { const k = Math.min(w, 240); this.raw(x, y, r[(ix - 1) * 2], r[(ix - 1) * 2 + 1], k, h, 1, 1, mode, 0, flag); x += k; w -= k; } }
}
export { ATLAS };
