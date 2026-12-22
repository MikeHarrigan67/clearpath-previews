/* Lazy Leaf: roll a leaf into clay, peel it, pour the glaze, fire the dish.
   The leaf outline and main veins are traced from the shop's own maple dish photo (img/p0.jpg). */
(() => {
const {clamp, lerp, rand, spring, loop, drag, sound, buzz, calm} = Play, $ = i => document.getElementById(i), TAU = Math.PI * 2;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- materials: one 512 tile. R clay, G chipboard strands, B wood grain, A soft lumps ---------- */
const MS = 512, mat = new Uint8Array(MS * MS * 4);
{
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = (nx, ny) => { const g = Float32Array.from({length: nx * ny}, rnd); return (x, y) => { const u = x / MS * nx, v = y / MS * ny, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (p, q) => g[(q % ny) * nx + p % nx]; return lerp(lerp(G(i, j), G(i + 1, j), a), lerp(G(i, j + 1), G(i + 1, j + 1), a), b); }; };
  const n1 = noise(5, 5), n2 = noise(11, 11), n3 = noise(27, 23), n4 = noise(90, 80), n5 = noise(9, 60), n6 = noise(256, 256), g1 = noise(24, 2), g2 = noise(90, 4), g3 = noise(200, 9);
  const c = cnv(MS, MS), g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#777'; g.fillRect(0, 0, MS, MS);
  for (let i = 0; i < 640; i++) { // pressed wood strands, wrapped round the tile
    const x = rnd() * MS, y = rnd() * MS, l = 40 + rnd() * 95, w = 9 + rnd() * 24, a = rnd() * TAU, v = 80 + rnd() * 110 | 0;
    for (const ox of [-MS, 0, MS]) for (const oy of [-MS, 0, MS]) { if (Math.abs(x + ox - 256) > 380 || Math.abs(y + oy - 256) > 380) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); const k = g.createLinearGradient(0, -w / 2, 0, w / 2); k.addColorStop(0, `rgb(${v + 26},0,0)`); k.addColorStop(.2, `rgb(${v},0,0)`); k.addColorStop(1, `rgb(${v - 22},0,0)`); g.fillStyle = k; g.beginPath(); g.moveTo(-l / 2, -w * .4); g.lineTo(l * .3, -w / 2); g.lineTo(l / 2, w * .1); g.lineTo(l * .4, w / 2); g.lineTo(-l * .45, w * .42); g.fill(); g.restore(); }
  }
  const o = g.getImageData(0, 0, MS, MS).data;
  for (let y = 0, k = 0; y < MS; y++) for (let x = 0; x < MS; x++, k += 4) {
    const lump = n1(x, y) * .5 + n2(x, y) * .32 + n3(x, y) * .18, weave = (Math.sin(x / MS * TAU * 128) + Math.sin(y / MS * TAU * 128)) * .25 * n2(x, y);
    let cl = lump * .74 + n4(x, y) * .07 + n5(x, y) * .10 + n6(x, y) * .045 + weave * .045; if (n6(x, y) > .965) cl -= .14;
    mat[k] = clamp(cl * 255, 0, 255); mat[k + 1] = clamp(o[k] * .92 + n4(x, y) * 22, 0, 255); mat[k + 2] = clamp((g1(x, y) * .45 + g2(x, y) * .35 + g3(x, y) * .2) * 255, 0, 255); mat[k + 3] = lump * 255;
  }
}
/* the same materials, lit once, as backgrounds for the page below */
function lit(ch, rgb, amt, name) {
  const c = cnv(MS, MS), g = c.getContext('2d'), im = g.createImageData(MS, MS), q = (x, y) => mat[((y & 511) * MS + (x & 511)) * 4 + ch];
  for (let y = 0, k = 0; y < MS; y++) for (let x = 0; x < MS; x++, k += 4) { const s = 1 + ((q(x + 1, y) - q(x - 1, y)) * .5 + (q(x, y + 1) - q(x, y - 1)) * .8) * amt + (q(x, y) - 125) * .0012; for (let j = 0; j < 3; j++) im.data[k + j] = rgb[j] * s; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); c.toBlob(b => document.documentElement.style.setProperty(name, `url(${URL.createObjectURL(b)})`), 'image/jpeg', .86);
}
setTimeout(() => { lit(1, [59, 31, 69], .013, '--osb'); lit(0, [185, 165, 150], .012, '--mud');
  const c = cnv(440, 148), g = c.getContext('2d'); g.fillStyle = '#d9cfc3'; g.fillRect(0, 0, 440, 148); for (let r = 0; r < 2; r++) for (let i = -1; i < 3; i++) { const x = i * 220 + r * 110 + 2, y = r * 74 + 2; g.fillStyle = ['#f1efec', '#eeebe6', '#f3f1ee'][(i + r * 2 + 3) % 3]; g.beginPath(); g.roundRect ? g.roundRect(x, y, 216, 70, 3) : g.rect(x, y, 216, 70); g.fill(); } document.documentElement.style.setProperty('--brick', `url(${c.toDataURL()})`); }, 60);

/* ---------- glaze test tiles swing on their nails ---------- */
{
  const wrap = $('tiles'), T = [...wrap.querySelectorAll('.tile')].map(el => ({el, s: spring({stiff: 62, damp: 2.6})}));
  const w = loop(wrap, dt => T.map(t => t.s.step(dt)).some(Boolean), () => T.forEach(t => { t.el.style.transform = `rotate(${clamp(t.s.x, -16, 16).toFixed(2)}deg)`; }));
  T.forEach(t => {
    t.el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm) { t.s.v = clamp(t.s.v - e.movementX * 1.1, -70, 70); w.wake(); } });
    t.el.addEventListener('click', e => { const b = t.el.getBoundingClientRect(), d = e.clientX ? (e.clientX > b.left + b.width / 2 ? 1 : -1) : 1; t.s.kick(d * (calm ? 14 : 62)); sound.ring(rand(2.1, 2.7)); w.wake(); });
  });
}

