/* Blacklight on a glass shelf. The glass was ray traced once into images; this file lights them. */
(() => {
const {spring, loop, canvas, drag, sound, clamp, calm, buzz} = Play;
const $ = s => document.querySelector(s), cv = $('#cv'), say = $('#say'), more = $('#more'), help = $('#help'), cab = $('.cab');
const COS = Math.cos(.17), PPI = 51;
/* name, height of the picture in inches, visual width, middle height, tag point, colour */
const KIND = {
  sherbet: [5.9, 4.7, 3.6, [1.2, 4.2]], plate: [7.5, 7, 3.6, [2.5, 5.7]], pitcher: [11.6, 7.8, 4.6, [3.9, 8.3]], candle: [11.6, 4.3, 5.4, [.8, 8.6]],
  butter: [5.6, 6.9, 2.4, [.3, 4.6]], cake: [7.9, 8.5, 5.2, [2.3, 5.1]], tumbler: [6.2, 3.5, 3, [1.3, 5]], vase: [13.6, 5.2, 6, [1.5, 11.2]]};
const LIST = [['sherbet', 'green', 'Footed sherbet'], ['plate', 'green', 'Dinner plate'], ['pitcher', 'green', 'Pitcher'], ['candle', 'green', 'Left candlestick'], ['butter', 'amber', 'Amber butter dish'],
  ['cake', 'green', 'Cake stand'], ['tumbler', 'clear', 'Clear tumbler'], ['candle', 'green', 'Right candlestick'], ['vase', 'green', 'Tall vase']];
const P = LIST.map(([k, c, n], i) => ({k, c, n, i, x: 0, y: 0, s: 1, w: KIND[k][1], h: KIND[k][0], mid: KIND[k][2], real: [0, 2, 5, 7].includes(i), found: false, lit: 0, said: false,
  hop: spring({stiff: 330, damp: 15}), tilt: spring({stiff: 420, damp: 11}), tag: spring({stiff: 90, damp: 4.2}), drop: spring({x: 0, stiff: 260, damp: 17})}));

/* pictures: d = by room light, u = its own green light, L/R = shine from a lamp on that side, tinted once */
const art = {}, photo = new Image(), wood = new Image(); let ready = false;
const load = (im, src) => new Promise(r => { im.onload = im.onerror = r; im.src = src; });
const blank = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const tint = (im, side, col) => { const w = im.width / 2, c = blank(w, im.height), g = c.getContext('2d'); g.drawImage(im, side * w, 0, w, im.height, 0, 0, w, im.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, im.height); return c; };
const jobs = [load(photo, 'img/p8.jpg'), load(wood, 'img/wood.webp')];
for (const k of [...Object.keys(KIND), 'lamp']) {
  const d = new Image(), l = new Image(), u = new Image(); art[k] = {d, u};
  jobs.push(load(d, `img/g-${k}.webp`), ['lamp', 'butter', 'tumbler'].includes(k) ? 0 : load(u, `img/u-${k}.webp`), load(l, `img/l-${k}.webp`).then(() => { art[k].V = [tint(l, 0, '#8a45ff'), tint(l, 1, '#8a45ff')]; if (k !== 'lamp') art[k].N = [tint(l, 0, '#6cf046'), tint(l, 1, '#6cf046')]; }));
}

let g, W = 0, H = 0, S = 20, R = 1, rows = [], bg = {}, sc, sg, gc, gg, pc, pg;
const px = spring({stiff: 420, damp: 34}), py = spring({stiff: 420, damp: 34}), bx = spring({stiff: 150, damp: 15}), by = spring({stiff: 150, damp: 15});
const day = spring({stiff: 14, damp: 7.5}), flood = spring({stiff: 38, damp: 12}), on = spring({x: 1, stiff: 120, damp: 22});
let touched = false, focus = 2, over = false, clock = 0, plan = [], wrong = 0, helped = 0, found = 0, round = 0, busy = false, showKey = false;
const at = (t, f) => { plan.push([clock + t, f]); world.wake(); };

function layout() {
  const two = W < 900; rows = two ? [[0, 1, 2, 3], [4, 5, 6, 7, 8]] : [P.map(p => p.i)];
  const side = two ? 12 : Math.max(26, W * .026), rail = two ? 16 : Math.min(40, H * .075), rh = (H - rail) / rows.length, sum = Math.max(...rows.map(r => r.reduce((a, i) => a + P[i].w, 0)));
  const pack = two ? .87 : .95; S = Math.min((rh - (two ? 8 : 18)) / (two ? 13.4 : 13.6), (W - side * 2 - 8) / (sum * pack));
  rows.forEach((r, j) => { const tot = r.reduce((a, i) => a + P[i].w, 0) * S, room = W - side * 2 - 12, gap = (room - tot) / r.length; let x = side + 6 + gap / 2;
    r.forEach((i, n) => { const p = P[i]; p.row = j; p.x = x + p.w * S / 2 - (p.k === 'pitcher' ? .55 * S : 0); x += p.w * S + gap; p.back = n % 2; p.y = rh * (j + 1) - S * (p.back ? 1.45 : .62); }); });
  layout.side = side; layout.rail = rail; layout.rh = rh;
}
function paint(lit) {
  const c = blank(W * R, H * R), q = c.getContext('2d'); q.scale(R, R); const {side, rail, rh} = layout;
  /* old mirror at the back of the cabinet, with the shop's two red chairs in it */
  if (photo.naturalWidth) { const a = W / H; let sw = a > 1.7 ? 1200 : 860, sh = sw / a; if (sh > 860) { sh = 860; sw = sh * a; } const sx = a > 1.7 ? 0 : 10, sy = a > 1.7 ? 742 : 680;
    const soft = blank(W * .8, H * .8), z = soft.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(photo, sx, sy, sw, sh, 0, 0, soft.width, soft.height); q.imageSmoothingQuality = 'high'; q.drawImage(soft, 0, 0, W, H); }
  if (!lit) { q.globalCompositeOperation = 'multiply'; q.fillStyle = '#7d5f92'; q.fillRect(0, 0, W, H); q.fillStyle = '#a88fb4'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'source-over'; q.fillStyle = 'rgba(28,10,42,.42)'; q.fillRect(0, 0, W, H); }
  else { q.fillStyle = 'rgba(60,24,40,.16)'; q.fillRect(0, 0, W, H); }
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647; /* foxing on the silvering */
  for (let i = 0; i < 90; i++) { const e = rnd() < .5 ? rnd() * .1 : 1 - rnd() * .1; q.fillStyle = `rgba(20,8,16,${.1 + rnd() * .22})`; q.beginPath(); q.arc(W * (rnd() < .7 ? e : rnd()), H * rnd(), rnd() * 2.6 + .4, 0, 7); q.fill(); }
  let v = q.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(8,2,10,.7)'); v.addColorStop(.2, 'rgba(8,2,10,.12)'); v.addColorStop(.5, 'rgba(8,2,10,0)'); q.fillStyle = v; q.fillRect(0, 0, W, H);
  rows.forEach((_, j) => { const y = rh * (j + 1), t = y - S * 2.15, f = y - S * .12, e = Math.max(7, S * .34);
    v = q.createLinearGradient(0, t, 0, f); if (lit) { v.addColorStop(0, '#4d2a24'); v.addColorStop(1, '#8d5a44'); } else { v.addColorStop(0, '#150819'); v.addColorStop(1, '#351b38'); } q.fillStyle = v; q.fillRect(0, t, W, f - t);
    q.fillStyle = 'rgba(0,0,0,.4)'; q.fillRect(0, t, W, 2);
    v = q.createLinearGradient(0, f, 0, f + e); v.addColorStop(0, lit ? '#e9f4e4' : '#a896b4'); v.addColorStop(.14, lit ? '#7fa58c' : '#4b3f5e'); v.addColorStop(.6, lit ? '#47705c' : '#2a2140'); v.addColorStop(1, lit ? '#a7c9b2' : '#5b4d70'); q.fillStyle = v; q.fillRect(0, f, W, e);
    v = q.createLinearGradient(0, f + e, 0, f + e + S * 1.1); v.addColorStop(0, 'rgba(4,0,6,.75)'); v.addColorStop(1, 'rgba(4,0,6,0)'); q.fillStyle = v; q.fillRect(0, f + e, W, S * 1.1); });
  if (wood.naturalWidth) { /* rail and posts */
    const y0 = H - rail + S * .22; q.drawImage(wood, 0, 60, 896, 120, 0, y0, W, H - y0); v = q.createLinearGradient(0, y0, 0, H); v.addColorStop(0, 'rgba(255,190,140,.22)'); v.addColorStop(.16, 'rgba(0,0,0,.1)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); q.fillStyle = v; q.fillRect(0, y0, W, H - y0);
    for (const s of [0, 1]) { q.save(); q.translate(s ? W - side : side, 0); q.rotate(Math.PI / 2); q.drawImage(wood, 0, 200, 896 * Math.min(1, H / 700), side * 1.6, 0, s ? -side : 0, H, side); q.restore();
      v = q.createLinearGradient(s ? W - side : 0, 0, s ? W : side, 0); const k = lit ? .3 : .55; v.addColorStop(0, `rgba(0,0,0,${s ? .75 : k})`); v.addColorStop(.35, 'rgba(255,190,140,.16)'); v.addColorStop(.6, `rgba(0,0,0,${k * .5})`); v.addColorStop(1, `rgba(0,0,0,${s ? k : .75})`); q.fillStyle = v; q.fillRect(s ? W - side : 0, 0, side, H);
      v = q.createLinearGradient(s ? W - side : side, 0, s ? W - side - 26 : side + 26, 0); v.addColorStop(0, 'rgba(0,0,0,.6)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(s ? W - side - 26 : side, 0, 26, H); } }
  return c;
}
function violet(src) { const c = blank(W * R / 2, H * R / 2), q = c.getContext('2d'); q.drawImage(src, 0, 0, c.width, c.height); q.globalCompositeOperation = 'multiply'; q.fillStyle = '#5a22e0'; q.fillRect(0, 0, c.width, c.height); return c; }
function build() {
  R = Math.min(2, devicePixelRatio || 1); layout(); const l = paint(1), k = paint(0); bg = {l, k, v: violet(l)};
  sc = blank(12 * S * R, 15 * S * R); sg = sc.getContext('2d'); gc = blank(12 * S * R, 15 * S * R); gg = gc.getContext('2d'); pc = blank(W * R / 2, H * R / 2); pg = pc.getContext('2d');
}
const mid = p => [p.x, p.y - p.mid * S];
const fall = d => { const t = clamp((1.55 - d) / .95, 0, 1); return t * t * (3 - 2 * t); };
const reach = () => (W < 900 ? 4.3 : 4.8) * S;

function step(dt) {
  if (!ready) return false;
  clock += dt; let m = false; for (const q of plan.slice()) if (clock >= q[0]) { plan.splice(plan.indexOf(q), 1); q[1](); } if (plan.length) m = true;
  const len = (W < 900 ? 5.2 : 6) * S, tx = Math.min(px.to + 1.7 * S, W - layout.side - 1.6 * S), ty = on.to ? Math.min(py.to + 3.5 * S, H - len) : H + 9 * S; bx.to = tx; by.to = ty;
  for (const s of [px, py, bx, by, day, flood, on]) m = s.step(dt) || m;
  const rr = reach();
  for (const p of P) {
    const [x, y] = mid(p), dx = Math.max(0, Math.abs(px.x - x) - p.w * S * .22), dy = Math.max(0, Math.abs(py.x - y) - p.h * S * .22); p.near = fall(Math.hypot(dx, dy) / rr) * on.x; p.uv = Math.max(p.near, flood.x);
    p.lit = p.real ? p.uv : 0; for (const s of [p.hop, p.tilt, p.tag, p.drop]) m = s.step(dt) || m;
    if (p.found && !calm) p.tag.v += (p.hop.v * .02) * dt; }
  hum.set(on.to && !over ? clamp(Math.hypot(px.v, py.v) / 2200, 0, .28) : 0, 1 + clamp(Math.hypot(px.v, py.v) / 5000, 0, .4));
  return m;
}
function glass(p) { /* one piece, lit, on its own scrap canvas */
  const a = art[p.k], w = a.d.width / PPI * S, h = a.d.height / PPI * S, z = sg, D = clamp(day.x, 0, 1);
  z.setTransform(R, 0, 0, R, 0, 0); z.globalCompositeOperation = 'source-over'; z.globalAlpha = 1; z.clearRect(0, 0, 12 * S, 15 * S);
  z.globalAlpha = .9 + .1 * D; z.drawImage(a.d, 0, 0, w, h); z.globalCompositeOperation = 'lighter';
  { z.globalAlpha = .14 + .3 * D; z.drawImage(a.d, 0, 0, w, h); }
  const [mx] = mid(p), s = clamp((px.x - mx) / (3.4 * S), -1, 1);
  if (p.uv > .01) for (const i of [0, 1]) { const q = p.uv * (1 - .75 * p.lit) * (.35 + .65 * (i ? .5 + s / 2 : .5 - s / 2)); z.globalAlpha = clamp(q, 0, 1); z.drawImage(a.V[i], 0, 0, w, h); }
  for (const o of P) if (o !== p && o.lit > .02 && o.row === p.row) { const d = (o.x - p.x) / S, q = o.lit * Math.exp(-Math.abs(d) / 5.5) * 1.15; if (q > .03) { z.globalAlpha = Math.min(1, q); z.drawImage(a.N[d > 0 ? 1 : 0], 0, 0, w, h); } }
  if (p.lit > .01) { const ox = p.x - w / 2, oy = p.y - p.h * COS * S, k = gg; k.setTransform(R, 0, 0, R, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, 12 * S, 15 * S); k.drawImage(a.u, 0, 0, w, h);
    if (flood.x < .98) { k.globalCompositeOperation = 'destination-in'; const f = Math.max(flood.x, p.near * .42), r = k.createRadialGradient(px.x - ox, py.x - oy, reach() * .35, px.x - ox, py.x - oy, reach() * 1.5); r.addColorStop(0, `rgba(0,0,0,${Math.max(f, p.lit)})`); r.addColorStop(1, `rgba(0,0,0,${f})`); k.fillStyle = r; k.fillRect(0, 0, 12 * S, 15 * S); }
    z.globalAlpha = 1; z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'source-over'; z.globalAlpha = .72; z.drawImage(gc, 0, 0); z.globalCompositeOperation = 'lighter'; z.globalAlpha = .5; z.drawImage(gc, 0, 0); }
  return [w, h];
}
const blob = (x, y, rx, ry, col, a) => { if (a < .01) return; g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(${col},${a})`); r.addColorStop(.45, `rgba(${col},${a * .38})`); r.addColorStop(1, `rgba(${col},0)`); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); };
function draw() {
  if (!g || !bg.k) return; const D = clamp(day.x, 0, 1), F = clamp(flood.x, 0, 1), rr = reach();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(bg.k, 0, 0, W, H); if (D > .004) { g.globalAlpha = D; g.drawImage(bg.l, 0, 0, W, H); g.globalAlpha = 1; }
  if (F > .01) { g.globalAlpha = F * .5; g.fillStyle = '#0a0214'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  /* violet pool: shows the room in the mirror by blacklight */
  g.globalCompositeOperation = 'lighter';
  if (on.x > .01 || F > .01) { pg.setTransform(1, 0, 0, 1, 0, 0); pg.globalCompositeOperation = 'source-over'; pg.drawImage(bg.v, 0, 0); pg.setTransform(R / 2, 0, 0, R / 2, 0, 0); pg.globalCompositeOperation = 'destination-in';
    const r = pg.createRadialGradient(px.x, py.x, 0, px.x, py.x, rr * 1.75); r.addColorStop(0, `rgba(0,0,0,${Math.max(F * .4, on.x)})`); r.addColorStop(.35, `rgba(0,0,0,${Math.max(F * .4, on.x * .72)})`); r.addColorStop(1, `rgba(0,0,0,${F * .4})`); pg.fillStyle = r; pg.fillRect(0, 0, W, H); g.drawImage(pc, 0, 0, W, H);
    blob(px.x, py.x, rr * 1.7, rr * 1.5, '96,40,255', .42 * on.x); }
  /* green thrown on the mirror and the shelf */
  for (const p of P) if (p.lit > .01) { const [x, y] = mid(p); blob(x, y, S * (p.w * .5 + 5), S * 7, '90,230,60', .2 * p.lit); blob(p.x, p.y + S * .1, S * (p.w * .5 + 4.2), S * 1.7, '60,235,30', .5 * p.lit); }
  g.globalCompositeOperation = 'source-over';
  for (const b of [1, 0]) for (const p of P) { if ((p.back ? 1 : 0) !== b) continue;
    const [w, h] = glass(p), foot = p.h * COS * S, cw = w * R, ch = h * R, lift = p.hop.x * S;
    g.save(); g.globalAlpha = .17 + .1 * p.lit; g.drawImage(sc, 0, 0, cw, ch, p.x - w * .41, p.y - S * 1.3 - foot * .82, w * .82, h * .82); g.restore(); /* in the mirror */
    g.save(); g.translate(p.x, p.y); g.fillStyle = `rgba(6,0,8,${.5 - .2 * p.lit})`; g.beginPath(); g.ellipse(S * .25, S * .1, p.w * S * (p.k === 'vase' || p.k === 'sherbet' || p.k === 'cake' ? .3 : .42) * (1 - lift / S * .1), S * .42, 0, 0, 7); g.fill();
    g.save(); g.beginPath(); g.rect(-w, 0, w * 2, S * (p.back ? 1.35 : .5)); g.clip(); g.scale(1, -1); g.globalAlpha = .22 + .16 * p.lit; g.drawImage(sc, 0, 0, cw, ch, -w / 2, -foot + lift - S * .3, w, h); g.restore();
    g.translate(0, -lift); g.rotate(p.tilt.x * .07); g.drawImage(sc, 0, 0, cw, ch, -w / 2, -foot, w, h);
    if (showKey && p.i === focus && !over) { g.strokeStyle = '#d3a24a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-S * 1.2, S * .42); g.lineTo(S * 1.2, S * .42); g.stroke(); }
    g.restore(); }
  for (const p of P) if (p.found) { g.save(); g.translate(p.x, p.y - p.hop.x * S); tag(p); g.restore(); }
  if (by.x < H + 7 * S) torch(rr);
}
function tag(p) { const [ax, ay] = KIND[p.k][3], k = clamp(p.drop.x, 0, 1.3), u = Math.max(S, 17); g.save(); g.translate(ax * S, -ay * S); g.rotate(p.tag.x); g.strokeStyle = '#e9dcc6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, u * .9); g.stroke(); g.translate(0, u * .75); g.scale(k, k);
  const w = u * 1.05, h = u * 1.75; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 7; g.shadowOffsetY = 3; const f = g.createLinearGradient(-w, 0, w, 0); f.addColorStop(0, '#fffaf0'); f.addColorStop(1, '#dccfba'); g.fillStyle = f; g.beginPath(); g.moveTo(-w * .5, 0); g.lineTo(w * .5, 0); g.lineTo(w, h * .26); g.lineTo(w, h); g.lineTo(-w, h); g.lineTo(-w, h * .26); g.closePath(); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = '#a9814a'; g.beginPath(); g.arc(0, h * .17, u * .2, 0, 7); g.fill(); g.fillStyle = '#2a1433'; g.beginPath(); g.arc(0, h * .17, u * .1, 0, 7); g.fill(); g.font = `${u * .84}px Federo`; g.textAlign = 'center'; g.fillText('Real', 0, h * .76); g.restore(); }
const LK = () => W < 900 ? .72 : .86;
function torch(rr) {
  const a = art.lamp, k = LK(), w = a.d.width / PPI * S * k, h = a.d.height / PPI * S * k, tip = 1.35 * S * k, dy = Math.max(1.6 * S, by.x - py.x), an = clamp(Math.atan2(px.x - bx.x, dy), -.95, .95);
  g.save(); g.translate(bx.x, by.x); g.rotate(an); const L = Math.hypot(px.x - bx.x, dy) + rr * .2; g.globalCompositeOperation = 'lighter';
  let r = g.createLinearGradient(0, 0, 0, -L); r.addColorStop(0, `rgba(150,90,255,${.085 * on.x})`); r.addColorStop(1, 'rgba(110,50,255,0)'); g.fillStyle = r; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(-S * .13 * i, 0); g.lineTo(-rr * .1 * i, -L); g.lineTo(rr * .1 * i, -L); g.lineTo(S * .13 * i, 0); g.fill(); }
  g.globalCompositeOperation = 'source-over'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 16; g.shadowOffsetX = 5; g.shadowOffsetY = 9; g.drawImage(a.d, -w / 2, -tip, w, h); g.shadowColor = 'transparent';
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7 * on.x; g.drawImage(a.V[an > 0 ? 1 : 0], -w / 2, -tip, w, h); g.globalAlpha = 1; blob0(0, -S * .02, S * 1.05, S * .42); g.restore(); }
function blob0(x, y, a, b) { g.save(); g.translate(x, y); g.scale(a, b); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(236,215,255,.95)'); r.addColorStop(.4, 'rgba(160,100,255,.7)'); r.addColorStop(1, 'rgba(110,40,255,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }

const hum = sound.rub(150, 5), world = loop(cv, step, draw);
const aim = (x, y) => { px.to = clamp(x, 0, W); py.to = clamp(y, S * 2, H - 2 * S); world.wake(); };
const stiff = k => { for (const s of [px, py]) { s.stiff = k; s.damp = 2 * Math.sqrt(k) * .84; } };
const tell = (t, m) => { say.textContent = t; more.hidden = !m; if (m) more.replaceChildren(...m); };
const COUNT = ['', "That's uranium glass. Three more on the shelf.", 'Two found. Two to go.', 'Three found. One left.', 'All four. Stand back a second.'];
const NOPE = {amber: ['Amber glass. It stays dark under the lamp.'], clear: ['Clear pressed glass. No glow at all.'], green: ['Ordinary green glass. In daylight you would never know.', 'Same green, no glow. Keep looking.', 'That one only looks the part.']};
function pick(p, byHelp) {
  if (over || busy || !p) return; focus = p.i; aim(...mid(p));
  if (p.found) { p.tag.kick(5); sound.tick(); return; }
  if (!p.real) { wrong++; p.tilt.kick((wrong % 2 ? 1 : -1) * 22); sound.tap(.55); const a = NOPE[p.c]; tell(a[(wrong - 1) % a.length]); world.wake(); return; }
  p.found = true; found++; if (byHelp) helped++; p.hop.kick(8); p.drop.snap(0); p.drop.to = 1; p.tag.x = -.9; p.tag.kick(calm ? 0 : 4); sound.ring([1, 1.122, 1.26, 1.5][found - 1]); buzz(18); tell(COUNT[found]); if (found === 4) finish(); else if (!calm) at(.09, () => world.stop(55)); world.wake();
}
function finish() {
  over = busy = true; help.disabled = true;
  at(1, () => { on.to = 0; flood.to = 1; [1, 1.26, 1.5, 2].forEach((f, i) => at(.12 * i + .02, () => sound.ring(f))); });
  at(3.5, () => { sound.tap(.8); flood.to = 0; day.to = 1; cv.style.cursor = 'default'; });
  at(4.3, () => { busy = false; help.disabled = false; help.textContent = 'Lights off, play again';
    const t = helped > 2 ? 'The lamp found those for you. Try the next shelf by hand.' : wrong === 0 ? 'Four for four. Nothing on this shelf fooled you.' : wrong < 3 ? 'All four, and only ' + (wrong === 1 ? 'one lookalike' : 'two lookalikes') + ' got you.' : 'You tapped nearly everything. That works too.';
    const a = document.createElement('a'); a.href = '#visit'; a.textContent = "See her hours"; tell(t, ['Jaymie sells depression and uranium glass at 1322 Main St. ', a, '.']); });
}
function again() {
  over = false; found = wrong = helped = 0; round++; day.to = 0; on.to = 1; day.stiff = 30; day.damp = 11; cv.style.cursor = ''; const green = [0, 1, 2, 3, 5, 7, 8], old = P.filter(p => p.real).map(p => p.i).join(); let s;
  do s = green.slice().sort(() => Math.random() - .5).slice(0, 4).sort((a, b) => a - b); while (s.join() === old);
  P.forEach(p => { p.found = false; p.real = s.includes(p.i); p.drop.snap(0); }); sound.tap(.7); help.textContent = 'Find one for me'; tell('Different four this time. Which ones glow?'); focus = 4; stiff(60); aim(...mid(P[4])); at(.9, () => { stiff(420); at(.4, () => { day.stiff = 14; day.damp = 7.5; }); });
}
help.addEventListener('click', () => { if (busy) return; sound.unlock(); touched = true; if (over) return again();
  const left = P.filter(p => p.real && !p.found); if (!left.length) return; const p = left.sort((a, b) => Math.abs(a.x - px.x) - Math.abs(b.x - px.x))[0]; busy = true; stiff(70); aim(...mid(p)); at(calm ? .3 : .85, () => { busy = false; stiff(420); pick(p, true); }); });
sound.muteButton($('#mute'));

const hit = (x, y) => { let b = null, bd = 9; for (const p of P) { const w = Math.max(24, p.w * S * .5), h = (p.h - .8) * S; if (x < p.x - w - 4 || x > p.x + w + 4 || y > p.y + S || y < p.y - h - 8) continue; const d = Math.abs(x - p.x) / w + (p.back ? .12 : 0); if (d < bd) { bd = d; b = p; } } return b; };
const take = () => { if (!touched) { touched = true; stiff(420); } showKey = false; };
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || over || busy) return; take(); const b = cv.getBoundingClientRect(); aim(e.clientX - b.left, e.clientY - b.top); });
drag(cv, {start(p) { if (over || busy) return; take(); aim(p.x, p.y - (p.type === 'mouse' ? 0 : 2.4 * S)); }, move(p) { if (over || busy) return; aim(p.x, p.y - (p.type === 'mouse' ? 0 : 2.4 * S)); }, tap(p) { pick(hit(p.x, p.y)); }});
cv.addEventListener('keydown', e => {
  const k = e.key, r = rows[P[focus].row], n = r.indexOf(focus); let to = null;
  if (k === 'ArrowRight') to = (focus + 1) % 9; else if (k === 'ArrowLeft') to = (focus + 8) % 9;
  else if ((k === 'ArrowUp' || k === 'ArrowDown') && rows.length > 1) { const o = rows[P[focus].row ? 0 : 1]; to = o.slice().sort((a, b) => Math.abs(P[a].x - P[focus].x) - Math.abs(P[b].x - P[focus].x))[0]; }
  else if (k === ' ' || k === 'Enter') { e.preventDefault(); if (busy) return; sound.unlock(); if (over) return again(); take(); showKey = true; return pick(P[focus]); } else return;
  e.preventDefault(); if (over || busy) return; take(); showKey = true; focus = to; const p = P[to]; stiff(160); aim(...mid(p)); sound.tick(.6); tell(`${p.n}: ${p.found ? 'already tagged.' : p.real ? 'it glows bright green.' : 'it stays dark.'}`);
});
canvas(cv, (ctx, w, h) => { const f = W ? [px.to / W, py.to / H] : null; g = ctx; W = w; H = h; if (!ready) return; build(); if (f && touched) { px.snap(f[0] * W); py.snap(f[1] * H); } else { px.snap(mid(P[2])[0]); py.snap(mid(P[2])[1]); } bx.snap(px.x + 1.7 * S); by.snap(on.to ? Math.min(py.x + 3.5 * S, H - (W < 900 ? 5.2 : 6) * S) : H + 9 * S); step(1e-4); draw(); });
Promise.all(jobs.concat(document.fonts.load('20px Federo'))).then(() => { ready = true; build(); const a = mid(P[0]), b = mid(P[2]); px.snap(calm ? b[0] : a[0]); py.snap(b[1]); bx.snap(px.x + 1.7 * S); by.snap(Math.min(py.x + 3.5 * S, H - (W < 900 ? 5.2 : 6) * S)); stiff(9); px.to = b[0]; step(1e-4); draw(); world.wake(); });
})();
