/* The riffle. World units are millimetres of a real card (88 x 63), seen from a chair at the table.
   Straight-on projection with no vanishing point, so every flat card, slice of a bent card and die face is an exact affine draw. */
(() => {
const {clamp, lerp, rand, spring, loop, canvas, drag, sound, buzz, calm} = Play;
const $ = id => document.getElementById(id), TAU = Math.PI * 2, smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t))), css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const INK = rgb('#101820'), WHITE = [255, 255, 255], BLACK = [4, 10, 14], BONE = rgb('#f1ead8');
const SUIT = [{n: 'orange', c: rgb('#ff7a2f')}, {n: 'blue', c: rgb('#4aa8ff')}, {n: 'red', c: rgb('#d6334c')}, {n: 'green', c: rgb('#6ea05a')}];

/* ---------- dice: any convex solid from its points ---------- */
const P = (1 + Math.sqrt(5)) / 2, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const S = [-1, 1], pts = {
  6: S.flatMap(a => S.flatMap(b => S.map(c => [a, b, c]))),
  8: [0, 1, 2].flatMap(i => S.map(a => [0, 1, 2].map(j => i === j ? a : 0))),
  20: S.flatMap(a => S.flatMap(b => [[0, a, b * P], [a, b * P, 0], [b * P, 0, a]]))};
pts[12] = pts[6].concat(S.flatMap(a => S.flatMap(b => [[0, a / P, b * P], [a / P, b * P, 0], [b * P, 0, a / P]])));
function solid(n) {
  const v = pts[n].map(unit), faces = [];
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) for (let k = j + 1; k < v.length; k++) {
    let m = cross(sub(v[j], v[i]), sub(v[k], v[i])); if (Math.hypot(...m) < 1e-6) continue; m = unit(m); let d = dot(m, v[i]); if (d < 0) { m = m.map(x => -x); d = -d; }
    if (v.some(q => dot(m, q) > d + 1e-5) || faces.some(f => dot(f.n, m) > .9999)) continue;
    const on = v.filter(q => dot(m, q) > d - 1e-5), c = m.map(x => x * d), u = unit(sub(on[0], c)), w = cross(m, u);
    on.sort((a, b) => Math.atan2(dot(sub(a, c), w), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), w), dot(sub(b, c), u)));
    faces.push({n: m, c, v: on, up: n === 6 ? unit(sub(on[0].map((x, i) => (x + on[1][i]) / 2), c)) : u, d});
  }
  faces.forEach((f, i) => f.num = (i * 7) % n + 1); if (n === 8 || n === 12) faces.forEach((f, i) => f.num = (i * 5) % n + 1);
  return {n, faces, rest: faces[0].d, text: {6: .85, 8: .62, 12: .52, 20: .4}[n]};
}
const SOLID = {6: solid(6), 8: solid(8), 12: solid(12), 20: solid(20)};
const spin = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return v.map((q, i) => q * c + x[i] * s + k[i] * d); };
class Die {
  constructor(n, col, r) { Object.assign(this, {n, col: rgb(col), r, s: SOLID[n], x: 0, z: 0, fx: 0, fz: 0, t: 9, dur: 1.1, axis: unit([.4, .2, 1]), turns: 0, hit: 0}); this.aim(n > 8 ? n - 3 : n - 1); }
  aim(num) { const f = this.f = this.s.faces.find(q => q.num === num); const n = f.n, z = f.up.map(v => -v), x = cross(n, z), y = rand(-.3, .3); this.R = v => spin([dot(v, x), dot(v, n), dot(v, z)], [0, 1, 0], y); }
  get num() { return this.f.num; }
  roll(fromX, fromZ, wait = 0) { this.fx = fromX; this.fz = fromZ; this.aim(1 + Math.floor(Math.random() * this.n)); this.axis = unit([rand(-.4, .4), rand(-.3, .3), fromX > 0 ? 1 : -1]); this.turns = rand(9, 13); this.dur = rand(1, 1.3); this.t = calm ? 9 : -wait; this.hit = 0; }
  step(dt) { if (this.t >= this.dur) return false; this.t += dt; const b = Math.floor(clamp(this.t / this.dur, 0, 1) ** .8 * 4); if (this.t > 0 && b > this.hit) { this.hit = b; sound.tap(rand(1.1, 1.6)); } return true; }
  draw(g, X, Y, s, N, C, dim = 1) {
    const p = clamp(this.t / this.dur, 0, 1), e = 1 - (1 - p) ** 3, a = this.turns * (1 - e), hop = Math.abs(Math.sin(p ** .8 * Math.PI * 4)) * (1 - p) ** 1.4 * this.r * (this.leap || 2.6);
    const x = X + this.fx * (1 - e) * s, z = Y + this.fz * (1 - e) * s, r = this.r * s, lift = hop + this.s.rest * this.r;
    if (this.t < 0) return;
    g.save(); g.fillStyle = `rgba(2,10,13,${.5 / (1 + hop * .05)})`; g.beginPath(); g.ellipse(x + r * .28, z + r * .16, r * (1.05 + hop * .01), r * (.4 + N * .45), .1, 0, TAU); g.fill(); g.globalAlpha = .35; g.beginPath(); g.ellipse(x + r * .4, z + r * .2, r * 1.3, r * (.5 + N * .5), .1, 0, TAU); g.fill(); g.restore();
    const pr = v => [x + v[0] * r, z - lift * s * C - v[1] * r * C + v[2] * r * N], T = v => a ? spin(this.R(v), this.axis, a) : this.R(v), L = unit([-.35, .9, .42]);
    for (const f of this.s.faces) {
      const n = T(f.n); if (n[1] * N + n[2] * C < .02) continue;
      const k = clamp(dot(n, L), 0, 1), col = k > .62 ? mix(this.col, WHITE, (k - .62) * .75) : mix(this.col, BLACK, (.62 - k) * .95), q = f.v.map(v => pr(T(v)));
      const c = pr(T(f.c)), far = q.reduce((m, v) => v[1] > m[1] ? v : m, q[0]), near = q.reduce((m, v) => v[1] < m[1] ? v : m, q[0]), gr = g.createLinearGradient(near[0], near[1], far[0], far[1]);
      gr.addColorStop(0, css(mix(col, WHITE, .12))); gr.addColorStop(1, css(mix(col, BLACK, .16)));
      g.beginPath(); q.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.closePath(); g.fillStyle = gr; g.fill(); g.lineJoin = 'round'; g.lineWidth = Math.max(.8, r * .035); g.strokeStyle = css(mix(col, WHITE, .4), .75); g.stroke();
      const up = T(f.up), rt = cross(up, n), z2 = r * this.s.text; g.save(); g.transform(rt[0], -rt[1] * C + rt[2] * N, -up[0], up[1] * C - up[2] * N, c[0], c[1]);
      g.fillStyle = this.ink || css(BONE, .96); g.font = `${z2}px Jaro`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.num, 0, z2 * (this.n === 20 ? .1 : .06)); if (f.num === 6 || f.num === 9) g.fillRect(-z2 * .2, z2 * .42, z2 * .4, z2 * .07); g.restore();
    }
  }
}