/* ---------- the leaf, from the photo ---------- */
const OUT = [388,257,405,275,420,295,445,328,470,352,490,362,515,368,532,385,545,400,558,402,572,385,582,383,600,392,612,375,622,350,640,360,652,363,668,345,675,341,695,353,712,352,730,338,738,324,758,324,775,312,790,291,805,293,830,278,850,255,868,239,882,262,882,290,880,312,893,340,890,375,897,410,898,445,910,465,905,495,912,504,940,504,965,494,968,500,945,530,920,562,908,585,912,610,925,617,950,608,968,605,985,615,1010,640,1050,665,1104,690,1095,703,1060,715,1025,735,1000,765,988,785,960,790,935,808,920,825,915,850,900,860,870,860,835,862,838,885,843,935,835,965,828,985,815,1002,790,985,760,980,725,978,712,960,700,945,680,937,640,935,620,925,600,921,575,926,535,937,530,915,527,885,520,850,508,842,485,822,440,802,410,790,385,775,350,768,320,771,290,780,287,760,270,735,240,718,204,705,230,690,235,650,225,630,195,595,170,570,151,557,160,550,210,545,250,528,270,520,276,500,268,480,265,472,290,458,302,450,306,425,300,418,320,405,326,390,318,360,315,352,345,340,362,310,372,280];
const STEM = [548,733,500,765,440,803,398,836,352,868,306,902,276,944];
const VEIN = [[1,548,733,520,670,480,590,440,500,415,400,392,275],[1,548,733,620,640,690,560,755,470,810,380,862,260],[.9,548,733,640,731,740,735,850,728,960,705,1090,692],[.85,548,733,590,735,640,790,700,845,760,910,815,990],[.75,525,673,420,655,320,610,230,580,160,555],[.5,548,733,470,740,380,745,292,772],[.5,470,578,420,570,340,520,272,478],[.45,437,492,400,455,350,400,320,360],[.45,418,420,455,395,490,366],[.5,620,640,605,590,602,520,590,440,575,390],[.45,535,700,545,600,560,500,560,408],[.5,690,560,680,470,640,365],[.45,727,510,706,440,672,346],[.5,725,518,770,521,850,500,900,470],[.55,665,595,770,585,850,560,915,520,962,498],[.55,620,653,740,640,850,610,905,590],[.5,775,440,830,425,892,395],[.45,802,395,790,350,790,297],[.5,720,732,790,700,880,660,965,610],[.5,850,728,930,745,998,763],[.55,720,738,790,790,900,855],[.5,640,790,600,860,540,932],[.5,700,845,780,840,833,862],[.45,700,845,690,890,700,942],[.45,755,905,800,905,842,930],[.4,420,655,370,690,235,650],[.4,400,745,350,720,210,704],[.4,320,612,300,570,276,505],[.4,960,705,1000,670,1040,662]];
const LX = x => (x - 628) / 480, LY = y => (y - 620) * 1.13 / 480, EXT = 1.25, LS = 1024;
const pts = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([(LX(a[i]) / EXT * .5 + .5) * LS, (LY(a[i + 1]) / EXT * .5 + .5) * LS]); return r; };
const curve = (g, p) => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); };
function blur(a, w, h, r) { // three box passes, close to a gaussian, no canvas filter needed
  const b = new Float32Array(a.length), n = 1 / (2 * r + 1);
  for (let k = 0; k < 3; k++) {
    for (let y = 0; y < h; y++) { const o = y * w; let s = a[o] * (r + 1); for (let i = 0; i < r; i++) s += a[o + Math.min(w - 1, i)]; for (let x = 0; x < w; x++) { s += a[o + Math.min(w - 1, x + r)]; b[o + x] = s * n; s -= a[o + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = b[x] * (r + 1); for (let i = 0; i < r; i++) s += b[Math.min(h - 1, i) * w + x]; for (let y = 0; y < h; y++) { s += b[Math.min(h - 1, y + r) * w + x]; a[y * w + x] = s * n; s -= b[Math.max(0, y - r) * w + x]; } }
  } return a;
}
const red = (c, k = 0) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = new Float32Array(c.width * c.height); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + k] / 255; return a; };
const leaf = new Uint8Array(LS * LS * 4); let veinA, bodyA;
{
  const mk = f => { const c = cnv(LS, LS), g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, LS, LS); g.lineCap = g.lineJoin = 'round'; f(g); return red(c); };
  const O = pts(OUT), path = g => { g.beginPath(); O.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
  const body = mk(g => { path(g); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); });
  const S = pts(STEM), stem = mk(g => { g.strokeStyle = '#fff'; for (let i = 0; i < 24; i++) { g.lineWidth = 11 + i * .22; curve(g, S); } g.stroke(); g.beginPath(); g.arc(...S[S.length - 1], 11, 0, TAU); g.fillStyle = '#fff'; g.fill(); });
  let sd = 3; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const line = (g, p, w0, v) => { for (let i = 1; i < p.length; i++) { const t = i / p.length; g.strokeStyle = `rgb(${v * 255 | 0},0,0)`; g.lineWidth = Math.max(1.4, w0 * (1 - t * .72)); g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); } };
  const dense = p => { const r = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let t = 0; t < 1; t += .1) { const q = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); r.push([q(0), q(1)]); } } r.push(p[p.length - 1]); return r; };
  const fine = mk(g => { // the small net between the veins
    path(g); g.clip();
    for (const v of VEIN) { const p = dense(pts(v.slice(1))); for (let i = 5; i < p.length - 2; i += 3) for (const s of [-1, 1]) { const a = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]) + s * (.8 + rn() * .5); let [x, y] = p[i], h = a; const n = 5 + rn() * 9 | 0; g.strokeStyle = `rgb(${120 + rn() * 90 | 0},0,0)`; g.lineWidth = 1.7 + rn(); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < n; j++) { h += (rn() - .5) * .75 - s * .05; x += Math.cos(h) * 8; y += Math.sin(h) * 8; g.lineTo(x, y); if (rn() < .3) { const hh = h + (rn() < .5 ? 1 : -1); g.lineTo(x + Math.cos(hh) * 14, y + Math.sin(hh) * 14); g.moveTo(x, y); } } g.stroke(); } }
  });
  const big = mk(g => { path(g); g.save(); g.clip(); for (const v of [...VEIN].reverse()) line(g, dense(pts(v.slice(1))), 4 + v[0] * v[0] * 11, .42 + v[0] * .58); g.restore(); g.strokeStyle = '#f00'; g.lineWidth = 12; curve(g, S); g.stroke(); });
  const bb = blur(big.slice(), LS, LS, 2), sm = blur(big.slice(), LS, LS, 4), ff = blur(fine.slice(), LS, LS, 1), bowl = blur(body.slice(), LS, LS, 56);
  veinA = big; bodyA = body;
  for (let i = 0; i < LS * LS; i++) { leaf[i * 4] = body[i] * 255; leaf[i * 4 + 1] = clamp(Math.max(bb[i] * 1.15, ff[i] * .5), 0, 1) * 255; leaf[i * 4 + 2] = (body[i] > .5 ? sm[i] : stem[i]) * 255; leaf[i * 4 + 3] = bowl[i] * 255; }
}

/* ---------- the living map: how far the clay is pressed, where glaze is, how wet ---------- */
const N = 176, press = new Float32Array(N * N), glz = new Float32Array(N * N), wet = new Float32Array(N * N), stiff = new Float32Array(N * N), run = new Float32Array(N * N), inn = new Uint8Array(N * N), wt = new Float32Array(N * N), map = new Uint8Array(N * N * 4);
let wsum = 0, icount = 0;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let b = 0, v = 0; const s = LS / N; for (let q = 0; q < 6; q++) for (let p = 0; p < 6; p++) { const k = ((j + q / 6) * s | 0) * LS + ((i + p / 6) * s | 0); b += bodyA[k]; v = Math.max(v, veinA[k]); } const k = j * N + i; inn[k] = b > 8 ? 1 : 0; run[k] = v; wt[k] = inn[k] ? .4 + v : 0; wsum += wt[k]; icount += inn[k]; }
const lumps = () => { const n = 9, g = Float32Array.from({length: n * n}, () => rand(0, 1)); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N * (n - 1), v = j / N * (n - 1), a = u | 0, b = v | 0, s = smooth(0, 1, u - a), t = smooth(0, 1, v - b); stiff[j * N + i] = lerp(lerp(g[b * n + a], g[b * n + a + 1], s), lerp(g[b * n + n + a], g[b * n + n + a + 1], s), t); } };

