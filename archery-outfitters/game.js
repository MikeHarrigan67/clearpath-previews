/* Paper tuning a compound bow. e = rest - centre, in clicks. The tail kicks away from the error, so the rest moves toward the tear. */
(() => {
const TZ = () => L === TALL ? .95 : 1.36;
const {clamp, lerp, rand, spring, loop, canvas, drag, sound, bits, calm} = Play;
const $ = i => document.getElementById(i), cv = $('cv'), TAU = Math.PI * 2;
const C = {bark: '#2b2620', deep: '#1b1814', moss: '#5b6b3a', orange: '#ff5a1f', yellow: '#ffd21f', blue: '#2f8fd0', paper: '#eef0ea', steel: '#9aa3a8'};
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const off = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

/* ---------- the tear, shared with the long sheet further down ---------- */
const VA = [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6];
function tear(g, e, p, seed, z) {
  const r = rng(seed), t = -e * 21 * z, x1 = t * p, ln = Math.abs(x1), dir = Math.sign(x1) || 1, paths = [], flaps = []; let path = new Path2D(); paths.push(path); const nu = () => paths.push(path = new Path2D());
  // point hole
  for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, q = (8.5 + r() * 2.2) * z; path[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } path.closePath();
  if (ln > 4) { nu(); // the rip the shaft drags sideways
    const n = Math.max(3, Math.round(ln / (8 * z))), up = [], dn = [];
    for (let i = 0; i <= n; i++) { const f = i / n, wd = (5 + Math.sin(f * Math.PI) * 6 + r() * 4) * z; up.push([x1 * f, -wd]); dn.push([x1 * f, wd * (.7 + r() * .5)]); }
    up.forEach((q, i) => path[i ? 'lineTo' : 'moveTo'](q[0], q[1])); dn.reverse().forEach(q => path.lineTo(q[0], q[1])); path.closePath();
    for (let i = 1; i < up.length - 1; i += 2) { flaps.push([up[i], (9 + r() * 9) * z, -1, r()]); flaps.push([dn[i], (7 + r() * 9) * z, 1, r()]); }
  }
  if (p > .93) VA.forEach((a0, i) => { // three vane slits
    const a = a0 + (r() - .5) * .1, L = (31 + r() * 5) * z, c = Math.cos(a), s = Math.sin(a), wd = 4.2 * z; nu();
    path.moveTo(x1 - s * wd, c * wd); path.quadraticCurveTo(x1 + c * L * .6 - s * wd * .9, s * L * .6 + c * wd * .9, x1 + c * L, s * L);
    path.quadraticCurveTo(x1 + c * L * .5 + s * wd * 1.1, s * L * .5 - c * wd * 1.1, x1 + s * wd, -c * wd); path.closePath();
  });
  if (p > .93) { nu(); path.moveTo(x1 + 8 * z, 0); path.arc(x1, 0, 7.5 * z, 0, TAU); }
  g.save(); g.lineJoin = 'round';
  g.strokeStyle = 'rgba(43,38,32,.10)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 9; i++) { const a = r() * TAU, q = (28 + r() * 16) * z, x = x1 * r(); g.moveTo(x + Math.cos(a) * q * .8, Math.sin(a) * q * .8); g.lineTo(x + Math.cos(a) * q * 1.9, Math.sin(a) * q * 1.9); } g.stroke();
  g.save(); g.translate(1.5 * z, 4 * z); g.strokeStyle = 'rgba(43,38,32,.22)'; g.lineWidth = 6 * z; paths.forEach(q => g.stroke(q)); g.restore();
  g.strokeStyle = '#fff'; g.lineWidth = 3.4 * z; paths.forEach(q => g.stroke(q));
  const dk = g.createLinearGradient(0, -34 * z, 0, 24 * z); dk.addColorStop(0, '#0d0a08'); dk.addColorStop(.62, '#1d1713'); dk.addColorStop(1, '#4a3a2a'); g.fillStyle = dk; paths.forEach(q => g.fill(q));
  for (const [[x, y], h, sd, q] of flaps) { // torn tongues curling toward us
    const wd = (4 + q * 4) * z, lean = dir * h * .5 * q;
    g.fillStyle = 'rgba(43,38,32,.25)'; g.beginPath(); g.moveTo(x - wd, y); g.lineTo(x + lean + 2, y + sd * h + 4 * z); g.lineTo(x + wd, y); g.fill();
    const k = g.createLinearGradient(0, y, 0, y + sd * h); k.addColorStop(0, sd < 0 ? '#c9ccc4' : '#fff'); k.addColorStop(1, sd < 0 ? '#fff' : '#d3d6ce'); g.fillStyle = k;
    g.beginPath(); g.moveTo(x - wd, y); g.quadraticCurveTo(x - wd * .3 + lean * .4, y + sd * h * .7, x + lean, y + sd * h); g.quadraticCurveTo(x + wd * .9, y + sd * h * .5, x + wd, y); g.fill();
  }
  g.restore(); return t;
}
function tailOn(g, x, y, z, rot = 0) { // an arrow seen from behind
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z, z); g.lineCap = 'round';
  VA.forEach((a, i) => { const c = Math.cos(a), s = Math.sin(a); g.lineWidth = 6; g.strokeStyle = i ? '#174f79' : '#a92f05'; g.beginPath(); g.moveTo(c * 7, s * 7 + 1); g.lineTo(c * 27, s * 27 + 1); g.stroke(); g.lineWidth = 3.6; g.strokeStyle = i ? '#48a4e0' : C.orange; g.beginPath(); g.moveTo(c * 7, s * 7); g.lineTo(c * 27, s * 27); g.stroke(); });
  g.fillStyle = '#12100d'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); g.strokeStyle = '#6f777b'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 8.3, 3.4, 5.6); g.stroke();
  g.fillStyle = C.orange; g.beginPath(); g.arc(0, 0, 5.6, 0, TAU); g.fill(); g.strokeStyle = '#6e1f04'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke(); g.restore();
}

/* ---------- layout: world units, one for wide screens and one for phones ---------- */
const WIDE = {w: 1440, h: 560, F: 238, bench: 462, bow: 418, bs: 1, draw: 285, push: 0, len: 296, px: 800, pw: 300, ph: 316, pk: .2, ps: 1, bx: 1222, bw: 262, bh: 276, bk: .46, aside: 0, ix: 800, iy: 512, iw: 440, step: 27, v: 4600, win: [968, 44, 150, 176], end: {bow: 0, px: 800, ps: 1, bx: 1228, bs: 1.12}};
const TALL = {w: 390, h: 410, F: 168, bench: 326, bow: 166, bs: .68, draw: 240, push: 42, len: 240, px: 300, pw: 176, ph: 206, pk: .2, ps: 1, bx: 364, bw: 120, bh: 132, bk: .36, aside: 44, ix: 195, iy: 366, iw: 318, step: 20, v: 2100, win: [206, 40, 56, 78], end: {bow: -260, px: 104, ps: .9, bx: 292, bs: 1.32}};
let L = WIDE, g, W, H, S = 1, OX = 0, OY = 0, bg, bale, sh, shg;

/* ---------- state ---------- */
const dr = spring({stiff: 900, damp: 56}), buzzS = spring({stiff: 5200, damp: 11}), swing = spring({stiff: 46, damp: 3.4}), face = spring({stiff: 90, damp: 15}), bface = spring({stiff: 60, damp: 11}),
  jolt = spring({stiff: 420, damp: 15}), quiver = spring({stiff: 2400, damp: 9}), rest = spring({stiff: 700, damp: 26}), rel = spring({stiff: 55, damp: 10}), away = spring({stiff: 50, damp: 13}), bin = spring({x: 1, stiff: 260, damp: 14});