/* ---------- pictures drawn once ---------- */
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); f(c.getContext('2d'), w, h); return c; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const MEEPLE = new Path2D('M50 3C62 3 69 12 67 24C66 30 64 33 63 36C76 41 97 48 98 58C98 66 88 67 76 65C77 74 88 88 90 97C91 101 88 102 84 102H61C58 102 57 100 56 97L50 82L44 97C43 100 42 102 39 102H16C12 102 9 101 10 97C12 88 23 74 24 65C12 67 2 66 2 58C3 48 24 41 37 36C36 33 34 30 33 24C31 12 38 3 50 3Z');
const TREE = new Path2D('M50 2L76 36H64L86 66H70L94 96H57V104H43V96H6L30 66H14L36 36H24Z');
const MOON = new Path2D('M66 4A50 50 0 1 0 98 74A42 42 0 0 1 66 4Z');
const hexPath = (g, x, y, r, sq = 1, rot = 0) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = rot + i * TAU / 6 + TAU / 12; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * sq); } g.closePath(); };
function emblem(g, s, x, y, z, col) {
  g.save(); g.translate(x, y); g.fillStyle = g.strokeStyle = col; g.lineJoin = 'round';
  if (s === 0) { const r = z * .56; g.lineWidth = z * .07; hexPath(g, 0, 0, r); g.fill(); g.strokeStyle = css(BONE); g.lineWidth = z * .045; const q = i => [Math.cos(i * TAU / 6 + TAU / 12) * r, Math.sin(i * TAU / 6 + TAU / 12) * r], t = [0, 1, 2].map(i => [Math.cos(i * TAU / 3 - TAU / 4) * r * .56, Math.sin(i * TAU / 3 - TAU / 4) * r * .56]); g.beginPath(); t.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.closePath(); [[0, 4], [0, 3], [0, 5], [1, 0], [1, 5], [1, 1], [2, 2], [2, 1], [2, 3]].forEach(([a, b]) => { g.moveTo(...t[a]); g.lineTo(...q(b)); }); g.stroke(); }
  else { g.scale(z / 100, z / 100); g.translate(-50, -52); g.fill([0, MOON, MEEPLE, TREE][s]); }
  g.restore();
}
let BACK, FACES = {};
function art() {
  BACK = make(352, 252, (g, w, h) => {
    rr(g, 0, 0, w, h, 16); g.fillStyle = '#16242f'; g.fill(); g.save(); g.clip();
    g.strokeStyle = 'rgba(74,168,255,.5)'; g.lineWidth = 2.5; const r = 17.5; for (let j = -1; j < 11; j++) for (let i = -1; i < 13; i++) { hexPath(g, i * r * 1.732 + (j & 1) * r * .866 + 8, j * r * 1.5, r); g.stroke(); }
    g.restore(); g.lineWidth = 7; g.strokeStyle = '#f1ead8'; rr(g, 11, 11, w - 22, h - 22, 9); g.stroke();
    g.fillStyle = '#16242f'; hexPath(g, w / 2, h / 2, 80); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ff7a2f'; g.stroke(); emblem(g, 0, w / 2, h / 2, 104, '#ff7a2f');
  });
  FACES = {};
}
function face(id) {
  return FACES[id] || (FACES[id] = make(252, 352, (g, w, h) => {
    const s = Math.floor(id / 13), n = id % 13 + 1, c = css(mix(SUIT[s].c, BLACK, s === 2 ? .05 : .2));
    rr(g, 0, 0, w, h, 16); g.fillStyle = css(SUIT[s].c); g.fill(); rr(g, 9, 9, w - 18, h - 18, 9); const p = g.createLinearGradient(0, 0, w, h); p.addColorStop(0, '#fbf6e8'); p.addColorStop(1, '#e6dcc4'); g.fillStyle = p; g.fill();
    const corner = () => { g.fillStyle = '#101820'; g.font = '78px Jaro'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(n, 20, 82); emblem(g, s, 40, 114, 38, c); };
    corner(); g.save(); g.translate(w, h); g.rotate(Math.PI); corner(); g.restore();
    g.strokeStyle = css(SUIT[s].c, .35); g.lineWidth = 3; hexPath(g, w / 2 + 6, h / 2, 88); g.stroke(); emblem(g, s, w / 2 + 6, h / 2, 118, c);
  }));
}