/* ---------- light ---------- */
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FS = `precision highp float;
uniform vec2 res,mid,dir;uniform vec3 light,g0,g1,g2,g3;uniform float q,rad,peel,fire,dish,plift,spill;uniform vec4 pin,cup;uniform sampler2D slab,mat,leaf,map;
const vec2 J=vec2(-.167,.266);
vec4 LF(vec2 l){vec2 u=l/2.5+.5;vec4 t=texture2D(leaf,u);return t*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);}
vec4 LS(vec2 l){vec4 t=texture2D(leaf,l/2.5+.5);t.g=t.b*t.r;return t;} // glaze fills the finest net, so only the main veins show
vec4 MP(vec2 l){vec2 u=l/2.5+.5;vec4 t=texture2D(map,u);return t*step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);}
vec4 MT(vec2 c){return texture2D(mat,c/512.);}
float sil(vec4 f){return max(f.r,f.b);}
vec2 turn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
// what glaze reflects: a tall studio window, a long lamp, a warm bench
vec3 room(vec3 r){vec2 a=r.xy-vec2(-.34,-.40)-light.xy*.18;float w=smoothstep(.17,.13,abs(a.x))*smoothstep(.22,.18,abs(a.y))*(1.-smoothstep(.016,.008,abs(a.x)))*(1.-smoothstep(.016,.008,abs(a.y+.03)));
 float lamp=smoothstep(.055,.02,abs(length(r.xy-vec2(.02,-.12))-.62))*smoothstep(.1,.45,r.y);return vec3(1.,.98,.94)*w*1.1+vec3(1.,.93,.85)*lamp*.9+vec3(.16,.12,.17)*smoothstep(.1,.9,r.y);}
// clay height in screen pixels
float clayH(vec2 c,vec2 l){vec4 s=texture2D(slab,c/res);float h=s.g*15.-s.r*8.+s.a*0.+(MT(c/q).r-.5)*3.3*(1.-s.b);vec4 f=LF(l),m=MP(l);
 float in_=sil(f)*m.r*(1.-dish);h-=in_*(3.2+f.g*8.5);h+=m.g*in_*4.5;
 float dx=(l.x-pin.x)/.17,on=pin.z*smoothstep(1.05,.9,abs(l.y));h+=on*(-3.4*exp(-dx*dx*2.2)+3.*exp(-pow(abs(dx)-1.35,2.)*9.));return h;}
float veinH(vec4 f,float p){return f.g*(1.4+3.8*p)+(f.a-.5)*0.;}
void main(){
 vec2 fc=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),l=(fc-mid)/rad,cc=fc/q;vec4 s=texture2D(slab,fc/res),m1=MT(cc);vec3 L=normalize(light),H=normalize(L+vec3(0,0,1));
 vec4 f=LF(l),mp=MP(l);vec3 col;
 // bench: purple chipboard
 {float e=1.;vec2 g=vec2(MT(cc+vec2(e,0)).g-MT(cc-vec2(e,0)).g,MT(cc+vec2(0,e)).g-MT(cc-vec2(0,e)).g);vec3 n=normalize(vec3(-g*3.2,1.));col=vec3(.231,.122,.271)*(.42+.62*max(0.,dot(n,L))/L.z);col+=pow(max(0.,dot(n,H)),30.)*.05;
  float sh=texture2D(slab,(fc-vec2(9.,15.)*q)/res).g;col*=1.-.72*smoothstep(.05,.75,sh);}
 // clay
 if(s.g>.01){vec2 e=vec2(1.3*q,0);vec2 el=e/rad;vec2 g=vec2(clayH(fc+e.xy,l+el.xy)-clayH(fc-e.xy,l-el.xy),clayH(fc+e.yx,l+el.yx)-clayH(fc-e.yx,l-el.yx))/2.6;
  float fr=(fc.x/res.x*.9+fc.y/res.y*.25+(m1.a-.5)*.35);float dry=smoothstep(fr-.02,fr+.10,fire*1.5-.08);float line=smoothstep(.0,.05,fire*1.5-.08-fr+.05)*(1.-smoothstep(.05,.16,fire*1.5-.08-fr+.05));
  vec3 n=normalize(vec3(-g*.42,1.));float d=dot(n,L)/L.z;
  vec3 wetc=vec3(.735,.650,.590)*(.955+.09*m1.a),dryc=vec3(.945,.937,.925);vec3 base=mix(wetc,dryc,dry);
  float w=mp.b*(1.-dry)*smoothstep(1.24,.95,abs(l.x))*smoothstep(1.03,.62,abs(l.y)+(m1.a-.5)*.5);base*=1.-(.15+.17*sil(f))*w;base*=1.-.10*line;
  float rec=sil(f)*mp.r*(1.-dish);vec4 fL=LF(l+L.xy/L.z*.020);float cst=clamp(f.g-fL.g,0.,1.)*rec;base*=1.-.16*rec*(1.-dry);
  float tl=texture2D(slab,(fc+L.xy/L.z*5.*q)/res).b;
  col=mix(col,base*clamp(.30+.70*d,.12,1.32),smoothstep(.42,.58,s.g));
  float ed=smoothstep(.42,.58,s.g);col*=1.-.42*cst*ed;
  col+=ed*(1.-dry)*(pow(max(0.,dot(n,H)),26.)*.10+.16*w*pow(max(0.,dot(n,H)),60.));
  // pin contact shade
  float dx=l.x-pin.x-.05-.16*plift;float body=smoothstep(1.2+plift*.1,1.0,abs(l.y-.03-.1*plift));col*=1.-ed*pin.w*(.62-.3*plift)*body*exp(-pow(dx/(.17+.09*plift),2.)*1.4);
  // the name: glaze pooled in the pressed letters
  float t=s.b;if(t>.003){vec2 eg=vec2(1.2*q,0);float r0=s.r;vec2 tg=vec2(texture2D(slab,(fc+eg.xy)/res).r-texture2D(slab,(fc-eg.xy)/res).r,texture2D(slab,(fc+eg.yx)/res).r-texture2D(slab,(fc-eg.yx)/res).r);
   vec2 wv=vec2(MT(cc*.55+vec2(6.,0)).a-MT(cc*.55-vec2(6.,0)).a,MT(cc*.55+vec2(0,6.)).a-MT(cc*.55-vec2(0,6.)).a);
   vec3 tn=normalize(vec3(tg*3.1+wv*.5,1.));vec3 au=mix(vec3(.20,.085,.235),vec3(.285,.145,.335),smoothstep(.55,1.,r0));vec3 rr=reflect(vec3((fc-res*.5)/res.y*.35,-1.),tn);rr.y=rr.y;
   vec3 ti=au*(.78+.25*max(0.,dot(tn,L)))+room(rr)*(.42+.3*fire)+pow(max(0.,dot(tn,H)),70.)*(.5+.4*fire);ti*=1.-.45*clamp(t-tl,0.,1.);col=mix(col,ti,t*ed);}
 }
 // glaze lying in the imprint
 float gv=mp.g+(m1.a-.5)*.10*step(.02,mp.g);float cov=smoothstep(.10,.17,gv)*smoothstep(.4,.6,f.r);
 vec2 ld=l;float lift=dish;
 if(lift>.001){ // cut free, edges up, off the slab
  vec2 so=vec2(.035,.075)*lift;float sh=0.;for(int i=0;i<7;i++){float a=float(i)*.9;sh+=LF(l-so-vec2(cos(a),sin(a))*(.018+.007*float(i))*lift).r;}col*=1.-.80*smoothstep(0.,7.,sh)*min(1.,lift*1.4);
  ld=l/(1.+.045*lift)+vec2(0.,.022*lift);
  float wall=0.,wt=0.;for(int i=1;i<6;i++){float k=float(i)*.0105*lift;float a=LF(ld-vec2(k*.25,k)).r;wall=max(wall,smoothstep(.25,.75,a));wt+=smoothstep(.25,.75,a);}wt=1.-(wt-1.)/4.;
  float top=LF(ld).r;if(top<.99&&wall>.0){vec3 rim=mix(vec3(.88,.80,.73),vec3(.50,.40,.36),wt)*(.92+.16*m1.a);col=mix(col,rim,wall*(1.-top));}
  f=LF(ld);mp=MP(ld);cov=max(cov*(1.-min(1.,lift*3.)),smoothstep(.4,.6,f.r)*min(1.,lift*3.));}
 if(cov>.003){vec2 e=vec2(.0085,0);vec4 a=LS(ld+e.xy),b=LS(ld-e.xy),c=LS(ld+e.yx),d=LS(ld-e.yx);vec4 ma=MP(ld+e.xy*3.),mb=MP(ld-e.xy*3.),mc=MP(ld+e.yx*3.),md=MP(ld-e.yx*3.);
  vec2 rel=vec2(a.g*ma.r-b.g*mb.r,c.g*mc.r-d.g*md.r),bw=vec2(a.a-b.a,c.a-d.a),gg=vec2(ma.g-mb.g,mc.g-md.g);
  float v=f.g*(.15+.85*smoothstep(.15,.95,mp.r)),jr=length((ld-J)*vec2(.92,1.05)),blot=m1.a*.5+MT(cc*2.3+90.).a*.5;
  vec2 lq=ld*170.;blot=texture2D(mat,lq/512.).a;float sp=texture2D(mat,lq*3.1/512.).a;
  float k=jr+(blot-.5)*.95+(sp-.5)*.34;vec3 gl=mix(g0,g1,smoothstep(.12,.62,k));gl=mix(gl,g2,smoothstep(.56,1.02,k+(1.-smoothstep(.55,1.,f.a))*.22));
  gl=mix(gl,g3,clamp(v*v*1.05+v*.22,0.,.88));float thick=smoothstep(.1,.8,mp.g);gl*=1.12-.18*thick;
  float hot=max(smoothstep(.0,.55,fire),lift);vec3 raw=mix(gl,vec3(.86,.78,.74),.30);gl=mix(raw,gl,hot);
  vec3 n=normalize(vec3(rel*(.85+.35*lift)-gg*.55*(1.-lift)+bw*5.6*lift+(vec2(texture2D(mat,lq*1.4/512.+.01).a,texture2D(mat,lq*1.4/512.+.51).a)-.5)*.05,1.));
  float df=dot(n,L)/L.z;vec3 rf=reflect(vec3(ld*.30,-1.),n);float sd_=clamp(.50+.50*df,.36,1.22);vec3 g=gl*mix(vec3(.97,.70,.46),vec3(1.),smoothstep(.3,.95,sd_))*max(sd_,.74)+room(rf)*(.10+.95*hot)*(1.-.35*v)*(1.-.85*smoothstep(.10,.34,length(rel)))+pow(max(0.,dot(n,H)),9.)*.10*hot+pow(max(0.,dot(n,H)),110.)*(.45+.35*hot);
  vec2 aq=(ld-vec2(.05,.03)-(light.xy+vec2(.6,.62))*.12)*vec2(1.,1.18);float an=atan(aq.y,aq.x);float arc_=smoothstep(.040,.012,abs(length(aq)-.60+(sp-.5)*.05))*smoothstep(-2.75,-2.35,an)*smoothstep(-.25,-.75,an)*smoothstep(.34,.50,sp+.10*sin(an*9.)+.06);g+=arc_*lift*(1.-.7*v)*vec3(.95,.92,.86)*.9; // the window along the wall of the dish, as in the photo
  g*=1.-.30*(1.-lift)*smoothstep(.4,0.,mp.g);g=mix(g,vec3(.93,.86,.79),lift*(1.-smoothstep(.5,.62,f.r*1.))*.6);col=mix(col,g,cov);}
 // the leaf itself
 float S=dot(l,dir),x=S-peel;
 if(peel<2.6&&dish<.01){
  float flat_=step(0.,x);float lf_=(1.-mp.r);vec2 so=vec2(.012,.02)*(1.+2.6*lf_);float sd=0.,jt=fract(sin(dot(fc,vec2(12.9898,78.233)))*43758.5);for(int i=0;i<7;i++)sd+=sil(LF(l-so*(.3+(float(i)+jt)*.2)));sd/=7.;col*=1.-.50*sd*flat_*(.35+.65*lf_);
  float a=sil(f)*flat_;if(a>.003){vec2 e=vec2(.0042,0);vec4 A=LF(l+e.xy),B=LF(l-e.xy),C=LF(l+e.yx),D=LF(l-e.yx);vec2 P=vec2(MP(l+e.xy*4.).r-MP(l-e.xy*4.).r,MP(l+e.yx*4.).r-MP(l-e.yx*4.).r);
   vec2 lq=l*260.;vec2 puff=vec2(texture2D(mat,(lq+vec2(7,0))/512.).a-texture2D(mat,(lq-vec2(7,0))/512.).a,texture2D(mat,(lq+vec2(0,7))/512.).a-texture2D(mat,(lq-vec2(0,7))/512.).a);
   vec2 rel=vec2(A.g-B.g,C.g-D.g)*(.55+1.15*mp.r)+vec2(sil(A)-sil(B),sil(C)-sil(D))*-.18*lf_;vec3 n=normalize(vec3(-rel+puff*-3.6*lf_+P*1.6,1.));
   float no=texture2D(mat,lq/512.).a,sp=texture2D(mat,lq*3.7/512.).a,jr=length(l-J);vec3 gr=mix(vec3(.20,.37,.11),vec3(.36,.52,.15),no*1.3-.2);gr=mix(gr,vec3(.86,.62,.12),smoothstep(.82,1.28,jr+(no-.5)*1.5+(1.-smoothstep(.5,.95,f.a))*.25)*.85);gr=mix(gr,vec3(.55,.25,.08),smoothstep(.66,.8,sp)*smoothstep(.6,1.1,jr)*.7);
   gr=mix(gr,vec3(.66,.72,.34),clamp(f.g*f.g*.95+f.g*.15,0.,.85));gr=mix(gr,vec3(.55,.40,.20),f.b*(1.-f.r));gr*=1.-.20*mp.r-.10*mp.b;
   float df=dot(n,L)/L.z;vec3 g=gr*clamp(.38+.62*df,.2,1.6)+pow(max(0.,dot(n,H)),22.)*vec3(.9,1.,.8)*.13+pow(max(0.,dot(n,H)),70.)*.10*mp.r;
   g*=1.-.45*smoothstep(.13,0.,x)*step(-.99,peel);float dx=l.x-pin.x-.05-.16*plift;float body=smoothstep(1.2+plift*.1,1.,abs(l.y-.03-.1*plift));g*=1.-pin.w*(.66-.3*plift)*body*exp(-pow(dx/(.17+.09*plift),2.)*1.4);
   col=mix(col,g,a);}
  // peeled part: rolls over and shows its pale underside
  if(peel>-1.15){const float r=.15;float fs=0.;for(int i=0;i<3;i++){float X=x-.05-float(i)*.03;float mm=X>0.?-(3.1416*r+X):-r*(3.1416-asin(clamp(-X/r,0.,1.)));if(X>-r)fs+=sil(LF(l-vec2(.03,.05+.02*float(i))+dir*(peel+mm-S+.04)));}col*=1.-.17*fs;
   if(x>-r){float arc=x>0.?3.1416*r+x:r*(3.1416-asin(clamp(-x/r,0.,1.)));vec2 l2=l+dir*(peel-arc-S);vec4 u=LF(l2);float a2=sil(u)*smoothstep(-r,-r+.012,x);
    if(x<0.){float ai=r*asin(-x/r);vec4 z=LF(l+dir*(peel-ai-S));col=mix(col,vec3(.12,.20,.06)*(1.+z.g),sil(z)*(1.-a2));}
    if(a2>.003){vec2 e=vec2(.0042,0);vec2 rel=vec2(LF(l2+e.xy).g-LF(l2-e.xy).g,LF(l2+e.yx).g-LF(l2-e.yx).g);float bend=x<0.?x/r:0.;float wob=.10*sin(x*7.+l.y*3.);vec3 n=normalize(vec3(-rel*1.5+dir*(bend*.95+wob),max(.25,sqrt(max(0.,1.-bend*bend)))));
     float no=texture2D(mat,l2*260./512.).a;vec3 gr=mix(vec3(.50,.62,.36),vec3(.66,.73,.46),no);gr=mix(gr,vec3(.80,.82,.56),clamp(u.g,0.,.9));gr=mix(gr,vec3(.78,.70,.60),smoothstep(.62,.7,texture2D(mat,l2*700./512.).a)*.5);gr=mix(gr,vec3(.55,.40,.20),u.b*(1.-u.r));
     vec3 g=gr*clamp(.34+.66*dot(n,L)/L.z,.22,1.5)+pow(max(0.,dot(n,H)),24.)*.10;col=mix(col,g,a2);}}}
 }
 // cup of glaze, seen from above, and the stream from its lip
 if(cup.w>.001){vec2 c=(l-cup.xy),k=vec2(.34,-.30);float land=length(c);vec2 lip=k+vec2(-.19,.17);float tt=clamp(dot(c,lip)/dot(lip,lip),0.,1.);float ds=length(c-lip*tt);float wd=mix(.036,.021,tt)*(.9+.1*sin(tt*22.-spill*30.))*cup.z;
  float cs=1.-smoothstep(.16,.34,length(c-k-vec2(.05,.13)));col*=1.-.5*cs*cup.w;
  float st=smoothstep(wd,wd-.007,ds)*step(.01,cup.z);if(st>0.){vec2 nn=(c-lip*tt)/max(wd,.001);vec3 g=mix(g1,g0,.35)*(.72-.35*nn.x)+smoothstep(.35,.1,length(nn-vec2(-.4,-.3)))*.6;col=mix(col,g,st*cup.w);}
  float rp=smoothstep(.02,0.,abs(land-.055-.012*sin(spill*24.)))*cup.z*step(.05,land);col+=rp*.16*cup.w;
  vec2 z=c-k;float R0=.235,ang=atan(z.y,z.x),sd=ang-2.36;sd=mod(sd+3.1416,6.2832)-3.1416;float R=R0+.045*exp(-sd*sd*22.),d=length(z);float al=smoothstep(R,R-.008,d);
  if(al>0.){float t=(R-d)/.05;vec2 o=z/max(d,.001);vec3 n;vec3 g;if(t<1.){float h=(t-.5)*2.;n=normalize(vec3(o*-h*.95,.55));g=vec3(.80,.73,.67)*clamp(.35+.65*dot(n,L)/L.z,.25,1.4)*(.92+.16*m1.a)+pow(max(0.,dot(n,H)),40.)*.25;}
   else{vec2 li=z-vec2(-.035,.035)*cup.z;float in2=smoothstep(.165,.150,length(li));n=normalize(vec3((MT(cc*.8+spill*40.).a-.5)*.25,(MT(cc*.8+99.).a-.5)*.25,1.));g=mix(vec3(.46,.38,.36)*(.7+.5*dot(o,-L.xy)),mix(g1,g0,.3)*(.80+.16*smoothstep(.0,.15,length(li)))+smoothstep(.024,.008,abs(length(li)-.115))*smoothstep(.55,.9,dot(li/max(length(li),.001),vec2(-.6,-.8)))*.75,in2);}
   col=mix(col,g,al*cup.w);}}
 // rolling pin
 if(pin.w>.001){vec2 p=(l-vec2(pin.x,-.02))/(1.+.05*plift);p=turn(p,-(pin.y-floor(pin.y*0.)*0.)*0.);p=turn(p,spill*0.);
  float ay=abs(p.y);float pr=.172-.012*smoothstep(.2,1.,ay);float bl=1.0;float w=ay<bl?pr:(ay<bl+.045?.062:.085-.03*pow(clamp((ay-1.13)/.12,-1.,1.),2.));
  float e=1.6*q/rad;float al=smoothstep(w,w-e,abs(p.x))*smoothstep(1.262,1.255,ay);al*=1.-step(bl-.012,ay)*step(ay,bl)*smoothstep(pr-.02,pr,abs(p.x));
  if(al>0.){float u=clamp(p.x/w,-1.,1.);float th=asin(u);float gr=texture2D(mat,vec2((th*.30+pin.y*.30)*.55+.1,p.y*.16)).b;float ln=texture2D(mat,vec2((th+pin.y)*.62,p.y*.09+.3)).b;vec3 n=normalize(vec3(u,ay>bl?.0:0.,sqrt(max(.02,1.-u*u))));
   vec3 wood=mix(vec3(.60,.36,.17),vec3(.87,.64,.38),gr);wood*=.86+.26*ln;if(ay>bl+.045)wood=mix(vec3(.231,.122,.271),vec3(.31,.17,.36),ln);else if(ay>bl)wood=vec3(.45,.40,.38);
   float mudd=smoothstep(.56,.72,texture2D(mat,vec2((th+pin.y)*.17,p.y*.45)).a)*step(ay,.92);wood=mix(wood,vec3(.76,.68,.61),mudd*.55);
   float df=max(0.,dot(n,L));vec3 g=wood*(.26+1.02*df)+pow(max(0.,dot(n,H)),34.)*.30+wood*.16*smoothstep(.5,1.,u);g*=1.-.35*smoothstep(.02,0.,abs(ay-bl));col=mix(col,g,al*pin.w);}}
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(1.)),1.);}`;