const scraps = bits(90), creak = sound.rub(240, 5), rip = sound.rub(1900, .7);
let st = 'ready', held = null, U = 0, u0 = 0, r0 = 0, r = 0, ctr = 0, shots = 0, stuck = [], sheet = null, fall = [], arrow = null, T = 0, auto = 0, touched = false, hint = 0, over = false, tp = 0, moved = 0, round = 0, best = 0, relFree = false, said = '';
const err = () => r - ctr;
const say = t => { if (t !== said) { said = t; $('say').textContent = t; } };
function fresh() {
  round++; const side = round === 1 ? 1 : Math.random() < .5 ? 1 : -1; ctr = round === 1 ? -1 : Math.round(rand(-2, 2)); r = ctr + side * (round === 1 ? 4 : Math.random() < .5 ? 3 : 4); rest.to = r;
  st = 'ready'; shots = 0; stuck = []; sheet = null; moved = 0; face.to = 0; bface.to = 0; away.to = 0; $('hand').hidden = true;
  $('fire').textContent = 'Draw and release'; $('rl').hidden = $('rr').hidden = false;
}
fresh(); rest.snap(r); rel.snap(0);

const pullS = u => u < .7 ? .8 * u : u < .9 ? .56 + .44 * Math.sin((u - .7) / .2 * Math.PI / 2) : 1 + Math.min(.02, (u - .9) * .06);
const nockX = s => -94 - s * (L.draw - 94);
const bowX = () => L.bow - clamp(face.x, 0, 1) * L.aside + L.push * clamp(dr.x, 0, 1) + away.x * L.end.bow;
const travel = () => (L.draw - 94) * L.bs - L.push;

function begin() { touched = true; hint = 9; if (sheet) { fall.push({t: sheet, y: 0, v: -60, r: 0, vr: rand(-.8, .8)}); sheet = null; sound.slice(.6); } face.to = 0; st = 'ready'; relFree = false; over = false; }
function letGo(soft) {
  U = 0; creak.set(0);
  if (dr.x > .56 && !soft) {
    shots++; st = 'fly'; T = 0; relFree = true; rel.snap(nockX(dr.x)); rel.kick(-420); rel.to = nockX(0);
    arrow = {x: bowX() + nockX(dr.x) * L.bs, go: false, hitP: false}; dr.stiff = 5200; dr.damp = 60; dr.to = 0; sound.pop(.45);
  } else { dr.to = 0; if (!soft && dr.x > .08) say('Not yet. Keep pulling until it goes light.'); }
}
const canShoot = () => st === 'ready' || st === 'read';
function shoot() { if (st === 'done') { fresh(); say('Another bow, set up differently. Shoot it and see.'); world.wake(); return; } if (!canShoot() || auto || held) return; begin(); auto = .001; dr.stiff = 900; dr.damp = 56; world.wake(); }
function nudge(d) {
  if (!canShoot()) return; const n = clamp(r + d, -7, 7); touched = true; hint = 9;
  if (n === r) { sound.tap(.5); rest.kick(d * 14); world.wake(); return; }
  r = n; rest.to = r; moved += d; sound.tick(1 + r * .03);
  if (st === 'read') say(moved ? `${Math.abs(moved)} click${Math.abs(moved) > 1 ? 's' : ''} ${moved < 0 ? 'left' : 'right'}. Shoot it again.` : 'Back where it was. The hole won\u2019t change.');
  else if (!shots) say('Shoot it first. The paper tells you where the rest goes.');
  world.wake();
}
function verdict() {
  const e = err(), side = e > 0 ? 'left' : 'right', a = Math.abs(e);
  if (!e) return;
  const p = sheet.prev;
  if (p === e) say(`Same tear. Move the rest ${side}, toward it.`);
  else if (p && Math.sign(p) !== Math.sign(e)) say(`Too far. Now it tears ${side}, so come back ${side}.`);
  else if (a >= 3) say(`Long tear to the ${side}. Move the rest ${side}.`);
  else if (a === 2) say(`Closer. Still tears ${side}, so go ${side} again.`);
  else say(`Almost. One click ${side}.`);
}
function win() {
  st = 'done'; T = 0; bface.to = 1; away.to = 1; if (!best || shots < best) best = shots;
  setTimeout(() => sound.ring(.75), 120); swing.kick(.8);
  say(shots <= 1 ? 'Clean on the first shot. Leave that bow alone.' : shots === 2 ? 'Clean hole in two shots. You read that tear right.' : shots === 3 ? 'Clean hole in three. That bow is set up right.' : shots <= 5 ? `Clean hole in ${shots} shots. Worth the arrows.` : `${shots} shots, and it\u2019s clean. Patience is most of the job.`);
  $('hand').hidden = false; $('fire').textContent = 'Tune another bow'; $('rl').hidden = $('rr').hidden = true;
  scraps.burst(26, i => ({x: L.end.bx, y: L.F, vx: rand(-330, 200) * L.bs, vy: rand(-520, -120) * L.bs, fade: .75, gravity: 620, drag: 1.4, c: [C.orange, C.yellow, C.blue, C.paper][i % 4], s: rand(5, 11) * L.bs}));
}
let lastE = null;
function step(dt) {
  let live = false; T += dt;
  if (auto) { auto += dt; const a = auto; U = a < .85 ? .74 * (1 - Math.pow(1 - a / .85, 1.7)) : a < 1.05 ? .74 + (a - .85) : 1; if (a > 1.45) { auto = 0; letGo(); } live = true; }
  if (held === 'string' || auto) { dr.to = pullS(U); if (dr.x > .5 && dr.x < .72 && !calm) dr.x += rand(-.0022, .0022);
    const heavy = dr.x < .6 ? dr.x : .1; creak.set(clamp(Math.abs(dr.v) * .25, 0, 1) * (.3 + heavy), .8 + dr.x * 1.1);
    if (dr.x > .9 && !over) { over = true; sound.tap(.55); Play.buzz(12); say(auto ? 'Heavy, then light. Now let it go.' : 'Feel it go light? Let go.'); } else if (dr.x > .3 && dr.x < .55 && !over) say('Heavy here. Keep pulling.');
    if (dr.x < .6) over = false; live = true; }
  if (st === 'ready' && !held && !auto && !touched && !calm && hint < 4) { hint += dt; const q = hint % 2; dr.to = q > .9 && q < 1.5 ? .13 : 0; live = true; } else if (!held && !auto && !touched) dr.to = 0;
  live = dr.step(dt) || live; live = buzzS.step(dt) || live;
  if (arrow) { live = true;
    if (!arrow.go) { arrow.x = bowX() + nockX(dr.x) * L.bs; if (dr.x < .06) { arrow.go = true; say('Through the paper. Look at the hole.'); buzzS.kick(1500); sound.slice(1.25); dr.x = 0; dr.v = 0; } }
    else { arrow.x += L.v * dt; const tip = arrow.x + L.len * L.bs;
      if (!arrow.hitP && tip > L.px) { arrow.hitP = true; swing.kick(.55); sheet = {e: err(), prev: lastE, seed: 1 + Math.floor(rand(1, 1e6)), p: 0}; lastE = err(); scraps.burst(10, () => ({x: L.px + 4, y: L.F, vx: rand(30, 380) * L.bs, vy: rand(-240, 60) * L.bs, fade: 1.1, gravity: 420, drag: 2.4, c: '#fff', s: rand(3, 7) * L.bs})); }
      if (tip > L.bx + 14 * L.bs) { stuck.push({e: err(), y: err() ? rand(-15, 15) : 0, rot: rand(-.5, .5)}); if (stuck.length > 9) stuck.shift(); arrow = null; jolt.kick(190); quiver.snap(0); quiver.kick(16); sound.thud(1.1); Play.buzz(20); world.stop(60); T = 0; tp = 0; }
    } }
  else if (st === 'fly' && T > .42) { st = 'tear'; face.to = 1; T = 0; }
  else if (st === 'fly') live = true;
  if (st === 'tear') { live = true;
    if (face.x > .82) { tp += dt / 1.15; const q = clamp(tp, 0, 1); sheet.p = q < 1 ? 1 - Math.pow(1 - q, 2.2) : 1; rip.set(q < .9 && sheet.e ? .5 * (1 - q) + .12 : 0, .7 + q);
      if (q >= 1 && !sheet.cut) { sheet.cut = true; sound.tap(1.5); if (sheet.e) { swing.kick(.16); } }
      if (tp > 1.35) { rip.set(0); moved = 0; if (sheet.e) { st = 'read'; verdict(); } else win(); } } }
  for (const s of [swing, face, bface, jolt, quiver, rest, away, bin]) live = s.step(dt) || live;
  if (relFree) live = rel.step(dt) || live; if (relFree && !held && !auto && Math.abs(rel.x - rel.to) < 1) relFree = false;
  for (let i = fall.length - 1; i >= 0; i--) { const f = fall[i]; f.v += 1500 * dt; f.y += f.v * dt; f.r += f.vr * dt; live = true; if (f.y > L.h) fall.splice(i, 1); }
  live = scraps.step(dt) || live;
  return live;
}

