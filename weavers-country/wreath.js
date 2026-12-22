/* The wreath: strips of woven mesh on a wire frame. Pull a section and it rolls into curls. WebGL2, no libraries. */
(() => {
const {clamp, lerp, spring, loop, drag, sound, shake, buzz, calm} = Play;
const $ = id => document.getElementById(id), door = $('door'), cv = $('cv'), wall = $('wall'), star = $('star'), plate = $('plate'), shade = $('shade'), tug = $('tug'), help = $('help');
const TAU = Math.PI * 2, N = 14, hex = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

/* ---- barn star, ten folded facets ---- */
{ let s = ''; const P = i => { const r = i % 2 ? 39 : 98, a = -Math.PI / 2 + i * Math.PI / 5; return [Math.cos(a) * r, Math.sin(a) * r]; };
  for (let i = 0; i < 10; i++) { const a = P(i), b = P((i + 1) % 10), m = Math.atan2(a[1] + b[1], a[0] + b[0]) + (i % 2 ? -.9 : .9), l = .5 + .5 * Math.cos(m + 2.2), c = Math.round(16 + l * 66);
    s += `<path d="M0 0L${a.map(v => v.toFixed(1))}L${b.map(v => v.toFixed(1))}Z" fill="rgb(${c + 6},${c},${c - 4})" stroke="rgb(${c + 6},${c},${c - 4})" stroke-width=".7"/>`; }
  $('barnstar').innerHTML = s + '<circle r="4" fill="#0c0a09"/>'; }

/* ---- red planks, painted once ---- */
function planks() {
  const w = door.clientWidth, h = door.clientHeight, r = Math.min(1.5, devicePixelRatio || 1); wall.width = w * r; wall.height = h * r;
  const g = wall.getContext('2d'); g.scale(r, r); const keep = seed; seed = 91;
  const n = Math.max(4, Math.round(w / 158)), pw = w / n;
  for (let i = 0; i < n; i++) {
    const x = i * pw, t = rnd(-9, 9); g.fillStyle = `rgb(${142 + t},${31 + t * .5},${33 + t * .5})`; g.fillRect(x, 0, pw + 1, h);
    g.save(); g.beginPath(); g.rect(x, 0, pw, h); g.clip();
    for (let k = 0; k < 46; k++) { const gx = x + rnd(0, pw), a = rnd(.03, .13); g.strokeStyle = rnd() > .42 ? `rgba(58,6,8,${a})` : `rgba(226,104,84,${a * .8})`; g.lineWidth = rnd(.6, 2.6); g.beginPath(); let y = rnd(-200, h * .5); g.moveTo(gx, y); const end = y + rnd(200, h); while (y < end) { y += 46; g.lineTo(gx + Math.sin(y * .006 + k) * 5, y); } g.stroke(); }
    if (rnd() > .3) { const kx = x + rnd(.3, .7) * pw, ky = rnd(0, h); for (let q = 6; q > 0; q--) { g.strokeStyle = `rgba(48,4,6,${.1 + (6 - q) * .035})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(kx, ky, q * 2.3, q * 5, 0, 0, TAU); g.stroke(); } }
    for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(203,150,120,${rnd(.05, .17)})`; g.fillRect(rnd() > .5 ? x + rnd(1, 5) : x + pw - rnd(4, 8), rnd(0, h), rnd(1, 3), rnd(8, 70)); }
    g.restore();
    g.fillStyle = 'rgba(28,2,4,.85)'; g.fillRect(x - 1.5, 0, 3.5, h); g.fillStyle = 'rgba(240,130,110,.28)'; g.fillRect(x + 2, 0, 1.4, h); g.fillStyle = 'rgba(40,2,4,.3)'; g.fillRect(x - 6, 0, 5, h);
    for (const y of [h * .09, h * .91]) for (const q of [.24, .76]) { const nx = x + pw * q; g.fillStyle = 'rgba(25,2,3,.5)'; g.beginPath(); g.arc(nx + 1.5, y + 2.5, 4.4, 0, TAU); g.fill(); g.fillStyle = '#3a1512'; g.beginPath(); g.arc(nx, y, 3.8, 0, TAU); g.fill(); g.fillStyle = '#a7625a'; g.beginPath(); g.arc(nx - 1.1, y - 1.2, 1.3, 0, TAU); g.fill(); }
  }
  const v = g.createLinearGradient(0, 0, w * .5, h); v.addColorStop(0, 'rgba(255,170,120,.13)'); v.addColorStop(.45, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(24,0,4,.46)'); g.fillStyle = v; g.fillRect(0, 0, w, h); seed = keep;
}

/* ---- WebGL ---- */
const gl = cv.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: true});
if (!gl) door.classList.add('nogl');
const VS = `#version 300 es
precision highp float; layout(location=0) in vec2 q;
uniform vec3 uO,uA,uB,uC,uTip; uniform vec4 uD,uE,uG; uniform vec4 uW; uniform vec2 uRes;
// uD: roll angle, strip width, length, pinch   uE: squash, ripple, seed, spiral   uG: group x, y, scale, turn   uW: centre x, y, R, turn
out vec2 vq; out vec3 vN; out vec3 vP;
void main(){ float t=q.y, f=(q.x-.5)*uD.x; float th=max(uD.x,.02), rho=uD.y/th;
  float k=mix(uD.w,1.,smoothstep(0.,.62,t))*(1.+.1*smoothstep(.75,1.,t)); rho*=k*(1.+uE.w*(q.x-.5));
  vec2 c=vec2(rho*sin(f), rho*(1.-cos(f)));
  vec3 n=uB*sin(f)-uC*cos(f)*uE.x;
  float rp=uE.y*(sin(q.x*13.+uE.z)*.6+sin(t*9.+uE.z*2.3+q.x*4.)); 
  vec3 p=uO+uA*(uD.z*t)+uB*c.x+uC*(c.y*uE.x+rp)+uTip*t*t;
  n+=uA*uE.y*14.*cos(t*9.+uE.z*2.3+q.x*4.)*.5+uB*uE.y*20.*cos(q.x*13.+uE.z)*.4;
  float s=sin(uG.w),o=cos(uG.w); p.xy=mat2(o,s,-s,o)*p.xy*uG.z+uG.xy; n.xy=mat2(o,s,-s,o)*n.xy;
  s=sin(uW.w);o=cos(uW.w); p.xy=mat2(o,s,-s,o)*p.xy; n.xy=mat2(o,s,-s,o)*n.xy;
  p.xy*=1.+p.z*.16; vP=p; vN=n; vq=q; vec2 px=uW.xy+p.xy*uW.z; gl_Position=vec4(px/uRes*2.-1.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 vq; in vec3 vN; in vec3 vP; out vec4 o;
uniform vec3 uCol,uCol2,uL; uniform vec4 uF; uniform vec4 uH; 
// uF: threads round, threads along, thread width, solid   uH: pattern, seed, lift(0..1), dim
float h1(float n){return fract(sin(n*127.1+uH.y*3.7)*43758.5);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uH.y)*43758.5);}
float line(float x,float w){float d=abs(fract(x)-.5),f=fwidth(x); float c=1.-smoothstep(w*.5-f*.6,w*.5+f*.6,d); return mix(c,w,clamp(f*1.7-.55,0.,1.));}
void main(){
  vec2 t=vq*uF.xy; float wb=1.-uF.w*.7; t.x+=wb*(.34*sin(t.y*.31+uH.y)+.16*sin(t.y*.93+uH.y*3.)); t.y+=wb*(.5*sin(t.x*.17+uH.y*2.)+.2*sin(t.x*.61+uH.y));
  float w=uF.z; float a=line(t.x,w*(.75+.5*h1(floor(t.x)))), id=floor(t.y), foil=step(4.,mod(id+floor(uH.y),5.))*(1.-uF.w);
  float b=line(t.y,w*(.8+.4*h1(id+50.)+foil*.55));
  float end=1.-.055*h1(floor(t.x)+9.)*(1.-uF.w*.5); a*=step(vq.y,end); b*=1.-smoothstep(.925,.95,vq.y);
  float edge=smoothstep(.985,.995,abs(vq.x-.5)*2.); 
  float cov=max(1.-(1.-a)*(1.-b),edge*.9);
  vec3 n=normalize(vN); float nz=abs(n.z); bool far=!gl_FrontFacing; if(n.z<0.)n=-n;
  float al=cov*mix(.9,1.,uF.w)+(1.-cov)*mix(.13,.93,uF.w); al=1.-pow(1.-min(al,.995),mix(1./max(nz,.42),1.,.35)); if(vq.y>end)al*=0.; al*=mix(1.,a,smoothstep(.935,.955,vq.y));
  vec3 base=uCol; 
  if(uH.x>.5&&uH.x<1.5){float z=fract(vq.y*2.6+abs(fract(vq.x*5.)-.5)*1.15); base=mix(uCol,uCol2,smoothstep(.46,.5,z)*(1.-smoothstep(.96,1.,z)));}
  if(uH.x>1.5){vec2 c=step(.5,fract(vq*uF.xy/6.)); base=mix(uCol,uCol2,(c.x+c.y)*.5*.96);}
  vec3 L=normalize(uL); float d=dot(n,L), dif=clamp(d*.62+.42,0.,1.15);
  vec3 H=normalize(L+vec3(0.,0.,1.)); float sp=pow(max(dot(n,H),0.),mix(26.,9.,uF.w));
  float over=.5+.5*sin(t.x*3.14159)*sin(t.y*3.14159); 
  vec3 c=base*mix(vec3(1.02,.86,.7),vec3(1.05,1.,.93),clamp(dif,0.,1.))*(dif*1.2+.17)*mix(.9,mix(.62,1.12,over),uF.w);
  c+=base*base*.34*(1.-nz)*(1.-uF.w); 
  c=mix(c,c*1.15+vec3(.95,.8,.5)*sp*.5,foil*b); c+=vec3(1.,.93,.78)*sp*mix(.2,.1,uF.w)*(.4+.6*cov);
  float g=step(.9,h2(floor(t*vec2(.5,1.))))*foil*b; c+=vec3(1.,.9,.62)*g*pow(max(dot(n,normalize(L+vec3(h2(floor(t*vec2(.5,1.))+7.)-.5,h2(floor(t*vec2(.5,1.))+3.)-.5,.7))),0.),16.)*1.1;
  if(far)c*=mix(.34,.8,smoothstep(0.,1.,vq.y)); 
  c*=mix(mix(1.,.36,uH.z),1.,smoothstep(0.,.55,vq.y)); c*=uH.w; c=mix(c*vec3(.94,.9,.92),c,cov);
  o=vec4(clamp(c,0.,1.)*al,al); }`;
const VS2 = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform vec4 uW; uniform vec2 uRes; out vec3 vN; out vec3 vP;
void main(){float s=sin(uW.w),o=cos(uW.w);mat2 m=mat2(o,s,-s,o);vP=p;vN=vec3(m*n.xy,n.z);vec2 px=uW.xy+(m*p.xy)*uW.z*(1.+p.z*.16);gl_Position=vec4(px/uRes*2.-1.,0.,1.);}`;
const FS2 = `#version 300 es
precision highp float; in vec3 vN; in vec3 vP; uniform vec3 uL; out vec4 o; void main(){vec3 n=normalize(vN),L=normalize(uL);float d=max(dot(n,L),0.);float s=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),30.);float r=.5+.5*sin(vP.x*61.)*sin(vP.y*53.);vec3 c=mix(vec3(.16,.19,.15),vec3(.3,.2,.13),r*.5)*(.35+d)+vec3(.9,.85,.7)*s*.6;o=vec4(c,1.);}`;
const VS3 = `#version 300 es
precision highp float; layout(location=0) in vec2 q; uniform vec4 uQ; uniform vec2 uR; uniform vec4 uW; uniform vec2 uRes; out vec2 v;
void main(){v=q*2.-1.;vec2 p=v*uR;float s=sin(uQ.z),o=cos(uQ.z);p=mat2(o,s,-s,o)*p+uQ.xy;s=sin(uW.w);o=cos(uW.w);p=mat2(o,s,-s,o)*p;vec2 px=uW.xy+p*uW.z;gl_Position=vec4(px/uRes*2.-1.,0.,1.);}`;
const FS3 = `#version 300 es
precision highp float; in vec2 v; uniform vec4 uK; uniform float uS; out vec4 o; void main(){float d=length(v);float a=mix(pow(max(1.-d,0.),1.5),1.,uS)*uK.a;o=vec4(uK.rgb*a,a);}`;

let P1, P2, P3, U1, U2, U3, grid, gridN, wires, wireN, quad;
function init() {
  const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return [p, u]; };
  [P1, U1] = prog(VS, FS); [P2, U2] = prog(VS2, FS2); [P3, U3] = prog(VS3, FS3);
  const vao = (data, sizes, idx) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); const st = sizes.reduce((x, y) => x + y) * 4; let of = 0; sizes.forEach((s, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, st, of); of += s * 4; }); if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); } gl.bindVertexArray(null); return a; };
  const X = 44, Y = 10, d = [], ix = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) d.push(i / X, j / Y);
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + 1, c = a + X + 1; ix.push(a, b, c, b, c + 1, c); }
  grid = vao(d, [2], ix); gridN = ix.length;
  // the wire frame: four hoops, joined by bent cross wires
  const v = [], wi = [], wire = (pts, r, closed) => { const S = 7, base = v.length / 6, n = pts.length; pts.forEach((p, i) => { const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l; for (let k = 0; k < S; k++) { const q = k / (S - 1) * Math.PI, c = Math.cos(q), s = Math.sin(q); v.push(p[0] + nx * c * r, p[1] + ny * c * r, p[2] + s * r, nx * c, ny * c, s); } }); const m = closed ? n : n - 1; for (let i = 0; i < m; i++) for (let k = 0; k < S - 1; k++) { const a = base + i * S + k, b = base + ((i + 1) % n) * S + k; wi.push(a, a + 1, b, a + 1, b + 1, b); } };
  for (const [r, z] of [[.575, 0], [.665, .05], [.775, .05], [.87, 0]]) wire([...Array(110)].map((_, i) => [Math.cos(i / 110 * TAU) * r, Math.sin(i / 110 * TAU) * r, z]), .0075, true);
  for (let i = 0; i < 10; i++) { const a = (i + .35) / 10 * TAU; wire([[.565, .0], [.6, .035], [.665, .062], [.72, .068], [.775, .062], [.84, .035], [.88, .0]].map(([r, z]) => [Math.cos(a) * r, Math.sin(a) * r, z]), .0095); }
  wires = vao(v, [3, 3], wi); wireN = wi.length; quad = vao([0, 0, 1, 0, 0, 1, 1, 1], [2]);
}

/* ---- the strips. Each one has a flat pose and a curled pose ---- */
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const THEMES = [
  {mesh: ['#f4742b', '#f3ead4', '#6f9455', '#cfb089'], a: ['#ad7e1c', '#ad7e1c'], b: ['#8a5f38', '#d3b78c']},
  {mesh: ['#b52a2c', '#f3ead4', '#3d3936', '#d0ab75'], a: ['#8e1f22', '#8e1f22'], b: ['#2a2522', '#cbb48f']},
  {mesh: ['#e0a730', '#86985f', '#f3ead4', '#dd6b2a'], a: ['#6f7d58', '#6f7d58'], b: ['#8e1f22', '#dcc7a0']}];
const label = cv.getAttribute('aria-label'); let theme = 0; const curls = [], secs = [];
const S = o => ({grp: 0, sq: 1, pinch: .58, solid: 0, pat: 0, seed: rnd(1, 40), u: spring({x: 0, stiff: rnd(120, 190), damp: rnd(7.5, 10.5)}), sx: spring({stiff: rnd(150, 230), damp: rnd(8, 12)}), sy: spring({stiff: rnd(150, 230), damp: rnd(8, 12)}), turn: 1.18, ...o});
for (let i = 0; i < N; i++) secs.push({a: Math.PI / 2 - i / N * TAU, full: 0, curls: []});
const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
function strip(i, layer, o) { // o: at (angle offset), r0, dir [out, along, up], L, r
  const s = secs[i], a = s.a + o.at, er = [Math.cos(a), Math.sin(a), 0], et = [-Math.sin(a), Math.cos(a), 0], sg = o.dir[1] < 0 ? -1 : 1;
  const Af = norm([0, 1, 2].map(k => et[k] * sg + er[k] * o.skew)), At = norm([0, 1, 2].map(k => er[k] * o.dir[0] + et[k] * o.dir[1] + (k === 2 ? o.dir[2] : 0)));
  const fr = polar(o.fr, a), tr = polar(o.r0, a);
  const c = S({sec: i, layer, Af, At, Of: [fr[0] - Af[0] * .19, fr[1] - Af[1] * .19, .07 + layer * .004], Ot: [tr[0], tr[1], .06 + layer * .015], L: o.L, r: o.r, ...o.x}); c.er = er; s.curls.push(c); curls.push(c);
}
for (let i = 0; i < N; i++) { const f = i % 2 ? 1 : -1, w = () => rnd(-.05, .05);
  strip(i, 0, {at: -.1 + w(), r0: .68, fr: .82, skew: .1, dir: [1, .34 * f, .12], L: rnd(.32, .44), r: rnd(.09, .112), x: {m: i % 4}});
  strip(i, 0, {at: .13 + w(), r0: .67, fr: .64, skew: -.1, dir: [1, -.55 * f, .3], L: rnd(.28, .34), r: rnd(.09, .108), x: {m: (i + 2) % 4}});
  strip(i, 1, {at: w(), r0: .7, fr: .75, skew: .16, dir: [f * .4 + .5, .8 * f, .4], L: .27, r: .12, x: {burlap: i % 2 ? 'a' : 'b', solid: 1, pinch: .16, sq: .74, pat: i % 2 ? 0 : 1, turn: 1.0}});
  strip(i, 2, {at: -.15 + w(), r0: .66, fr: .62, skew: .02, dir: [-.12, -.95 * f, .5], L: rnd(.31, .38), r: rnd(.08, .098), x: {m: (i + 1) % 4}});
  strip(i, 2, {at: .16 + w(), r0: .74, fr: .72, skew: .05, dir: [.3, .95 * f, .5], L: rnd(.34, .43), r: rnd(.086, .106), x: {m: (i + 3) % 4}});
  strip(i, 2, {at: -.06 + w(), r0: .68, fr: .6, skew: -.06, dir: [-.36, .62 * f, .8], L: rnd(.2, .24), r: rnd(.074, .09), x: {m: (i + 2) % 4}});
  strip(i, 3, {at: .05 + w(), r0: .8, fr: .76, skew: .12, dir: [.42, .34 * f, .9], L: rnd(.29, .36), r: rnd(.08, .1), x: {m: (i * 3 + 1) % 4}});
}
curls.sort((a, b) => a.layer - b.layer);
/* homespun bow: two tails, two loops, a knot */
const bowPart = (Of, A, L, r, x) => { const c = S({grp: 1, layer: 9, Af: norm(A), At: norm(A), Of, Ot: Of, L, r, solid: 1, pat: 2, pinch: .14, burlap: 'c', ...x}); c.u.snap(1); return c; };
const bow = [bowPart([-.01, 0, .1], [-.36, -1, .1], .3, .062, {pinch: .4, flat: .15, sq: 1}), bowPart([.01, 0, .1], [.42, -1, .1], .28, .062, {pinch: .4, flat: .15}),
  bowPart([0, -.045, .13], [-1, .26, .25], 0.3, .1, {sq: .8, turn: 1.04}), bowPart([0, -.045, .13], [1, .3, .25], 0.3, .1, {sq: .8, turn: 1.04}), bowPart([-.036, -.04, .2], [1, .04, .1], .072, .042, {pinch: .85, turn: 1.0})];

/* ---- state ---- */
const pose = {x: spring({stiff: 95, damp: 15}), y: spring({stiff: 95, damp: 15}), s: spring({x: 1, stiff: 95, damp: 14}), a: spring({stiff: 60, damp: 7}), swing: spring({stiff: 30, damp: 2.1}), high: spring({x: .3, stiff: 90, damp: 16})};
const bx = spring({stiff: 170, damp: 15}), by = spring({stiff: 170, damp: 15}), bs = spring({x: 0, stiff: 210, damp: 13}), br = spring({stiff: 90, damp: 6}), starA = spring({stiff: 130, damp: 3.6}), lx = spring({x: -.55, stiff: 50, damp: 14}), ly = spring({x: .75, stiff: 50, damp: 14});
const cloth = sound.rub(3100, .7), snips = Play.bits(60), jolt = shake();
let state = 'pull', held = null, clock = 0, focus = -1, W = 0, H = 0, R = 300, CX = 0, CY = 0, HX = 0, HY = 0, HS = .82, dpr = 1, WX = .8, WY = -.82, moving = true, slow = 1, was = 0, touched = false, turns = 0, hint = 0, picked = -1, wakes = 0;
const say = t => { $('say').textContent = t; };
const paint = () => { const T = THEMES[theme]; curls.forEach(c => { const h = c.burlap ? T[c.burlap] : [T.mesh[c.m], T.mesh[c.m]]; c.c1 = hex(h[0]); c.c2 = hex(h[1]); }); bow.forEach(c => { c.c1 = hex('#d8bd8c'); c.c2 = hex('#1c1917'); }); };
const left = () => secs.filter(s => !s.full).length;

function size() {
  const wide = innerWidth >= 960, dw = door.clientWidth; dpr = Math.min(2, devicePixelRatio || 1);
  if (wide) { H = door.clientHeight; R = Math.min(H * .47, dw * .26); W = Math.min(dw, Math.round(R * 3.76)); CX = W / 2; CY = H * .5; HS = .8; HY = H - R * HS * 1.1 - H * .02; }
  else { W = dw; R = Math.min(W * .555, 330); H = Math.round(R * 2.13); CX = W / 2; CY = R * 1.05; HS = .81; HY = H - R * HS * 1.1 - 4; }
  cv.style.width = W + 'px'; cv.style.height = H + 'px'; res(1);
  const off = wide ? (dw - W) / 2 : 0, sr = wide ? (HY - R * HS) * .8 : 60, sy = wide ? (HY - R * HS) * .5 : 35; star.style.width = star.style.height = sr + 'px'; star._t = [off + CX - sr / 2, sy - sr / 2]; plate._o = off;
  const a = secs[5].a; // chalk mark beside a flat section
  tug.style.transform = wide ? `translate(${off + CX + R * .93}px,${CY + R * .3}px)` : `translate(${W - 66}px,${H - 62}px) scale(.62)`; tug.style.transformOrigin = '0 0';
  WX = wide ? 1.42 : .7; WY = wide ? -.12 : -.79; planks(); if (state === 'hung' || state === 'lift') { pose.s.snap(HS); pose.y.snap(HY - CY); } world.wake();
}

function res(q) { const w = Math.round(W * dpr * q), h = Math.round(H * dpr * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
/* ---- pulling ---- */
function rustle(p = 1, big) { sound.slice(1.7 * p); if (big) { sound.tick(.8 * p); setTimeout(() => sound.tick(1.25 * p), 55); } }
function fluff(i, f, auto) {
  const s = secs[i], first = !s.full; s.full = Math.max(s.full, f); s.pull = 0;
  const [ex, ey] = polar(1, s.a);
  s.curls.forEach(c => { c.u.to = .55 + .45 * s.full; c.u.kick(auto ? 5 : 3 + 4 * f); c.sx.to = c.sy.to = 0; c.sx.kick(ex * .7 + Math.random() * .3 - .15); c.sy.kick(ey * .7 + Math.random() * .3 - .15); });
  for (const d of [-2, -1, 1, 2]) { const n = secs[(i + d + N) % N], k = 1 / Math.abs(d); n.curls.forEach(c => { c.sx.kick(-ey * d * .4 * k + Math.random() * .16 - .08); c.sy.kick(ex * d * .4 * k); c.u.kick((n.full ? -1.5 : 1.2) * k); }); }
  pose.a.kick((Math.random() - .5) * .5 + ex * -.25); pose.s.kick(.35); rustle(.9 + Math.random() * .3, true); buzz(14);
  snips.burst(5, () => ({x: ex * .9, y: ey * .9, vx: ex * .7 + Math.random() - .5, vy: ey * .7 + Math.random() * .8, gravity: -2.6, fade: 1.1, c: s.curls[(Math.random() * 6) | 0].c1}));
  const n = left();
  if (state === 'pull') { if (!n) { state = 'full'; clock = 0; say('Every curl is up. One thing left.'); } else if (first) say(n === 9 ? 'That\'s it. Now the ones beside it.' : n === 1 ? 'One flat spot left.' : f < .85 ? `Longer pulls make fuller curls. ${n} to go.` : `${['Nice and round.', 'Good spring in that one.', 'Keep going around.', 'Look at it fill out.'][n % 4]} ${n} to go.`); }
  wake();
}
function relax(i) { const s = secs[i]; s.curls.forEach(c => { c.u.to = s.full ? .55 + .45 * s.full : 0; c.sx.to = c.sy.to = 0; }); }
function tie() {
  if (state !== 'bow') return; state = 'tied'; clock = 0; held = null; bx.to = 0; by.to = -.735; bs.to = 1; br.kick(3); help.disabled = true; say('Tied. Now hold it up...'); wake();
}
function nextFlat() { for (let k = 0; k < N; k++) { const i = (4 + k) % N; if (!secs[i].full) return i; } return -1; }
function act() {
  begin();
  if (state === 'pull') { const i = picked >= 0 && !secs[picked].full ? picked : nextFlat(); picked = -1; fluff(i, .9 + Math.random() * .1, true); }
  else if (state === 'bow') tie(); else if (state === 'hung') again();
}
function begin() { sound.unlock(); if (!touched) { touched = true; tug.style.opacity = 0; hint = 0; } }
function again() {
  theme = (theme + 1) % THEMES.length; turns++; paint(); state = 'pull'; door.classList.remove('hung'); $('hand').hidden = true; bs.to = 0; pose.x.to = 0; pose.y.to = 0; pose.s.to = 1; pose.high.to = .3; pose.swing.to = 0;
  secs.forEach((s, i) => { s.full = 0; s.curls.forEach(c => { c.u.to = 0; }); }); for (let k = 0; k < 4; k++) { const i = (turns * 5 + 10 + k) % N; secs[i].full = 1; secs[i].curls.forEach(c => { c.u.to = 1; }); }
  help.textContent = 'Pull one for me'; say('New mesh, flat again. Pull it full.'); cv.setAttribute('aria-label', label); rustle(.8, true); cv.focus({preventScroll: true}); wake();
}
function verdict() {
  const avg = secs.reduce((t, s) => t + s.full, 0) / N; let lo = 0; secs.forEach((s, i) => { if (s.full < secs[lo].full) lo = i; }); const oc = Math.round(lo / N * 12) || 12;
  say(avg > .975 ? 'Full all the way around. Leave the door shut so people can see it.' : avg > .91 ? `Nice and full. Only a hair thin at ${oc} o'clock.` : avg > .84 ? `That'll dress up a door. ${oc} o'clock wants one more tug.` : 'A quick one. Longer pulls will fill it out.');
  $('hand').hidden = false; help.textContent = 'Make another'; help.disabled = false; cv.setAttribute('aria-label', 'A full mesh wreath with a homespun bow, hanging on a red plank door. Space starts another.');
}
const local = p => [(p.x - CX - pose.x.x) / (R * pose.s.x), -(p.y - CY - pose.y.x) / (R * pose.s.x)];
const secAt = (x, y) => ((Math.round((Math.PI / 2 - Math.atan2(y, x)) / TAU * N) % N) + N) % N;
drag(cv, {
  start(p) {
    const [x, y] = local(p), d = Math.hypot(x, y); 
    if (state === 'bow') { begin(); held = {bow: true, ox: bx.x - x, oy: by.x - y, far: Math.hypot(x - bx.x, y - by.x) > .5}; if (held.far) { held = null; tie(); return false; } bs.to = 1.1; wake(); return; }
    if (d < .45 || d > 1.16 || state === 'tied' || state === 'lift') return false;
    begin(); const i = secAt(x, y); held = {i, x, y, d, pull: 0}; 
    if (state === 'hung') { pose.swing.kick(x * .5); rustle(.8); secs[i].curls.forEach(c => c.u.kick(2)); }
    else { secs[i].curls.forEach(c => c.u.kick(1.4)); sound.tick(.7); } wake();
  },
  move(p) {
    const [x, y] = local(p); lx.to = clamp(x, -1, 1) * .8 - .3; ly.to = clamp(y, -1, 1) * .6 + .45;
    if (!held) return;
    if (held.bow) { bx.to = x + held.ox; by.to = y + held.oy; br.kick(-p.vx * .00004); wake(); return; }
    if (state === 'hung') { pose.swing.to = clamp((x - held.x) * .22, -.2, .2); wake(); return; }
    if (state !== 'pull' && state !== 'full') return;
    const d = Math.hypot(x, y);
    if (held.i < 0) { if (d > .5 && d < .84 && state === 'pull') { const i = secAt(x, y); if (!secs[i].full) held = {i, x, y, d, pull: 0}; } return; } // keep the finger down and hook the next one
    const dx = x - held.x, dy = y - held.y, m = Math.hypot(dx, dy), pull = Math.max(d - held.d, m * .8) / .3; held.pull = Math.max(0, pull);
    const s = secs[held.i], q = 1 - Math.exp(-pull * 1.15), k = m > 0 ? Math.min(m, .19) / m : 0, [ex, ey] = polar(1, s.a);
    let ox = dx * k, oy = dy * k; const inn = ox * ex + oy * ey; if (inn < 0) { ox -= ex * inn; oy -= ey * inn; }
    s.curls.forEach((c, n) => { c.u.to = (s.full ? .55 + .45 * s.full : 0) * .4 + q * .62; c.sx.to = ox * (1 - n * .07); c.sy.to = oy * (1 - n * .07); });
    cloth.set(clamp(Math.hypot(p.vx, p.vy) / 1300, 0, .8), .8 + q * .5);
    if (pull >= 1) { const i = held.i; held.i = -1; cloth.set(0); fluff(i, 1); } wake();
  },
  end(p) {
    cloth.set(0); const h = held; held = null; if (!h) return;
    if (h.bow) { bs.to = 1; if (Math.hypot(bx.x - WX, by.x - WY) < .2 && p.dx * p.dx + p.dy * p.dy > 64) { bx.to = WX; by.to = WY; wake(); } else tie(); return; }
    if (state === 'hung') { pose.swing.to = 0; wake(); return; }
    if (h.i < 0) return;
    if (h.pull > .22) fluff(h.i, .66 + .34 * Math.min(1, h.pull)); else if (p.cancelled) relax(h.i); else if (!secs[h.i].full) fluff(h.i, .74); else relax(h.i); wake();
  }
});
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || held) return; const b = cv.getBoundingClientRect(); lx.to = clamp((e.clientX - b.left - CX) / R, -1, 1) * .8 - .3; ly.to = clamp(-(e.clientY - b.top - CY) / R, -1, 1) * .6 + .45; wake(); });
cv.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); if (state !== 'pull') return; begin(); const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1; let i = picked < 0 ? nextFlat() - d : picked; do i = (i + d + N) % N; while (secs[i].full); picked = i; secs[i].curls.forEach(c => c.u.kick(2.6)); sound.tick(.8); wake(); }
  else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); act(); }
});
help.addEventListener('click', act); sound.muteButton($('mute'));