const cv = $('cv'), gl = cv.getContext('webgl', {alpha: false, antialias: false, preserveDrawingBuffer: false});
if (!gl) { document.documentElement.classList.add('nogl'); document.querySelector('.play').hidden = true; return; }
const mkS = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
const pr = gl.createProgram(); gl.attachShader(pr, mkS(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mkS(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
const U = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; U[n] = gl.getUniformLocation(pr, n); }
const tex = ['slab', 'mat', 'leaf', 'map'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); const pot = i === 1; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, i === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, i === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.uniform1i(U[n], i); return t; });
const send = (i, w, h, d) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); if (i === 1) gl.generateMipmap(gl.TEXTURE_2D); };
send(1, MS, MS, mat); send(2, LS, LS, leaf);

/* ---------- layout: the slab edge and the pressed name follow the real heading ---------- */
let W, H, Q, base, CX, CY, R, phone, dir;
function fitName() { const box = document.querySelector('.lock').clientWidth, s = [...document.querySelectorAll('h1 span')]; const at = (els, w) => { els.forEach(e => e.style.fontSize = '100px'); const n = els.reduce((a, e) => a + e.getBoundingClientRect().width, 0) + (els.length - 1) * 20; els.forEach(e => e.style.fontSize = 100 * w / n + 'px'); return 100 * w / n; };
  phone = innerWidth <= 820; const h1 = document.querySelector('h1');
  if (phone) { h1.style.position = 'relative'; const w = Math.min(box, 420), a = at([s[0], s[1]], w), b = at([s[2]], w * .985); s[0].style.cssText += ';display:inline-block'; s[1].style.cssText += `;display:inline-block;margin-left:${a * .2}px`; s[2].style.cssText += `;display:block;margin-top:${-b * .02}px`; }
  else s.forEach((e, i) => { e.style.cssText = ''; const z = at([e], box); e.style.marginTop = i ? z * [0, .15, .05][i] + 'px' : 0; }); }