/* ---------- drawing ---------- */
const line = (c, x0, y0, x1, y1, w, s) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
function smooth(c, P) { const n = P.length; c.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); }
const RISER = [[42, -164], [40, -128], [31, -104], [37, -70], [40, -44], [30, -16], [20, 14], [19, 50], [25, 78], [33, 106], [40, 130], [42, 164], [12, 164], [6, 140], [2, 112], [-3, 94], [-20, 84], [-12, 64], [-10, 42], [-21, 22], [-10, 8], [8, 2], [16, -18], [15, -50], [8, -78], [4, -108], [8, -138], [12, -164]];
const HOLES = [[[17, -148], [31, -146], [29, -122], [16, -118]], [[12, -108], [25, -104], [28, -80], [17, -76]], [[21, -66], [32, -64], [31, -36], [24, -32]], [[6, 100], [18, 88], [26, 112], [12, 122]], [[14, 130], [30, 126], [33, 148], [17, 150]]];
const CAM = Array.from({length: 40}, (_, i) => { const a = i / 40 * TAU, q = 25 + 11 * Math.cos(a - .5) + 3 * Math.cos(2 * a); return [Math.cos(a) * q, Math.sin(a) * q]; });
const axle = s => [lerp(-60, -72, s), lerp(198, 164, s)];
function camPts(ax, ay, th, flip) { const c = Math.cos(th), s = Math.sin(th); return CAM.map(([x, y]) => [ax + x * c - y * s, ay + flip * (x * s + y * c)]); }
function bow(c, flat) {
  const s = clamp(dr.x, 0, 1.05), [ax, ay] = axle(s), th = 2.5 - s * 3.5, nx = nockX(dr.x) + buzzS.x * .5;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const strings = [];
  // limbs
  for (const f of [-1, 1]) {
    const P = camPts(ax, -f * ay * -1, th, f);
    let bestA = null, bp = null; for (const q of P) { const a = Math.atan2(q[0] - nx, Math.abs(q[1])); if (bestA === null || a < bestA) { bestA = a; bp = q; } } strings.push(bp);
    const y0 = f * 150, y1 = f * ay, cx = lerp(20, 2, s), cy = f * lerp(188, 176, s);
    c.beginPath(); c.moveTo(38, y0); c.quadraticCurveTo(cx + 12, cy + f * 9, ax, y1 + f * 6); c.lineTo(ax, y1 - f * 5); c.quadraticCurveTo(cx, cy - f * 8, 14, y0 - f * 4); c.closePath();
    if (flat) c.fillStyle = '#000'; else { const q = c.createLinearGradient(0, y0 - f * 10, 0, y1 + f * 12); q.addColorStop(0, '#15140f'); q.addColorStop(.5, f < 0 ? '#565c60' : '#33373a'); q.addColorStop(1, '#101010'); c.fillStyle = q; } c.fill();
    if (!flat) { c.strokeStyle = f < 0 ? 'rgba(214,222,226,.75)' : 'rgba(170,178,182,.35)'; c.lineWidth = 1.3; c.beginPath(); if (f < 0) { c.moveTo(38, y0); c.quadraticCurveTo(cx + 12, cy + f * 9, ax, y1 + f * 6); } else { c.moveTo(14, y0 - f * 4); c.quadraticCurveTo(cx, cy - f * 8, ax, y1 - f * 5); } c.stroke();
      c.save(); c.translate(lerp(-14, -24, s), f * lerp(183, 171, s)); c.rotate(f * lerp(-.42, -.08, s)); c.fillStyle = C.orange; c.fillRect(-9, -1.6, 20, 3.2); c.restore(); }
  }
  // cables cross from each cam to the far axle
  if (!flat) { line(c, ax + 9, -ay, ax + 4, ay, 1.7, '#0f0e0c'); line(c, ax + 9, -ay, ax + 4, ay, .6, '#8b8577'); line(c, ax + 4, -ay, ax + 10, ay, 1.7, '#0f0e0c'); line(c, 10, 34, ax + 4, 38, 5, '#1c1b19'); line(c, 10, 32.6, ax + 6, 36.6, 1.1, '#8d9599'); c.fillStyle = C.blue; c.beginPath(); c.roundRect(ax - 1, 30, 15, 15, 4); c.fill(); }
  // riser
  c.beginPath(); smooth(c, RISER); HOLES.forEach(h => smooth(c, h));
  if (flat) c.fillStyle = '#000'; else { const q = c.createLinearGradient(-16, 0, 44, 0); q.addColorStop(0, '#50575b'); q.addColorStop(.34, '#24272a'); q.addColorStop(.72, '#17181a'); q.addColorStop(1, '#4e565a'); c.fillStyle = q; } c.fill('evenodd');
  if (!flat) {
    c.save(); c.translate(-.8, -1); c.strokeStyle = 'rgba(200,210,215,.5)'; c.lineWidth = 1.2; c.stroke(); c.restore();
    c.fillStyle = '#6a5136'; c.beginPath(); smooth(c, [[-18, 20], [-6, 12], [4, 30], [3, 60], [2, 86], [-18, 84], [-8, 62], [-6, 42]]); c.fill(); c.strokeStyle = 'rgba(255,225,180,.4)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-12 + i * 3.4, 24 + i * 3); c.quadraticCurveTo(-4 + i * 2, 50, -10 + i * 3.4, 80); c.stroke(); }
    for (const [x, y] of [[26, -156], [26, 156], [8, 96], [34, -24]]) { c.fillStyle = '#0c0c0c'; c.beginPath(); c.arc(x, y, 4.6, 0, TAU); c.fill(); c.fillStyle = '#b7c0c4'; c.beginPath(); c.arc(x - .7, y - .8, 2.8, 0, TAU); c.fill(); }
  }
  // sight and stabiliser
  const K = flat ? '#000' : 0;
  line(c, 34, -52, 78, -52, 5, K || '#202224'); c.fillStyle = K || '#17181a'; c.beginPath(); c.roundRect(74, -76, 12, 46, 5); c.fill();
  line(c, 32, 108, 104, 108, 7, K || '#1d1f21'); c.fillStyle = K || '#101112'; c.beginPath(); c.roundRect(100, 97, 24, 22, 5); c.fill();
  if (!flat) { line(c, 38, -53.6, 74, -53.6, 1, '#a9b2b6'); line(c, 36, 105.6, 100, 105.6, 1.4, '#a9b2b6'); line(c, 77, -72, 77, -36, 1.2, '#87908f'); c.fillStyle = C.yellow; c.fillRect(106, 97, 4, 22); }
  // cams
  [-1, 1].forEach(f => {
    const P = camPts(ax, f * ay, th, f); c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath();
    c.save(); c.translate(ax, f * ay); c.scale(1, f); c.rotate(th); for (const [x, y, rr] of [[18, 9, 9.5], [15, -11, 6.5], [-13, -9, 5], [-11, 10, 4.5]]) { c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU, true); } c.restore();
    if (flat) c.fillStyle = '#000'; else { const q = c.createLinearGradient(ax - 20, f * ay - 34, ax + 20, f * ay + 34); q.addColorStop(0, '#7a8489'); q.addColorStop(.3, '#33383b'); q.addColorStop(1, '#0f1011'); c.fillStyle = q; } c.fill('evenodd');
    if (!flat) { c.strokeStyle = '#0a0a0a'; c.lineWidth = 3; c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.stroke(); c.strokeStyle = 'rgba(205,214,218,.8)'; c.lineWidth = 1; c.stroke();
      c.save(); c.translate(ax, f * ay); c.scale(1, f); c.rotate(th); c.fillStyle = C.yellow; c.beginPath(); c.ellipse(0, 0, 9, 7, 0, 0, TAU); c.fill(); c.fillRect(0, -2.6, 25, 5.2); c.restore(); c.fillStyle = '#1b1814'; c.beginPath(); c.arc(ax, f * ay, 3.6, 0, TAU); c.fill(); }
  });
  // string
  c.lineWidth = flat ? 3 : 2.6; c.strokeStyle = flat ? '#000' : '#e9e2cf'; c.beginPath(); c.moveTo(strings[0][0], strings[0][1]); c.lineTo(nx, 0); c.lineTo(strings[1][0], strings[1][1]); c.stroke();
  if (!flat) { c.lineWidth = 3.6; c.strokeStyle = C.orange; const a = strings[0], b = strings[1]; for (const q of [a, b]) { c.beginPath(); c.moveTo(lerp(nx, q[0], .55), lerp(0, q[1], .55)); c.lineTo(lerp(nx, q[0], .62), lerp(0, q[1], .62)); c.stroke(); } c.strokeStyle = '#1b1814'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(lerp(nx, a[0], .09), lerp(0, a[1], .09)); c.lineTo(nx, 0); c.lineTo(lerp(nx, b[0], .09), lerp(0, b[1], .09)); c.stroke(); }
}
function release(c, x, flat, ghost) { // the orange handle the visitor pulls
  c.save(); c.translate(x, 0); if (ghost) c.globalAlpha = ghost;
  if (!ghost) { line(c, -1, -4, -9, 0, 2.4, flat ? '#000' : '#cbbf9f'); line(c, -1, 4, -9, 0, 2.4, flat ? '#000' : '#cbbf9f'); }
  c.beginPath(); c.roundRect(-42, -6, 34, 12, 5); if (ghost) { c.strokeStyle = C.orange; c.lineWidth = 2; c.setLineDash([5, 5]); c.stroke(); } else { const q = c.createLinearGradient(0, -6, 0, 6); q.addColorStop(0, '#79848a'); q.addColorStop(.3, '#f3f6f7'); q.addColorStop(.6, '#8f999e'); q.addColorStop(1, '#4a5357'); c.fillStyle = flat ? '#000' : q; c.fill(); }
  c.beginPath(); const X = -58, Y = 40; c.moveTo(X + 16, -Y + 4); c.quadraticCurveTo(X + 8, -Y - 6, X - 2, -Y + 2); c.quadraticCurveTo(X - 9, 0, X - 2, Y - 2); c.quadraticCurveTo(X + 8, Y + 6, X + 16, Y - 4);
  for (const y of [24, 8, -8, -24]) c.quadraticCurveTo(X + (y === 24 || y === -24 ? 8 : 9), y + 3, X + 17, y - (y > 0 ? 7 : 8)); c.closePath();
  if (ghost) c.stroke(); else { const q = c.createLinearGradient(X - 9, 0, X + 17, 0); q.addColorStop(0, '#b23405'); q.addColorStop(.28, '#ff8b58'); q.addColorStop(.5, C.orange); q.addColorStop(1, '#a42e03'); c.fillStyle = flat ? '#000' : q; c.fill(); if (!flat) { c.strokeStyle = 'rgba(70,18,0,.7)'; c.lineWidth = 1.2; c.stroke(); line(c, X + 1, -Y + 8, X - 2.5, Y - 14, 1.8, 'rgba(255,225,205,.75)'); } }
  c.restore();
}
function shaft(c, x, y, len, a, z) { // an arrow from the side, nock at x
  c.save(); c.translate(x, y); c.rotate(a); c.scale(z, z); len /= z; c.lineCap = 'butt';
  c.fillStyle = '#2478b3'; c.beginPath(); c.moveTo(16, 2); c.quadraticCurveTo(22, 11, 38, 11); c.lineTo(62, 2); c.fill();
  const q = c.createLinearGradient(0, -4, 0, 4); q.addColorStop(0, '#3b4043'); q.addColorStop(.3, '#c8d0d3'); q.addColorStop(.5, '#2a2c2d'); q.addColorStop(1, '#0c0b0a'); c.fillStyle = q; c.fillRect(8, -3.4, len - 22, 6.8);
  c.fillStyle = C.yellow; c.fillRect(68, -3.4, 7, 6.8);
  c.fillStyle = C.orange; c.beginPath(); c.moveTo(14, -2); c.quadraticCurveTo(20, -17, 38, -18); c.lineTo(46, -17); c.lineTo(64, -2); c.fill(); line(c, 20, -10, 36, -16.6, 1.3, '#ffc7ab');
  c.fillStyle = C.orange; c.beginPath(); c.roundRect(-3, -4, 13, 8, 2); c.fill(); c.fillStyle = '#5a1a03'; c.fillRect(-3, -1.2, 6, 2.4);
  const m = c.createLinearGradient(0, -5, 0, 5); m.addColorStop(0, '#77828a'); m.addColorStop(.3, '#fff'); m.addColorStop(1, '#59636a'); c.fillStyle = m; c.beginPath(); c.moveTo(len - 16, -4.4); c.lineTo(len - 7, -4.2); c.quadraticCurveTo(len - 3, -2.5, len, 0); c.quadraticCurveTo(len - 3, 2.5, len - 7, 4.2); c.lineTo(len - 16, 4.4); c.fill(); c.restore();
}
function tube(c, x0, y0, x1, y1, w) { c.lineCap = 'round'; line(c, x0, y0, x1, y1, w, '#8d6a00'); line(c, x0 - w * .06, y0 - w * .08, x1 - w * .06, y1 - w * .08, w * .8, '#f2bd00'); line(c, x0 - w * .14, y0 - w * .16, x1 - w * .14, y1 - w * .16, w * .42, C.yellow); line(c, x0 - w * .2, y0 - w * .24, x1 - w * .2, y1 - w * .24, w * .13, '#fff6c0'); }
function frame(c, flat) {
  const k = lerp(L.pk, 1, face.x), s = lerp(L.ps, L.end.ps, away.x), b = .2 * (1 - k), hw = L.pw / 2, hh = L.ph / 2, x = lerp(L.px, L.end.px, away.x), q = (X, Y) => [X * k * s, Y * s + b * X * s];
  const A = q(-hw, -hh), B = q(hw, -hh), D = q(hw, hh), E = q(-hw, hh), tw = 13 * (L === TALL ? .72 : 1);
  c.save(); c.translate(x, 6); c.rotate(swing.x * .12); c.translate(0, L.F - 6);
  if (flat) { c.fillStyle = '#000'; c.beginPath(); [A, B, D, E].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.fill(); c.restore(); return; }
  for (const p of [A, B]) { c.setLineDash([5, 3]); line(c, p[0], p[1], p[0] * .92, 6 - L.F, 3, '#0f0e0c'); c.setLineDash([4, 4]); line(c, p[0] - .8, p[1], p[0] * .92 - .8, 6 - L.F, 1.4, '#aab2b5'); c.setLineDash([]); }
  c.save(); c.transform(k * s, b * s, 0, s, 0, 0);
  const pg = c.createLinearGradient(-hw, -hh, hw * .5, hh); pg.addColorStop(0, '#fbfcf8'); pg.addColorStop(.55, '#eceee7'); pg.addColorStop(1, '#cfd2c8'); c.fillStyle = pg; c.fillRect(-hw, -hh, hw * 2, hh * 2);
  c.strokeStyle = 'rgba(43,38,32,.07)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-hw, -hh * .33); c.lineTo(hw, -hh * .33); c.moveTo(-hw, hh * .36); c.lineTo(hw, hh * .36); c.stroke();
  if (k < .9) { c.fillStyle = `rgba(43,38,32,${.14 * (1 - k)})`; c.fillRect(-hw, -hh, hw * 2, hh * 2); }
  if (sheet) { const z = TZ(); c.save(); const ve = clamp(sheet.e, -4.6, 4.6); c.translate(ve * 10.5 * z, 0); const t = tear(c, ve, st === 'fly' ? 0 : sheet.p, sheet.seed, z);
    if (st === 'tear' && face.x > .8) { const q = clamp((tp - 1) / .3, 0, 1), z2 = z * (1.45 - .45 * sheet.p) * (1 - q * .75); if (q < 1) { c.globalAlpha = 1 - q * q; tailOn(c, t * sheet.p, 0, z2); c.globalAlpha = 1; } }
    if (sheet.cut && sheet.e && (st === 'read')) note(c, t, z); c.restore(); }
  c.restore();
  tube(c, A[0], A[1], E[0], E[1], tw); tube(c, B[0], B[1], D[0], D[1], tw); tube(c, E[0], E[1], D[0], D[1], tw); tube(c, A[0], A[1], B[0], B[1], tw);
  for (const p of [A, B, D, E]) { c.fillStyle = '#5b646a'; c.beginPath(); c.arc(p[0], p[1], tw * .3, 0, TAU); c.fill(); c.fillStyle = '#e6ebed'; c.beginPath(); c.arc(p[0] - .7, p[1] - .8, tw * .16, 0, TAU); c.fill(); }
  c.restore();
}
function note(c, t, z) { // pencil marks on the sheet
  const f = L === TALL ? 15 : 21, y = L.ph * .36; c.fillStyle = '#4b4238'; c.strokeStyle = '#6b6256'; c.lineWidth = 1.3; c.font = `500 ${f}px Khand`; c.textAlign = 'center';
  c.beginPath(); c.moveTo(0, 17 * z); c.lineTo(0, y - f * .85); c.moveTo(t, -40 * z); c.lineTo(t, -y + f * .35); c.stroke();
  c.fillText('point', 0, y); c.fillText('tail', t, -y);
}
function sheetFall(c) { for (const f of fall) { c.save(); c.beginPath(); c.rect(-99, -200, 3000, L.bench + 200); c.clip(); c.translate(L.px, L.F + f.y); c.rotate(f.r * .35); const k = lerp(.55, 1, Math.max(0, face.x)); c.scale(k, 1); c.fillStyle = '#e3e6de'; c.fillRect(-L.pw / 2, -L.ph / 2, L.pw, L.ph); const ve = clamp(f.t.e, -4.6, 4.6); c.translate(ve * 10.5 * TZ(), 0); tear(c, ve, 1, f.t.seed, TZ()); c.restore(); } }
function drawBale(c, flat) {
  const k = lerp(L.bk, 1, bface.x), s = lerp(1, L.end.bs, away.x), x = lerp(L.bx, L.end.bx, away.x) + jolt.x * .5 * L.bs, b = .16 * (1 - k), hw = L.bw / 2, hh = L.bh / 2, d = 74 * L.bs * (1 - k) * s;
  c.save(); c.translate(x, L.F);
  const X = hw * k * s, y0 = -hh * s, y1 = hh * s, sl = b * hw * s;
  if (flat) { c.fillStyle = '#000'; c.fillRect(-X, y0, X * 2 + d, y1 - y0); c.restore(); return; }
  // stand
  const fy = L.bench - L.F; tube(c, -X * .7, y1 - 4, -X * .7 - 8 * L.bs, fy, 11 * L.bs); tube(c, X * .7 + d, y1 - 4, X * .7 + d + 8 * L.bs, fy, 11 * L.bs); tube(c, -X - 10 * L.bs, y1 + 5 * L.bs, X + d + 10 * L.bs, y1 + 5 * L.bs, 11 * L.bs);
  if (d > 1) { const q = c.createLinearGradient(X, 0, X + d, 0); q.addColorStop(0, '#191613'); q.addColorStop(1, '#0e0c0a'); c.fillStyle = q; c.beginPath(); c.moveTo(X, y0 + sl); c.lineTo(X + d, y0 + sl * .4 + 4); c.lineTo(X + d, y1 + sl * .2 - 4); c.lineTo(X, y1 + sl); c.fill(); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let i = 1; i < 9; i++) { const f = i / 9; c.beginPath(); c.moveTo(X, lerp(y0 + sl, y1 + sl, f)); c.lineTo(X + d, lerp(y0 + sl * .4 + 4, y1 + sl * .2 - 4, f)); c.stroke(); } }
  c.save(); c.transform(k * s, b * s, 0, s, 0, 0); c.drawImage(bale, -hw, -hh, L.bw, L.bh); c.restore();
  // arrows already in it
  const u = L.bs, last = stuck.length - 1;
  stuck.forEach((a, i) => { const ax = a.e * -11 * u * k * s, ay = a.y * u * s + b * a.e * -11 * u, out = 150 * u * Math.sqrt(Math.max(0, 1 - k * k)), qv = i === last ? quiver.x : 0;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(ax + 2, ay + 3, 9 * u * Math.max(.4, k) * s, 9 * u * s, 0, 0, TAU); c.fill();
    if (k < .94) shaft2(c, ax, ay, out, qv * .06, u * s);
    if (k > .72) { c.globalAlpha = clamp((k - .72) / .2, 0, 1); line(c, ax, ay, ax + 9 * u * s, ay + 15 * u * s, 8 * u, 'rgba(0,0,0,.3)'); tailOn(c, ax, ay, .92 * u * s * (i === last && st === 'done' ? 1.12 : .86), a.rot); c.globalAlpha = 1; } });
  c.restore();
}
function shaft2(c, x, y, out, a, z) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.rect(-out - 40, -60, out + 40, 120); c.clip(); shaft(c, -out, 0, out + 40, 0, z); c.restore(); }
function rig(c) { // the rest on its slide, seen from behind the bow, with the click knob
  const u = L === TALL ? .74 : 1, w = L.iw, x = L.ix, y = L.iy, sp = L.step, on = canShoot() || st === 'tear';
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(4, 33 * u, w / 2 + 14, 9 * u, 0, 0, TAU); c.fill();
  // knob and its thread
  const kx = w / 2 - 8, turn = rest.x * .9; c.fillStyle = '#3b4246'; c.fillRect(kx - 8, -4 * u, 14, 14 * u); let q = c.createLinearGradient(0, -17 * u, 0, 23 * u); q.addColorStop(0, '#7a3109'); q.addColorStop(.25, '#ff9a6c'); q.addColorStop(.5, C.orange); q.addColorStop(1, '#7e2503'); c.fillStyle = q; c.beginPath(); c.roundRect(kx + 2, -17 * u, 30 * u, 40 * u, 4); c.fill();
  c.strokeStyle = 'rgba(60,14,0,.6)'; c.lineWidth = 1.6; for (let i = 0; i < 12; i++) { const a = ((i / 12 + turn / 6) % 1 + 1) % 1 * Math.PI, yy = 3 * u - Math.cos(a) * 19 * u; c.beginPath(); c.moveTo(kx + 5, yy); c.lineTo(kx + 29 * u, yy); c.stroke(); }
  // block
  const bw = w - 26; q = c.createLinearGradient(0, -10 * u, 0, 34 * u); q.addColorStop(0, '#e4e9ea'); q.addColorStop(.1, '#aab3b7'); q.addColorStop(.6, '#7f898e'); q.addColorStop(1, '#4e575c'); c.fillStyle = q; c.beginPath(); c.roundRect(-w / 2, -10 * u, bw, 44 * u, 4); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .7; const rr = rng(77); c.beginPath(); for (let i = 0; i < 26; i++) { const yy = (-8 + rr() * 34) * u, xx = -w / 2 + rr() * bw * .7; c.moveTo(xx, yy); c.lineTo(xx + bw * .25 * rr() + 14, yy); } c.stroke();
  const cx = -13; // scale centre
  c.fillStyle = '#17130f'; for (let i = -7; i <= 7; i++) c.fillRect(cx + i * sp - .8, 4 * u, 1.7, (i % 7 ? 6 : 10) * u);
  c.font = `700 ${L === TALL ? 13 : 16}px Khand`; c.textAlign = 'left'; c.fillText('LEFT', -w / 2 + 10, 29.5 * u + 1); c.textAlign = 'right'; c.fillText('RIGHT', -w / 2 + bw - 10, 29.5 * u + 1); c.textAlign = 'center'; c.fillText('ARROW REST', cx, 29.5 * u + 1);
  // slider and the round brush rest
  const rx = cx + rest.x * sp; c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(rx - 17 * u, -8 * u, 40 * u, 12 * u);
  q = c.createLinearGradient(rx - 18 * u, 0, rx + 18 * u, 0); q.addColorStop(0, '#5a6165'); q.addColorStop(.35, '#2a2d2f'); q.addColorStop(1, '#101112'); c.fillStyle = q; c.beginPath(); c.roundRect(rx - 18 * u, -14 * u, 36 * u, 16 * u, 3); c.fill(); c.fillRect(rx - 5 * u, -24 * u, 10 * u, 12 * u);
  c.fillStyle = C.orange; c.beginPath(); c.moveTo(rx - 5 * u, 2 * u); c.lineTo(rx + 5 * u, 2 * u); c.lineTo(rx, 10 * u); c.fill();
  c.save(); c.translate(rx, -45 * u); c.strokeStyle = '#0e0f10'; c.lineWidth = 8 * u; c.beginPath(); c.arc(0, 0, 23 * u, 0, TAU); c.stroke(); c.strokeStyle = '#8f999e'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 25 * u, 3.5, 5.7); c.stroke();
  c.strokeStyle = '#3a4a25'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; c.moveTo(Math.cos(a) * 19 * u, Math.sin(a) * 19 * u); c.lineTo(Math.cos(a + .1) * 9 * u, Math.sin(a + .1) * 9 * u); } c.stroke(); c.fillStyle = '#12100d'; c.beginPath(); c.arc(0, 0, 8 * u, 0, TAU); c.fill(); c.fillStyle = C.orange; c.beginPath(); c.arc(0, 0, 5 * u, 0, TAU); c.fill(); c.restore();
  c.restore();
}