/* ---- one step ---- */
function step(dt) {
  let live = false; const go = (...a) => { for (const s of a) live = s.step(dt) || live; };
  for (const c of curls) go(c.u, c.sx, c.sy);
  go(pose.x, pose.y, pose.s, pose.a, pose.swing, pose.high, bx, by, bs, br, starA, lx, ly); live = snips.step(dt) || live; for (const b of snips.list) if (Math.abs(b.x) > 1.1) b.life = 0;
  if (hint > 0) { live = true; const o = hint; hint -= dt; const s = secs[5]; if (!s.full && !held) { if (o > 2.2 && hint <= 2.2 || o > .9 && hint <= .9) s.curls.forEach(c => { c.u.to = .3; const [x, y] = polar(.1, s.a); c.sx.to = x; c.sy.to = y; }); if (o > 1.7 && hint <= 1.7 || o > .4 && hint <= .4) relax(5); } }
  if (state === 'full' || state === 'tied' || state === 'lift') { live = true; const o = clock; clock += dt; const at = t => o < t && clock >= t;
    if (state === 'full' && clock > .55) { state = 'bow'; bx.snap(WX); by.snap(WY - .2); by.to = WY; bs.snap(.2); bs.to = 1; br.kick(4); pose.s.to = .95; help.textContent = 'Tie on the bow'; say('Now the bow. Drag it on.'); sound.pop(.8); }
    if (state === 'tied') { if (at(.26)) { sound.thud(1.5, .5); jolt.hit(2); curls.forEach(c => { if (Math.sin(secs[c.sec].a) < -.5) { c.u.kick(-2); c.sy.kick(-.5); } }); }
      if (at(.6)) { pose.s.to = 1.02; pose.y.to = -R * .08; pose.high.to = 1; sound.slice(.6); }
      if (at(1.15)) { state = 'lift'; clock = 0; pose.s.to = HS; pose.y.to = HY - CY; pose.high.to = 0; } }
    else if (state === 'lift') { if (at(.3)) { door.classList.add('hung'); sound.thud(.95, 1); sound.tap(.6); buzz(30); world.stop(55); jolt.hit(4); if (!calm) { pose.swing.kick(.62); starA.kick(5); curls.forEach(c => { c.u.kick(-2.2 - Math.random() * 2); c.sy.kick(-.8); }); } snips.burst(26, i => { const a = Math.random() * TAU, [x, y] = polar(.9, a); return {x, y, vx: x * .8, vy: y * .7 + .4, gravity: -2.2, fade: .75, c: curls[(i * 7) % curls.length].c1}; }); }
      if (at(.42)) sound.ring(.62);
      if (at(calm ? .5 : 1.7)) { state = 'hung'; verdict(); } } }
  live = jolt.step(dt) || live; return moving = live || !!held;
}