function drawSlab() {
  const k = Math.min(1.5, Math.max(1, Math.min(devicePixelRatio || 1, 1700 / W))), w = Math.round(W * k), h = Math.round(H * k), c = cnv(w, h), g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.scale(k, k);
  const o = cv.getBoundingClientRect(); g.fillStyle = '#fff';
  document.querySelectorAll('h1 span').forEach(e => { const r = e.getBoundingClientRect(), z = parseFloat(getComputedStyle(e).fontSize); g.font = `400 ${z}px "Bagel Fat One"`; const m = g.measureText(e.textContent), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; g.fillText(e.textContent, r.left - o.left, r.top - o.top + (r.height - a - d) / 2 + a); });
  const crisp = red(c), prof = blur(crisp.slice(), w, h, Math.max(1, Math.round((phone ? 1.6 : 2.6) * k)));
  // hand-cut slab edge: a rounded box whose four sides wander a little
  const m = phone ? 9 : 20, rr = phone ? 30 : 54, soft = phone ? 5 : 8, wob = (t, s) => (Math.sin(t * 5.1 + s) * .5 + Math.sin(t * 11.7 + s * 2) * .3 + Math.sin(t * 23 + s * 5) * .2) * m * .5;
  const row = (n, s) => Float32Array.from({length: n}, (_, i) => wob(i / k / 260, s)), T = row(w, 1), B = row(w, 7), A = row(h, 9), Z = row(h, 4), out = new Uint8Array(w * h * 4), edge = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const X = x / k, Y = y / k, dx = Math.min(X - m - A[y], W - m + Z[y] - X), dy = Math.min(Y - m - T[x], H - m + B[x] - Y), d = dx < rr && dy < rr ? rr - Math.hypot(rr - dx, rr - dy) : Math.min(dx, dy); edge[i] = d > soft ? 1 : d < -soft ? 0 : smooth(-soft, soft, d); }
  for (let i = 0; i < w * h; i++) { out[i * 4] = prof[i] * 255; out[i * 4 + 1] = edge[i] * 255; out[i * 4 + 2] = crisp[i] * 255; out[i * 4 + 3] = 255; }
  send(0, w, h, out);
}
const setQ = v => { Q = v; cv.width = Math.round(W * Q); cv.height = Math.round(H * Q); };
function fit() {
  W = cv.clientWidth; H = cv.clientHeight; if (!W) return; fitName(); base = Math.min(1.6, devicePixelRatio || 1);
  if (phone) { const top = document.querySelector('h1').getBoundingClientRect().bottom - cv.getBoundingClientRect().top, bot = document.querySelector('.play').offsetTop; R = Math.min((W - 26) / 2 / 1.06, (bot - top - 14) / 2 / 1.27); CX = W / 2; CY = (top + bot) / 2 + 7; }
  else { const bot = document.querySelector('.play').offsetTop; R = Math.min((bot - 30) / 2.56, W * .238); CX = W * .715; CY = 26 + (bot - 26) / 2; const L = document.querySelector('.lock').getBoundingClientRect().right + 20; CX = Math.max(CX, L + R * 1.2); CX = Math.min(CX, W - 30 - R * 1.1); }
  const a = phone ? -.06 : -.16; dir = [Math.cos(a), Math.sin(a)]; const pl = document.querySelector('.play'); pl.style.left = phone ? '' : CX - pl.offsetWidth / 2 + 'px'; if (!phone) pl.style.right = 'auto';
  setQ(base); drawSlab(); place(); if (world) world.wake();
}