function paintBack() {
  bg = off(cv.width, cv.height); const c = bg.getContext('2d'), R = cv.width / W, rr = rng(4242); c.scale(R, R);
  c.fillStyle = '#3a322a'; c.fillRect(0, 0, W, H); const by = OY + L.bench * S;
  // rough-sawn boards
  const bw = L === TALL ? 64 : 118 * S; for (let x = -20, i = 0; x < W; x += bw, i++) { const v = rr() * 16 - 8; c.fillStyle = `rgb(${62 + v},${53 + v},${44 + v * .9})`; c.fillRect(x, 0, bw - 2, by); c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x + bw - 2.5, 0, 2.5, by); c.fillStyle = 'rgba(255,235,205,.07)'; c.fillRect(x, 0, 1.5, by);
    for (let j = 0; j < 26; j++) { const gx = x + rr() * bw, a = rr(); c.strokeStyle = `rgba(${a > .5 ? '15,12,9' : '150,125,95'},${.05 + rr() * .1})`; c.lineWidth = .5 + rr() * 1.4; c.beginPath(); c.moveTo(gx, 0); c.bezierCurveTo(gx + rr() * 8 - 4, by * .3, gx + rr() * 8 - 4, by * .6, gx + rr() * 6 - 3, by); c.stroke(); }
    if (rr() > .35) { const kx = x + bw * (.3 + rr() * .4), ky = by * rr(); c.fillStyle = 'rgba(18,13,9,.55)'; c.beginPath(); c.ellipse(kx, ky, 4, 7, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(18,13,9,.25)'; c.lineWidth = 1; for (let j = 1; j < 4; j++) { c.beginPath(); c.ellipse(kx, ky, 4 + j * 3, 7 + j * 6, 0, 0, TAU); c.stroke(); } } }
  // lamp light on the wall, dark corners
  const lx = OX + (L === TALL ? 240 : 800) * S, ly = OY + L.F * S * .6, lg = c.createRadialGradient(lx, ly, 10, lx, ly, W * (L === TALL ? .95 : .55)); lg.addColorStop(0, 'rgba(255,226,176,.40)'); lg.addColorStop(.35, 'rgba(255,214,160,.16)'); lg.addColorStop(.7, 'rgba(20,16,12,.12)'); lg.addColorStop(1, 'rgba(14,11,8,.62)'); c.fillStyle = lg; c.fillRect(0, 0, W, by);
  // window: dusk over the fields
  c.save(); c.translate(OX, OY); c.scale(S, S); const [wx, wy, ww, wh] = L.win; c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip(); const sk = c.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#22384c'); sk.addColorStop(.42, '#4f7388'); sk.addColorStop(.66, '#d79a5e'); sk.addColorStop(.72, '#e9b06c'); c.fillStyle = sk; c.fillRect(wx, wy, ww, wh);
  c.fillStyle = '#3d4a33'; c.beginPath(); c.moveTo(wx, wy + wh * .74); c.quadraticCurveTo(wx + ww * .4, wy + wh * .64, wx + ww, wy + wh * .73); c.lineTo(wx + ww, wy + wh); c.lineTo(wx, wy + wh); c.fill();
  c.fillStyle = '#1c1c17'; const bx = wx + ww * .58, bb = wy + wh * .72, m = ww / 150; c.fillRect(bx, bb - 20 * m, 34 * m, 20 * m); c.beginPath(); c.moveTo(bx - 3 * m, bb - 19 * m); c.lineTo(bx + 7 * m, bb - 31 * m); c.lineTo(bx + 27 * m, bb - 31 * m); c.lineTo(bx + 37 * m, bb - 19 * m); c.fill(); c.fillRect(bx + 39 * m, bb - 37 * m, 11 * m, 37 * m); c.beginPath(); c.arc(bx + 44.5 * m, bb - 37 * m, 5.5 * m, Math.PI, 0); c.fill();
  c.fillStyle = '#28301f'; c.beginPath(); c.moveTo(wx, wy + wh * .86); c.quadraticCurveTo(wx + ww * .5, wy + wh * .76, wx + ww, wy + wh * .9); c.lineTo(wx + ww, wy + wh); c.lineTo(wx, wy + wh); c.fill(); c.strokeStyle = 'rgba(210,190,120,.25)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(wx + ww * .5 + (i - 4) * 5 * m, wy + wh * .81); c.lineTo(wx + ww * .5 + (i - 4) * 34 * m, wy + wh); c.stroke(); } c.restore();
  const fw = 10 * (L === TALL ? .6 : 1); c.lineCap = 'butt'; c.strokeStyle = '#17130f'; c.lineWidth = fw + 4; c.strokeRect(wx, wy, ww, wh); c.strokeStyle = '#85745c'; c.lineWidth = fw; c.strokeRect(wx, wy, ww, wh); line(c, wx + ww / 2, wy, wx + ww / 2, wy + wh, fw * .55, '#6f604c'); line(c, wx, wy + wh / 2, wx + ww, wy + wh / 2, fw * .55, '#6f604c'); c.fillStyle = '#9b886c'; c.fillRect(wx - fw * 1.6, wy + wh + fw * .3, ww + fw * 3.2, fw);
  c.restore();
  // bench
  const bg2 = c.createLinearGradient(0, by, 0, H); bg2.addColorStop(0, '#9a7d58'); bg2.addColorStop(.05, '#86694a'); bg2.addColorStop(.5, '#5b4632'); bg2.addColorStop(1, '#3a2d21'); c.fillStyle = bg2; c.fillRect(0, by, W, H - by); c.fillStyle = 'rgba(255,232,195,.4)'; c.fillRect(0, by, W, 1.5);
  for (let i = 0; i < 130; i++) { const y = by + 4 + rr() * (H - by), x = rr() * W; c.strokeStyle = `rgba(${rr() > .5 ? '25,17,10' : '190,155,110'},${.08 + rr() * .14})`; c.lineWidth = .6 + rr() * 1.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 90, y + rr() * 5 - 2, x + 60 + rr() * 260, y + rr() * 3); c.stroke(); }
  // rail above
  const ry = OY - 4 * S, rh = 15 * Math.max(.8, S); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, ry + rh, W, 9); const yg = c.createLinearGradient(0, ry, 0, ry + rh); yg.addColorStop(0, '#fff0a0'); yg.addColorStop(.25, C.yellow); yg.addColorStop(.7, '#e6b300'); yg.addColorStop(1, '#8d6a00'); c.fillStyle = yg; c.fillRect(0, ry, W, rh);
  // target face
  bale = off(L.bw * S * R * 1.3, L.bh * S * R * 1.3); const b = bale.getContext('2d'); b.scale(bale.width / 262, bale.height / (262 * L.bh / L.bw)); const bh = 262 * L.bh / L.bw; b.fillStyle = '#2a2622'; b.fillRect(0, 0, 262, bh); for (let i = 0; i < 40; i++) { b.fillStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 240 : 0},${i % 2 ? 220 : 0},.05)`; b.fillRect(0, i * bh / 40, 262, bh / 80); }
  b.save(); b.translate(131, bh / 2); b.fillStyle = 'rgba(0,0,0,.4)'; b.fillRect(-109, -107, 222, 222); b.fillStyle = '#f2f3ec'; b.fillRect(-112, -112, 222, 222); for (const [q, f] of [[102, '#211d19'], [80, C.blue], [58, '#d8431a'], [34, C.yellow]]) { b.fillStyle = f; b.beginPath(); b.arc(0, 0, q, 0, TAU); b.fill(); b.strokeStyle = q === 102 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.35)'; b.lineWidth = 1; b.beginPath(); b.arc(0, 0, q - 11, 0, TAU); b.stroke(); } b.fillStyle = '#211d19'; b.fillRect(-4, -.7, 8, 1.4); b.fillRect(-.7, -4, 1.4, 8);
  const old = rng(9); for (let i = 0; i < 46; i++) { const a = old() * TAU, q = 20 + old() * 78; b.fillStyle = 'rgba(10,8,6,.75)'; b.beginPath(); b.arc(Math.cos(a) * q, Math.sin(a) * q, 1.3 + old(), 0, TAU); b.fill(); } b.restore(); const sg = b.createLinearGradient(0, 0, 90, bh); sg.addColorStop(0, 'rgba(255,240,210,.16)'); sg.addColorStop(1, 'rgba(0,0,0,.28)'); b.fillStyle = sg; b.fillRect(0, 0, 262, bh);
  sh = off(Math.ceil(W / 4), Math.ceil(H / 4)); shg = sh.getContext('2d');
}
const inBow = (c, fn) => { c.save(); c.translate(bowX(), L.F); c.scale(L.bs, L.bs); fn(); c.restore(); };
const handleX = () => relFree ? rel.x : nockX(dr.x);
function draw() {
  if (!g || !bg) return; g.drawImage(bg, 0, 0, W, H);
  shg.setTransform(1, 0, 0, 1, 0, 0); shg.clearRect(0, 0, sh.width, sh.height); shg.setTransform(S / 4, 0, 0, S / 4, OX / 4, OY / 4); inBow(shg, () => { bow(shg, true); release(shg, handleX(), true); }); frame(shg, true); drawBale(shg, true);
  g.save(); g.beginPath(); g.rect(0, OY + 12 * S, W, (L.bench - 12) * S); g.clip(); g.globalAlpha = .42; g.drawImage(sh, 20 * S * L.bs, 24 * S * L.bs, W, H); g.restore();
  g.save(); g.beginPath(); g.rect(0, OY - 4 * S, W, H); g.clip(); g.translate(OX, OY); g.scale(S, S);
  if (bface.x > .02) { const q = g.createRadialGradient(L.end.bx, L.F, 20, L.end.bx, L.F, 330 * L.bs); q.addColorStop(0, `rgba(255,226,170,${.34 * clamp(bface.x, 0, 1)})`); q.addColorStop(1, 'rgba(255,226,170,0)'); g.fillStyle = q; g.fillRect(L.end.bx - 340, 0, 680, L.bench); }
  drawBale(g);
  const fly = arrow && arrow.go, ay = L.F;
  if (fly) { g.save(); g.beginPath(); g.rect(L.px, 0, L.w, L.h); g.clip(); shaft(g, arrow.x, ay, L.len * L.bs, 0, L.bs); g.restore(); }
  // stand for the bow
  const bx = bowX() + 22 * L.bs; tube(g, bx, L.F + 62 * L.bs, bx, L.bench + 4, 17 * L.bs); g.fillStyle = '#17130f'; g.fillRect(bx - 48 * L.bs, L.bench - 3, 96 * L.bs, 9 * L.bs); g.fillStyle = '#6f787d'; g.fillRect(bx - 48 * L.bs, L.bench - 4, 96 * L.bs, 3);
  frame(g); sheetFall(g);
  if (fly) { g.save(); g.beginPath(); g.rect(-400, 0, L.px + 400, L.h); g.clip(); shaft(g, arrow.x, ay, L.len * L.bs, 0, L.bs); if (!calm) { g.globalAlpha = .35; line(g, arrow.x - 190 * L.bs, ay, arrow.x, ay, 5 * L.bs, '#fff3dc'); } g.restore(); }
  inBow(g, () => {
    if (!touched && !held) { const gp = L.push / L.bs, x0 = nockX(0) - 74, x1 = nockX(1) - 44 + gp; g.save(); g.setLineDash([3, 8]); line(g, x0, 0, x1, 0, 3, 'rgba(255,150,100,.95)'); g.restore(); release(g, nockX(1) + 4 + gp, false, .85); }
    if (!arrow || !arrow.go) { const show = st !== 'fly' && st !== 'tear' && st !== 'done'; if (show || (arrow && !arrow.go)) { g.save(); if (L.aside) g.globalAlpha = clamp(1 - face.x * 1.6, 0, 1); shaft(g, nockX(dr.x), 0, L.len, 0, 1); g.restore(); } }
    bow(g); g.fillStyle = C.orange; g.beginPath(); g.roundRect(0, 4, 17, 6, 2); g.fill(); line(g, 9, 9, 14, 20, 4, '#1a1a1a');
    release(g, handleX());
  });
  rig(g);
  scraps.draw(g, (c, b) => { c.fillStyle = b.c; c.beginPath(); c.moveTo(-b.s, b.s * .4); c.quadraticCurveTo(-b.s * .3, -b.s * .7, b.s, b.s * .4); c.closePath(); c.fill(); });
  g.restore();
}
const world = loop(cv, step, draw);
canvas(cv, (c, w, h) => { g = c; W = w; H = h; L = w < 821 ? TALL : WIDE; const t = $('slot'), top = t.offsetTop, hh = t.offsetHeight; S = Math.min(w / L.w, hh / L.h) || 1; OX = (w - L.w * S) / 2; OY = top + 6 + Math.max(0, hh - 6 - L.h * S) * .4; if (!relFree) rel.snap(nockX(0)); paintBack(); draw(); world.wake(); });
new ResizeObserver(() => { const t = $('slot'); if (!g) return; const hh = t.offsetHeight, s = Math.min(W / L.w, hh / L.h); if (Math.abs(s - S) > .004 || Math.abs(t.offsetTop + 6 + Math.max(0, hh - 6 - L.h * s) * .4 - OY) > 1) { S = s; OX = (W - L.w * S) / 2; OY = t.offsetTop + 6 + Math.max(0, hh - 6 - L.h * S) * .4; paintBack(); draw(); } }).observe($('slot'));

drag(cv, {
  start(p) { if (!canShoot() || auto) return false; const x = (p.x - OX) / S, y = (p.y - OY) / S;
    if (y > L.bench - 34 * L.bs && Math.abs(x - L.ix) < L.iw / 2 + 40) { held = 'rest'; r0 = r; return; }
    if (y < 0 || y > L.bench + 10 || x > L.bow + 110 * L.bs) return false;
    held = 'string'; U = 0; dr.stiff = 900; dr.damp = 56; world.wake(); },
  move(p) { if (held === 'rest') { const n = clamp(r0 + Math.round(p.dx / S / L.step), -7, 7); while (r !== n) nudge(Math.sign(n - r)); return; }
    U = clamp(-p.dx / Math.max(28, Math.min(S * travel(), p.x - p.dx - 8)) * (L === TALL ? 1.04 : .92), 0, 1.2); if (U > .06 && (st === 'read' || !touched || relFree)) begin(); world.wake(); },
  end(p) { const h = held; held = null; if (h === 'string') letGo(p.cancelled); world.wake(); },
  tap(p) { const x = (p.x - OX) / S, y = (p.y - OY) / S; if (y > L.bench - 34 * L.bs) nudge(x < L.ix - 13 + rest.x * L.step ? -1 : 1); else shoot(); }
});
$('fire').onclick = () => { sound.unlock(); shoot(); }; $('rl').onclick = () => nudge(-1); $('rr').onclick = () => nudge(1); sound.muteButton($('mute'));
cv.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); nudge(k === 'ArrowLeft' ? -1 : 1); } else if ((k === ' ' || k === 'Enter') && !e.repeat) { e.preventDefault(); shoot(); } });
document.fonts.ready.then(() => { draw(); world.wake(); });
window.__game = {get state() { return st; }, get err() { return err(); }, get shots() { return shots; }, get draw() { return dr.x; }};

/* ---------- the long sheet ---------- */
canvas($('roll'), (c, w, h) => {
  const tall = innerWidth < 821, rr = rng(31), n = tall ? [4, 0, -4] : [4, 2, 0, -2, -4]; c.clearRect(0, 0, w, h);
  const edge = new Path2D(); // torn free along one end
  if (tall) { edge.moveTo(0, 6); for (let x = 0; x <= w - 8; x += 6) edge.lineTo(x, 6 + rr() * 7); edge.lineTo(w - 10, h - 14); for (let x = w - 10; x >= 0; x -= 6) edge.lineTo(x, h - 14 + rr() * 6); }
  else { edge.moveTo(w, 4); for (let y = 0; y < 1; y++) edge.lineTo(14, 4); for (let y = 4; y <= h - 18; y += 7) edge.lineTo(8 + rr() * 9, y); edge.lineTo(w, h - 18); } edge.closePath();
  c.save(); c.shadowColor = 'rgba(20,24,10,.55)'; c.shadowBlur = 22; c.shadowOffsetY = 10; c.fillStyle = C.paper; c.fill(edge); c.restore();
  c.save(); c.clip(edge); const q = tall ? c.createLinearGradient(0, 0, 0, h) : c.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, i % 2 ? 'rgba(43,38,32,.035)' : 'rgba(255,255,255,.4)'); c.fillStyle = q; c.fillRect(0, 0, w, h);
  n.forEach((e, i) => { const m = n.length; c.save(); const pad = tall ? 0 : (parseFloat(getComputedStyle($('roll').parentNode.querySelector('ul')).paddingRight) || 0); const a = 150, b = w - pad - 150; if (tall) c.translate(w / 2 + e * 9.5, h * (i + .5) / m - 4); else c.translate(lerp(a, b, i / (m - 1)) + e * 10.5 * clamp(w / 900, 1, 1.6), h / 2 - 8); tear(c, e, 1, 500 + i * 77, tall ? .95 : clamp(w / 900, 1, 1.6)); c.restore(); });
  c.restore();
});

/* ---------- the arrow in parts ---------- */
const svg = $('asvg'), arr = $('arr'), parts = svg.querySelectorAll('[data-p]'), jb = $('join'), mq = matchMedia('(max-width:820px)');
const pose = () => { svg.setAttribute('viewBox', mq.matches ? '-120 0 240 1400' : '0 -120 1400 240'); arr.setAttribute('transform', mq.matches ? 'rotate(90)' : ''); }; pose(); mq.addEventListener('change', pose);
jb.onclick = () => { const on = jb.getAttribute('aria-pressed') !== 'true'; jb.setAttribute('aria-pressed', on); jb.textContent = on ? 'Take it apart again' : 'Put the arrow together'; sound.unlock(); setTimeout(() => sound.tap(on ? 1.2 : .8), on ? 170 : 0); parts.forEach(p => { const [x, y] = p.dataset.p.split(' '); p.style.transform = on ? `translate(${x}px,${y}px)` : ''; }); };
})();