/* ---------- state ---------- */
const cv = $('cv'), hit = $('hit'), L = 88, WD = 63, T = .9, N = .56, C = .828, YAW = .13, cy = Math.cos(YAW), sy = Math.sin(YAW);
let g, W, H, s = 3, bg, lay = {}, arr, info = [], n = 0, phase = 'rest', tau = 0, side = 1, queue = 0, held = false, hand = [], handT = 0, touched = false, told = false, chain = 0, idleT = 0;
const wall = new Image();
const sep = spring({x: 0, stiff: 260, damp: 22}), lift = spring({x: 0, stiff: 230, damp: 17}), hop = spring({x: 0, stiff: 520, damp: 17}), back = spring({x: 0, stiff: 90, damp: 17}), lit = spring({x: 0, stiff: 26, damp: 8}), swing = spring({x: 0, stiff: 13, damp: 1.5}), fan = spring({x: 0, stiff: 130, damp: 15});
const jx = Array.from({length: 52}, () => rand(-.5, .5)), jz = Array.from({length: 52}, () => rand(-.5, .5));
const EDGE = Array.from({length: 52}, (_, id) => { const c = SUIT[id / 13 | 0].c, r = id % 13, m = r < 5 ? mix(c, WHITE, .3 - r * .06) : mix(c, BLACK, (r - 5) * .042); return [css(m), css(mix(m, BLACK, .38)), css(mix(m, BLACK, .5))]; });
const flutter = sound.rub(3400, .9);
const dice = [new Die(20, '#d6334c', 15), new Die(6, '#4aa8ff', 9.5), new Die(8, '#6ea05a', 11)], men = [{c: '#d6334c', y: spring({stiff: 300, damp: 9})}, {c: '#4aa8ff', y: spring({stiff: 300, damp: 9})}, {c: '#ff7a2f', y: spring({stiff: 300, damp: 9})}];
const past = [];
/* the wooden rack keeps a stripe of the deck's edge for every riffle, and the band further down the page is the deck as it was left */
function stripes(g, order, x, y, w, h, tall) { order.forEach((id, p) => { const a = x + w * (51 - p) / 52; g.fillStyle = EDGE[id][0]; g.fillRect(a, y, w / 52 + .4, h); g.fillStyle = EDGE[id][2]; g.fillRect(a, y, tall ? 2 : .7, h); }); }
let lg, lw, lh, bg2, bw2, bh2;
function rack() {
  if (lg) { lg.clearRect(0, 0, lw, lh); const rows = 8, gap = lh / rows, h = Math.min(gap - 3, 8), show = past.slice(-rows); for (let i = 0; i < rows; i++) { const y = i * gap + 1; lg.fillStyle = 'rgba(50,24,6,.42)'; rr(lg, 0, y, lw, h, 2); lg.fill(); lg.fillStyle = 'rgba(255,226,178,.4)'; lg.fillRect(2, y + h, lw - 4, 1); if (show[i]) { lg.save(); rr(lg, 0, y, lw, h, 2); lg.clip(); stripes(lg, show[i], 0, y, lw, h); lg.fillStyle = 'rgba(255,255,255,.25)'; lg.fillRect(0, y, lw, 1); lg.restore(); } } }
  if (bg2) { stripes(bg2, arr, 0, 0, bw2, bh2, 1); const q = bg2.createLinearGradient(0, 0, 0, bh2); q.addColorStop(0, 'rgba(255,255,255,.28)'); q.addColorStop(.12, 'rgba(255,255,255,0)'); q.addColorStop(.8, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.34)'); bg2.fillStyle = q; bg2.fillRect(0, 0, bw2, bh2); }
}
const fresh = () => { arr = Array.from({length: 52}, (_, p) => 51 - p); n = 0; past.length = 0; past.push(arr.slice()); rack(); $('bandt').textContent = 'This is the edge of your deck, still in perfect order.'; };
const say = t => { $('say').textContent = t; };
const follows = () => { let k = 0; for (let p = 0; p < 51; p++) if (arr[p] === arr[p + 1] + 1) k++; return k; };
const WORD = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/* cut near the middle, then drop from whichever packet is thicker more often: the standard model of a human riffle */
function cut() {
  let k = 0; for (let i = 0; i < 52; i++) k += Math.random() < .5; k = clamp(k, 19, 33);
  info = []; let a = 52 - k, b = k, la = 0, lb = 0, t = 0;
  for (let p = 0; p < 52; p++) { const top = Math.random() * (a + b) >= a, loc = top ? lb++ : la++, id = top ? arr[52 - k + loc] : arr[loc]; if (top) b--; else a--; t += rand(.5, 1.5) / 52; info.push({id, top, loc, np: p, at: t}); }
  info.low = 52 - k; info.k = k;
}
function begin() { if (!touched) { touched = true; } if (phase === 'hand') gather(); cut(); phase = 'pull'; }
function release() { phase = 'open'; tau = 0; world.wake(); }
function riffle() {
  if (phase === 'rest' || phase === 'hand') { side = n & 1 ? -1 : 1; begin(); release(); } else if (queue < 2) queue++;
  sound.unlock(); world.wake();
}
function gather() { hand = []; fan.snap(0); back.to = 0; if (n >= 7) { fresh(); lit.to = 0; } $('deal').hidden = false; $('go').textContent = 'Riffle the deck'; $('off').hidden = true; phase = 'rest'; }
function landed() {
  arr = info.map(c => c.id); n++; past.push(arr.slice()); rack(); $('bandt').textContent = `This is the edge of your deck after ${n === 1 ? 'one riffle' : (WORD[n] || n).toString().toLowerCase() + ' riffles'}.`; phase = 'rest'; sep.snap(0); info = []; const f = follows();
  say(n === 1 ? 'One riffle. The colors are still in big blocks. Is it mixed yet?' : n === 2 ? 'Two. It only looks shuffled. Is it mixed yet?' : n === 3 ? `Three. ${f} cards still follow the one they started behind.` : n === 4 ? `Four. Down to ${f} cards still in their old order.` : n === 5 ? 'Five. The bands are gone, but not every pair.' : n === 6 ? 'Six. One more and it counts.' : n === 7 ? 'Seven. That deck is mixed. Drag it toward you to deal five.' : n < 11 ? `${WORD[n]}. Mixed is mixed. Deal five.` : 'The deck would like a rest. Deal five.');
  document.body.dataset.riffles = n; if (n >= 7) { $('deal').classList.add('hot'); $('go').classList.remove('hot'); }
  if (queue) { queue--; riffle(); }
}
function deal() {
  if (phase !== 'rest') { if (phase !== 'hand') chain = 1; return; }
  touched = true; hand = arr.slice(-5).reverse().sort((a, b) => a - b); handT = 0; told = false; phase = 'hand'; back.to = 1; fan.x = 0; fan.to = 1; queue = 0; $('deal').hidden = true; say(n ? 'Let\'s see...' : 'You didn\'t shuffle. Let\'s see...'); sound.unlock(); world.wake();
}
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const list = h => { const by = {}; h.forEach(id => (by[id / 13 | 0] = by[id / 13 | 0] || []).push(id % 13 + 1)); return Object.entries(by).map(([k, v]) => SUIT[k].n + ' ' + and(v)).join(', ').replace(/^./, c => c.toUpperCase()); };
function verdict() {
  told = true; const f = follows(), go = $('go'), off = $('off'); off.hidden = n >= 7; go.classList.add('hot'); $('deal').classList.remove('hot'); go.textContent = n >= 7 ? 'Open a fresh deck' : 'Put them back and riffle';
  if (n >= 7) {
    lit.to = 1; swing.kick(calm ? 0 : lay.sw * 3.9); sound.ring(.5); men.forEach((m, i) => { if (!calm) setTimeout(() => { m.y.kick(90); world.wake(); }, 250 + i * 110); }); dice.forEach((d, i) => d.roll(lay.phone ? 90 : 130, 20, .12 * i));
    const deckNow = arr; setTimeout(() => { if (phase !== 'hand' || arr !== deckNow) return; off.hidden = false; say(`A real random hand, and the d20 says ${dice[0].num}. ${dice[0].num > 14 ? 'Your table is ready.' : dice[0].num < 5 ? 'Good thing you shuffled well.' : 'Somebody pull up a chair.'}`); }, calm ? 0 : 1500);
    $('offt').textContent = 'Bring it to a real table. There\'s space to play, plus RPGs and board games, noon to 8 Saturday to Thursday.';
  } else {
    say(n === 0 ? `${list(hand)}. Straight out of the box. Nobody is letting you deal.` : n < 3 ? `${list(hand)}. ${n === 1 ? 'One riffle' : 'Two riffles'} and we can all guess the next card.` : n < 5 ? `Looks random. It isn't: ${f} cards in there still follow their old neighbor.` : `So close. ${n === 5 ? 'Two riffles' : 'One riffle'} short of seven.`);
    $('offt').textContent = n < 3 ? 'It takes about seven to mix 52 cards. Need cards worth shuffling? Magic and Pokemon singles are in the shop.' : 'It takes about seven to mix 52 cards. Keep going, or come play a real hand at the shop.';
  }
  world.wake();
}

/* ---------- moving ---------- */
function step(dt) {
  let live = false; const q = (calm ? 2.4 : 1 + Math.min(n, 7) * .06) * (queue ? 1.3 : 1);
  if (!touched) { idleT += dt; if (!calm && idleT < 5.2) { const c = (idleT - 1) % 2; sep.to = idleT > 1 && c < .7 ? 15 : 5; live = true; } else sep.to = 5; if (!info.length) { cut(); phase = 'rest'; } }
  if (phase === 'open') {
    tau += dt * q; lift.to = 1; sep.to = 52; live = true;
    if (sep.x > 45 && tau > .14) { phase = 'drop'; tau = -.16; sep.to = 40; }
  } else if (phase === 'drop') {
    tau += dt * q * 1.35; live = true; sep.to = 40; let k = 0; for (const c of info) if (tau > c.at && !c.down) { c.down = true; k++; sound.tick(.55 + c.np * .011); }
    if (tau > 0) flutter.set(tau < 1 ? .5 : 0, 1 + tau * .4);
    if (tau > 1.22) { phase = 'bridge'; tau = 0; lift.snap(0); }
  } else if (phase === 'bridge') {
    tau += dt * q; live = true; sep.to = tau > .4 ? 0 : 40; flutter.set(tau > .2 && tau < .62 ? .4 : 0, .7);
    if (tau > .4 && sep.x < 1.5 || tau > 1.1) { flutter.set(0); hop.kick(calm ? 0 : 46); sound.tap(.75); buzz(14); if (n === 6) world.stop(60); setTimeout(() => sound.tap(.9), 110); landed(); if (chain) { chain = 0; deal(); } }
  }
  if (phase === 'hand') { handT += dt; live = handT < 2.4 || live; for (let i = 0; i < 5; i++) if (!hand['s' + i] && handT > .1 + i * .15) { hand['s' + i] = 1; sound.slice(1 + i * .06); } if (!told && handT > (calm ? .6 : 1.75)) verdict(); }
  for (const p of [lift, hop, back, lit, swing, fan]) live = p.step(dt) || live; if (!held) live = sep.step(dt) || live;
  for (const d of dice) live = d.step(dt) || live; for (const m of men) { live = m.y.step(dt) || live; if (m.y.x < 0) { m.y.x = 0; m.y.v *= -.35; if (Math.abs(m.y.v) < 6) m.y.snap(0); } }
  return live || held;
}

/* ---------- drawing ---------- */
const GA = [], SEG = 9; { const r = 4; for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const A = a * (L / 2 - r), B = b * (WD / 2 - r), st = {'-11': Math.PI, '11': Math.PI / 2, '1-1': 0, '-1-1': -Math.PI / 2}[a + '' + b]; for (let i = 0; i < 3; i++) { const t = st - i * Math.PI / 4; GA.push([A + Math.cos(t) * r, B + Math.sin(t) * r]); } if (a !== b) for (let i = 1; i < SEG; i++) GA.push([a === -1 ? lerp(-L / 2 + r, L / 2 - r, i / SEG) : lerp(L / 2 - r, -L / 2 + r, i / SEG), b * WD / 2]); } }
/* GA runs: front left corner, front edge, front right corner, back right corner, back edge, back left corner */
const F1 = 3 + SEG - 1 + 1, F2 = F1 + 4;
let DX = 0, DY = 0, DS = 1;
const px = (a, b, x) => DX + (x + a * cy - b * sy) * DS, py = (a, b, x, y) => DY - y * DS * C + ((a + x * .0) * sy + b * cy) * DS * N + x * sy * DS * N * .0;
function bend(c, top) {              // height of a card at a, from its outer end to its inner end
  const sg = c.top ? side : -side, ly = c.loc * T, ny = c.np * T, up = lift.x, high = c.top ? smooth((46 - sep.x) / 12) * info.low * T : 0;
  if (phase === 'bridge') {
    const w = smooth((tau - .22 - c.np / 52 * .24) / .22), arch = smooth(tau / .2) * (1 - w) * (calm ? 0 : 27);
    return a => { const u = clamp(.5 - a * sg / L, 0, 1), X = (a + sg * sep.x) / 88; return lerp(lerp(ly, ny, smooth(u * 1.15)), ny, Math.max(w, 1 - sep.x / 40)) + arch * Math.max(0, 1 - X * X); };
  }
  const e = tau - c.at;
  if (phase === 'drop' && e > 0) {
    const f = Math.min(1, (e / .15) ** 2), k = e > .15 ? Math.exp(-(e - .15) * 16) * Math.sin((e - .15) * 60) * 3.2 * (calm ? 0 : 1) : 0, hi = ly + 30 + c.loc * .5;
    return a => { const u = clamp(.5 - a * sg / L, 0, 1); return lerp(ly + (hi - ly) * u ** 2.1, lerp(ly, ny, smooth(u * 1.15)), f) + Math.abs(k) * u * u; };
  }
  const gape = phase === 'drop' && tau > 0 ? 1 + tau * .12 : 1;
  return a => { const u = clamp(.5 - a * sg / L, 0, 1); return high + ly + up * (30 + c.loc * .5) * gape * u ** 2.1; };
}
function card(id, x, zo, y, skin) {
  const xo = x + jx[id], zz = zo + jz[id], M = GA.length, A = new Array(M); for (let i = 0; i < M; i++) { const [a, b] = GA[i], q = b + zz; A[i] = [px(a, q, xo), py(a, q, xo, y(a))]; }
  const h = T * DS * C + .35, wallp = (i, j, col) => { g.beginPath(); for (let k = i; k <= j; k++) g.lineTo(A[k][0], A[k][1]); for (let k = j; k >= i; k--) g.lineTo(A[k][0], A[k][1] - h); g.closePath(); g.fillStyle = col; g.fill(); };
  wallp(0, F1 + 1, EDGE[id][0]); wallp(F1 + 1, F2, EDGE[id][1]);
  g.beginPath(); for (const p of A) g.lineTo(p[0], p[1] - h); g.closePath(); g.fillStyle = skin ? '#16242f' : EDGE[id][2]; g.fill();
  if (!skin) return;
  const K = 14, r = BACK.width / K;
  for (let k = 0; k < K; k++) {
    const a0 = -L / 2 + L * k / K, a1 = a0 + L / K, y0 = y(a0), y1 = y(a1), b0 = -WD / 2 + zz, X0 = px(a0, b0, xo), Y0 = py(a0, b0, xo, y0) - h, X1 = px(a1, b0, xo), Y1 = py(a1, b0, xo, y1) - h, X2 = px(a0, b0 + WD, xo), Y2 = py(a0, b0 + WD, xo, y0) - h;
    g.save(); g.transform((X1 - X0) / r, (Y1 - Y0) / r, (X2 - X0) / BACK.height, (Y2 - Y0) / BACK.height, X0, Y0); const ov = k < K - 1 ? 1.4 : 0; g.drawImage(BACK, k * r, 0, r + ov, BACK.height, 0, 0, r + ov, BACK.height);
    const sl = (y1 - y0) / (L / K); if (Math.abs(sl) > .02) { g.fillStyle = sl > 0 ? `rgba(255,255,255,${Math.min(.2, sl * .2)})` : `rgba(0,0,0,${Math.min(.35, -sl * .35)})`; g.fillRect(0, 8, r + ov, BACK.height - 16); }
    g.restore();
  }
}
function shadow(x, wdt, h, a) { const k = swing.x / lay.sw * 12; g.save(); g.fillStyle = `rgba(2,10,13,${a})`; for (let i = 0; i < 4; i++) { const e = i * 3 + h * .1; g.beginPath(); [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([p, q]) => { const aa = p * (wdt / 2 + e), bb = q * (WD / 2 + e * .7) + 4; g.lineTo(px(aa, bb, x + 6 - k * .25), py(aa, bb, 0, 0)); }); g.closePath(); g.fill(); } g.restore(); }
function deckDraw() {
  const b = back.x; DS = s * lerp(1, lay.backS, b); DX = lerp(lay.x, lay.bx, b); DY = lerp(lay.y, lay.by, b) - Math.max(-2, hop.x);
  if (!info.length) { const m = arr.length - (phase === 'hand' ? 5 : 0); shadow(0, L, 0, .17); for (let p = 0; p < m; p++) card(arr[p], 0, 0, () => p * T, p === m - 1); return; }
  const flying = clamp((sep.x - 6) / 34, 0, 1);
  shadow(sep.x, L, 0, .17); if (flying > .02) shadow(-sep.x, L, 0, .17 * flying);
  const order = phase === 'rest' || phase === 'pull' || phase === 'open' ? [...info].sort((p, q) => p.top - q.top || p.loc - q.loc) : info; let ta = -1, tb = -1; order.forEach((c, i) => { if (c.top) ta = i; else tb = i; });
  order.forEach((c, i) => card(c.id, (c.top ? side : -side) * sep.x, 0, bend(c), i === ta || i === tb));
}
function meeple(m, x, y, z) {
  const h = z / 104; g.save(); g.fillStyle = 'rgba(2,10,13,.42)'; g.beginPath(); g.ellipse(x + z * .2, y + z * .02, z * .55, z * .2, .1, 0, TAU); g.fill(); y -= m.y.x * s * .3;
  const c = rgb(m.c); for (let i = 9; i >= 0; i--) { g.save(); g.translate(x - 50 * h, y - 102 * h * .92 - i * z * .022); g.scale(h, h * .92); if (i) g.fillStyle = css(mix(c, BLACK, i > 8 ? .2 : .46)); else { const q = g.createLinearGradient(0, 0, 60, 104); q.addColorStop(0, css(mix(c, WHITE, .28))); q.addColorStop(.5, css(c)); q.addColorStop(1, css(mix(c, BLACK, .25))); g.fillStyle = q; } g.fill(MEEPLE); if (!i) { g.lineWidth = 2; g.strokeStyle = css(mix(c, WHITE, .5), .6); g.stroke(MEEPLE); } g.restore(); }
  g.restore();
}
function lamp() {
  const {lx, ly, lr} = lay, len = ly + 300, a = clamp(swing.x, -lay.sw, lay.sw); g.save(); g.translate(lx, -300); g.rotate(a); g.translate(0, len);
  g.strokeStyle = '#05090c'; g.lineWidth = Math.max(3, lr * .045); g.beginPath(); g.moveTo(0, -len); g.lineTo(0, -lr * .78); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -len); g.lineTo(-1, -lr * .78); g.stroke();
  const cap = g.createLinearGradient(-lr * .2, 0, lr * .2, 0); cap.addColorStop(0, '#8b7448'); cap.addColorStop(.35, '#f0d79a'); cap.addColorStop(1, '#5c4722'); g.fillStyle = cap; rr(g, -lr * .13, -lr * .86, lr * .26, lr * .2, lr * .04); g.fill();
  g.beginPath(); g.moveTo(-lr * .17, -lr * .7); g.bezierCurveTo(-lr * .3, -lr * .6, -lr * .9, -lr * .42, -lr, 0); g.lineTo(lr, 0); g.bezierCurveTo(lr * .9, -lr * .42, lr * .3, -lr * .6, lr * .17, -lr * .7); g.closePath();
  const b = g.createLinearGradient(-lr, 0, lr, 0); b.addColorStop(0, '#8d3309'); b.addColorStop(.28, '#ff7a2f'); b.addColorStop(.4, '#ffb07f'); b.addColorStop(.52, '#f56d22'); b.addColorStop(1, '#6d2606'); g.fillStyle = b; g.fill();
  g.beginPath(); g.ellipse(0, 0, lr, lr * .17, 0, 0, TAU); const i = g.createRadialGradient(0, 0, 2, 0, 0, lr); i.addColorStop(0, '#fffbe9'); i.addColorStop(.35, '#ffe7ad'); i.addColorStop(1, '#c98b45'); g.fillStyle = i; g.fill(); g.lineWidth = Math.max(1.5, lr * .03); g.strokeStyle = '#ffa066'; g.stroke();
  g.fillStyle = '#fffdf4'; g.beginPath(); g.ellipse(0, lr * .05, lr * .22, lr * .15, 0, 0, TAU); g.fill(); g.restore();
}
function draw() {
  if (!g || !bg || !BACK) return; g.clearRect(0, 0, W, H); g.drawImage(bg, 0, 0, W, H);
  const l = lit.x, sw = clamp(swing.x / lay.sw, -1, 1) * .13;
  if (l > .01) { g.save(); lay.path.forEach((h, i) => { const k = clamp(l * 1.25 * lay.path.length - i, 0, 1); if (k <= 0) return; hexPath(g, h[0], h[1], lay.hr * .93, N); g.globalAlpha = k; g.fillStyle = 'rgba(255,122,47,.2)'; g.fill(); g.strokeStyle = '#ff7a2f'; g.lineWidth = lay.phone ? 2 : 3; g.stroke(); }); g.restore(); }
  men.forEach((m, i) => { const q = lay.men[i]; if (q) meeple(m, q[0], q[1], lay.mz); });
  const things = [[lerp(lay.y, lay.by, back.x), deckDraw], ...dice.map((d, i) => { const q = lay.dice[i]; return [q[1], () => d.draw(g, q[0], q[1], s * lay.ds, N, C)]; })]; things.sort((a, b) => a[0] - b[0]).forEach(t => t[1]());
  /* the lamp's pool: everything outside it falls into the dark, and the pool follows the lamp */
  const cx = lerp(lay.x, W / 2, l * .5) - sw * (H * 1.5), cyy = lay.y - 10, R = lay.pool * (1 + l * .75); g.save(); g.beginPath(); g.rect(0, lay.top, W, H - lay.top); g.clip(); g.translate(cx, cyy); g.scale(1, .62); const p = g.createRadialGradient(0, 0, R * .28, 0, 0, R); p.addColorStop(0, 'rgba(255,214,140,.10)'); p.addColorStop(.3, 'rgba(6,18,24,.05)'); p.addColorStop(.65, `rgba(6,16,22,${.42 - l * .22})`); p.addColorStop(1, `rgba(6,14,20,${.74 - l * .42})`); g.fillStyle = p; g.fillRect(-W * 2, -H * 3, W * 4, H * 6); g.restore();
  g.fillStyle = `rgba(9,17,24,${.8 - l * .16})`; g.fillRect(0, 0, W, lay.top - lay.rim);
  { const q = g.createRadialGradient(lay.lx - sw * 60, lay.ly, 10, lay.lx - sw * 60, lay.ly, lay.lr * 3.4); q.addColorStop(0, `rgba(255,205,130,${.26 + l * .12})`); q.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = q; g.fillRect(0, 0, W, lay.top - lay.rim); }
  if (!touched) hint();
  lamp();
  if (phase === 'hand') hands();
}
function hint() { const y = lay.y + WD * s * N * .5 + 26 * s * .32 + 12, a = clamp(idleT * 1.4 - .6, 0, 1), o = (sep.x - 5) * s * .7; g.save(); g.globalAlpha = a; g.strokeStyle = '#dff1ee'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = lay.phone ? 3.5 : 5; [-1, 1].forEach(d => { const x0 = lay.x + d * (16 * s + o), x1 = x0 + d * 26 * s, k = 6 * s * .55 + 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x1 - d * k, y - k * .8); g.lineTo(x1, y); g.lineTo(x1 - d * k, y + k * .8); g.stroke(); }); g.restore(); }
function hands() {
  const hs = lay.hs, w = WD * hs, h = L * hs;
  for (let i = 0; i < 5; i++) {
    const t = clamp((handT - .1 - i * .15) / .55, 0, 1); if (t <= 0) continue; const e = 1 - (1 - t) ** 3, o = i - 2, ov = fan.x - 1, an = o * lay.fa * (1 + ov * .5), ex = lay.hx + o * lay.hg * (1 + ov * .35), ey = lay.hy + o * o * lay.hd, x = lerp(lay.bx, ex, e), y = lerp(lay.by - 47 * s * lay.backS * C, ey, e) - Math.sin(e * Math.PI) * 40, th = (1 - smooth((t - .15) / .7)) * Math.PI, c = Math.cos(th), k = lerp(.55, 1, e), z = lerp(s * lay.backS / hs, 1, e);
    g.save(); g.translate(x, y); g.scale(z, z * k); g.rotate(lerp(-Math.PI / 2, an, e)); g.scale(Math.max(.03, Math.abs(c)), 1);
    g.fillStyle = 'rgba(2,10,13,.3)'; rr(g, -w / 2 - 5, -h / 2 + 5, w, h, 8); g.fill();
    if (c > 0) g.drawImage(face(hand[i]), -w / 2, -h / 2, w, h); else { g.rotate(Math.PI / 2); g.drawImage(BACK, -h / 2, -w / 2, h, w); }
    g.restore();
  }
}