/* ---------- play ---------- */
const GL = [ // center, middle, edge, veins
  {n: 'Maple orange', c: [[.76, .15, .045], [.93, .34, .05], [.99, .76, .10], [.40, .06, .03]]},
  {n: 'Leaf green', c: [[.42, .56, .17], [.50, .69, .30], [.64, .82, .48], [.20, .33, .10]]},
  {n: 'Plum', c: [[.27, .06, .16], [.45, .11, .25], [.52, .62, .72], [.12, .02, .08]]}];
let state = 'roll', held = '', grab = 0, handY = 0, score = 0, auto = '', autoT = 0, clock = 0, gi = 0, ready = false, dirty = true, best = 0, spill = 0, cover = 0, tick = 0, fireT = 0, told = 0, sinkT = 0, runs = 0, frames = 0, slow = 0, rest = 0;
const pin = spring({x: -.62, stiff: 420, damp: 34}), sq = spring({x: 0, stiff: 300, damp: 17}), pa = spring({x: 1, stiff: 160, damp: 22}), pl = spring({x: 0, stiff: 170, damp: 14}), peel = spring({x: -1.3, stiff: 190, damp: 21}), dish = spring({x: 0, stiff: 62, damp: 8.5}), lx = spring({x: -.62, stiff: 26, damp: 9}), ly = spring({x: -.66, stiff: 26, damp: 9}), lz = spring({x: .62, stiff: 20, damp: 8}), cup = {x: spring({stiff: 240, damp: 22}), y: spring({stiff: 240, damp: 22}), a: spring({x: 0, stiff: 150, damp: 20}), p: spring({x: 0, stiff: 120, damp: 16})};
const mud = sound.rub(260, .7), tear = sound.rub(1700, 1.1), pourS = sound.rub(720, 2.2);
const say = (t, link) => { const p = $('say'); p.textContent = t; if (link) { const s = document.createElement('span'); s.textContent = t + ' '; const a = document.createElement('a'); a.href = '#dishes'; a.textContent = 'See the real dishes.'; s.append(a); p.replaceChildren(s); } };
const hint = $('hint'); function place() { const [x, y] = state === 'peel' || ready ? [-.70, .52] : [pin.x + .24, .02]; hint.style.transform = `translate(${CX + x * R}px,${CY + y * R - 24}px)`; }
const showHint = v => { place(); hint.classList.toggle('on', v); };

