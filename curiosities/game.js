/* Steam the milk. Everything is in pitcher units (mouth radius = 100) times k. */
(() => {
const {calm, clamp, lerp, rand, spring, loop, canvas, drag, sound, bits, shake, buzz} = Play, $ = s => document.querySelector(s);
const cv = $('#cv'), grip = $('#grip'), say = $('#say'), help = $('#help'), hero = $('.hero'), alcove = $('.alcove'), shelf = $('.shelf'),
  needle = $('#needle'), warmArc = $('#warm'), hint = $('#hint');
const load = n => { const i = new Image(); i.src = 'img/' + n; i.onload = () => world && world.wake(); return i; };
const HS = 158, P2 = Math.PI * 2, S = .55;
let world, g, W = 0, H = 0, k = 1, cx = 0, foot = 0, top = 0, box = [0, 0, 0, 0];
const steelDim = load('steel-dim.webp'), steel = load('steel.webp'), rib = load('ribbons.webp');

/* ---------- the milk: a small height field, lit per pixel ---------- */
const N = 168, mc = document.createElement('canvas'); mc.width = mc.height = N;
const mg = mc.getContext('2d'), im = mg.createImageData(N, N), px = im.data, hgt = new Float32Array(N * N), tint = new Float32Array(N * N);
const R0 = new Float32Array(N * N), RC = new Float32Array(N * N), TC = new Float32Array(N * N), LN = new Float32Array(N * N), RW = new Float32Array(N * N), VX = new Float32Array(N * N), VY = new Float32Array(N * N);
const WX = .2, WY = -.2, CX = -.1, CY = .04;
for (let j = 0, i = 0; j < N; j++) for (let q = 0; q < N; q++, i++) {
  const x = (q + .5) / N * 2 - 1, y = (j + .5) / N * 2 - 1; R0[i] = Math.hypot(x, y); VX[i] = x - CX; VY[i] = y - CY;
  RC[i] = Math.hypot(x - CX, y - CY); TC[i] = Math.atan2(y - CY, x - CX); LN[i] = Math.log(RC[i] + .1); RW[i] = Math.hypot(x - WX, y - WY);
}
const ST = new Float32Array(4096); for (let i = 0; i < 4096; i++) ST[i] = Math.sin(i / 4096 * P2);
const sn = a => ST[(a * 651.8986469 | 0) & 4095], cs = a => ST[((a + 1.5707963) * 651.8986469 | 0) & 4095];
const NZ = 128, nz = new Float32Array(NZ * NZ);
{ const add = (c, amp) => { const b = Array.from({length: c * c}, () => Math.random()), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) { const u = x / NZ * c, v = y / NZ * c, a = u | 0, d = v | 0, s = sm(u - a), t = sm(v - d), n = (p, q) => b[(q % c) * c + p % c];
      nz[y * NZ + x] += amp * (lerp(lerp(n(a, d), n(a + 1, d), s), lerp(n(a, d + 1), n(a + 1, d + 1), s), t) - .5); } };
  add(6, 1); add(13, .55); add(29, .28); }
const noise = (x, y) => { x = x * 34 + 1280; y = y * 34 + 1280; const a = x | 0, b = y | 0, p = a & 127, q = (b & 127) * NZ, p1 = (a + 1) & 127, q1 = ((b + 1) & 127) * NZ, u = x - a, v = y - b, m = nz[q + p] + (nz[q + p1] - nz[q + p]) * u; return m + (nz[q1 + p] + (nz[q1 + p1] - nz[q1 + p]) * u - m) * v; };
const LAMP = [[-.30, -.44], [-.17, -.54], [0, -.58], [.17, -.54], [.30, -.44], [-.09, -.36], [.09, -.36]];
let spin = .08, ph = 0, boil = 0, heave = 0, gloss = .35, tm = 0, lit = 0;
function milk() {
  const rip = clamp(near, 0, 1), T = 2.4, f1 = (tm / T) % 1, f2 = (f1 + .5) % 1, w1 = 1 - Math.abs(f1 * 2 - 1), w2 = 1 - w1;
  for (let i = 0; i < N * N; i++) {
    if (R0[i] > 1.03) continue;
    const r = RC[i], t = TC[i], l = LN[i], rw = RW[i];
    const om = spin * 3.1 / (.28 + r * 1.5), a1 = (f1 - .5) * T * om, a2 = (f2 - .5) * T * om, x = VX[i], y = VY[i];
    const c1 = cs(a1), s1 = sn(a1), c2 = cs(a2), s2 = sn(a2);
    const n = noise(x * c1 + y * s1, y * c1 - x * s1) * w1 + noise(x * c2 + y * s2 + 1.7, y * c2 - x * s2) * w2;
    const env = r * (1.25 - r); 
    let h = -spin * .52 * Math.exp(-r * r * 15) + spin * env * (.30 * sn(2 * t - 6.2 * l * 1.0 - ph * 2) + .13 * sn(3 * t - 10 * l - ph * 3.2 + 1));
    h += rip * .030 * sn(rw * 40 - tm * 34 + 60) * Math.exp(-rw * 3.4) - rip * .16 * Math.exp(-rw * rw * 90);
    h += boil * .20 * noise(VX[i] * 1.9 + tm * .9, VY[i] * 1.9 - tm * .7) + heave * .11 * sn(x * 5 + tm * 5.2 + 40) * cs(y * 4.4 - tm * 3.7 + 40);
    h += n * (.016 + .05 * spin) + Math.max(0, R0[i] - .9) * .9;
    hgt[i] = h; tint[i] = n;
  }
  const lr = lerp(222, 255, lit), lg = lerp(208, 246, lit), lb = lerp(240, 233, lit), dr = lerp(96, 176, lit), dg = lerp(72, 138, lit), db = lerp(128, 142, lit), G = N * .34, sharp = lerp(14, 70, gloss), amp = lerp(26, 190, gloss);
  for (let j = 1, i; j < N - 1; j++) for (let q = 1; q < N - 1; q++) {
    i = j * N + q; const r = R0[i], o = i * 4; if (r > 1.01) { px[o + 3] = 0; continue; }
    const nx = (hgt[i - 1] - hgt[i + 1]) * G, ny = (hgt[i - N] - hgt[i + N]) * G, m = 1 / Math.sqrt(1 + nx * nx + ny * ny), X = nx * m, Y = ny * m;
    let d = .70 + X * -.42 + Y * -.62 + tint[i] * .16 - Math.max(0, r - .72) * .75; d = d < 0 ? 0 : d > 1.12 ? 1.12 : d;
    // chandelier: seven small lamps, seen where the surface tips the right way
    const px_ = (q / N * 2 - 1) * .34 + X * 1.5, py_ = (j / N * 2 - 1) * .34 + Y * 1.5; let sp = 0;
    for (let e = 0; e < 7; e++) { const a = px_ - LAMP[e][0], b = py_ - LAMP[e][1] * .8, z = (a * a + b * b) * sharp; if (z < 5) sp += Math.exp(-z * 2.2); }
    const wn = Math.exp(-((X * 1.5 + (q / N - .5) * .5 + .5) ** 2) * 26) * gloss * 34; sp = Math.min(1, sp) * amp;
    px[o] = dr + (lr - dr) * d + sp + wn * .7; px[o + 1] = dg + (lg - dg) * d + sp * .93 + wn * .6; px[o + 2] = db + (lb - db) * d + sp * .84 + wn; px[o + 3] = r > .985 ? (1.01 - r) * 10200 : 255;
  }
  mg.putImageData(im, 0, 0);
}

/* ---------- state ---------- */
const raise = spring({stiff: 190, damp: 17}), px_ = spring({stiff: 90, damp: 15}), py_ = spring({stiff: 90, damp: 15}), tilt = spring({stiff: 60, damp: 13}), litS = spring({stiff: 14, damp: 7}), needS = spring({x: -62, stiff: 160, damp: 13}), jolt = shake();
raise.snap(4);
let phase = 'rest', held = false, auto = false, warm = 0, good = 0, high = 0, deep = 0, total = 0, clock = 0, near = 0, d = -40, pt = 0, knockT = 9, best = 0, keyT = 0, want = 4, told = '', tellT = 0, fill = 0, glassA = 0, fold = 0, twinkle = 0, puffT = 0, wob = 0;
const drops = bits(90), bub = [], puffs = [];
const level = () => 26 - 17 * warm, ideal = () => 44 - 17 * warm;
const hiss = sound.rub(5200, .45), tear = sound.rub(2300, 1.4), spit = sound.rub(1500, .9), groan = sound.rub(118, 7), gurgle = sound.rub(420, 3);
const hush = () => { hiss.set(0); tear.set(0); spit.set(0); groan.set(0); };
const tell = (t, force) => { if (t === told || (!force && clock < tellT)) return; told = t; say.textContent = t; tellT = clock + 1.5; };
const label = t => { if (help.textContent !== t) help.textContent = t; };
function start() { if (phase !== 'rest') return; phase = 'steam'; hero.classList.add('played'); clock = 0; tellT = 0; sound.unlock(); sound.tick(.7); tell(auto ? 'Hear it? Right at the surface, it tears like paper.' : 'Find the spot where it hisses softly.', true); label(auto ? 'Let me hold it' : 'Steam it for me'); }
function setRaise(v) { want = clamp(v, 0, 88); raise.to = want > 70 ? 70 + (want - 70) * .4 : want; world.wake(); }
function knock() {
  if (phase !== 'ready') return; phase = 'knock'; held = false; pt = 0; raise.to = 0; raise.stiff = 420; raise.damp = 20; raise.kick(-520); label('Pouring'); tell('Knock.', true); world.wake(); }
function hit(n) {
  sound.thud(n ? 1.3 : 1, n ? .5 : 1); sound.ring(n ? .5 : .36); buzz(n ? 12 : 30); jolt.hit(n ? 1.5 : 4); if (!n) world.stop(55); knockT = 0;
  bub.forEach(b => { if (!n || Math.random() < .8) b.die = Math.hypot(b.x, b.y) * .22 + rand(0, .1); }); heave = Math.max(heave, n ? .7 : 1.3); boil = 0;
  drops.burst(n ? 3 : 9, () => ({x: cx + rand(-60, 60) * k, y: mouthY() + rand(4, 20) * k, vx: rand(-60, 60) * k, vy: rand(-210, -110) * k, s: rand(1.4, 3.4), fade: 1.5, gravity: 1000 * k}));
}
function again() { hush(); phase = 'rest'; auto = false; warm = good = high = deep = total = clock = pt = fill = fold = 0; bub.length = 0; glassA = 0; px_.to = py_.to = tilt.to = 0; raise.stiff = 190; raise.damp = 17; litS.to = 0; wob = rand(0, 6); setRaise(4); hero.classList.remove('lit', 'played'); spin = .08; gloss = .35; tell('A cold pitcher. Lift it to the wand.', true); label('Steam it for me'); world.wake(); }
function finish() {
  phase = 'done'; const s = Math.round(clamp(good / Math.max(1, total) * 1.06, 0, 1) * 100), was = best; best = Math.max(best, s);
  const v = s >= 88 ? 'Pure silk. Somebody has done this before.' : s >= 65 ? 'Nearly silk. We would drink that.' : s >= 35 ? 'Half silk, half bubble bath. Still good.' : high > deep ? 'That was a bubble bath. The knock saved it.' : 'Hot, but flat. You kept it too deep.';
  const b = document.createElement('b'); b.textContent = v; say.textContent = ''; say.append(b, ` ${s} percent silk${was && best > s ? `, your best is ${best}` : ''}. Now it is a white chocolate raspberry, and they make those at 77 Broadway.`); told = '';
  litS.to = 1; hero.classList.add('lit'); twinkle = calm ? 0 : 2.2; sound.win(); label('Steam another pitcher'); }
const mouthY = () => foot - (HS + raise.x) * k;

/* ---------- one step ---------- */
function step(dt) {
  let live = false; clock += dt;
  if (!calm) tm += dt; else if (phase !== 'rest') tm += dt * .5;
  if (auto && phase === 'steam') { const t = ideal() + 1 + 5 * Math.sin(clock * 1.7 + wob) + 3 * Math.sin(clock * 3.1); want = lerp(want, t, 1 - Math.exp(-dt * 4)); raise.to = want; }
  live = raise.step(dt) | px_.step(dt) | py_.step(dt) | tilt.step(dt) | litS.step(dt) | needS.step(dt) | live; lit = clamp(litS.x, 0, 1);
  d = raise.x - ideal(); const on = phase === 'steam', ok = on ? clamp(1.7 - Math.abs(d - 1) / 9, 0, 1) : 0, hi = on ? clamp((-d - 7) / 14, 0, 1) : 0, lo = on ? clamp((d - 9) / 14, 0, 1) : 0;
  const ease = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r));
  near = ease(near, on ? 1 - hi * .55 : 0, 8); spin = ease(spin, on ? .12 + ok * .95 + lo * .12 : phase === 'ready' ? .5 : phase === 'rest' ? .08 : .2, on ? 1.7 : .9);
  boil = ease(boil, on ? hi * (d > -40 ? 1 : .35) : 0, 3); heave = ease(heave, on ? lo : 0, on ? 3 : 2.4);
  gloss = ease(gloss, on ? .25 + .75 * ok - .2 * hi : phase === 'rest' ? .35 : .9, 1.6); ph += spin * dt * 3.4; knockT += dt;
  if (on) {
    live = true; const touch = d > -30; total += dt; if (touch || clock > 4) warm = Math.min(1, warm + dt / (ok > .3 ? 13.5 : lo ? 13 : touch ? 17 : 26));
    if (ok > .35) good += dt * Math.min(1, ok * 1.12); else if (hi) high += dt; else if (lo) deep += dt;
    needS.to = clamp((d - 1) * 2.4, -66, 66) + (calm ? 0 : rand(-3, 3) * (1 + hi * 3 + lo * 2));
    const fl = .72 + .28 * Math.sin(clock * 61) * Math.sin(clock * 23.7) + rand(-.12, .12);
    hiss.set(ok * .34 * fl, .92 + warm * .2); tear.set(ok * (Math.random() < .3 ? .34 : .12), 1 + warm * .3); spit.set(hi * (Math.random() < .25 ? .95 : .3), .9 + Math.random() * .5); groan.set(lo * (.8 + .2 * Math.sin(clock * 31)), .8 + warm * .7 + .1 * Math.sin(clock * 9));
    if (hi && d > -46 && Math.random() < dt * 17 && bub.length < 40) { const a = rand(0, P2), q = rand(.02, .3); bub.push({x: clamp(WX + Math.cos(a) * q, -.8, .8), y: clamp(WY + Math.sin(a) * q, -.8, .8), r: .02, to: rand(.05, .17), age: 0, hue: rand(0, 1)}); if (Math.random() < .5) sound.pop(rand(.6, 1.6)); }
    if (hi && Math.random() < dt * 26) drops.burst(1, () => ({x: cx + WX * 95 * k, y: mouthY() + (level() + WY * 52) * k, vx: rand(-150, 150) * k, vy: rand(-330, -150) * k, s: rand(1.2, 3.2), fade: 1.2, gravity: 900 * k}));
    if (clock > 1.1) tell(hi > .1 ? (d < -26 ? 'The wand is out of the milk. Raise the pitcher.' : 'Hear it spit? Raise the pitcher a little.') : lo > .1 ? 'It groans, the wand is too deep. Lower the pitcher.' : warm > .72 ? 'Silk. Almost warm, stay with it.' : warm > .38 ? 'Milk is swelling. Ease the pitcher down.' : 'There. That soft tearing hiss is silk.');
    if (warm >= 1) { phase = 'ready'; auto = false; hush(); sound.tick(.5); needS.to = -62; raise.to = 26; want = 26; tell('Warm. Now tap the pitcher on the counter.', true); label('Tap it on the counter'); }
  } else hush();
  if (phase !== 'steam') needS.to = -62;
  if (phase === 'ready') { spin = Math.max(spin, .1); if (clock > 0 && spin > .52) live = true; }
  if (phase === 'knock') {
    live = true; if (raise.x <= 0 && raise.v < 0) { raise.x = 0; raise.v = -raise.v * .42; if (pt < 1) { hit(pt === 0 ? 0 : 1); pt++; if (pt === 1) knockAt = clock; } else { raise.v = 0; } }
    if (pt && clock - knockAt > .95) { phase = 'pour'; pt = 0; tell('Into the raspberry it goes.', true); }
  }
  if (phase === 'pour') {
    live = true; pt += dt; glassA = Math.min(1, glassA + dt * 3.2); if (glassA >= 1 && !fold) { fold = .001; sound.ring(1.7); }
    raise.stiff = 60; raise.damp = 14; const up = pt > .35 && pt < 3.7; px_.to = up ? PX : PXE; py_.to = up ? PY : 0; raise.to = 0; tilt.to = pt > .95 && pt < 3.2 ? 1 : 0;
    const flow = streaming(); if (flow) { fill = Math.min(1, fill + dt / 2.25); gurgle.set(.5 + rand(-.12, .12), .8 + fill * 1.3); } else gurgle.set(0);
    fold += flow ? dt * 1.5 : dt * .5;
    if (pt > 4.1 && fill < 1) fill = 1; if (pt > 4.5) { sound.thud(1.2, .5); finish(); }
  } else gurgle.set(0);
  if (phase === 'done') { if (twinkle > 0) { twinkle -= dt; live = true; } }
  // bubbles ride the swirl and shoulder each other apart
  for (let i = 0; i < bub.length; i++) for (let j = i + 1; j < bub.length; j++) { const a = bub[i], b = bub[j], x = b.x - a.x, y = b.y - a.y, q = Math.hypot(x, y) || .01, m = (a.r + b.r) * .86; if (q < m) { const f = (m - q) / q * .06; a.x -= x * f; a.y -= y * f; b.x += x * f; b.y += y * f; } }
  for (let i = bub.length - 1; i >= 0; i--) { const b = bub[i]; b.age += dt; b.r += (b.to - b.r) * dt * 5; const x = b.x - CX, y = b.y - CY, r = Math.hypot(x, y) + .1, w = spin * 1.5 / (.3 + r) * dt; b.x += -y * w; b.y += x * w; const e = Math.hypot(b.x, b.y); if (e > .86) { b.x *= .84 / e; b.y *= .84 / e; }
    if (b.die !== undefined) { b.die -= dt; if (b.die <= 0) { bub.splice(i, 1); if (Math.random() < .4) sound.pop(rand(1.3, 2.4)); } }
    else if (on && ok > .5 && b.age > 1.2 && Math.random() < dt * .55) b.die = 0; }
  if (bub.length && phase !== 'rest' && phase !== 'ready') live = true;
  // steam, kept inside the frame
  puffT -= dt; if (!calm && puffT < 0 && (on || (phase === 'ready' && spin > .53))) { puffT = on ? .085 : .22; puffs.push({x: cx + (WX * 95 + rand(-12, 12)) * k, y: mouthY() + (level() - 8) * k, vx: rand(-16, 16), vy: rand(-70, -40) * (1 + hi * .8), r: rand(14, 24) * k, life: 1, a: .10 + hi * .13}); }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.x += (p.vx + Math.sin(tm * 2 + p.y * .02) * 14) * dt; p.y += p.vy * dt; p.r += 26 * k * dt; p.life -= dt * .62; if (p.life <= 0) puffs.splice(i, 1); }
  if (puffs.length) live = true;
  live = drops.step(dt) || live; live = jolt.step(dt) || live;
  return !!live || held;
}
let knockAt = 0, PX = 0, PY = 0, PXE = 0, GX = 0;
const streaming = () => tilt.x > .72 && fill < 1;