/* ---------- the room and the mat, drawn once per size ---------- */
function room() {
  const q = $('lampgap').getBoundingClientRect(), c = cv.getBoundingClientRect(), tb = $('intro').getBoundingClientRect(), phone = W < 760, l = lay = {phone};
  l.top = tb.bottom - c.top + (phone ? 24 : 40); l.rim = phone ? 12 : 20; const FH = H - l.top;
  s = Math.min(phone ? (W - 16) / 194 : W * .52 / 190, FH / (phone ? 128 : 122)); l.lx = q.left - c.left + q.width / 2; l.lr = phone ? 48 : Math.min(q.width * .37, 104); l.sw = phone ? .055 : Math.min(.12, (q.width / 2 - l.lr - 4) / (q.bottom + 300)); l.ly = phone ? q.bottom - c.top - 14 : q.top - c.top + q.height * .74;
  l.x = phone ? W / 2 : l.lx; l.y = l.top + FH * (phone ? .6 : .6); l.pool = Math.max(phone ? W * .8 : W * .56, 330); l.hr = 19 * s;
  l.backS = phone ? .74 : .66; l.bx = phone ? W * .4 : W * .3; l.by = l.top + FH * (phone ? .33 : .38);
  l.hs = phone ? Math.min(1.72, FH / 150) : Math.min(FH / 122, 3.7); l.hx = phone ? W / 2 : W * .6; l.hg = phone ? Math.min(60, W * .152) : 48 * l.hs; l.fa = phone ? .1 : .085; l.hd = phone ? 5 : 8; l.hy = H - L * l.hs * (phone ? .42 : .4);
  l.ds = phone ? .92 : .9; l.mz = (phone ? 22 : 24) * s * .8;
  const hx = l.hr * Math.sqrt(3), hy = l.hr * 1.5 * N, ox = l.x, oy = l.y, at = (i, j) => [ox + (i + (j & 1) * .5) * hx, oy + j * hy];
  l.men = phone ? [[W * .1, l.top + FH * .24], [W * .92, l.top + FH * .5]] : [[W * .085, l.top + FH * .45], [W * .235, l.top + FH * .8], [W * .955, l.top + FH * .3]];
  l.dice = phone ? [[W * .86, l.top + FH * .23], [W * .68, l.top + FH * .12], [W * .09, l.top + FH * .52]] : [[W * .145, l.top + FH * .78], [W * .2, l.top + FH * .24], [W * .06, l.top + FH * .8]];
  const cells = []; for (let j = -8; j < 9; j++) for (let i = -9; i < 9; i++) { const p = at(i, j); if (p[0] > -hx && p[0] < W + hx && p[1] > l.top - hy && p[1] < H + hy) cells.push([p[0], p[1], i, j]); }
  const near = (m, inside) => cells.filter(p => !inside || p[0] > l.mz * .7 && p[0] < W - l.mz * .8).reduce((b, p) => Math.hypot(p[0] - m[0], (p[1] - m[1]) / N) < Math.hypot(b[0] - m[0], (b[1] - m[1]) / N) ? p : b); l.men = l.men.map(m => { const p = near(m, 1); return [p[0], p[1] + l.hr * .12]; });
  l.path = []; { let p = near(l.men[0]); const goal = near(phone ? [W * .92, l.top + FH * .5] : [W * .955, l.top + FH * .3], 1); for (let k = 0; k < 16 && p; k++) { l.path.push(p); if (p === goal) break; const o = cells.filter(v => !l.path.includes(v) && Math.hypot(v[0] - p[0], (v[1] - p[1]) / N) < hx * 1.1); p = o.length ? o.reduce((b, v) => Math.hypot(v[0] - goal[0], (v[1] - goal[1]) / N) < Math.hypot(b[0] - goal[0], (b[1] - goal[1]) / N) ? v : b) : null; } }
  const r = Math.min(2, devicePixelRatio || 1);
  bg = make(W * r, H * r, g => {
    g.scale(r, r); g.fillStyle = '#101820'; g.fillRect(0, 0, W, H);
    if (wall.naturalWidth) { const wh = l.top, iw = 1330, ih = Math.min(400, iw * wh / W), sw = ih * W / wh, sx = phone ? 480 : 200, wd = Math.min(sw, iw), small = make(wd * .62, ih * .62, (q, w, h) => q.drawImage(wall, sx, 344, wd, ih, 0, 0, w, h)); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, W * ih / wd < wh ? wh : W * ih / wd); }
    const rim = g.createLinearGradient(0, l.top - l.rim, 0, l.top); rim.addColorStop(0, '#d9a566'); rim.addColorStop(.2, '#a9743d'); rim.addColorStop(.8, '#7b4f25'); rim.addColorStop(1, '#2d1a0a'); g.fillStyle = rim; g.fillRect(0, l.top - l.rim, W, l.rim);
    g.save(); g.beginPath(); g.rect(0, l.top, W, FH); g.clip(); g.fillStyle = '#11606a'; g.fillRect(0, l.top, W, FH);
    /* felt nap */ for (let i = 0; i < W * FH / 26; i++) { const x = Math.random() * W, y = l.top + Math.random() * FH; g.fillStyle = Math.random() < .5 ? 'rgba(3,30,36,.2)' : 'rgba(150,225,220,.1)'; g.fillRect(x, y, rand(1, 3), 1); }
    g.strokeStyle = 'rgba(178,232,226,.26)'; g.lineWidth = 1.4; g.lineJoin = 'round'; cells.forEach(p => { hexPath(g, p[0], p[1], l.hr, N); g.stroke(); });
    const hsh = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }; g.strokeStyle = g.fillStyle = 'rgba(190,240,232,.3)'; g.lineWidth = 1.8;
    cells.forEach(([x, y, i, j]) => { const v = hsh(i, j), z = l.hr * .3; if (l.path.some(p => p[2] === i && p[3] === j)) return; g.beginPath(); if (v < .2) { g.moveTo(x - z * 1.3, y + z * .5); g.lineTo(x - z * .4, y - z * .8); g.lineTo(x + z * .2, y + z * .1); g.lineTo(x + z * .6, y - z * .4); g.lineTo(x + z * 1.4, y + z * .5); g.moveTo(x - z * .4, y - z * .8); g.lineTo(x - z * .25, y + z * .3); g.stroke(); } else if (v < .38) { [[-.8, .1], [0, -.3], [.8, .25]].forEach(([a, b]) => { const X = x + a * z, Y = y + b * z; g.moveTo(X - z * .35, Y + z * .3); g.lineTo(X, Y - z * .6); g.lineTo(X + z * .35, Y + z * .3); g.closePath(); g.moveTo(X, Y + z * .3); g.lineTo(X, Y + z * .55); }); g.stroke(); } else if (v < .5) { [-.3, .1, .5].forEach(b => { g.moveTo(x - z, y + b * z); g.quadraticCurveTo(x - z * .5, y + b * z - z * .3, x, y + b * z); g.quadraticCurveTo(x + z * .5, y + b * z + z * .3, x + z, y + b * z); }); g.stroke(); } });
    const e = g.createLinearGradient(0, l.top, 0, l.top + 16); e.addColorStop(0, 'rgba(2,12,15,.6)'); e.addColorStop(1, 'rgba(2,12,15,0)'); g.fillStyle = e; g.fillRect(0, l.top, W, 16); g.restore();
  });
  const bw = Math.min(W, (L + 34) * s), bh = 47 * s * C + WD * s * N + 40; Object.assign(hit.style, {left: l.x - bw / 2 + 'px', width: bw + 'px', top: l.y - 47 * s * C - WD * s * N / 2 - 12 + 'px', height: bh + 'px'});
}