function measure() { let s = 0, n = 0; for (let k = 0; k < N * N; k++) if (inn[k]) { const p = smooth(.25, .8, press[k]); s += p * wt[k]; n += press[k]; } score = s / wsum; return score; }
function rollTo(x0, x1, dt, force) { // the clay gives under the pin, hardest where the hand is
  const d = Math.abs(x1 - x0), sp = d / dt, give = (d * 5.1 + dt * .22) * force * lerp(1, .55, clamp((sp - 2) / 7, 0, 1)), a = Math.min(x0, x1) - .13, b = Math.max(x0, x1) + .13;
  const i0 = clamp((a / EXT * .5 + .5) * N | 0, 0, N - 1), i1 = clamp((b / EXT * .5 + .5) * N | 0, 0, N - 1);
  for (let j = 0; j < N; j++) { const y = ((j + .5) / N * 2 - 1) * EXT; if (Math.abs(y) > 1.0) continue; const hy = .52 + .62 * Math.exp(-(y - handY) * (y - handY) * 2.4);
    for (let i = i0; i <= i1; i++) { const x = ((i + .5) / N * 2 - 1) * EXT, u = (x - x1) / .06, f = Math.exp(-u * u); if (f < .02) continue; const k = j * N + i; press[k] = Math.min(1, press[k] + give * f * hy * (.34 + .9 * stiff[k])); if (wet[k] < f) wet[k] = Math.min(1, wet[k] + f * dt * 14); } }
  dirty = true;
}
function reset(first) {
  press.fill(0); glz.fill(0); wet.fill(0); lumps(); state = 'roll'; ready = false; score = 0; cover = 0; auto = ''; fireT = 0; told = 0; dish.snap(0); peel.snap(-1.3); pa.to = 1; pl.to = 0; cup.a.to = 0; cup.p.to = 0; light(0); $('glz').hidden = true; $('help').textContent = 'Roll it for me'; $('help').hidden = false; handY = .1;
  if (first) { for (let x = -1.0; x < -.62; x += .02) rollTo(x, x + .02, .02, 1.7); wet.fill(0); pin.snap(-.62); } else { pin.snap(-1.02); say('Fresh clay, fresh leaf. Roll it in.'); }
  dirty = true; showHint(true);
}
const light = low => { lx.to = low ? -.86 : -.60; ly.to = low ? -.40 : -.62; lz.to = low ? .40 : .66; };
function setReady() { ready = true; $('help').textContent = 'Peel it for me'; say('The big veins are in. Pull the stem, or roll on for the fine ones.'); sound.pop(.8); showHint(true); }
function startPeel() { if (state !== 'roll') return; measure(); state = 'peel'; pa.to = 0; pl.to = 1; pin.to = 1.75; peel.to = Math.max(peel.x, -.92); showHint(false); say('Slowly. Peel it back.'); world.wake(); }
function peeled() { state = 'fly'; peel.stiff = 46; peel.damp = 11; peel.to = 3; peel.kick(2.2); sound.slice(1.1); sound.pop(.7); buzz(14); light(1); measure(); say(score > .9 ? 'Look at that. Pick a glaze and pour.' : 'There it is. Pick a glaze and pour.'); $('glz').hidden = false; $('help').textContent = 'Pour for me'; setTimeout(() => { if (state === 'fly') toPour(); }, calm ? 60 : 520); }
function toPour() { state = 'pour'; peel.stiff = 190; peel.damp = 21; cup.x.snap(-.12); cup.y.snap(.0); cup.a.to = 1; cup.p.to = 0; world.wake(); }
function flow() { // glaze finds the veins first, then the flats
  const nx = [1, -1, N, -N]; let c = 0;
  for (let r = 0; r < 2; r++) for (let j = 1; j < N - 1; j++) { const jj = r ? N - 1 - j : j; for (let i = 1; i < N - 1; i++) { const ii = r ? N - 1 - i : i, k = jj * N + ii, g = glz[k]; if (g < .015 || !inn[k]) continue; const h = g - run[k] * press[k] * .75; for (let q = 0; q < 4; q++) { const m = k + nx[q]; if (!inn[m]) continue; const d = h - (glz[m] - run[m] * press[m] * .75); if (d > 0) { const f = Math.min(glz[k] * .24, d * (.085 + .15 * Math.max(run[k], run[m] * .8) * press[m])); glz[k] -= f; glz[m] += f; } } } }
  for (let k = 0; k < N * N; k++) if (inn[k] && glz[k] > .12) c++; cover = c / icount; dirty = true;
}
function pourAt(x, y, dt) { const u = (x / EXT * .5 + .5) * N, v = (y / EXT * .5 + .5) * N, r = 9; for (let j = Math.max(0, v - r | 0); j < Math.min(N, v + r); j++) for (let i = Math.max(0, u - r | 0); i < Math.min(N, u + r); i++) { const k = j * N + i, d = Math.hypot(i - u, j - v) / r; if (d < 1 && inn[k]) glz[k] = Math.min(2.6, glz[k] + (1 - d * d) * dt * 44); } }
function settle() { state = 'settle'; fireT = 0; cup.a.to = 0; cup.p.to = 0; auto = ''; $('help').hidden = true; say('Into the kiln.'); sound.thud(.8, .6); }
function finish() { state = 'done'; const s = Math.round(score * 100), nb = s > best && runs > 0; best = Math.max(best, s); runs++;
  say((s >= 97 ? `${s}% of the veins took. You could hand that to a guest.` : s >= 88 ? `${s}% of the veins took. Only the faintest got away.` : s >= 74 ? `${s}% of the veins took. A few more passes would catch the small ones.` : `${s}% of the veins took. Good bones, soft edges.`) + (nb ? ' Your best yet.' : ''), true);
  $('help').hidden = false; $('help').textContent = 'New leaf'; sound.ring(1.25); setTimeout(() => sound.ring(1.9), 150); buzz([14, 40, 20]); }
function choose(i, quiet) { gi = i; [...$('glz').children].forEach((b, k) => { b.setAttribute('aria-checked', k === i); b.tabIndex = k === i ? 0 : -1; }); if (!quiet) sound.tap(1.2 + i * .15); if (state === 'done') { glz.fill(0); dish.to = 0; dish.x = Math.min(dish.x, .35); dish.v = 0; fireT = 0; cover = 0; say(GL[i].n + '. Pour it on.'); $('help').textContent = 'Pour for me'; dirty = true; toPour(); } world.wake(); }

let world = null, fireV = 0, lastSpin = 0;
function step(dt) {
  tick++; let live = false; const px = pin.x;
  if (auto === 'roll') { autoT += dt; const t = autoT * 2.9; pin.to = -Math.cos(t + Math.acos(clamp(-pin.auto0, -1, 1))) * 1.02; handY = Math.sin(autoT * 1.35) * .75; if (tick % 24 === 0 && measure() > .955) { auto = ''; setReady(); pin.to = -1.02; say('Every vein is in. Now pull the stem.'); } live = true; }
  if (auto === 'peel') { autoT += dt; peel.to = -1.0 + smooth(0, 1.35, autoT) * 2.0; live = true; }
  if (auto === 'pour') { autoT += dt; const a = autoT * 3.1, r = .08 + autoT * .16; cup.x.to = -.12 + Math.cos(a) * r * 1.1; cup.y.to = .1 + Math.sin(a) * r * .9; live = true; }
  for (const s of [pin, pa, pl, peel, dish, lx, ly, lz, cup.x, cup.y, cup.a, cup.p]) if (s.step(dt)) live = true;
  const rolling = state === 'roll' && (held === 'pin' || auto === 'roll' || kb > 0); if (kb > 0) { kb -= dt; live = true; }
  sq.to = rolling ? 1 : .28; if (state !== 'roll') sq.to = 0; if (sq.step(dt)) live = true;
  const v = Math.abs(pin.v);
  if (rolling && (v > .02 || held)) { rollTo(px, pin.x, dt, auto ? 1.7 : kb > 0 ? 1.5 : 1.12); live = true; }
  mud.set(rolling ? clamp(v * .22, 0, .75) : 0, .75 + clamp(v * .08, 0, .5));
  if (state === 'roll' && Math.abs(pin.x - lastSpin) > .30) { lastSpin = pin.x; if (rolling && v > .4) sound.thud(.62, .26); }
  if (state === 'roll' && tick % 30 === 0 && rolling) { measure(); if (!ready && !auto && score > .62) setReady(); else if (ready && score > .965 && !told) { told = 1; say('Every vein is in. Now pull the stem.'); } }
  if (state === 'peel') { tear.set(clamp(Math.abs(peel.v) * .28, 0, .6), 1 + (peel.x + 1) * .25); if (peel.x > .42) { auto = ''; held = ''; peeled(); } live = true; } else tear.set(0);
  if (state === 'fly') live = true;
  if (state === 'pour') { const on = held === 'cup' || auto === 'pour' || kb > 0; cup.p.to = on ? 1 : 0; if (cup.p.x > .5 && on) { pourAt(cup.x.x, cup.y.x, dt); spill += dt; } pourS.set(on ? .30 : 0, 1 + cover * .7); if (cover > .905) settle(); live = live || on; } else pourS.set(0);
  if ((state === 'pour' || state === 'settle') && cover < 1 && tick % 2 === 0) { const c0 = cover; flow(); if (state === 'settle') for (let k = 0; k < N * N; k++) if (inn[k]) glz[k] += (.5 - glz[k]) * .05; if (cover > c0 + .0004) { live = true; rest = 0; } else if (cover > .02 && (rest += dt) < 1.2) live = true; }
  if (state === 'settle') { fireT += dt; live = true; const t0 = calm ? .1 : .45; fireV = clamp((fireT - t0) / (calm ? .3 : 1.7), 0, 1); if (fireT > t0 + (calm ? .3 : 1.0) && dish.to === 0) { dish.to = 1; dish.v = 0; light(0); sound.pop(.55); if (calm) dish.snap(1); } if (fireT > (calm ? .8 : 2.75)) finish(); }
  else if (state !== 'done' && fireV > 0) { fireV = Math.max(0, fireV - dt * 2.2); live = true; }
  if (tick % 4 === 0) { let any = false; for (let k = 0; k < N * N; k++) if (wet[k] > .004) { wet[k] *= .95; any = true; } if (any) { dirty = true; live = true; } }
  return live;
}
let kb = 0, stamp = 0;
function draw() {
  if (dirty) { for (let k = 0, i = 0; k < N * N; k++, i += 4) { map[i] = press[k] * 255; map[i + 1] = Math.min(1, glz[k]) * 255; map[i + 2] = wet[k] * 255; } send(3, N, N, map); dirty = false; }
  const now = performance.now(), gap = now - stamp; stamp = now; if (gap > 4 && gap < 400) { frames++; slow += gap; if (frames === 10) { if (slow / 10 > 30 && Q > .55) setQ(Math.max(.55, Q * .74)); frames = slow = 0; } }
  clearTimeout(draw.t); draw.t = setTimeout(() => { if (Q !== base && !world.running) { setQ(base); paint(); } }, 220); paint();
}
function paint() {
  gl.viewport(0, 0, cv.width, cv.height); const c = GL[gi].c;
  gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.mid, CX * Q, CY * Q); gl.uniform2f(U.dir, ...dir); gl.uniform3f(U.light, lx.x, ly.x, lz.x); for (let i = 0; i < 4; i++) gl.uniform3f(U['g' + i], ...c[i]);
  gl.uniform1f(U.q, Q); gl.uniform1f(U.rad, R * Q); gl.uniform1f(U.peel, peel.x); gl.uniform1f(U.fire, fireV); gl.uniform1f(U.dish, dish.x); gl.uniform1f(U.plift, clamp(pl.x, 0, 1.3)); gl.uniform1f(U.spill, spill); gl.uniform4f(U.pin, pin.x, pin.x / .172, Math.max(0, sq.x) * clamp(pa.x, 0, 1), clamp(pa.x, 0, 1)); gl.uniform4f(U.cup, cup.x.x, cup.y.x, clamp(cup.p.x, 0, 1), clamp(cup.a.x, 0, 1)); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
