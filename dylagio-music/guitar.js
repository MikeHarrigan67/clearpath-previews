/* The guitar. Drawn in millimetres on its own axes: u across the neck (low E is negative), v from the headstock tip down.
   Sound is Karplus-Strong plucks bent live by the peg, so the beating you hear is real. */
(() => {
const {spring, loop, drag, sound, buzz, clamp, lerp, rand, calm} = Play, $ = id => document.getElementById(id), TAU = Math.PI * 2;
const cv = $('cv'), box = $('box'), game = $('game'), strumEl = $('strum'), pegBox = $('pegs'), tr = $('trace');
let g = cv.getContext('2d'), W = 0, H = 0, R = 1, S = 1, tall = false, ox = 0, oy = 0, LU = 0, LV = 0, plain, fancy;
const NUT = 165, SC = 620, BR = NUT + SC, HOLE = 600, HR = 46, JOIN = 475, FEND = 556;
const fret = n => NUT + SC * (1 - Math.pow(2, -n / 12)), at5 = (fret(4) + fret(5)) / 2 + 3;
const strU = (i, v) => (i - 2.5) * lerp(7.2, 10.8, (v - NUT) / SC);
const PV = [128, 84, 40, 40, 84, 128], side = i => i < 3 ? -1 : 1, GA = [1.5, 1.24, 1, .8, .58, .46];
const OPEN = [82.41, 110, 146.83, 196, 246.94, 329.63], CHORD = [98, 123.47, 146.83, 196, 246.94, 392], NAME = ['low E', 'A', 'D', 'G', 'B', 'high E'], CF = [3, 2, 0, 0, 0, 3];
const FIN = [ // colours seen on the shop's wall
  {name: 'sunburst', mid: '#f0b23c', edge: '#2a0f06', wash: '#c96a14'},
  {name: 'cherry burst', mid: '#e8761e', edge: '#7a0b08', wash: '#c5230f'},
  {name: 'blue', mid: '#3f86a8', edge: '#071a33', wash: '#14507c'}];
let fin = 0;

/* ---------- state ---------- */
const JOBS = [1, 3, 5], TOL = [.24, .3, .36];
let job = 0, phase = 'tune', det = [0, 0, 0, 0, 0, 0], turns = [0, 0, 0, 0, 0, 0].map(() => spring({stiff: 300, damp: 22})), brass = [0, 0, 0, 0, 0, 0];
let amp = [0, 0, 0, 0, 0, 0], ph = 0, still = 0, held = false, helped = 0, past = 0, t0 = 0, last = 0, wood = [], bloom = 0, sheen = 0, hint = 1, clock = 0, beatPrev = 1, hist = [], histT = 0, lockT = 0, auto = 0, kicks = [0, 0, 0, 0, 0, 0], touched = false;
const HZ = 3.1 / TAU; // one full turn of the button moves the string about three wobbles a second
function deal() { det = [0, 0, 0, 0, 0, 0]; JOBS.forEach((s, k) => { det[s] = (Math.random() < (k ? .5 : 0) ? 1 : -1) * rand([4.6, 4, 3.4][k], [5.2, 4.6, 4][k]); }); turns.forEach((t, i) => { t.snap(rand(-.5, .5)); t.zero = t.x; t.base = det[i]; }); }
deal();
const cur = () => phase === 'tune' ? JOBS[job] : -1;
const off = i => i < 0 ? 0 : turns[i].base + (turns[i].x - turns[i].zero) * HZ;
const freq = i => phase === 'done' || phase === 'strum' ? CHORD[i] : i === cur() - 1 ? OPEN[i + 1] : OPEN[i] + off(i);

/* ---------- sound ---------- */
let bus = null; const buf = {}, live = [];
function audio() {
  const ac = sound.unlock(); if (!ac) return null;
  if (!bus) { bus = ac.createGain(); bus.gain.value = .62; const a = ac.createBiquadFilter(), b = ac.createBiquadFilter(), c = ac.createBiquadFilter(), l = ac.createDynamicsCompressor();
    a.type = b.type = 'peaking'; a.frequency.value = 112; a.gain.value = 4; a.Q.value = 1.2; b.frequency.value = 224; b.gain.value = 3.5; b.Q.value = 1.4; c.type = 'highshelf'; c.frequency.value = 3600; c.gain.value = -5; bus.connect(a); a.connect(b); b.connect(c); c.connect(l); l.connect(ac.destination); }
  return ac;
}
function ks(ac, f) { // plucked string: shaped noise round a damped delay line, same seed each time so pairs start in step
  const key = Math.round(f); if (buf[key]) return buf[key];
  const sr = ac.sampleRate, N = Math.round(sr / f - .5), len = Math.round(sr * 4.6), b = ac.createBuffer(1, len, sr), y = b.getChannelData(0), ex = new Float32Array(N);
  let s = 7, lp = 0, mean = 0; const fq = Math.round(N * .17);
  for (let i = 0; i < N; i++) { const x = i / N; s = (s * 16807) % 2147483647; lp += ((s / 1073741823 - 1) * .55 + (x < .2 ? x / .2 : (1 - x) / .8) * 1.5 - .7 - lp) * .42; ex[i] = lp; }
  for (let i = 0; i < N; i++) { y[i] = ex[i] - .6 * ex[(i + N - fq) % N]; mean += y[i] / N; }
  let pk = 0; for (let i = 0; i < N; i++) { y[i] -= mean; pk = Math.max(pk, Math.abs(y[i])); }
  for (let i = 0; i < N; i++) y[i] /= pk;
  const rho = Math.pow(.001, 1 / (f * clamp(7.5 - f / 90, 3.6, 7)));
  for (let i = N; i < len; i++) y[i] = rho * .5 * (y[i - N] + (i - N - 1 >= 0 ? y[i - N - 1] : 0));
  for (let i = 0; i < 90; i++) y[i] *= i / 90; const F = sr * .4 | 0; for (let i = 0; i < F; i++) y[len - 1 - i] *= i / F;
  return buf[key] = {b, f: sr / (N + .5)};
}
function note(i, vol = .5) {
  const ac = audio(); if (!ac) return; const f = freq(i), k = ks(ac, i === cur() - 1 ? f : OPEN[i] === f || phase !== 'tune' ? f : OPEN[i]), t = ac.currentTime;
  if (live[i]) { try { live[i].g.gain.setTargetAtTime(0, t, .012); live[i].s.stop(t + .08); } catch {} }
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = k.b; s.playbackRate.value = f / k.f; v.gain.value = vol * rand(.94, 1.04); s.connect(v); v.connect(bus); s.start(t); live[i] = {s, g: v, k};
}
const bend = i => { const n = live[i]; if (n && bus) n.s.playbackRate.setTargetAtTime(freq(i) / n.k.f, bus.context.currentTime, .015); };
document.addEventListener('pointerup', () => { if (touched) sound.unlock(); });

/* ---------- moves ---------- */
const say = t => { if ($('say').textContent !== t) $('say').textContent = t; };
function begin() { if (!touched) { touched = true; t0 = performance.now(); } hint = Math.min(hint, .0); }
function hit(i, a = 1) { amp[i] = a; kicks[i] = 1; }
function pair(a = 1) { const c = cur(); if (c < 0) return; note(c); note(c - 1); hit(c, a); hit(c - 1, a); ph = 0; beatPrev = 1; hist.push(-1); wood.push({r: 0, a: .7 * a}); world.wake(); }
let swept = new Set(), sweptAt = 0;
function cross(i) {
  begin(); const c = cur();
  if (phase === 'tune' && (i === c || i === c - 1)) { if (amp[c] < .93) pair(); return; }
  note(i, .42); hit(i, .9);
  if (phase === 'strum') { const n = performance.now(); if (n - sweptAt > 1100) swept.clear(); sweptAt = n; swept.add(i); if (swept.size >= 5) finish(); }
  world.wake();
}
function strumAll() { begin(); for (let k = 0; k < 6; k++) setTimeout(() => { if (phase === 'strum' || phase === 'done') cross(k); }, k * 62); }
function lock() {
  const c = cur(); if (c < 0 || lockT > 0) return;
  const t = turns[c]; t.to = t.zero - t.base / HZ; lockT = 1.25; still = 0; amp[c] = Math.max(amp[c], .9); amp[c - 1] = Math.max(amp[c - 1], .9);
  sound.tap(1.5); buzz(18); world.stop(50); wood.push({r: 0, a: 1.5}); brass[c] = .001;
  say(['There. The A string holds steady. Two to go.', 'No wobble. The G string is done. One to go.', 'Still as a table. That\'s all of them.'][job]);
}
function next() {
  if (job < 2) { job++; bucket = ''; say(job === 1 ? 'Now the G peg. It could go either way, so watch the wobble.' : 'Last one: high E. Use your ear, or watch the line.'); if (!calm) hint = 1; pair(.8); setButtons(); }
  else { phase = 'strum'; swept.clear(); hint = 1; say('Now drag across all six strings.'); setButtons(); }
}
function finish() {
  phase = 'done'; last = Math.round((performance.now() - t0) / 1000); sheen = .001; bloom = .001; world.stop(60); sound.thud(.8, .5); buzz([20, 40, 30]); swept.forEach(i => { amp[i] = 1; });
  setTimeout(() => {
    const F = FIN[fin].name;
    say(helped > 2 ? 'Tuned, with a hand on the peg. Nobody minds.' : past > 3 ? 'A few trips past the note. Everybody does that.' : last < 22 ? last + ' seconds. You have an ear for this.' : 'In tune, and you did it by ear.');
    $('hand').innerHTML = (past > 3 || helped > 2 ? 'Scott teaches guitar here, patiently.' : 'Al repairs and restores stringed instruments here.') + ' <a href="tel:+15705340005">Call (570) 534-0005</a>';
    $('hand').hidden = false; tr.hidden = true; setButtons(); game.setAttribute('aria-label', 'The guitar is tuned and its top is now ' + F + '. Space strums it again.');
  }, calm ? 200 : 1300);
}
function again() { phase = 'tune'; job = 0; deal(); helped = past = 0; t0 = performance.now(); talkOf = -1; bloom = -1; sheen = 0; brass.fill(0); hist = []; bucket = ''; tr.hidden = false; $('hand').hidden = true; hint = calm ? 0 : 1; say('Fresh guitar. Start with the A peg.'); setButtons(); fitTrace(); pair(.8); setTimeout(() => { fin = (fin + 1) % FIN.length; bloom = 0; build(); world.wake(); }, 30); }
function setButtons() { $('turn').textContent = phase === 'tune' ? 'Turn it for me' : phase === 'strum' ? 'Strum for me' : 'Tune another'; $('pluck').textContent = phase === 'tune' ? 'Pluck' : 'Strum'; $('pluck').hidden = phase === 'strum'; placePegs(); }
function nudge(dir) { // one press of a button or arrow key
  const c = cur(); if (c < 0 || lockT > 0) return; begin(); const t = turns[c], o = t.base + (t.to - t.zero) * HZ;
  if (dir === 0) { helped++; const st = Math.min(Math.abs(o), 1.35); t.to -= Math.sign(o) * st / HZ; } else { const n = o + dir * .3; if (Math.abs(n) < 9) t.to += dir * .3 / HZ; }
  if (amp[c] < .55) pair(); world.wake();
}
let bucket = '', prevO = 0, sayT = 0;
let talkOf = -1;
function talk(o) { if (talkOf !== cur()) { talkOf = cur(); prevO = o; sayT = clock + .35; } // plain feedback, only when it changes
  const a = Math.abs(o), d = Math.abs(prevO) - a; prevO = lerp(prevO, o, .06);
  if (clock < sayT) return; const b = a < .5 ? 'near' : a < 1.6 ? (d > .02 ? 'slow' : bucket) : d < -.12 ? 'back' : d > .12 ? 'good' : bucket;
  if (b && b !== bucket) { if (b === 'back' && bucket) past++; bucket = b; sayT = clock + .8; say({near: 'Almost flat. Hold it right there.', slow: 'Long, lazy wobble. Go gently now.', good: 'It\'s slowing down. Keep turning.', back: 'It got faster. Turn back the other way.'}[b]); }
}

/* ---------- world ---------- */
let tickA = 0;
const step = dt => {
  clock += dt; let on = held; const c = cur();
  for (let i = 0; i < 6; i++) {
    const t = turns[i]; if (t.step(dt)) { on = true; if (i === c || lockT > 0) bend(i); }
    if (amp[i] > .012) { amp[i] *= Math.exp(-dt * (phase === 'tune' ? .62 : .8)); on = true; } else amp[i] = 0;
    kicks[i] *= Math.exp(-9 * dt); if (brass[i] > 0 && brass[i] < 1) { brass[i] = Math.min(1, brass[i] + dt * 2.2); on = true; }
  }
  if (c >= 0) {
    const o = off(c), a = Math.abs(o), k = Math.floor((turns[c].x) / (TAU / 20)); if (k !== tickA) { tickA = k; if (touched && (held || turns[c].v)) sound.tick(.6); }
    ph += o * dt; const e = Math.abs(Math.cos(Math.PI * ph));
    if (amp[c] > .05 && lockT <= 0) { if (Math.floor(ph + .5) !== Math.floor(beatPrev + .5)) wood.push({r: 0, a: amp[c]}); beatPrev = ph; }
    const moving = held || Math.abs(turns[c].v) > .3;
    if (touched && moving && lockT <= 0 && amp[c] < .34) pair(.95);
    if (moving && lockT <= 0) talk(o);
    if (touched && lockT <= 0 && a < TOL[job]) { still += dt; on = true; if (still > .42) lock(); } else still = 0;
    if (lockT > 0) { lockT -= dt; on = true; if (lockT <= 0) next(); }
    histT += dt; if (histT > 1 / 60) { histT = 0; hist.push(amp[c] > .02 ? amp[c] * (lockT > 0 ? 1 : .06 + .94 * e) : 0); if (hist.length > 170) hist.splice(0, hist.length - 170); }
  } else if (phase === 'strum') { histT += dt; if (histT > 1 / 60) { histT = 0; hist.push(Math.max(...amp)); if (hist.length > 170) hist.shift(); } }
  for (let i = wood.length - 1; i >= 0; i--) { const w = wood[i]; w.r += dt * (phase === 'done' ? 330 : 210); w.a *= Math.exp(-dt * 2.3); if (w.r > 420 || w.a < .02) wood.splice(i, 1); } if (wood.length) on = true;
  if (bloom > 0 && bloom < 1) { bloom = Math.min(1, bloom + dt / (calm ? .2 : 1.7)); on = true; if (!calm && Math.random() < dt * 7) wood.push({r: 0, a: 1.1}); }
  if (sheen > 0 && sheen < 1) { sheen = Math.min(1, sheen + dt / 2.6); on = true; }
  if (hint > 0 && !calm) { hint = Math.max(0, hint - dt / 6); on = true; }
  if (!touched && clock < 3.4 && !calm) { on = true; }
  return on;
};

/* ---------- drawing: the parts that never change ---------- */
const local = c => tall ? c.setTransform(S * R, 0, 0, S * R, ox * R, oy * R) : c.setTransform(0, -S * R, S * R, 0, ox * R, oy * R);
const pt = (u, v) => tall ? [ox + u * S, oy + v * S] : [ox + v * S, oy - u * S];
const inv = (x, y) => tall ? [(x - ox) / S, (y - oy) / S] : [(oy - y) / S, (x - ox) / S];
function bodyPath(c, d = 0) { const s = (172 + d) / 172; c.beginPath(); c.moveTo(0, JOIN - d); c.bezierCurveTo(64 * s, JOIN - 3 - d, 122 + d, 490, 122 + d, 548); c.bezierCurveTo(122 + d, 602, 95 + d, 614, 97 + d, 655); c.bezierCurveTo(100 + d, 704, 172 + d, 714, 172 + d, 812); c.bezierCurveTo(172 + d, 912, 104 * s, 955 + d, 0, 955 + d); c.bezierCurveTo(-104 * s, 955 + d, -172 - d, 912, -172 - d, 812); c.bezierCurveTo(-172 - d, 714, -100 - d, 704, -97 - d, 655); c.bezierCurveTo(-95 - d, 614, -122 - d, 602, -122 - d, 548); c.bezierCurveTo(-122 - d, 490, -64 * s, JOIN - 3 - d, 0, JOIN - d); c.closePath(); }
function headPath(c) { c.beginPath(); c.moveTo(-23, NUT + 1); c.bezierCurveTo(-25, 152, -35, 152, -35.5, 138); c.lineTo(-38, 13); c.bezierCurveTo(-26, 12, -20, 3, -9, 7); c.quadraticCurveTo(0, 11, 9, 7); c.bezierCurveTo(20, 3, 26, 12, 38, 13); c.lineTo(35.5, 138); c.bezierCurveTo(35, 152, 25, 152, 23, NUT + 1); c.closePath(); }
function neckPath(c) { c.beginPath(); c.moveTo(-22, NUT); c.lineTo(22, NUT); c.lineTo(28.5, FEND); c.lineTo(-28.5, FEND); c.closePath(); }
const lin = (c, a, b, st) => { const q = c.createLinearGradient(...a, ...b); st.forEach(([p, k]) => q.addColorStop(p, k)); return q; };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function shadowed(c, dx, dy, bl, col, fn) { c.save(); c.shadowColor = col; c.shadowBlur = bl * R * S; c.shadowOffsetX = dx * R * S; c.shadowOffsetY = dy * R * S; fn(); c.restore(); }
function render(F) {
  const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d'); local(c); seed = 11; c.lineCap = 'round';
  // shadows on the wall
  c.fillStyle = '#23130c'; shadowed(c, 9, 15, 20, '#13222c99', () => { bodyPath(c, 1); c.fill(); }); shadowed(c, 6, 10, 9, '#13222c88', () => { headPath(c); c.fill(); neckPath(c); c.fill(); });
  // the side of the body shows away from the light
  c.save(); c.translate(-LU * 7, -LV * 7); bodyPath(c, 1); c.fillStyle = F ? F.edge : '#4a2012'; c.fill(); c.strokeStyle = '#1a0a05'; c.lineWidth = 1.4; c.stroke(); c.restore();
  // spruce top
  c.save(); bodyPath(c); c.clip(); c.fillStyle = lin(c, [LU * 180, 690 + LV * 230], [-LU * 180, 690 - LV * 230], [[0, '#f6dca6'], [.45, '#ebc78a'], [1, '#d2a05a']]); c.fillRect(-190, 460, 380, 510);
  for (let m = -1; m <= 1; m += 2) { seed = 11; let u = .4; while (u < 178) { const w = .25 + rnd() * .7, a = .1 + rnd() * .3, b = rnd() * 2 - 1; c.strokeStyle = `rgba(132,74,24,${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(m * u, 465); c.bezierCurveTo(m * (u + b), 620, m * (u - b * 1.4), 800, m * (u + b * .6), 965); c.stroke(); u += 1 + rnd() * 1.9 + u * .008; } }
  seed = 5; c.lineWidth = .5; for (let i = 0; i < 420; i++) { const u = (rnd() * 2 - 1) * 172, v = 470 + rnd() * 480; c.strokeStyle = `rgba(255,242,205,${.12 + rnd() * .22})`; c.beginPath(); c.moveTo(u, v); c.lineTo(u + 3 + rnd() * 9, v + (rnd() - .5) * 2.5); c.stroke(); }
  if (F) { c.globalCompositeOperation = 'multiply'; const q = c.createRadialGradient(0, 720, 20, 0, 720, 190); q.addColorStop(0, F.mid); q.addColorStop(.55, F.mid); q.addColorStop(1, F.wash); c.fillStyle = q; c.fillRect(-190, 460, 380, 510); c.globalCompositeOperation = 'source-over'; c.strokeStyle = F.edge; c.lineJoin = 'round'; for (let i = 0; i < 26; i++) { c.globalAlpha = .1; c.lineWidth = 8 + i * 4.6; bodyPath(c); c.stroke(); } c.globalAlpha = 1; }
  // window light lying across the lacquer
  c.save(); c.globalCompositeOperation = 'screen'; c.translate(LU * 60, 700 + LV * 60); c.rotate(tall ? -.5 : .95); for (const [x, w, a] of [[-70, 46, .26], [-10, 14, .16]]) { c.fillStyle = lin(c, [x, 0], [x + w, 0], [[0, 'rgba(255,248,230,0)'], [.2, `rgba(255,248,230,${a * (F ? 1.25 : 1)})`], [.85, `rgba(255,248,230,${a * .5})`], [1, 'rgba(255,248,230,0)']]); c.fillRect(x, -330, w, 660); } c.restore();
  // rounded edge
  c.lineWidth = 9; c.strokeStyle = 'rgba(60,22,4,.16)'; bodyPath(c); c.stroke(); c.restore();
  // binding and purfling
  bodyPath(c, -1.4); c.lineWidth = 3.4; c.strokeStyle = '#f3e4c3'; c.stroke(); bodyPath(c, -3.8); c.lineWidth = .9; c.strokeStyle = '#1b0e08'; c.stroke(); bodyPath(c, .4); c.lineWidth = .8; c.stroke();
  // soundhole: rosette, dark, back brace and label seen inside
  const ring = (r, w, k) => { c.beginPath(); c.arc(0, HOLE, r, 0, TAU); c.lineWidth = w; c.strokeStyle = k; c.stroke(); };
  ring(HR + 9.5, 9.5, '#20100a'); seed = 9; for (let i = 0; i < 132; i++) { const a = i / 132 * TAU; c.beginPath(); c.arc(0, HOLE, HR + 9.5, a, a + TAU / 132 * .82); c.lineWidth = 5.4; c.strokeStyle = ['#7b3a17', '#b2662a', '#3b1a0d', '#c98b45', '#5b2611', '#93a9a6'][rnd() * 6 | 0]; c.lineCap = 'butt'; c.stroke(); } c.lineCap = 'round'; ring(HR + 13.4, .9, '#f3e4c3'); ring(HR + 5.6, .9, '#f3e4c3'); ring(HR + 1.6, 3.2, '#d9b06f');
  c.save(); c.beginPath(); c.arc(0, HOLE, HR, 0, TAU); c.clip(); c.fillStyle = '#180b06'; c.fillRect(-60, 540, 120, 120); let q = c.createRadialGradient(-LU * 20, HOLE - LV * 20, 4, 0, HOLE, 62); q.addColorStop(0, '#6a3a1f'); q.addColorStop(.6, '#381a0d'); q.addColorStop(1, '#0d0502'); c.fillStyle = q; c.fillRect(-60, 540, 120, 120); c.globalAlpha = .35; for (let i = -9; i < 10; i++) { c.fillStyle = '#12060277'; c.fillRect(i * 5.3 + Math.sin(i * 7) * 2, 540, 1, 120); } c.globalAlpha = 1; c.fillStyle = '#a8794a'; c.fillRect(-60, 633, 120, 6); c.fillStyle = '#3c1d0e'; c.fillRect(-60, 639, 120, 4);
  c.lineWidth = 26; c.strokeStyle = 'rgba(4,1,0,.16)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(-LU * k * 2.4, HOLE - LV * k * 2.4, HR + 9, 0, TAU); c.stroke(); } c.restore(); ring(HR, 1.1, '#5d3516');
  // bridge
  shadowed(c, 2, 3.5, 4, '#2a1204aa', () => { c.beginPath(); c.moveTo(-68, BR - 7); c.quadraticCurveTo(-44, BR - 7, -36, BR - 11); c.lineTo(36, BR - 11); c.quadraticCurveTo(44, BR - 7, 68, BR - 7); c.lineTo(68, BR + 7); c.quadraticCurveTo(46, BR + 9, 36, BR + 21); c.lineTo(-36, BR + 21); c.quadraticCurveTo(-46, BR + 9, -68, BR + 7); c.closePath(); c.fillStyle = lin(c, [LU * 60, BR + LV * 20], [-LU * 60, BR - LV * 20], [[0, '#6b3a26'], [1, '#2c130c']]); c.fill(); });
  c.lineWidth = .7; c.strokeStyle = '#a4694a'; c.stroke(); c.fillStyle = '#f5ead2'; c.fillRect(-35, BR - 1.6, 70, 3.2); c.fillStyle = '#0006'; c.fillRect(-35, BR + 1.6, 70, 1.1); for (let i = 0; i < 6; i++) { const u = strU(i, BR); c.fillStyle = '#0007'; c.beginPath(); c.arc(u - LU, BR + 11 - LV, 3.6, 0, TAU); c.fill(); c.fillStyle = '#f7efdc'; c.beginPath(); c.arc(u, BR + 11, 3.2, 0, TAU); c.fill(); c.fillStyle = '#1b0e08'; c.beginPath(); c.arc(u, BR + 11, 1, 0, TAU); c.fill(); }
  // neck and fingerboard
  shadowed(c, 3, 5, 5, '#2a1204bb', () => { neckPath(c); c.fillStyle = '#2b130c'; c.fill(); }); c.save(); neckPath(c); c.clip(); c.fillStyle = lin(c, [LU ? 28 * Math.sign(LU) : -28, 0], [LU ? -28 * Math.sign(LU) : 28, 0], [[0, '#6b3927'], [.3, '#4e2618'], [.75, '#3a1a10'], [1, '#210d07']]); c.fillRect(-30, NUT, 60, 400); seed = 21; for (let i = 0; i < 150; i++) { const u = (rnd() * 2 - 1) * 29, v = NUT + rnd() * 390; c.strokeStyle = rnd() < .6 ? `rgba(14,4,1,${.2 + rnd() * .35})` : `rgba(160,92,58,${.1 + rnd() * .2})`; c.lineWidth = .3 + rnd() * .5; c.beginPath(); c.moveTo(u, v); c.lineTo(u + (rnd() - .5), v + 8 + rnd() * 46); c.stroke(); } c.restore();
  for (const n of [3, 5, 7, 9, 12, 15]) { const v = (fret(n - 1) + fret(n)) / 2; for (const u of n === 12 ? [-10.5, 10.5] : [0]) { c.fillStyle = '#0008'; c.beginPath(); c.arc(u, v, 3.5, 0, TAU); c.fill(); c.fillStyle = lin(c, [u - 3, v - 3], [u + 3, v + 3], [[0, '#fffaf0'], [.4, '#d6dfdc'], [.7, '#f4e6df'], [1, '#b9c6c6']]); c.beginPath(); c.arc(u, v, 3, 0, TAU); c.fill(); } }
  for (let n = 1; n <= 16; n++) { const v = fret(n), w = lerp(22, 28.5, (v - NUT) / (FEND - NUT)) - .4; c.lineCap = 'butt'; c.fillStyle = '#0007'; c.fillRect(-w, v + .6, w * 2, 2); c.fillStyle = lin(c, [0, v - 1.1], [0, v + 1.1], [[0, '#8d8a82'], [.35, '#fffdf4'], [.6, '#cfcabd'], [1, '#6a655b']]); c.fillRect(-w, v - 1.1, w * 2, 2.2); }
  for (const m of [-1, 1]) { c.strokeStyle = m * LU > 0 ? 'rgba(255,226,190,.55)' : 'rgba(0,0,0,.5)'; c.lineWidth = .7; c.beginPath(); c.moveTo(m * 21.7, NUT); c.lineTo(m * 28.2, FEND); c.stroke(); }
  // headstock
  headPath(c); c.fillStyle = lin(c, [LU * 40, 80 + LV * 90], [-LU * 40, 80 - LV * 90], [[0, '#5e2f1f'], [.4, '#3f1c12'], [1, '#1d0b06']]); c.fill(); c.save(); headPath(c); c.clip(); seed = 31; for (let i = 0; i < 74; i++) { const u = -39 + i * 1.06 + rnd(), b = rnd() * 4 - 2; c.strokeStyle = rnd() < .55 ? `rgba(10,3,1,${.2 + rnd() * .35})` : `rgba(170,98,62,${.1 + rnd() * .22})`; c.lineWidth = .3 + rnd() * .7; c.beginPath(); c.moveTo(u, 0); c.bezierCurveTo(u + b, 60, u - b, 110, u + b * .5, 170); c.stroke(); }
  c.save(); c.translate(0, 80); c.rotate(tall ? .5 : -1.05); c.fillStyle = lin(c, [-26, 0], [14, 0], [[0, 'rgba(255,240,220,0)'], [.3, 'rgba(255,240,220,.2)'], [.8, 'rgba(255,240,220,.06)'], [1, 'rgba(255,240,220,0)']]); c.fillRect(-26, -120, 40, 240); c.restore(); c.restore();
  headPath(c); c.lineWidth = 1.1; c.strokeStyle = '#e9d4a8'; c.stroke(); c.save(); c.translate(-LU * .9, -LV * .9); c.lineWidth = .6; c.strokeStyle = '#0a0301'; headPath(c); c.stroke(); c.restore();
  c.fillStyle = '#0008'; c.fillRect(-22.6, NUT + 1, 45.2, 3); c.fillStyle = lin(c, [0, NUT - 4.5], [0, NUT + 1.5], [[0, '#fffaf0'], [.6, '#efe2c6'], [1, '#b9a47c']]); c.fillRect(-22.6, NUT - 4.5, 45.2, 6);
  for (let i = 0; i < 6; i++) { const u = side(i) * 21.5, v = PV[i]; c.fillStyle = '#0009'; c.beginPath(); c.arc(u - LU * 1.6, v - LV * 1.6, 8.4, 0, TAU); c.fill(); c.fillStyle = lin(c, [u + LU * 8, v + LV * 8], [u - LU * 8, v - LV * 8], [[0, '#ffffff'], [.35, '#b9bfc2'], [.6, '#6c7478'], [1, '#d9dee0']]); c.beginPath(); c.arc(u, v, 7.8, 0, TAU); c.fill(); c.lineWidth = .5; c.strokeStyle = '#2d3336'; c.stroke(); }
  return o;
}
function build() { if (!W) return; plain = render(null); fancy = render(FIN[fin]); }

/* ---------- drawing: the parts that move ---------- */
const CH = ['#fbfdfd', '#c6cdd0', '#7a8488', '#3c4447'], BZ = ['#fff1c4', '#e2ab4b', '#9a641d', '#4c2c09'];
function mix(i, k) { return brass[i] > .5 ? BZ[k] : CH[k]; }
function button(i) {
  const m = side(i), v = PV[i], a = turns[i].x, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)), hh = 10 * cs + 3.6 * sn, u0 = m * 43, u1 = m * 61, um = (u0 + u1) / 2, k = Math.cos(a);
  g.fillStyle = 'rgba(16,30,38,.42)'; g.beginPath(); g.ellipse(um - LU * 5, v - LV * 5, 9.5, hh + .5, 0, 0, TAU); g.fill();
  g.fillStyle = lin(g, [0, v - 3], [0, v + 3], [[0, mix(i, 2)], [.35, mix(i, 0)], [.6, mix(i, 1)], [1, mix(i, 3)]]); g.fillRect(Math.min(m * 35, m * 45), v - 2.6, 10, 5.2); g.fillRect(m > 0 ? 39 : -42, v - 4, 3, 8);
  g.beginPath(); g.moveTo(u0, v - 3); g.bezierCurveTo(u0 + m * 3, v - hh, u0 + m * 7, v - hh, u0 + m * 11, v - hh); g.bezierCurveTo(u1 + m * 1, v - hh, u1 + m * 1, v - hh * .4, u1 - m * .8, v); g.bezierCurveTo(u1 + m * 1, v + hh * .4, u1 + m * 1, v + hh, u0 + m * 11, v + hh); g.bezierCurveTo(u0 + m * 7, v + hh, u0 + m * 3, v + hh, u0, v + 3); g.closePath();
  const p = clamp(.5 + k * .32, .12, .88); g.fillStyle = lin(g, [0, v - hh], [0, v + hh], [[0, mix(i, 1)], [Math.max(.02, p - .22), mix(i, 2)], [p, mix(i, 0)], [Math.min(.97, p + .14), mix(i, 1)], [1, mix(i, 3)]]); g.fill(); g.lineWidth = .6; g.strokeStyle = mix(i, 3); g.stroke();
  if (cs > .3) { g.globalAlpha = (cs - .3) * .8; g.strokeStyle = '#fff'; g.lineWidth = .9; g.beginPath(); g.ellipse(um + m, v, 5.4, Math.max(.5, hh - 3.4), 0, m > 0 ? -2 : 1.2, m > 0 ? 1 : 4.2); g.stroke(); g.globalAlpha = 1; }
  // post
  const pu = m * 21.5; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(pu - LU * 2.2, v - LV * 2.2, 5, 0, TAU); g.fill(); g.fillStyle = lin(g, [pu + LU * 5, v + LV * 5], [pu - LU * 5, v - LV * 5], [[0, mix(i, 0)], [.5, mix(i, 1)], [1, mix(i, 2)]]); g.beginPath(); g.arc(pu, v, 4.6, 0, TAU); g.fill();
  g.strokeStyle = i < 4 ? '#c18a45' : '#e6eaec'; g.lineWidth = .55; for (let r = 3.4; r < 5.6; r += .8) { g.beginPath(); g.arc(pu, v, r, 0, TAU); g.stroke(); } g.save(); g.translate(pu, v); g.rotate(a / 5); g.fillStyle = '#23282a'; g.fillRect(-3, -.6, 6, 1.2); g.restore();
}
const mat = i => i < 4 ? ['#5c3710', '#c98f45', '#ffe6b0'] : ['#4a5256', '#c8d0d3', '#ffffff'];
function stringLine(i) {
  const m = side(i), [dk, md, hi] = mat(i), w = GA[i] * (tall ? 1.35 : 1.1), c = cur(), ref = c > 0 && i === c - 1, st = phase === 'tune' && ref ? at5 : phase !== 'tune' && CF[i] ? (fret(CF[i] - 1) + fret(CF[i])) / 2 : NUT;
  const nu = strU(i, NUT), bu = strU(i, BR), a0 = Math.atan2(PV[i] - NUT, m * 21.5 - nu); void a0;
  const px = m * 21.5 - m * 4.6;
  const path = b => { g.beginPath(); g.moveTo(px, PV[i]); g.lineTo(nu, NUT - 2); if (st > NUT) g.lineTo(strU(i, st), st); if (!b) g.lineTo(bu, BR); else for (let k = 0; k <= 22; k++) { const f = k / 22, v = lerp(st, BR, f); g.lineTo(strU(i, v) + b * Math.sin(Math.PI * f), v); } g.lineTo(bu, BR + 9); };
  g.lineJoin = 'round'; g.save(); g.translate(-LU * 2.6, -LV * 2.6); g.strokeStyle = 'rgba(10,3,0,.34)'; g.lineWidth = w; path(0); g.stroke(); g.restore();
  const beating = phase === 'tune' && (ref || i === c) && lockT <= 0, E = beating ? .1 + .9 * Math.abs(Math.cos(Math.PI * ph)) : 1, A = amp[i] * E * (phase === 'tune' ? (tall ? 9 : 8) : 5.4) * (i > 3 ? .85 : 1);
  if (A > .15) { // the blur: thin through the middle, dense where the string turns round
    const U = f => { const v = lerp(st, BR, f); return [strU(i, v), v]; }, env = s => { for (let k = 0; k <= 24; k++) { const f = s > 0 ? k / 24 : 1 - k / 24, [u, v] = U(f); g.lineTo(u + s * A * Math.sin(Math.PI * f), v); } };
    g.beginPath(); g.moveTo(...U(0)); env(1); env(-1); g.closePath(); g.globalAlpha = .3; g.fillStyle = hi; g.fill();
    g.globalAlpha = .75; g.strokeStyle = hi; g.lineWidth = Math.max(.7, w * .6); path(A); g.stroke(); path(-A); g.stroke(); g.globalAlpha = .4; g.strokeStyle = md; for (const s of [-.72, -.36, .36, .72]) { path(A * s); g.stroke(); }
    g.globalAlpha = .8; const now = A * Math.sin(clock * 61 + i * 2); g.strokeStyle = md; g.lineWidth = w; path(now); g.stroke(); g.globalAlpha = 1; return;
  }
  g.strokeStyle = dk; g.lineWidth = w + .5; path(0); g.stroke(); g.strokeStyle = md; g.lineWidth = w; path(0); g.stroke(); if (i < 4) { g.setLineDash([.55, .75]); g.strokeStyle = dk; g.lineWidth = w; path(0); g.stroke(); g.setLineDash([]); } g.strokeStyle = hi; g.globalAlpha = .85; g.lineWidth = w * .34; g.save(); g.translate(LU * w * .22, LV * w * .22); path(0); g.stroke(); g.restore(); g.globalAlpha = 1;
}
function sticker(i, v, s = 1) { const u = strU(i, v), r = 4.7 * s; g.fillStyle = '#0008'; g.beginPath(); g.arc(u - LU * 1.6, v - LV * 1.6, r, 0, TAU); g.fill(); g.fillStyle = '#d7261e'; g.beginPath(); g.arc(u, v, r, 0, TAU); g.fill(); g.strokeStyle = '#ff9d92'; g.lineWidth = .8; const a = Math.atan2(LV, LU); g.beginPath(); g.arc(u, v, r - .9, a - 1, a + 1); g.stroke(); }
function arrow(i) {
  const [x, y] = pt(side(i) * 53, PV[i]), r = tall ? 20 : 17 * S, sw = calm ? 1 : .5 + .5 * Math.sin(clock * 3.2), a0 = tall ? (i < 3 ? 1.9 : -1.2) : (i < 3 ? .3 : -2.75), a = a0 + sw * .35, b = a + 2.5; g.save(); g.setTransform(R, 0, 0, R, 0, 0);
  for (const [k, w] of [['#fff', 8.5], ['#d7261e', 4.8]]) { g.strokeStyle = g.fillStyle = k; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); for (const [e, d] of job ? [[b, 1], [a, -1]] : [[b, 1]]) { const ex = x + r * Math.cos(e), ey = y + r * Math.sin(e), t = e + d * (Math.PI / 2 + .12), L = 9; g.beginPath(); g.moveTo(ex + Math.cos(t) * L, ey + Math.sin(t) * L); g.lineTo(ex + Math.cos(t + 2.2) * L, ey + Math.sin(t + 2.2) * L); g.lineTo(ex + Math.cos(t - 2.2) * L, ey + Math.sin(t - 2.2) * L); g.closePath(); g.stroke(); g.fill(); } } g.restore();
}
const draw = () => {
  if (!plain) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bloom >= 1 ? fancy : plain, 0, 0);
  if (bloom > 0 && bloom < 1) { const [x, y] = pt(0, HOLE), r = (1 - Math.pow(1 - bloom, 2)) * 400 * S; g.save(); g.setTransform(R, 0, 0, R, 0, 0); g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * TAU, q = r * (1 + .035 * Math.sin(a * 5 + 1) + .02 * Math.sin(a * 11)); g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.clip(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fancy, 0, 0); g.restore(); }
  local(g); const c = cur();
  // ripples running out through the wood, and the air moving in the hole
  if (wood.length || sheen) { g.save(); bodyPath(g, -5); g.clip(); g.beginPath(); g.rect(-200, 460, 400, 520); g.moveTo(HR + 14, HOLE); g.arc(0, HOLE, HR + 14, 0, TAU); g.clip('evenodd');
    for (const w of wood) { const r = HR + 6 + w.r, a = Math.min(.8, w.a) * clamp(1 - w.r / 330, 0, 1); g.lineWidth = 6; g.strokeStyle = `rgba(255,250,228,${a * .75})`; g.beginPath(); g.arc(0, HOLE, r, 0, TAU); g.stroke(); g.lineWidth = 4; g.strokeStyle = `rgba(88,38,6,${a * .5})`; g.beginPath(); g.arc(-LU * 3, HOLE - LV * 3, r + 4.6, 0, TAU); g.stroke(); }
    if (sheen > 0 && sheen < 1) { g.globalCompositeOperation = 'screen'; g.translate(0, 700); g.rotate(tall ? -.5 : .95); for (const [d, w2, al] of [[0, 90, .5], [.16, 34, .34], [.3, 16, .24]]) { const x = lerp(-420, 460, clamp((sheen * 1.35 - d), 0, 1)); g.fillStyle = lin(g, [x, 0], [x + w2, 0], [[0, 'rgba(255,246,220,0)'], [.5, `rgba(255,246,220,${al})`], [1, 'rgba(255,246,220,0)']]); g.fillRect(x, -420, w2, 840); } }
    g.restore(); }
  const big = Math.max(...amp); if (big > .03) { const E = c >= 0 && lockT <= 0 ? Math.abs(Math.cos(Math.PI * ph)) : 1; g.save(); g.beginPath(); g.arc(0, HOLE, HR - 1, 0, TAU); g.clip(); for (let k = 0; k < 4; k++) { const r = HR * (.22 + k * .24) + E * 4; g.lineWidth = 2.6; g.strokeStyle = `rgba(233,176,104,${big * E * (.5 - k * .07)})`; g.beginPath(); g.arc(0, HOLE, r, 0, TAU); g.stroke(); } g.restore(); }
  for (let i = 0; i < 6; i++) button(i); if (c > 0) sticker(c - 1, at5); else if (phase !== 'tune') CF.forEach((n, i) => n && sticker(i, (fret(n - 1) + fret(n)) / 2)); for (let i = 0; i < 6; i++) stringLine(i);
  if (c >= 0 && !held && lockT <= 0 && (hint > 0 || (calm && !touched) || !touched)) arrow(c);
  if (phase === 'strum') { const s = calm ? 1 : .5 - .5 * Math.cos(clock * 2.6), v = tall ? 505 : 690, [x0, y0] = pt(-38, v), [x1, y1] = pt(38, v), x = lerp(x0, x1, s), y = lerp(y0, y1, s); g.save(); g.setTransform(R, 0, 0, R, 0, 0); g.lineCap = 'round'; for (const [k, w] of [['#fff', 9], ['#d7261e', 5]]) { g.strokeStyle = k; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fillStyle = '#d7261e'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore(); }
  drawTrace();
};
let tg, TW = 0, TH = 0; function fitTrace() { TW = tr.clientWidth; TH = tr.clientHeight; if (!TW) return; tr.width = TW * R; tr.height = TH * R; tg = tr.getContext('2d'); }
function drawTrace() { // the wobble drawn in red pen, for anyone listening on mute
  if (!tg || tr.hidden) return; tg.setTransform(R, 0, 0, R, 0, 0); tg.clearRect(0, 0, TW, TH); tg.strokeStyle = '#c3cbce'; tg.lineWidth = 1; tg.beginPath(); tg.moveTo(0, TH / 2); tg.lineTo(TW, TH / 2); tg.stroke();
  const h = hist.filter(v => v >= 0), n = 170, x = i => TW - (h.length - 1 - i) * TW / (n - 1), M = TH / 2 - 2; if (h.length < 2) return;
  tg.beginPath(); h.forEach((v, i) => tg.lineTo(x(i), TH / 2 - v * M)); for (let i = h.length - 1; i >= 0; i--) tg.lineTo(x(i), TH / 2 + h[i] * M); tg.closePath(); tg.fillStyle = '#d7261e'; tg.fill();
}
const world = loop(cv, step, draw);
document.addEventListener('visibilitychange', () => { if (document.hidden) held = false; });

/* ---------- layout ---------- */
const pegEls = OPEN.map((_, i) => { const d = document.createElement('div'); d.className = 'peg'; pegBox.append(d); return d; });
function placePegs() { pegEls.forEach((d, i) => { const [x, y] = pt(side(i) * 52, PV[i]); d.style.left = x + 'px'; d.style.top = y + 'px'; d.classList.toggle('on', i === cur()); }); }
const mq = matchMedia('(max-width:820px)'), keys = $('keys'), tag = $('tag'), hero = document.querySelector('.hero');
function fit() {
  W = box.clientWidth; const full = mq.matches; H = full ? box.clientHeight : hero.clientHeight; if (!W || !H) return; R = Math.min(2, devicePixelRatio || 1); tall = full;
  if (full) { if (keys.parentNode !== hero) hero.append(keys); } else if (keys.parentNode !== tag) tag.append(keys);
  cv.width = Math.round(W * R); cv.height = Math.round(H * R); g = cv.getContext('2d');
  if (tall) { S = Math.min(H / 668, W / 330); ox = W - 72 * S; oy = 8 * S; LU = -.55; LV = -.83; }
  else { S = W / 868; if (S * 360 > H * .8) S = H * .8 / 360; ox = 22 * S; oy = H * (H < 760 ? .5 : .515); LU = .86; LV = -.5; }
  const st = box.style; if (tall) { const cw = ox - 53 * S - 48; st.setProperty('--sg', cw / 3.5 + 'px'); st.setProperty('--signy', '26px'); st.setProperty('--tagw', Math.min(300, cw + 6) + 'px'); st.setProperty('--tagy', 26 + cw / 3.3 * 1.45 + 26 + 'px'); st.removeProperty('--wallh'); }
  else { const top = oy - 66 * S, sg = Math.min((ox + (JOIN - 8) * S - 60) / 3.42, (top - 26) / 1.16); st.setProperty('--sg', sg + 'px'); st.setProperty('--signy', Math.max(8, (top - sg * 1.2) / 2) + 'px'); st.setProperty('--wallh', Math.round(oy + 80 * S) + 'px'); }
  const [x0, y0] = pt(tall ? -72 : 46, NUT + 6), [x1, y1] = pt(tall ? 72 : -46, BR); Object.assign(strumEl.style, {left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px'});
  build(); placePegs(); fitTrace(); draw(); world.wake();
}

/* ---------- hands ---------- */
let prev = null; const upos = p => { const b = strumEl.offsetLeft, t = strumEl.offsetTop; return inv(p.x + b, p.y + t); };
const sweep = p => { const [u, v] = upos(p); if (prev !== null) { const a = prev, d = u > a; for (let k = 0; k < 6; k++) { const i = d ? k : 5 - k, s = strU(i, clamp(v, NUT, BR)); if ((a - s) * (u - s) < 0) cross(i); } } prev = u; };
drag(strumEl, {start(p) { sound.unlock(); begin(); prev = null; sweep(p); world.wake(); }, move: sweep, end() { prev = null; }, tap(p) { const [u, v] = upos(p); let b = 0; for (let i = 1; i < 6; i++) if (Math.abs(strU(i, v) - u) < Math.abs(strU(b, v) - u)) b = i; if (Math.abs(strU(b, v) - u) < 14) cross(b); }});
pegEls.forEach((el, i) => { let a = 0; const ang = p => Math.atan2(p.y - p.h / 2, p.x - p.w / 2);
  drag(el, {start(p) { sound.unlock(); begin(); if (i !== cur()) { sound.tap(1.2); if (cur() >= 0 && lockT <= 0) { hint = 1; say('That one is fine. Turn the ' + NAME[cur()] + ' peg, by the red arrow.'); } world.wake(); return false; } held = true; a = ang(p); if (amp[i] < .7) pair(); world.wake(); },
    move(p) { if (i !== cur() || lockT > 0) return; const n = ang(p); let d = n - a; d -= Math.round(d / TAU) * TAU; a = n; if (Math.hypot(p.x - p.w / 2, p.y - p.h / 2) < 5) return; const t = turns[i], o = t.base + (t.to - t.zero) * HZ; if (Math.abs(o) > 6 && o * d > 0) d *= clamp(1 - (Math.abs(o) - 6) / 3, 0, 1); t.to += d; world.wake(); },
    end() { held = false; world.wake(); }, tap() { if (i === cur()) say('Keep hold and drag in a circle round the peg.'); }}); });
$('turn').onclick = () => { sound.unlock(); if (phase === 'tune') nudge(0); else if (phase === 'strum') strumAll(); else again(); };
$('pluck').onclick = () => { sound.unlock(); begin(); if (phase === 'tune') pair(); else strumAll(); };
sound.muteButton($('mute')); $('mute').addEventListener('click', () => { if (bus) bus.gain.value = sound.muted ? 0 : .62; });
game.addEventListener('keydown', e => { const k = e.key; if (k === ' ' || k === 'Enter') { e.preventDefault(); if (e.repeat) return; sound.unlock(); begin(); if (phase === 'tune') pair(); else strumAll(); } else if (/^Arrow/.test(k) && phase === 'tune') { e.preventDefault(); sound.unlock(); nudge(k === 'ArrowRight' || k === 'ArrowUp' ? 1 : -1); } });
fit(); new ResizeObserver(() => { const h = mq.matches ? box.clientHeight : hero.clientHeight; if (box.clientWidth !== W || Math.abs(h - H) > 1) fit(); }).observe(hero); document.fonts && document.fonts.ready.then(() => world.wake());
if (!calm) { amp[0] = amp[1] = .85; hist = Array.from({length: 170}, (_, i) => .75 * (.06 + .94 * Math.abs(Math.cos(i / 170 * Math.PI * 9))) ); } else hist = Array.from({length: 170}, (_, i) => .75 * (.06 + .94 * Math.abs(Math.cos(i / 170 * Math.PI * 9))));
setButtons(); world.wake();
window.__g = {get phase() { return phase; }, off: () => off(cur()), pt, cur, get job() { return job; }, PV, side};
})();