/* ---- draw ---- */
const RT = new Float32Array(4);
function curl(c, G, light, bowScale) {
  const u = clamp(c.u.x, -.12, 1.3), e = clamp(u, 0, 1), k = e * e * (3 - 2 * e), A = norm(mix3(c.Af, c.At, k)), O = mix3(c.Of, c.Ot, k), up = c.grp ? [0, 0, 1] : norm(mix3([0, 0, 1], [-A[0] * .2 + c.er[0] * -.35, -A[1] * .2 + c.er[1] * -.35, 1], k));
  const B = norm(cross(up, A)), C = cross(A, B), roll = c.flat ? .9 : Math.max(.02, (.12 + .88 * Math.pow(e, .8) + Math.max(0, u - 1) * .7) * c.turn * TAU + (u < 0 ? u * 2 : 0)), Sw = c.flat ? .15 : lerp(.17, c.turn * TAU * c.r, k), L = lerp(.38, c.L, k) * (1 + .28 * (u - e));
  const tipx = c.sx.x, tipy = c.sy.x;
  // the roll grows up from its seam, so drop it back to sit on the frame
  const rho = Sw / roll, back = k * rho * .55; for (let j = 0; j < 3; j++) O[j] -= C[j] * back;
  // soft contact shade
  gl.useProgram(P3); gl.bindVertexArray(quad); const ax = A[0] * L + tipx, ay = A[1] * L + tipy, len = Math.hypot(ax, ay), mx = O[0] + ax * .5 + C[0] * rho * .8 + .014, my = O[1] + ay * .5 + C[1] * rho * .8 - .022;
  const gx = c.grp ? mx * G[2] + G[0] : mx, gy = c.grp ? my * G[2] + G[1] : my; gl.uniform4f(U3.uQ, gx, gy, Math.atan2(ay, ax), 0); gl.uniform2f(U3.uR, (len * .5 + rho * .9) * 1.08, (rho * 1.05 + .035 + (1 - k) * .05) * 1.1); gl.uniform4f(U3.uK, .07, .02, .015, (.05 + .42 * k) * (c.grp ? .9 : 1)); gl.uniform1f(U3.uS, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.useProgram(P1); gl.bindVertexArray(grid);
  gl.uniform3fv(U1.uO, O); gl.uniform3fv(U1.uA, A); gl.uniform3fv(U1.uB, B); gl.uniform3fv(U1.uC, C); gl.uniform3f(U1.uTip, tipx, tipy, 0);
  gl.uniform4f(U1.uD, roll, Sw, L, lerp(1, c.pinch, c.flat ? 1 : k)); gl.uniform4f(U1.uE, lerp(1, c.sq, k), lerp(.011, c.solid ? .006 : .0025, k) , c.seed, c.flat ? 0 : .16 * k); gl.uniform4f(U1.uG, G[0], G[1], G[2], G[3]);
  const g = (R < 260 ? .0185 : .0138) * (c.solid ? .85 : 1); gl.uniform3fv(U1.uCol, c.c1); gl.uniform3fv(U1.uCol2, c.c2);
  gl.uniform4f(U1.uF, Math.round((c.flat ? .15 : TAU * c.turn * c.r) / g), Math.round(c.L * 1.1 / g), c.solid ? .74 : .24, c.solid); gl.uniform4f(U1.uH, c.pat, c.seed, k, lerp(1.12, 1.08, k) * (c.layer === 0 ? .9 : 1));
  gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, gridN, gl.UNSIGNED_SHORT, 0); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, gridN, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE);
}
function draw() {
  if (!P1 || gl.isContextLost()) return;
  // a slow graphics chip draws softer while things move, and sharp again at rest
  const now = performance.now(), gap = now - was; was = now; if (moving && gap > 5 && gap < 1500) slow = clamp(slow * (gap > 34 ? .93 : gap < 20 ? 1.01 : 1), .5, 1); const q = moving ? Math.ceil(slow * 8) / 8 : 1; res(q); const D = dpr * q;
  const sc = pose.s.x, r = R * sc, sw = pose.swing.x, hy = .7 * r, x = CX + pose.x.x + jolt.x + Math.sin(sw) * hy, y = CY + pose.y.x + jolt.y - hy + Math.cos(sw) * hy, a = pose.a.x * .06 + sw;
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const wv = [x * D, (H - y) * D, r * D, a], L = [lx.x, ly.x, .72];
  for (const [p, u] of [[P1, U1], [P2, U2], [P3, U3]]) { gl.useProgram(p); gl.uniform4fv(u.uW, wv); gl.uniform2f(u.uRes, cv.width, cv.height); if (u.uL) gl.uniform3fv(u.uL, L); }
  gl.useProgram(P2); gl.bindVertexArray(wires); gl.drawElements(gl.TRIANGLES, wireN, gl.UNSIGNED_SHORT, 0);
  for (const c of curls) curl(c, [0, 0, 1, 0]);
  if (bs.x > .02) for (const c of bow) curl(c, [bx.x, by.x, bs.x * 1.12, br.x * .12]);
  if (snips.list.length) { gl.useProgram(P3); gl.bindVertexArray(quad); for (const b of snips.list) { gl.uniform4f(U3.uQ, b.x, b.y, b.r, 0); gl.uniform2f(U3.uR, .017, .0028); gl.uniform4f(U3.uK, ...b.c, Math.min(1, b.life * 2.5)); gl.uniform1f(U3.uS, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
  const px = plate._o + x, ps = r * 1.11 / 440, hi = pose.high.x, k = r * 2.1 / 1000;
  plate.style.transform = `translate(${px - 220}px,${y - 220}px) rotate(${-a}rad) scale(${ps})`;
  shade.style.transform = `translate(${px - 500 + r * (.03 + hi * .1)}px,${y - 500 + r * (.055 + hi * .16)}px) scale(${k * (1 + hi * .05)})`; shade.style.opacity = 1 - hi * .3;
  star.style.transform = `translate(${star._t[0]}px,${star._t[1]}px) rotate(${starA.x * .16}rad)`;
}
const world = gl ? loop(cv, step, draw) : {wake() {}, stop() {}}, wake = () => world.wake();
if (gl) { init(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { init(); wake(); }); }
else { plate._o = 0; }
paint(); for (const i of [10, 11, 12, 13]) { secs[i].full = 1; secs[i].curls.forEach(c => c.u.snap(1)); }
size(); if (!gl) { const r = R; plate.style.transform = `translate(${door.clientWidth / 2 - 220}px,${CY - 220}px)`; shade.style.display = 'none'; }
if (!calm) hint = 3.2;
let rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { if (innerWidth === rw && (innerWidth < 960 || innerHeight === rh)) return; rw = innerWidth; rh = innerHeight; size(); });
})();