/* ---------- drawing ---------- */
const mouthPath = (c, rx = 1, ry = 1) => { c.beginPath(); c.ellipse(0, 0, 130 * rx, 55 * ry, 0, Math.PI / 2, Math.PI * 1.5); c.ellipse(0, 0, 100 * rx, 55 * ry, 0, -Math.PI / 2, Math.PI / 2); c.closePath(); };
const grad = (c, x0, y0, x1, y1, st) => { const a = c.createLinearGradient(x0, y0, x1, y1); st.forEach(s => a.addColorStop(s[0], s[1])); return a; };
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join()})`;
const puff = document.createElement('canvas'); puff.width = puff.height = 96; { const c = puff.getContext('2d'), a = c.createRadialGradient(48, 48, 0, 48, 48, 48); a.addColorStop(0, 'rgba(238,230,248,.9)'); a.addColorStop(.5, 'rgba(232,222,246,.35)'); a.addColorStop(1, 'rgba(232,222,246,0)'); c.fillStyle = a; c.fillRect(0, 0, 96, 96); }

function wand() {
  const tx = cx + WX * 95 * k, ty = foot - (HS + 44 - 26 - WY * 52) * k, bx = tx + 34 * k, by = box[1] + 20, w = 7.6 * k;
  const ey = mouthY() + (level() + WY * 52) * k, sub = ty > ey && phase !== 'pour' && phase !== 'done';
  g.save(); g.beginPath(); g.rect(box[0], box[1], box[2], sub ? Math.max(0, ey - box[1]) : H); g.clip();
  const seg = (x0, y0, x1, y1, w0, w1) => { const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); g.save(); g.translate(x0, y0); g.rotate(a); 
    g.fillStyle = grad(g, 0, -w0, 0, w0, [[0, '#120b18'], [.14, mix([92, 80, 112], [150, 146, 156], lit)], [.32, mix([214, 200, 236], [255, 252, 246], lit)], [.44, mix([120, 104, 146], [176, 170, 178], lit)], [.62, '#241a2e'], [.82, mix([104, 84, 130], [156, 140, 132], lit)], [1, '#0d0812']]);
    g.beginPath(); g.moveTo(0, -w0); g.lineTo(L, -w1); g.quadraticCurveTo(L + w1 * .8, 0, L, w1); g.lineTo(0, w0); g.fill(); g.restore(); };
  seg(bx, by, tx + 4 * k, ty - 22 * k, w, w * .92); seg(tx + 4.6 * k, ty - 25 * k, tx + 1 * k, ty - 5 * k, w * 1.3, w * .95); seg(tx + 1.2 * k, ty - 7 * k, tx, ty - 1.5 * k, w * .9, w * .5);
  if (phase === 'steam' && !sub) { g.globalAlpha = .75; const q = (ey - ty) + 6 * k, j = rand(.85, 1.15); g.fillStyle = grad(g, 0, ty, 0, ty + q, [[0, 'rgba(255,250,255,.85)'], [1, 'rgba(240,232,250,.12)']]); g.beginPath(); g.moveTo(tx - 2 * k, ty); g.lineTo(tx - 15 * k * j, ty + q); g.lineTo(tx + 13 * k * j, ty + q); g.lineTo(tx + 2 * k, ty); g.fill(); }
  g.restore();
  // the machine it hangs from
  const m = 30 * Math.min(1.2, k); g.fillStyle = grad(g, 0, box[1], 0, box[1] + m, [[0, '#0a0610'], [.45, '#2a1f35'], [.62, mix([150, 134, 178], [236, 230, 232], lit)], [.72, mix([70, 56, 92], [120, 110, 118], lit)], [.9, '#17101f'], [1, '#050308']]); g.fillRect(box[0], box[1], box[2], m);
  const r = 14 * k, a = g.createRadialGradient(bx - r * .35, by - r * .1, r * .05, bx, by + 4, r * 1.1); a.addColorStop(0, '#fff'); a.addColorStop(.22, mix([176, 160, 204], [238, 230, 226], lit)); a.addColorStop(.6, '#4a3c5a'); a.addColorStop(1, '#0c0712'); g.fillStyle = a; g.beginPath(); g.arc(bx, by + 6 * k, r, 0, P2); g.fill();
  return {tx, ey, sub};
}

function bubble(b, X, Y, u) {
  const r = b.r * 92 * k; if (r < 1) return; const x = X + b.x * 95 * k * u, y = Y + b.y * 52 * k - r * .35;
  g.save(); g.translate(x, y); g.scale(1, .9); let a = g.createRadialGradient(-r * .2, r * .25, r * .1, 0, 0, r); a.addColorStop(0, 'rgba(206,190,226,.72)'); a.addColorStop(.6, 'rgba(176,154,204,.62)'); a.addColorStop(.86, 'rgba(236,226,246,.8)'); a.addColorStop(.95, '#fffdff'); a.addColorStop(1, 'rgba(120,96,150,.7)'); g.fillStyle = a; g.beginPath(); g.arc(0, 0, r, 0, P2); g.fill();
  g.lineWidth = Math.max(.8, r * .09); g.strokeStyle = b.hue < .5 ? 'rgba(236,130,190,.55)' : 'rgba(127,184,172,.6)'; g.beginPath(); g.arc(0, 0, r * .84, 2.4, 4.1); g.stroke(); g.strokeStyle = 'rgba(214,170,80,.5)'; g.beginPath(); g.arc(0, 0, r * .84, -.4, .7); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-r * .34, -r * .42, r * .2, r * .11, -.7, 0, P2); g.fill(); g.beginPath(); g.arc(r * .36, r * .34, r * .07, 0, P2); g.fill(); g.restore();
}

function pitcher(inside) {
  const t = tilt.x, a = -.52 * t, X = cx + px_.x * k, Y = mouthY() + py_.x * k, px0 = -124, py0 = 6, lv = level() + fill ** 3 * 100 * (1 - clamp(t, 0, 1) * .8), sq = knockT < .3 ? 1 + .05 * Math.sin(knockT * 40) * Math.exp(-knockT * 12) : 1;
  // shadow on the marble: tight when it stands, loose when lifted
  const lift = clamp((raise.x * k - py_.x * k) / (90 * k), 0, 1.6), sx = X + (10 + lift * 26) * k, sy = foot + (8 + lift * 6) * k;
  g.save(); g.translate(sx, sy); g.scale(1, .5); let s = g.createRadialGradient(0, 0, 50 * k, 0, 0, (124 + lift * 34) * k); s.addColorStop(0, `rgba(14,6,20,${.78 - lift * .36})`); s.addColorStop(.7, `rgba(14,6,20,${.45 - lift * .24})`); s.addColorStop(1, 'rgba(14,6,20,0)'); g.fillStyle = s; g.beginPath(); g.arc(0, 0, (126 + lift * 34) * k, 0, P2); g.fill(); g.restore();
  g.save(); g.translate(X + px0 * k, Y + py0 * k); g.rotate(a); g.translate(-px0 * k, -py0 * k); g.scale(k * (2 - sq), k * sq);
  // far wall
  g.save(); mouthPath(g); g.fillStyle = grad(g, -130, 0, 100, 0, [[0, mix([58, 46, 74], [120, 116, 122], lit)], [.2, mix([150, 136, 176], [226, 222, 226], lit)], [.36, mix([64, 50, 82], [120, 110, 116], lit)], [.55, mix([112, 96, 138], [196, 188, 190], lit)], [.72, mix([40, 28, 54], [84, 72, 78], lit)], [.86, mix([134, 118, 160], [220, 212, 210], lit)], [1, mix([44, 32, 58], [90, 82, 88], lit)]]); g.fill(); g.clip();
  g.fillStyle = grad(g, 0, -55, 0, 10, [[0, 'rgba(8,3,12,0)'], [1, 'rgba(8,3,12,.62)']]); g.fillRect(-140, -60, 260, 130);
  // milk, level even when the pitcher is not
  if (!(phase === 'done')) { g.translate(-22 * t, lv - 14 * t); g.rotate(-a * .55); const swell = 1 + .012 * Math.sin(tm * 5) * spin;
    g.imageSmoothingQuality = 'high'; g.save(); g.scale(1.24 * swell, 1); g.beginPath(); g.rect(-100, -80, 100.4, 160); g.clip(); g.drawImage(mc, -96, -53, 192, 106); g.restore(); g.save(); g.scale(swell, 1); g.beginPath(); g.rect(0, -80, 110, 160); g.clip(); g.drawImage(mc, -96, -53, 192, 106); g.restore(); }
  g.restore();
  if (phase !== 'done' && t < .05) { g.save(); mouthPath(g); g.clip(); g.scale(1 / k, 1 / k); if (lv < 40) [...bub].sort((p, q) => p.y - q.y).forEach(b => bubble(b, 0, lv * k, b.x < 0 ? 1.24 : 1)); g.restore(); }
  let wd = null; if (inside) { g.restore(); wd = wand(); g.save(); g.translate(X, Y); g.scale(k * (2 - sq), k * sq); }
  if (wd && wd.sub) { g.strokeStyle = 'rgba(255,250,255,.8)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(WX * 95, lv + WY * 52, 9 + Math.sin(tm * 30) * .8, 4.6, 0, 0, P2); g.stroke(); g.fillStyle = 'rgba(20,8,30,.28)'; g.beginPath(); g.ellipse(WX * 95, lv + WY * 52 + 1, 8, 4, 0, 0, P2); g.fill(); }
  // steel, dark room then lit room
  const D = [-150, -68, 355, 298]; if (steelDim.width) g.drawImage(steelDim, ...D); if (lit > .01 && steel.width) { g.globalAlpha = lit; g.drawImage(steel, ...D); g.globalAlpha = 1; }
  // chandelier in the steel slides as the pitcher moves
  g.save(); g.globalCompositeOperation = 'lighter'; const gy = 66 + raise.x * .34 + 6 * t, gx = -26 - px_.x * .12 + clamp(raise.v * .02, -6, 6);
  for (let i = -3; i < 4; i++) { const x = gx + i * 8.4, y = gy + i * i * .9 - (i % 2 ? 0 : 5), f = .5 + .5 * lit; let q = g.createRadialGradient(x, y, 0, x, y, 8); q.addColorStop(0, `rgba(255,236,196,${.95 * f})`); q.addColorStop(.25, `rgba(255,206,130,${.5 * f})`); q.addColorStop(1, 'rgba(160,90,200,0)'); g.fillStyle = q; g.save(); g.translate(x, y); g.scale(.42, 1.25); g.translate(-x, -y); g.fillRect(x - 9, y - 9, 18, 18); g.restore(); }
  g.strokeStyle = `rgba(255,232,190,${.3 + .3 * lit})`; g.lineWidth = 1; g.beginPath(); g.moveTo(gx - 26, gy + 14); g.quadraticCurveTo(gx, gy + 24, gx + 26, gy + 14); g.stroke(); g.restore();
  // rolled rim
  mouthPath(g); g.lineWidth = 5; g.strokeStyle = mix([34, 24, 46], [74, 66, 76], lit); g.stroke(); mouthPath(g, .995, .985); g.lineWidth = 2.6; g.strokeStyle = grad(g, -130, -30, 100, 40, [[0, mix([190, 174, 216], [255, 252, 248], lit)], [.3, mix([232, 220, 250], [255, 255, 255], lit)], [.5, mix([110, 94, 136], [180, 172, 178], lit)], [.75, mix([222, 206, 244], [255, 246, 232], lit)], [1, mix([120, 102, 146], [190, 180, 180], lit)]]); g.stroke();
  g.restore();
  const c = Math.cos(a), si = Math.sin(a); return {x: X + (px0 - 5 + 0 * c) * k, y: Y + (py0 + 2 + 0 * si) * k};
}

/* tall glass: raspberry and white folding in a cylinder */
const GH = 196, GT = 49, GB = 37;
function glass() {
  if (glassA <= 0) return null; const e = 1 - (1 - glassA) ** 3, x = GX, by = foot + 34 * k - (1 - e) * 46 * k, ty = by - GH * k, half = v => lerp(GB, GT, v) * k; // v 0 bottom, 1 top
  g.save(); g.globalAlpha = Math.min(1, glassA * 1.6);
  g.save(); g.translate(x + 12 * k, by + 3 * k); g.scale(1, .5); let s = g.createRadialGradient(0, 0, 14 * k, 0, 0, 62 * k); s.addColorStop(0, 'rgba(14,6,20,.7)'); s.addColorStop(1, 'rgba(14,6,20,0)'); g.fillStyle = s; g.beginPath(); g.arc(0, 0, 62 * k, 0, P2); g.fill(); g.restore();
  const shape = (v0, v1) => { g.beginPath(); g.moveTo(x - half(v1), by - GH * k * v1); g.lineTo(x - half(v0), by - GH * k * v0); g.ellipse(x, by - GH * k * v0, half(v0), half(v0) * .5, 0, Math.PI, 0, true); g.lineTo(x + half(v1), by - GH * k * v1); g.ellipse(x, by - GH * k * v1, half(v1), half(v1) * .5, 0, 0, Math.PI, true); g.closePath(); };
  // back of the glass
  shape(0, 1); g.fillStyle = 'rgba(226,214,240,.13)'; g.fill();
  const lvl = .06 + .80 * lerp(.17, 1, fill), ly = by - GH * k * lvl, b0 = .06, slow = fold;
  if (rib.width) { g.save(); shape(b0, lvl); g.clip(); const hh = GH * k * (lvl - b0) + 30 * k, n = 90, y0 = ly - 24 * k, sh = 520 * hh / n / (GH * k) + .6;
    for (let i = 0; i < n; i++) { const f = i / n, y = y0 + hh * f + 0, yy = (by - y) / (GH * k), turn = slow * 90 + 60 * Math.sin(yy * 5 + slow * 1.5) * (1.1 - f * .5), sx = ((420 + turn) % 1000 + 1000) % 1000, sy = clamp(300 + yy * -520 + 420 - slow * 26, 0, 960), hw = half(clamp(yy, 0, 1)) + 1;
      // squeeze the edges so the picture wraps round
      g.drawImage(rib, sx, sy, 90, sh, x - hw, y, hw * .34, hh / n + 1); g.drawImage(rib, sx + 90, sy, 230, sh, x - hw * .67, y, hw * 1.34, hh / n + 1); g.drawImage(rib, sx + 320, sy, 90, sh, x + hw * .66, y, hw * .35, hh / n + 1); }
    // espresso and syrup settle low, milk lifts the top
    g.fillStyle = grad(g, 0, ly, 0, by, [[0, 'rgba(255,244,232,.34)'], [.3, 'rgba(255,240,226,.06)'], [.72, 'rgba(150,20,70,.12)'], [1, 'rgba(92,8,48,.78)']]); g.fillRect(x - 60 * k, ly - 30 * k, 120 * k, by - ly + 60 * k);
    if (lit < 1) { g.fillStyle = `rgba(34,14,56,${.42 * (1 - lit)})`; g.fillRect(x - 60 * k, ly - 30 * k, 120 * k, by - ly + 60 * k); } g.restore();
    // surface
    const hw = half(lvl) * .97; g.save(); g.beginPath(); g.ellipse(x, ly, hw, hw * .5, 0, 0, P2); g.clip(); g.translate(x, ly); g.scale(1, .5); g.fillStyle = '#f6e3d6'; g.fillRect(-hw, -hw, hw * 2, hw * 2); g.save(); g.rotate(slow * .5); g.drawImage(rib, 700, 330, 330, 330, -hw * 1.1, -hw * 1.1, hw * 2.2, hw * 2.2); g.restore(); g.fillStyle = fill < .2 ? 'rgba(120,10,60,.5)' : 'rgba(255,246,238,.42)'; g.fillRect(-hw, -hw, hw * 2, hw * 2);
    if (lit < 1) { g.fillStyle = `rgba(34,14,56,${.36 * (1 - lit)})`; g.fillRect(-hw, -hw, hw * 2, hw * 2); } g.restore(); g.strokeStyle = 'rgba(255,250,246,.7)'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, ly, hw, hw * .5, 0, 0, P2); g.stroke(); }
  // glass over it: cylinder shade, base, highlights
  shape(0, 1); g.fillStyle = grad(g, x - GT * k, 0, x + GT * k, 0, [[0, 'rgba(18,6,26,.55)'], [.1, 'rgba(18,6,26,.12)'], [.17, 'rgba(255,255,255,.34)'], [.24, 'rgba(255,255,255,.03)'], [.7, 'rgba(30,8,40,0)'], [.86, 'rgba(30,8,40,.26)'], [.93, 'rgba(255,255,255,.20)'], [1, 'rgba(18,6,26,.5)']]); g.fill();
  shape(0, .06); g.fillStyle = grad(g, x - GB * k, 0, x + GB * k, 0, [[0, 'rgba(210,196,232,.35)'], [.3, 'rgba(255,255,255,.55)'], [.5, 'rgba(120,60,110,.4)'], [.8, 'rgba(255,240,250,.45)'], [1, 'rgba(200,184,224,.3)']]); g.fill();
  g.fillStyle = `rgba(255,255,255,${.5 + .35 * lit})`; g.beginPath(); g.moveTo(x - 31 * k, ty + 20 * k); g.quadraticCurveTo(x - 27 * k, ty + 80 * k, x - 24.5 * k, ty + 150 * k); g.lineTo(x - 21.5 * k, ty + 150 * k); g.quadraticCurveTo(x - 23 * k, ty + 80 * k, x - 25 * k, ty + 21 * k); g.fill();
  g.lineWidth = 2.2; g.strokeStyle = grad(g, x - GT * k, 0, x + GT * k, 0, [[0, 'rgba(255,255,255,.9)'], [.4, 'rgba(230,220,244,.45)'], [.75, 'rgba(255,255,255,.95)'], [1, 'rgba(220,210,238,.6)']]); g.beginPath(); g.ellipse(x, ty, GT * k, GT * .5 * k, 0, 0, P2); g.stroke(); g.restore();
  return {ly, x};
}

/* crystals catch the light: positions of the two chandeliers in the room photo */
const CRY = [[.055, .31], [.075, .29], [.13, .28], [.19, .30], [.115, .40], [.16, .37], [.09, .36], [.555, .335], [.575, .315], [.605, .30], [.645, .31], [.665, .33], [.60, .41], [.63, .39], [.58, .39], [.99, .34]].map((p, i) => [...p, (i * 37 % 16) / 16]);
function sparkle() {
  if (lit < .05) return; const iw = 1200, ih = 772, w = box[2], h = box[3], sc = Math.max(w / iw, h / ih), ox = box[0] + (w - iw * sc) * ROOMX, oy = box[1] + (h - ih * sc) * ROOMY;
  g.save(); g.globalCompositeOperation = 'lighter'; g.beginPath(); g.rect(...box); g.clip();
  CRY.forEach(([u, v, o]) => { const x = ox + u * iw * sc, y = oy + (v - .075) * ih * sc, a = lit * (twinkle > 0 ? Math.max(0, Math.sin((twinkle * 2.4 + o * 2) * Math.PI)) : .5 * o + .12), L = (6 + 15 * o) * Math.min(1.2, sc * 1.4) * (.5 + a); if (a < .04) return;
    g.fillStyle = ['rgba(255,255,255,A)', 'rgba(255,226,180,A)', 'rgba(214,190,255,A)'][(o * 16 | 0) % 3].replace('A', a.toFixed(2)); g.beginPath(); g.moveTo(x, y - L); g.quadraticCurveTo(x, y, x + L * .7, y); g.quadraticCurveTo(x, y, x, y + L); g.quadraticCurveTo(x, y, x - L * .7, y); g.quadraticCurveTo(x, y, x, y - L); g.fill(); }); g.restore();
}
let ROOMX = .5, ROOMY = .5;

function draw() {
  if (!g || !k) return; milk(); g.clearRect(0, 0, W, H); g.save(); g.translate(jolt.x, jolt.y); sparkle();
  const away = phase === 'pour' || phase === 'done';
  if (away) { wand(); const lip = pitcher(false); glass(); if (streaming()) streamFront(lip); }
  else pitcher(true);
  g.save(); g.beginPath(); g.rect(...box); g.clip(); puffs.forEach(p => { g.globalAlpha = p.a * Math.min(1, (1 - p.life) * 5) * p.life * 1.5; g.drawImage(puff, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); }); g.restore();
  drops.draw(g, (c, b) => { c.fillStyle = lit > .5 ? '#fff6ec' : '#d9cbe8'; c.beginPath(); c.ellipse(0, 0, b.s, b.s * 1.35, 0, 0, P2); c.fill(); }); g.restore();
  needle.style.transform = `rotate(${needS.x.toFixed(1)}deg)`; warmArc.style.strokeDashoffset = (100 - warm * 100).toFixed(1);
}
function streamFront(lip) {
  const lvl = .06 + .80 * lerp(.17, 1, fill), ly = foot + 34 * k - GH * k * lvl, x1 = GX + 2 * k, x0 = lip.x, y0 = lip.y, w = 7 * k * clamp((tilt.x - .7) * 5, .3, 1), wb = Math.sin(tm * 21) * .8 * k; g.save();
  g.fillStyle = grad(g, x1 - w, 0, x1 + w, 0, [[0, mix([150, 132, 176], [222, 200, 192], lit)], [.35, mix([232, 220, 244], [255, 252, 246], lit)], [1, mix([140, 120, 168], [214, 190, 184], lit)]]);
  g.beginPath(); g.moveTo(x0 + 9 * k, y0 - 5 * k); g.quadraticCurveTo(x1 - w * .7, y0 - 3 * k, x1 - w * .62 + wb, y0 + 46 * k); g.lineTo(x1 - w * .4 - wb, ly); g.ellipse(x1, ly, w * .4, w * .2, 0, Math.PI, 0, true); g.lineTo(x1 + w * .5 + wb, y0 + 46 * k); g.quadraticCurveTo(x1 + w, y0 + 12 * k, x0 + 16 * k, y0 + 8 * k); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,252,248,.85)'; g.lineWidth = 1.5; [1, 1.7].forEach(m => { const r = (6 + (tm * 26 * m % 14)) * k; g.globalAlpha = 1 - r / (22 * k); g.beginPath(); g.ellipse(x1, ly, r, r * .5, 0, 0, P2); g.stroke(); }); g.restore();
}

/* ---------- wiring ---------- */
function place() {
  const c = cv.getBoundingClientRect(), a = $('.room-in').getBoundingClientRect(), s = shelf.getBoundingClientRect(); box = [a.left - c.left, a.top - c.top, a.width, a.height + 2];
  const bottom = s.bottom - c.top - Math.max(8, s.height * .06), avail = bottom - box[1]; k = Math.min(avail / 352, W / 372, 1.62); foot = bottom - 59 * k; cx = W / 2 - 24 * k;
  GX = cx - 66 * k; PX = 70; PY = -34; PXE = W < 500 ? 126 : 130;
  const gy = foot - (HS + 60 + 62) * k; Object.assign(grip.style, {left: cx - 142 * k + 'px', width: 342 * k + 'px', top: gy + 'px', height: bottom - gy + 'px'}); hint.style.left = 142 * k + 'px'; hint.style.top = (HS * .5 + 122) * k + 'px';
  ROOMX = W < 900 ? .2 : .5; ROOMY = .22; 
}
world = loop(cv, step, draw);
canvas(cv, (c, w, h) => { g = c; W = w; H = h; place(); draw(); });
addEventListener('resize', () => { if (W) { place(); world.wake(); } });
let base = 0;
drag(grip, {
  start() { if (phase === 'pour' || phase === 'knock' || phase === 'done') return false; held = true; auto = false; base = want; if (phase === 'rest') start(); label(phase === 'ready' ? 'Tap it on the counter' : 'Steam it for me'); world.wake(); },
  move(p) { if (phase === 'ready' && p.vy > 60 && base - p.dy / k < 3) return knock(); setRaise(base - p.dy / k); },
  end(p) { held = false; if (phase === 'steam' && Math.abs(p.dy) < 6) setRaise(Math.min(ideal() - 3, want + 24)); world.wake(); },
  tap() { if (phase === 'ready') knock(); }
});
grip.addEventListener('keydown', e => {
  const s = {ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5}[e.key];
  if (s) { e.preventDefault(); if (phase === 'done' || phase === 'pour' || phase === 'knock') return; sound.unlock(); auto = false; if (phase === 'rest') { start(); want = 14; } setRaise(want + s); label(phase === 'ready' ? 'Tap it on the counter' : 'Steam it for me'); if (phase === 'ready' && want <= 1) knock(); }
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); sound.unlock(); if (phase === 'ready') knock(); else if (phase === 'done') again(); else if (phase === 'rest') { start(); setRaise(24); } }
});
help.addEventListener('click', () => { sound.unlock();
  if (phase === 'done') return again(); if (phase === 'ready') return knock(); if (phase === 'pour' || phase === 'knock') return;
  auto = !auto; if (phase === 'rest') { auto = true; start(); } else label(auto ? 'Let me hold it' : 'Steam it for me'); world.wake(); });
sound.muteButton($('#mute')); wob = rand(0, 6);
})();