world = loop(cv, step, draw); choose(0, true); lumps(); fit(); reset(true); new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) fit(); }).observe(cv);
document.fonts.load('400 100px "Bagel Fat One"', 'Lazy Leaf Pottery').then(fit);

drag(cv, {
  start(p) {
    const x = (p.x - CX) / R, y = (p.y - CY) / R; if (Math.abs(y) > 1.3 || x < -1.3 || x > 1.35) return false;
    if (state === 'roll') { const onPin = Math.abs(x - pin.x) < .27, stem = Math.hypot(x + .66, y - .56) < .30; auto = ''; if (ready && (stem || (!onPin && x < .1))) { startPeel(); held = 'stem'; grab = peel.to; return true; } held = 'pin'; grab = pin.x; pin.to = pin.x; handY = clamp(y, -.9, .9); showHint(false); sound.thud(.7, .35); world.wake(); return true; }
    if (state === 'peel') { held = 'stem'; auto = ''; grab = peel.to; return true; }
    if (state === 'pour') { held = 'cup'; auto = ''; cup.x.to = clamp(x, -1, 1); cup.y.to = clamp(y, -1, 1); if (cup.p.x < .1) { cup.x.x = lerp(cup.x.x, x, .5); cup.y.x = lerp(cup.y.x, y, .5); } world.wake(); return true; }
    return false;
  },
  move(p) {
    if (held === 'pin') { let t = grab + p.dx / R; if (Math.abs(t) > 1.02) t = Math.sign(t) * (1.02 + (Math.abs(t) - 1.02) * .22); pin.to = clamp(t, -1.12, 1.12); if (Math.abs(p.dx) > 700) grab = t; handY = clamp((p.y - CY) / R, -.9, .9); }
    if (held === 'stem') { const d = (p.dx * dir[0] + p.dy * dir[1]) / R; peel.to = clamp(grab + Math.max(0, d) * .92, -1.05, 1.05); }
    if (held === 'cup') { cup.x.to = clamp((p.x - CX) / R, -1, 1); cup.y.to = clamp((p.y - CY) / R, -1, 1); }
    world.wake();
  },
  end(p) {
    if (held === 'pin') { pin.to = clamp(pin.x + p.vx / R * .10, -1.02, 1.02); kb = Math.max(kb, Math.min(.4, Math.abs(p.vx / R) * .12)); measure(); if (!ready && score > .62) setReady(); else if (ready) showHint(true); }
    if (held === 'stem' && state === 'peel') { if (peel.x > -.25) { auto = 'peel'; autoT = .45 + (peel.x + 1) * .45; } else { peel.to = -.82; say('It wants to stick. Pull the stem farther across.'); } }
    held = ''; world.wake();
  }});
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || held || calm) return; const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / W - .5, y = (e.clientY - b.top) / H - .5, low = state === 'fly' || state === 'pour'; lx.to = (low ? -.86 : -.60) + x * .35; ly.to = (low ? -.40 : -.62) + y * .3; world.wake(); });
// while peeling or pouring, a finger on the leaf moves the leaf or the cup; everywhere else the page still scrolls
cv.addEventListener('touchstart', e => { const b = cv.getBoundingClientRect(), t = e.touches[0]; if ((ready || state === 'pour') && state !== 'done' && state !== 'settle' && Math.hypot(t.clientX - b.left - CX, t.clientY - b.top - CY) < R * 1.02 && e.cancelable) e.preventDefault(); }, {passive: false});
function help() {
  sound.unlock(); if (auto) return; autoT = 0; held = '';
  if (state === 'roll' && !ready) { handY = 0; pin.auto0 = pin.x / 1.02; auto = 'roll'; showHint(false); } else if (state === 'roll') { startPeel(); auto = 'peel'; } else if (state === 'peel') { auto = 'peel'; autoT = .3; } else if (state === 'pour' || state === 'fly') { if (state === 'fly') toPour(); auto = 'pour'; say('Watch it find the veins.'); } else if (state === 'done') { choose(gi, true); fireV = fireV; glz.fill(0); reset(false); }
  world.wake();
}
$('help').onclick = help;
[...$('glz').children].forEach((b, i) => { b.onclick = () => choose(i); });
$('glz').addEventListener('keydown', e => { const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (d) { e.preventDefault(); choose((gi + d + 3) % 3); $('glz').children[gi].focus(); } });
cv.addEventListener('keydown', e => {
  const m = {ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (state === 'roll' && !ready) { say('Not yet. Roll with the left and right arrows first.'); return; } if (state !== 'settle') help(); return; }
  if ('123'.includes(e.key) && !$('glz').hidden && state !== 'settle') { choose(+e.key - 1); return; }
  if (!m || state === 'settle' || state === 'done' || state === 'fly') return; if (state === 'roll' && !m[0]) return;
  e.preventDefault(); sound.unlock();
  if (state === 'roll') { showHint(false); auto = ''; pin.to = clamp(pin.to + m[0] * .22, -1.02, 1.02); handY = -handY || .2; kb = .3; }
  if (state === 'peel') { peel.to = clamp(peel.to + m[0] * .2, -1, 1.05); }
  if (state === 'pour') { auto = ''; cup.x.to = clamp(cup.x.to + m[0] * .16, -1, 1); cup.y.to = clamp(cup.y.to + m[1] * .16, -1, 1); kb = .45; }
  world.wake();
});
sound.muteButton($('mute'));
window.__game = {get state() { return state; }, get score() { return score; }, get cover() { return cover; }, get ready() { return ready; }, get q() { return Q; }};
})();