/* ---------- hands on ---------- */
const world = loop(cv, step, draw); canvas($('log'), (q, w, h) => { lg = q; lw = w; lh = h; if (arr) rack(); }); canvas($('band'), (q, w, h) => { bg2 = q; bw2 = w; bh2 = h; if (arr) rack(); }); fresh(); info = [];
document.fonts.load('40px Jaro').catch(() => {}).then(() => { art(); canvas(cv, (ctx, w, h) => { g = ctx; W = w; H = h; room(); draw(); world.wake(); }); wall.onload = () => { room(); draw(); }; wall.src = 'img/p0.jpg'; four(); });
let deep = 0;
drag(hit, {
  start(p) { if (phase !== 'rest' && phase !== 'hand') return false; if (phase === 'hand' && !told) return false; deep = 0; held = 'wait'; world.wake(); },
  move(p) {
    if (held === 'wait') { if (Math.hypot(p.dx, p.dy) < 6) return; if (p.dy > Math.abs(p.dx) * 1.3 && phase === 'rest') held = 'down'; else if (Math.abs(p.dy) > Math.abs(p.dx) * 1.3) { held = 'down'; } else { side = p.dx > 0 ? 1 : -1; const o = sep.x; begin(); sep.x = o; held = 'pull'; sound.slice(.7); } }
    if (held === 'pull') { const d = Math.max(0, p.dx * side) / s; sep.x = sep.to = d < 50 ? d : 50 + (d - 50) * .22; sep.v = 0; if (sep.x > 60) sep.x = 60; lift.to = smooth((sep.x - 16) / 32); if ((sep.x / 9 | 0) !== deep) { deep = sep.x / 9 | 0; sound.tick(.8 + deep * .05); } }
    if (held === 'down') { deep = p.dy; } world.wake();
  },
  end(p) { const h = held; held = false; if (h === 'pull') release(); else if (h === 'down') { if (phase === 'rest' && deep > 30) deal(); } else if (h === 'wait') riffle(); world.wake(); }
});
cv.addEventListener('click', e => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; lay.dice.forEach((q, i) => { if (Math.hypot(x - q[0], y - q[1] + 8 * s) < 20 * s) { sound.unlock(); dice[i].roll(rand(-40, 40), 14); world.wake(); } }); });
cv.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); if (!e.repeat) riffle(); } else if (e.key === 'Enter' || e.key === 'ArrowDown') { if (phase === 'hand') return; e.preventDefault(); deal(); } });
$('go').addEventListener('click', () => { if (phase === 'hand' && told && n >= 7) { gather(); sep.snap(0); hop.kick(60); sound.tap(.8); say('Fresh deck, back in order. Is it mixed yet?'); world.wake(); } else if (phase !== 'hand' || told) riffle(); });
$('deal').addEventListener('click', deal); sound.muteButton($('mute'));

/* ---------- the four dice by the dice case ---------- */
function four() {
  const c = $('four'), set = [new Die(6, '#4aa8ff', 1), new Die(8, '#6ea05a', 1), new Die(12, '#ff7a2f', 1), new Die(20, '#d6334c', 1)]; let q, w, h; set[2].ink = '#101820'; set[0].ink = '#101820'; set.forEach(d => d.leap = .8);
  const paint = () => { if (!q) return; q.clearRect(0, 0, w, h); const two = w < 560, r = two ? Math.min(w * .19, h * .2) : Math.min(w * .108, h * .3); set.forEach((d, i) => { d.r = i === 0 ? 1.08 : 1; d.draw(q, two ? w * (i & 1 ? .74 : .27) : w * (.125 + i * .25), two ? h * (i < 2 ? .36 : .85) : h * .7, r * (.92 + i * .045), .8, .6); }); };
  const W2 = loop(c, dt => { let l = false; for (const d of set) l = d.step(dt) || l; return l; }, paint); canvas(c, (ctx, a, b) => { q = ctx; w = a; h = b; paint(); });
  const roll = () => { sound.unlock(); set.forEach((d, i) => d.roll(-2.2, -.4, i * .07)); $('sum').textContent = ''; W2.wake(); const t = set.reduce((a, d) => a + d.num, 0); setTimeout(() => $('sum').textContent = `${set.map(d => d.num).join(', ').replace(/, (\d+)$/, ' and $1')}. That's ${t} of a possible 46.`, calm ? 0 : 1450); };
  $('roll').addEventListener('click', roll); c.addEventListener('click', roll);
}
window.__game = {get n() { return n; }, get phase() { return phase; }};
})();
