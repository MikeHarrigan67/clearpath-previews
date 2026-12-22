/* language switch, then the molcajete */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let L = 'en'; try { L = localStorage.getItem('sd-lang') || (/^es/i.test(navigator.language) ? 'es' : 'en'); } catch {}
const DAYS = {Sunday: 'Domingo', Monday: 'Lunes', Tuesday: 'Martes', Wednesday: 'Miércoles', Thursday: 'Jueves', Friday: 'Viernes', Saturday: 'Sábado'};
const T = {es: s => s.replace('Open today until', 'Abierto hoy hasta las').replace('Opens today at', 'Abre hoy a las').replace(/Closed now\. Opens tomorrow at/, 'Cerrado ahora. Abre mañana a las').replace(' to ', ' a ').replace(/\b\w+day\b/, d => DAYS[d] || d), en: s => s};
$$('[data-now],[data-hours] b,[data-hours] span').forEach(e => { e.dataset.en = e.textContent; e.dataset.es = T.es(e.textContent); });
$$('[data-es]').forEach(e => { if (!e.dataset.en) e.dataset.en = e.textContent; });
$$('[data-es-alt]').forEach(e => { e.dataset.enAlt = e.alt; });
$$('[data-es-label]').forEach(e => { e.dataset.enLabel = e.getAttribute('aria-label'); });
const TITLE = {en: document.title, es: 'San Diego Mexican Grocery, tienda mexicana en Hatfield PA'};
let relabel = () => {};
function lang(l) {
  L = l; document.documentElement.lang = l; document.title = TITLE[l];
  $$('[data-es]').forEach(e => { e.textContent = e.dataset[l]; });
  $$('.pantry dd').forEach(e => { e.lang = e.previousElementSibling.dataset.en === 'Loroco' ? l : l === 'en' ? 'es' : 'en'; });
  $$('[data-es-alt]').forEach(e => { e.alt = l === 'es' ? e.dataset.esAlt : e.dataset.enAlt; });
  $$('[data-es-label]').forEach(e => { e.setAttribute('aria-label', l === 'es' ? e.dataset.esLabel : e.dataset.enLabel); });
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  relabel();
}
$$('[data-lang]').forEach(b => b.addEventListener('click', () => { lang(b.dataset.lang); try { localStorage.setItem('sd-lang', L); } catch {} }));

/* ---------- the molcajete ---------- */
const {spring, loop, canvas, drag, sound: S, bits, clamp, lerp, rand, calm, shake} = Play;
const SAY = {
  start: ['Grab the stone. Grind the garlic, round and round.', 'Tome la piedra. Muela el ajo, en círculos.'],
  garlic: ['Garlic’s open. Salt next, it helps the stone bite.', 'El ajo ya abrió. Ahora la sal, ayuda a moler.'],
  salt: ['Now the chile. Keep the circles going.', 'Ahora el chile. Siga en círculos.'],
  grind: ['Keep grinding until it’s a paste.', 'Siga moliendo hasta que sea pasta.'],
  paste: ['That’s a paste. Now the tomato goes in.', 'Ya es pasta. Ahora sí, el jitomate.'],
  tomato: ['Tomato’s in. Break it open.', 'Ya está el jitomate. Ábralo.'],
  sauce: ['Red already. A few more turns.', 'Ya está roja. Unas vueltas más.'],
  early: ['Tomato first? Now everything swims. It still works, grind on.', '¿Primero el jitomate? Ahora todo nada. Igual sale, siga.'],
  earlyneed: ['Wet already. The rest still has to go in.', 'Ya está aguado. Todavía falta echar lo demás.'],
  chip: ['Dip now for chunky, or grind on for smooth.', 'Pruebe ya, martajada. O siga, más molida.'],
  fast: ['Easy. That one landed on the table.', 'Con calma. Eso cayó en la mesa.'],
  eFirst: ['Tomato first, and it still came out good. Paste first next time, less splash.', 'Primero el jitomate, y salió buena. La próxima, primero la pasta.'],
  eMess: ['Good salsa. Some of it is on the table.', 'Buena salsa. Una parte quedó en la mesa.'],
  eChunk: ['Chunky, with the paste made first. That’s the way.', 'Martajada, y con la pasta primero. Así se hace.'],
  eSmooth: ['Smooth all the way down. Your arm earned that chip.', 'Bien molida. Su brazo se ganó ese totopo.']};
const BTN = {grind: ['Grind for me', 'Moler por mí'], salt: ['Add the salt', 'Echar la sal'], chile: ['Add the chile', 'Echar el chile'], tomato: ['Add the tomato', 'Echar el jitomate'], dip: ['Dip the chip', 'Probar con totopo'], again: ['Make another', 'Hacer otra']};
const MUTE = {on: ['Sound on', 'Con sonido'], off: ['Sound off', 'Sin sonido']};
const cv = $('#cv'), zone = $('#zone'), sayEl = $('#say'), help = $('#help'), mute = $('#mute'), hand = $('#hand');
const ING = {}; $$('.ing').forEach(b => { ING[b.dataset.i] = b; });
let sayKey = 'start', btnKey = 'grind';
const word = a => a[L === 'es' ? 1 : 0];
const say = k => { if (k !== sayKey) { sayKey = k; sayEl.textContent = word(SAY[k]); } };
const label = k => { btnKey = k; help.textContent = word(BTN[k]); };
S.muteButton(mute); const muteLabel = () => { mute.textContent = word(MUTE[S.muted ? 'off' : 'on']); }; mute.addEventListener('click', muteLabel);
relabel = () => { sayEl.textContent = word(SAY[sayKey]); label(btnKey); muteLabel(); };
lang(L);

const img = {}; let ready = 0;
const NAMES = ['molcajete', 'tejolote', 'garlic', 'chile', 'tomato', 'salt', 'saltempty', 'chip', 'sh_garlic', 'sh_chile', 'sh_tomato', 'sh_salt'];
/* RAD: radius of the filled hollow, SQ: how flat a level circle looks from here, LV: how deep the filling sits. All in rim radiuses. */
const RAD = .60, SQ = .616, LV = .285, PX = 580;
const ANCH = {garlic: [150, 172, 300, 240], chile: [355, 159, 640, 260], tomato: [220, 350, 440, 440], salt: [210, 211, 420, 340], chip: [220, 385, 440, 440]};
let g, W = 0, H = 0, cx = 0, cy = 0, R = 1, phone = false, home = {}, iscale = 1;
const X = x => cx + x * RAD * R, Y = y => cy + LV * R + y * RAD * SQ * R;

/* the filling is painted flat from above, colour and height, then lit pixel by pixel and laid into the bowl */
const N = 300, mk = (w = N, h = N) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const opt = {willReadFrequently: true};
const P = mk(), p = P.getContext('2d', opt), Q = mk(), q = Q.getContext('2d', opt), C = mk(), c = C.getContext('2d', opt), D = mk(), d = D.getContext('2d', opt), LIT = mk(), lit = LIT.getContext('2d'), tmp = mk(120, 120), t = tmp.getContext('2d', opt);
const MASK = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * 2 - 1, v = y / N * 2 - 1, a = Math.atan2(v, u), e = .93 + .022 * Math.sin(a * 5 + 1) + .014 * Math.sin(a * 11) + .008 * Math.sin(a * 23 + 2); MASK[y * N + x] = Math.max(0, Math.min(1, (e - Math.hypot(u, v)) * 16)); }
const out = lit.createImageData(N, N), n2 = v => (v * .5 + .5) * N;
const COL = {
  garlic: ['#efe0b4', '#e6d198', '#f7ecca', '#d9c188'], salt: ['#ffffff', '#f4f2ee'],
  chile: ['#2c5f17', '#3f7d22', '#6c9a35', '#24500f', '#a9bf62'], tomato: ['#d03c21', '#e05633', '#b92a17', '#ea7046', '#c63822'],
  seed: ['#f0d58d', '#e9c56f'], char: ['#2b130c', '#3b1a0f']};
const GLAZE = {garlic: '226,206,150', chile: '118,146,58', tomato: '212,66,32'};
let chunks, bodies, inBowl, order, path, pasteWork, saucework, flung, state, decals, chipIn, dirty, ground, lastSay, auto, kb, saltLeft;

const pick = a => a[Math.random() * a.length | 0];
function chunk(kind, x, y, s, col) { const n = kind === 'salt' ? 4 : 6 + (Math.random() * 3 | 0), k = []; for (let i = 0; i < n; i++) k.push(rand(.62, 1.1)); return {kind, x, y, s, a: rand(0, 6.3), k, col: col || pick(COL[kind]), st: kind === 'skin' ? .4 : rand(.6, 1), hz: rand(120, 215)}; }
function add(o) { if (chunks.length > 270) bake(chunks.shift()); chunks.push(o); dirty = true; }
function poly(k, o, sc, dx = 0, dy = 0) { k.beginPath(); const m = o.k.length; for (let i = 0; i <= m; i++) { const a = o.a + i / m * 6.283, r = o.k[i % m] * o.s * N / 2 * sc, x = n2(o.x) + dx + Math.cos(a) * r, y = n2(o.y) + dy + Math.sin(a) * r * o.st; if (!i) k.moveTo(x, y); else k.quadraticCurveTo(n2(o.x) + dx + Math.cos(a - 3.14 / m) * r * 1.12, n2(o.y) + dy + Math.sin(a - 3.14 / m) * r * o.st * 1.12, x, y); } k.closePath(); }
function bake(o) { p.globalAlpha = .8; p.fillStyle = o.col; poly(p, o, 1.15); p.fill(); q.globalAlpha = .7; const h = o.hz | 0; q.fillStyle = `rgb(${h},${h},${h})`; poly(q, o, 1.1); q.fill(); p.globalAlpha = q.globalAlpha = 1; dirty = true; }
function stamp(k, x, y, r, rgb, al) { const X0 = n2(x), Y0 = n2(y), r0 = r * N / 2, gr = k.createRadialGradient(X0, Y0, 0, X0, Y0, r0); gr.addColorStop(0, `rgba(${rgb},${al})`); gr.addColorStop(.6, `rgba(${rgb},${al * .75})`); gr.addColorStop(1, `rgba(${rgb},0)`); k.fillStyle = gr; k.fillRect(X0 - r0, Y0 - r0, r0 * 2, r0 * 2); }

function reset(first) {
  chunks = []; inBowl = new Set(['garlic']); order = ['garlic']; path = 0; pasteWork = 0; saucework = 0; flung = 0; state = 'play'; decals = []; chipIn = null; auto = 0; kb = 0; dirty = true; saltLeft = true; lastSay = 0;
  bodies = [body('garlic', -.42, -.10, -.35), body('garlic', -.12, .36, .4)];
  [p, q, c, d, lit].forEach(k => k.clearRect(0, 0, N, N));
  Object.values(ING).forEach(b => b.classList.toggle('gone', b.dataset.i === 'chip'));
  hand.hidden = true; sayKey = ''; say('start'); label('grind');
  for (const k in home) home[k].in = false;
}
function body(kind, x, y, rot) { return {kind, x, y, rot, vx: 0, vy: 0, hp: 1, sq: spring({x: 1, stiff: 320, damp: 13}), z: spring({stiff: 260, damp: 17}), r: {garlic: .2, chile: .3, tomato: .36}[kind]}; }

const px = spring({x: .24, stiff: 420, damp: 34}), py = spring({x: -.12, stiff: 420, damp: 34}), tilt = spring({x: .80, stiff: 120, damp: 11}), press = spring({stiff: 300, damp: 20}), sway = spring({stiff: 150, damp: 9});
const crumbs = bits(110), sh = shake();
let held = null, idle = 9, ang = 0, speed = 0, lastSeg = null, hint = 1, hintT = 0, touched = false, sfx = 0, now = 0, toss = [], lift = null;
const rubDry = S.rub(700, .7), rubWet = S.rub(300, .8);
const broken = k => inBowl.has(k) && !bodies.some(b => b.kind === k) && !toss.some(o => o.kind === k);
const wet = () => broken('tomato') ? 1 : inBowl.has('chile') ? .35 : .18;
const needPaste = 5.2;

function need() {
  if (state === 'done') return 'again';
  if (state !== 'play') return 'dip';
  if (!broken('garlic') && bodies.length) return 'grind';
  if (!inBowl.has('salt')) return 'salt'; if (!inBowl.has('chile')) return 'chile';
  if (!broken('chile')) return 'grind';
  if (!inBowl.has('tomato')) return pasteWork < needPaste ? 'grind' : 'tomato';
  if (!broken('tomato') || saucework < 8) return 'grind';
  return 'dip';
}
function guide() {
  if (state !== 'play') return; const n = need(); if (auto <= 0) label(n);
  if (now < lastSay) return;
  const early = inBowl.has('tomato') && order.indexOf('tomato') < 3;
  if (n === 'dip') { if (!chipIn) showChip(); say('chip'); }
  else if (early) say(n === 'salt' || n === 'chile' ? 'earlyneed' : 'early');
  else if (n === 'salt') say('garlic'); else if (n === 'chile') say('salt');
  else if (n === 'tomato') say('paste');
  else if (inBowl.has('tomato')) say(broken('tomato') ? 'sauce' : 'tomato'); else if (inBowl.has('chile')) say('grind');
}
function showChip() { chipIn = {x: spring({x: W + 160, stiff: 110, damp: 15}), y: spring({x: home.chip.y, stiff: 110, damp: 15}), r: spring({x: 1.4, stiff: 90, damp: 11}), s: spring({x: 1, stiff: 160, damp: 16}), ph: 'wait', t: 0, load: 0}; chipIn.x.to = home.chip.x; chipIn.r.to = .5; ING.chip.classList.remove('gone'); S.tap(1.4); place(ING.chip, home.chip); }

function addIng(k, from) {
  if (state !== 'play' || inBowl.has(k)) return; touched = true;
  inBowl.add(k); order.push(k); ING[k].classList.add('gone'); const hx = from || home[k];
  if (document.activeElement === ING[k]) zone.focus({preventScroll: true});
  const tx = {salt: .1, chile: -.12, tomato: .12}[k], ty = {salt: 0, chile: .08, tomato: -.02}[k];
  toss.push({kind: k, x0: hx.x, y0: hx.y, tx, ty, t: 0, len: from ? .26 : .55, up: from ? 6 : R * .30, r: home[k].r, s0: iscale}); saltLeft = k === 'salt' ? false : saltLeft;
  if (!from) S.slice(.7); world.wake();
}
function land(o) {
  const {kind: k, tx, ty} = o; press.kick(-2);
  if (k === 'salt') { S.tick(1.5); S.slice(1.9); for (let i = 0; i < 90; i++) { const a = rand(0, 6.3), r = Math.sqrt(Math.random()) * .42; add(chunk('salt', tx + Math.cos(a) * r, ty + Math.sin(a) * r, rand(.008, .019))); } bodies.forEach(b => b.salted = true); }
  else {
    const b = body(k, tx, ty, k === 'chile' ? .3 : rand(-.3, .3)); b.sq.x = .72; b.sq.kick(-3); bodies.push(b); S.thud(k === 'tomato' ? 1 : 1.7, .8); if (k === 'tomato') world.stop(45);
    if (k === 'tomato' && order.indexOf('tomato') < 3) { say('early'); lastSay = now + 3; splash(tx, ty, 26, 1.25, 'tomato'); S.slice(.45); sh.hit(4); for (let i = 0; i < 9; i++) stamp(p, rand(-.5, .5), rand(-.5, .5), rand(.1, .25), GLAZE.tomato, .5); dirty = true; }
    else splash(tx, ty, k === 'tomato' ? 8 : 4, .6, 'last');
  }
  idle = 0; world.wake();
}
function splash(x, y, n, pow, kind) { const cols = kind === 'last' ? order.filter(k => k !== 'salt') : [kind];
  crumbs.burst(n, () => { const a = rand(0, 6.3), v = rand(.25, .75) * pow * R; return {x: X(x) + rand(-8, 8), y: Y(y) - 6, vx: Math.cos(a) * v * 1.1, vy: -rand(.45, 1.05) * R * Math.sqrt(pow) * 1.25, gravity: R * 4.2, drag: .3, fade: .35, life: 1, floor: Y(y) + Math.sin(a) * R * .5 * pow, s: rand(1.6, 5) * R / 280, col: pick(COL[pick(cols)] || COL.tomato), wet: kind !== 'garlic'}; }); }
function smash(b) {
  bodies.splice(bodies.indexOf(b), 1); const k = b.kind, T = k === 'tomato';
  if (T) { S.slice(.4); S.thud(.8, .7); world.stop(60); sh.hit(3); } else { S.pop(k === 'garlic' ? .55 : .8); S.tap(k === 'garlic' ? 1.1 : 1.6); world.stop(40); }
  splash(b.x, b.y, T ? 20 : 7, T ? .95 : .5, k);
  const n = T ? 54 : k === 'chile' ? 34 : 13, sp = b.r * (T ? 1.5 : 1.1);
  if (T) for (let i = 0; i < 12; i++) { stamp(p, b.x + rand(-.35, .35), b.y + rand(-.35, .35), rand(.2, .42), GLAZE.tomato, .55); stamp(q, b.x + rand(-.35, .35), b.y + rand(-.35, .35), .3, '110,110,110', .4); }
  else stamp(p, b.x, b.y, b.r * 1.3, GLAZE[k], .6);
  for (let i = 0; i < n; i++) { const a = rand(0, 6.3), r = Math.sqrt(Math.random()) * sp; let x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r; if (k === 'chile') { x = b.x + rand(-.42, .42) * Math.cos(b.rot); y = b.y + rand(-.12, .12) + (x - b.x) * Math.sin(b.rot); } const m = Math.hypot(x, y); if (m > .9) { x *= .9 / m; y *= .9 / m; } add(chunk(k, x, y, T ? rand(.05, .13) : k === 'chile' ? rand(.045, .10) : rand(.05, .10))); }
  if (T || k === 'chile') for (let i = 0; i < (T ? 34 : 22); i++) add(chunk('seed', clamp(b.x + rand(-.4, .4), -.8, .8), clamp(b.y + rand(-.4, .4), -.8, .8), rand(.012, .02)));
  if (T) for (let i = 0; i < 9; i++) add(chunk('char', clamp(b.x + rand(-.4, .4), -.8, .8), clamp(b.y + rand(-.4, .4), -.8, .8), rand(.02, .045)));
  dirty = true;
}

/* one 1/120 s step: springs, contact, work */
function step(dt) {
  if (!W || ready < NAMES.length) return false; now += dt; let live = false; if (lastSay) { live = true; if (now >= lastSay) { lastSay = 0; guide(); } }
  if (!touched && !calm && state === 'play') { hintT += dt; if (hintT < 5.2) live = true; }
  else if (hint > 0) { hint = Math.max(0, hint - dt * 5); live = true; }
  if (auto > 0 && state === 'play') { auto -= dt; ang += dt * 7.4; px.to = Math.cos(ang) * .42; py.to = Math.sin(ang) * .42; idle = 0; const n = need(); if (n !== 'grind' && auto > .35) auto = .35; if (auto <= 0) guide(); }
  if (kb > 0) { const m = Math.min(kb, dt * 8); kb -= m; ang += m * kbDir; px.to = Math.cos(ang) * .42; py.to = Math.sin(ang) * .42; idle = 0; }
  const work = held || auto > 0 || kb > 0; idle = work ? 0 : idle + dt;
  const rest = idle > .9;
  if (rest) { if (!wasRest) { wasRest = true; if (touched) { px.to = .24; py.to = -.12; restAt = now + .42; } } } else wasRest = false;
  if (restAt && now > restAt) { restAt = 0; S.tap(.62); press.kick(3); }
  tilt.to = rest ? .80 : .16 + px.x * .30; sway.to = rest ? 0 : clamp(-px.v * .055, -.3, .3);
  press.to = work ? 1 : 0;
  live = [px, py, tilt, sway, press].map(s => s.step(dt)).some(Boolean) || live || work || idle < 1;
  const v = Math.hypot(px.v, py.v); speed = lerp(speed, v, .12);
  if (state === 'play' && v > .12 && !rest) {
    path += v * dt; const was = need();
    if (chunks.length) grind(v, dt);
    for (const b of [...bodies]) {
      const dx = b.x - px.x, dy = b.y - py.x, m = Math.hypot(dx, dy) || .01, reach = b.r + .33;
      if (m < reach) { const k = (reach - m) / reach; b.vx += (dx / m * 7 * k + px.v * 1.1 * k) * dt * 9; b.vy += (dy / m * 7 * k + py.v * 1.1 * k) * dt * 9; b.hp -= Math.min(v, 5) * dt * k * {garlic: 1.25, chile: .8, tomato: 1}[b.kind] * (b.kind !== 'tomato' && broken('tomato') ? .6 : 1); b.sq.to = 1 - k * .22; if (Math.random() < dt * 14) { S.tick(b.kind === 'garlic' ? .5 : .3); if (b.kind !== 'garlic') crumbs.burst(1, () => drop(b.kind)); }
        if (b.hp < 0) smash(b); } else b.sq.to = 1;
    }
    if (inBowl.has('chile') && broken('chile') && broken('garlic') && !inBowl.has('tomato')) pasteWork += v * dt;
    if (broken('tomato') && broken('chile') && broken('garlic') && inBowl.has('salt')) { saucework += v * dt; if (saucework > 34 && chipIn && chipIn.ph === 'wait') dip(); }
    if (v > 6.8 && chunks.length > 20 && Math.random() < dt * 9) { flung++; splash(px.x, py.x, 3, 1.35, 'last'); if (flung === 4) { say('fast'); lastSay = now + 1.8; } }
    if (need() !== was || Math.random() < dt * 4) guide();
  }
  for (const b of bodies) { const m = Math.hypot(b.x, b.y), lim = .86 - b.r; b.vx -= b.x * 2.2 * dt; b.vy -= b.y * 2.2 * dt; if (m > lim) { b.vx -= b.x / m * (m - lim) * 60 * dt; b.vy -= b.y / m * (m - lim) * 60 * dt; } b.vx *= Math.exp(-6 * dt); b.vy *= Math.exp(-6 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.rot += (b.vx * 1.6) * dt; if (Math.abs(b.vx) + Math.abs(b.vy) > .035) live = true; live = b.sq.step(dt) || live; }
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) { const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || .01, o = (a.r + b.r) * .85 - m; if (o > 0) { a.vx -= dx / m * o * 14 * dt; a.vy -= dy / m * o * 14 * dt; b.vx += dx / m * o * 14 * dt; b.vy += dy / m * o * 14 * dt; } }
  for (let i = toss.length - 1; i >= 0; i--) { const o = toss[i]; o.t += dt / o.len; live = true; if (o.t >= 1) { toss.splice(i, 1); land(o); guide(); } }
  if (lift) { live = [lift.x, lift.y, lift.s, lift.r].map(s => s.step(dt)).some(Boolean) || live; if (!lift.on && Math.hypot(lift.x.to - lift.x.x, lift.y.to - lift.y.x) < 1) lift = null; }
  if (crumbs.step(dt)) { live = true; for (let i = crumbs.list.length - 1; i >= 0; i--) { const b = crumbs.list[i]; if (b.vy > 0 && b.y > b.floor) { crumbs.list.splice(i, 1); const ex = (b.x - cx) / R, ey = (b.y - cy) / R; if (Math.hypot(ex, ey / SQ) > .86) { decals.push({x: b.x, y: b.y, s: b.s, col: b.col, r: rand(.7, 1.3), in: ey < .55}); if (decals.length > 46) decals.shift(); } } } }
  live = sh.step(dt) || live;
  if (chipIn) live = chipStep(dt) || live;
  const lvl = work && v > .15 && state === 'play' ? clamp(v / 5, 0, 1) : 0, w = chunks.length || bodies.length === 0 ? wet() : 0;
  rubDry.set(lvl * (1 - w * .62), .75 + v * .07); rubWet.set(lvl * w * 1.1, .8 + v * .06);
  if (lvl > .1 && (sfx += v * dt) > .5) { sfx = rand(0, .2); S.tick(rand(.22, .5) * (1 - w * .4)); }
  return live;
}
let wasRest = true, restAt = 0, kbDir = 1;
const drop = k => ({x: X(px.x) + rand(-10, 10), y: Y(py.x), vx: rand(-.35, .35) * R, vy: -rand(.4, .8) * R, gravity: R * 4.2, drag: .3, fade: .5, life: 1, floor: Y(py.x) + 6, s: rand(1.4, 3) * R / 280, col: pick(COL[k])});

function grind(v, dt) {
  const fx = px.x, fy = py.x; let split = 0; dirty = true;
  for (let i = chunks.length - 1; i >= 0; i--) {
    const o = chunks[i], dx = o.x - fx, dy = o.y - fy, m = Math.hypot(dx, dy) || .01;
    if (m > .40) continue; const k = 1 - m / .40;
    o.x += (px.v * .55 * k + dx / m * v * .28 * k - dy / m * v * .12 * k) * dt; o.y += (py.v * .55 * k + dy / m * v * .28 * k + dx / m * v * .12 * k) * dt; o.a += v * k * dt * 2.5;
    const r = Math.hypot(o.x, o.y); if (r > .80) { o.x *= .80 / r; o.y *= .80 / r; } else { o.x -= o.x * v * .05 * dt; o.y -= o.y * v * .05 * dt; }
    if (k > .2 && split < 3 && Math.random() < v * dt * k * (o.s > .05 ? 1.5 : .62) * (o.kind === 'seed' ? .12 : o.kind === 'char' ? .5 : 1)) {
      split++; if (o.s < (o.kind === 'salt' ? .012 : .026)) { bake(o); chunks.splice(i, 1); continue; }
      const s = o.s; o.s = s * .74; o.a += 1; const e = chunk(o.kind, o.x + rand(-1, 1) * s, o.y + rand(-1, 1) * s, s * .66); e.st = rand(.4, 1); if (chunks.length < 270) chunks.push(e);
    }
  }
}
/* smear the paste under the stone, in draw so it runs once a frame */
function smear() {
  if (!lastSeg) { lastSeg = [px.x, py.x]; return; }
  const [ax, ay] = lastSeg, dx = px.x - ax, dy = py.x - ay, m = Math.hypot(dx, dy); if (m < .012) return; lastSeg = [px.x, py.x];
  if (!chunks.length || wasRest) return;
  const r = 52, sx = dx * N / 2, sy = dy * N / 2;
  for (const k of [p, q]) { t.globalCompositeOperation = 'copy'; t.drawImage(k.canvas, n2(ax) - r, n2(ay) - r, r * 2, r * 2, 0, 0, r * 2, r * 2); t.globalCompositeOperation = 'destination-in'; const gr = t.createRadialGradient(r, r, r * .3, r, r, r); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = gr; t.fillRect(0, 0, r * 2, r * 2); k.globalAlpha = .42; k.drawImage(tmp, 0, 0, r * 2, r * 2, n2(ax) - r + sx, n2(ay) - r + sy, r * 2, r * 2); k.globalAlpha = 1; }
  const have = order.filter(k => k !== 'salt' && broken(k)), a = Math.min(m * .5, .2), z = clamp(.55 + path * .012, .5, .88);
  if (have.length) { const k = have.includes('tomato') ? 'tomato' : have[have.length - 1]; const wob = () => rand(-.28, .28);
    const bx = clamp(px.x + wob(), -.62, .62), by = clamp(py.x + wob(), -.62, .62);
    stamp(p, bx, by, k === 'tomato' ? .36 : .27, GLAZE[k], a * .7); if (k === 'tomato') stamp(p, bx * .6, by * .6, .3, '222,92,40', a * .14);
    for (let i = 0; i < 5; i++) { const kk = Math.random() < .5 ? k : pick(have), an = rand(0, 6.3), rr = rand(0, .36); let x = px.x + Math.cos(an) * rr, y = py.x + Math.sin(an) * rr; const mm = Math.hypot(x, y); if (mm > z) { x *= z / mm; y *= z / mm; } const o = chunk(kk, x, y, rand(.008, saucework > 16 ? .016 : .024)); bake(o); }
    stamp(q, px.x, py.x, .3, '95,95,95', a * .5); }
}
function light() {
  dirty = false; c.globalCompositeOperation = 'copy'; c.drawImage(P, 0, 0); c.globalCompositeOperation = 'source-over'; d.globalCompositeOperation = 'copy'; d.drawImage(Q, 0, 0); d.globalCompositeOperation = 'source-over';
  for (const o of chunks) {
    if (o.s > .03) { c.fillStyle = 'rgba(40,8,4,.34)'; poly(c, o, 1.12, 1.6, 2); c.fill(); }
    c.fillStyle = o.col; poly(c, o, 1); c.fill();
    if (o.s > .034) { c.fillStyle = o.kind === 'garlic' ? 'rgba(255,250,232,.5)' : o.kind === 'chile' ? 'rgba(196,214,120,.42)' : 'rgba(255,150,96,.26)'; poly(c, o, .62, -.6, -.6); c.fill(); }
    const h = o.hz | 0; d.fillStyle = `rgb(${h - 45},${h - 45},${h - 45})`; poly(d, o, 1.04); d.fill(); d.fillStyle = `rgb(${h},${h},${h})`; poly(d, o, .8); d.fill(); d.fillStyle = `rgb(${h + 32},${h + 32},${h + 32})`; poly(d, o, .5); d.fill();
  }
  const a = c.getImageData(0, 0, N, N).data, h = d.getImageData(0, 0, N, N).data, o = out.data, w = N * 4, juicy = broken('tomato') ? 150 : 62;
  for (let y = 1; y < N - 1; y++) for (let x = 1, i = (y * N + 1) * 4; x < N - 1; x++, i += 4) {
    const al = a[i + 3] * MASK[i >> 2]; if (al < 4) { o[i + 3] = 0; continue; }
    let s = (h[i + 4] - h[i - 4]) * .62 + (h[i + w] - h[i - w]) * .55; s = s > 90 ? 90 : s < -90 ? -90 : s;
    const m = 1 + s * .0052; let sp = 1 - Math.abs(s - 30) / 13; sp = sp > 0 ? sp * sp * juicy : 0;
    o[i] = a[i] * m + sp; o[i + 1] = a[i + 1] * m + sp * .95; o[i + 2] = a[i + 2] * m + sp * .86; o[i + 3] = al > 200 ? 255 : al * 1.27;
  }
  lit.putImageData(out, 0, 0);
}

/* the chip */
function dip() { if (!chipIn || chipIn.ph !== 'wait') return; state = 'dip'; auto = 0; held = null; idle = 1; chipIn.ph = 'over'; chipIn.t = 0; ING.chip.classList.add('gone'); if (document.activeElement === ING.chip) help.focus({preventScroll: true}); chipIn.x.to = cx - .02 * R; chipIn.y.to = cy - .42 * R; chipIn.r.to = -.12; chipIn.s.to = 1.12; say(sayKey); S.slice(.8); world.wake(); }
let LOAD = null;
function loadChip() {
  LOAD = mk(560, 560); const k = LOAD.getContext('2d'); k.translate(60, 60); k.drawImage(img.chip, 0, 0); k.save(); k.beginPath();
  const pt = [[70, 196], [120, 148], [200, 170], [290, 140], [372, 186], [352, 262], [308, 338], [262, 420], [222, 446], [180, 414], [128, 330], [84, 262]];
  pt.forEach(([x, y], i) => { const n = pt[(i + 1) % pt.length], mx = (x + n[0]) / 2, my = (y + n[1]) / 2; i ? k.quadraticCurveTo(x, y, mx, my) : k.moveTo(mx, my); }); k.quadraticCurveTo(...pt[0], (pt[0][0] + pt[1][0]) / 2, (pt[0][1] + pt[1][1]) / 2);
  k.shadowColor = 'rgba(70,20,0,.65)'; k.shadowBlur = 16; k.shadowOffsetY = 7; k.shadowOffsetX = 5; k.fillStyle = 'rgb(168,40,22)'; k.fill(); k.shadowColor = 'transparent'; k.clip(); k.drawImage(LIT, 70, 70, 160, 160, 50, 120, 340, 340);
  const gr = k.createRadialGradient(185, 220, 30, 220, 280, 215); gr.addColorStop(0, 'rgba(255,170,110,.20)'); gr.addColorStop(.55, 'rgba(90,0,0,0)'); gr.addColorStop(1, 'rgba(60,0,0,.62)'); k.fillStyle = gr; k.fillRect(-60, -60, 560, 560);
  const o = {k: []}; for (let i = 0; i < 40; i++) { const kind = pick(['tomato', 'tomato', 'chile', 'garlic']), e = chunk(kind, rand(-.6, .6), rand(-.2, .75), rand(.035, .085)); e.st = rand(.6, 1); k.save(); k.translate(70, 60); k.fillStyle = 'rgba(50,5,0,.4)'; poly(k, e, 1.1, 3, 4); k.fill(); k.fillStyle = e.col; poly(k, e, 1); k.fill(); k.fillStyle = 'rgba(255,235,215,.55)'; poly(k, {...e, st: .35, a: .4}, .34, -2.5, -3.5); k.fill(); k.restore(); }
  k.restore();
}
function chipStep(dt) {
  const o = chipIn, live = [o.x, o.y, o.r, o.s].map(s => s.step(dt)).some(Boolean); if (o.ph === 'wait' || o.ph === 'end') return live; o.t += dt;
  if (o.ph === 'over' && o.t > .62) { o.ph = 'in'; o.t = 0; o.y.to = cy + .36 * R; o.y.stiff = 200; }
  else if (o.ph === 'in' && o.t > .22 && !o.load) { loadChip(); o.load = 1; S.slice(.5); splash(0, .1, 7, .5, 'last'); o.r.to = .28; o.x.to = cx + .12 * R; }
  else if (o.ph === 'in' && o.t > .62) { o.ph = 'up'; o.t = 0; o.y.stiff = 70; o.y.damp = 11; o.y.to = cy + .16 * R; o.x.to = cx - .20 * R; o.r.to = -.12; o.s.to = 2.05; S.pop(.7); }
  else if (o.ph === 'up' && o.t > .5 && o.load === 1) { o.load = 2; crumbs.burst(1, () => ({...drop('tomato'), x: o.x.x, y: o.y.x, vx: 0, vy: 0, s: 5 * R / 280, floor: Y(.1)})); }
  else if (o.ph === 'up' && o.t > .95) { o.ph = 'end'; finish(); }
  return true;
}
function finish() { state = 'done'; S.win(); [0, 90, 170].forEach((m, i) => setTimeout(() => S.tick(1 + i * .2), 500 + m)); say(order.indexOf('tomato') < 3 ? 'eFirst' : flung > 7 ? 'eMess' : saucework < 20 ? 'eChunk' : 'eSmooth'); hand.hidden = false; label('again'); }

/* drawing */
const sp = (im, a, x, y, s, rot = 0, sx = 1, sy = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * R / PX * sx, s * R / PX * sy); g.drawImage(im, -a[0], -a[1]); g.restore(); };
function shadow(k, x, y, s, al = 1) { const im = img['sh_' + k], m = {garlic: .1, chile: .05, tomato: .12, salt: .1}[k]; g.globalAlpha = al; const u = s * R / PX * 3; g.drawImage(im, x - (130 - m * PX / 3 + m * PX / 3 * 1) * u + m * PX / 3 * u, y - 85 * u, 260 * u, 170 * u); g.globalAlpha = 1; }
function drawBody(b) { const x = X(b.x), y = Y(b.y), a = ANCH[b.kind], s = .92; g.save(); g.globalAlpha = .5; g.fillStyle = '#120a06'; g.beginPath(); g.ellipse(x + 5 * R / 280, y + 5 * R / 280, b.r * R * (b.kind === 'chile' ? .85 : .72) , b.r * R * .36, b.kind === 'chile' ? b.rot * .6 : 0, 0, 7); g.filter = 'none'; g.fill(); g.restore(); const cyo = b.kind === 'tomato' ? .29 : .08; sp(img[b.kind], [a[2] / 2, b.kind === 'tomato' ? a[3] * .5 : a[3] * .5], x, y - cyo * R * s * b.sq.x, s, b.rot, 1 + (1 - b.sq.x) * .6, b.sq.x); }
function bowlImg() { const s = R / PX; g.drawImage(img.molcajete, cx - (800 - .22 * PX) * s, cy - 413.2 * s, 1600 * s, 1360 * s); }
const inner = k => { g.ellipse(cx, cy + .005 * R, .835 * k * R, .515 * k * R, 0, 0, 7); };
function draw() {
  if (!g || !W || ready < NAMES.length) return; smear(); if (dirty) light();
  g.clearRect(0, 0, W, H); g.save(); g.translate(sh.x, sh.y);
  for (const o of decals) blob(o);
  bowlImg();
  for (const k of ['chile', 'salt', 'tomato']) { const h = home[k]; if (inBowl.has(k) && (k !== 'salt' || (phone && state === 'done'))) continue; const up = lift && lift.k === k; if (up) { if (k === 'salt') { shadow(k, h.x, h.y, iscale); sp(img.saltempty, ANCH.salt, h.x, h.y, iscale); } continue; } shadow(k, h.x, h.y, iscale); sp(k === 'salt' && inBowl.has('salt') ? img.saltempty : img[k], ANCH[k], h.x, h.y, iscale, 0); }
  for (const o of decals) if (o.in) blob(o);
  /* filling */
  g.save(); g.beginPath(); inner(1); g.clip();
  if (chunks.length || path > 1) { g.save(); g.translate(X(0), Y(0)); g.scale(1, SQ); const u = RAD * R; g.globalAlpha = .55; g.drawImage(LIT, -u * 1.0 + 3, -u * 1.0 + 9, u * 2.02, u * 2.02); g.globalAlpha = 1; g.drawImage(LIT, -u, -u, u * 2, u * 2); g.restore(); }
  const ps = bodies.slice().sort((a, b) => a.y - b.y); ps.filter(b => b.y <= py.x).forEach(drawBody);
  g.restore();
  const inFront = ps.filter(b => b.y > py.x);
  /* pestle */
  const fx = X(px.x), fy = Y(py.x), th = tilt.x + sway.x, s = R / PX;
  g.save(); g.beginPath(); inner(1); g.clip(); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, 'rgba(12,6,4,.72)'); gr.addColorStop(.55, 'rgba(12,6,4,.5)'); gr.addColorStop(1, 'rgba(12,6,4,0)'); g.fillStyle = gr;
  g.save(); g.translate(fx + .05 * R, fy + .05 * R); g.scale(.40 * R, .25 * R); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  g.save(); g.translate(fx + .30 * R + Math.sin(th) * .3 * R, fy + .03 * R - Math.cos(th) * .05 * R); g.rotate(.12); g.scale(.46 * R, .13 * R); g.globalAlpha = .6; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); g.restore();
  g.save(); g.translate(fx, fy - .10 * R - press.x * -.012 * R); g.rotate(th); g.scale(s, s); g.drawImage(img.tejolote, -180, -528); g.restore();
  g.save(); g.beginPath(); inner(1); g.clip();
  if (chunks.length > 8) { const u = RAD * R, a = .27, b = .15, k = N / 2; t.globalCompositeOperation = 'copy'; t.drawImage(LIT, n2(px.x) - a * k, n2(py.x + .33) - b * k, a * k * 2, b * k * 2, 0, 0, 120, 120); t.globalCompositeOperation = 'destination-in'; const f = t.createRadialGradient(60, 66, 12, 60, 66, 54); f.addColorStop(0, 'rgba(0,0,0,.95)'); f.addColorStop(1, 'rgba(0,0,0,0)'); t.fillStyle = f; t.fillRect(0, 0, 120, 120); g.drawImage(tmp, fx - a * u, fy + (.33 - b) * u * SQ, a * u * 2, b * u * 2 * SQ); }
  inFront.forEach(drawBody); g.restore();
  /* near lip of the bowl sits in front of everything inside it */
  g.save(); g.beginPath(); g.rect(cx - R * 1.1, cy + .12 * R, R * 2.2, R); g.clip(); g.beginPath(); g.rect(cx - R * 1.1, cy - R, R * 2.2, R * 2); inner(.99); g.clip('evenodd'); g.beginPath(); g.ellipse(cx, cy, .97 * R, .60 * R, 0, 0, 7); g.clip(); bowlImg(); g.restore();
  for (const o of decals) if (o.in && o.y > cy + .16 * R) blob(o);
  if (hint > 0 && state === 'play') drawHint();
  for (const o of toss) { const e = o.t, x = lerp(o.x0, X(o.tx), e), y = lerp(o.y0, Y(o.ty), e) - Math.sin(e * Math.PI) * o.up; if (o.kind === 'salt') { g.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * R * (.05 + .13 * e); g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r * .7, 2.4, 2.4); } } else sp(img[o.kind], [ANCH[o.kind][2] / 2, ANCH[o.kind][3] / 2], x, y - 20 * (1 - e), lerp(o.s0, .92, e), e * (o.kind === 'chile' ? .6 : 1.2)); }
  crumbs.draw(g, (k, b) => { k.rotate(-b.r); k.rotate(Math.atan2(b.vy, b.vx)); k.fillStyle = b.col; k.beginPath(); k.ellipse(0, 0, b.s * 1.35, b.s * .85, 0, 0, 7); k.fill(); k.fillStyle = 'rgba(255,255,255,.6)'; k.beginPath(); k.ellipse(-b.s * .3, -b.s * .3, b.s * .3, b.s * .2, 0, 0, 7); k.fill(); });
  if (lift) { if (lift.k === 'salt') { shadow('salt', lift.x.x + 10, lift.y.x + 22, iscale, .5); sp(img.salt, ANCH.salt, lift.x.x, lift.y.x, lift.s.x * iscale, lift.r.x); } else { shadow(lift.k, lift.x.x + 12, lift.y.x + 30 * (lift.s.x - 1) * 10, iscale, .5); sp(img[lift.k], ANCH[lift.k], lift.x.x, lift.y.x, lift.s.x * iscale, lift.r.x); } }
  if (chipIn) drawChip();
  g.restore();
}
function blob(o) { g.fillStyle = 'rgba(80,25,0,.35)'; g.beginPath(); g.ellipse(o.x + 1.5, o.y + 2, o.s * 2.1 * o.r, o.s * 1.25, 0, 0, 7); g.fill(); g.fillStyle = o.col; g.beginPath(); g.ellipse(o.x, o.y, o.s * 2 * o.r, o.s * 1.15, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(o.x - o.s * .6, o.y - o.s * .35, o.s * .5, o.s * .22, 0, 0, 7); g.fill(); }
function drawChip() {
  const o = chipIn, im = o.load ? LOAD : img.chip, x = o.x.x, y = o.y.x, s = o.s.x * .62 * (phone ? 1.05 : 1);
  if (o.ph === 'wait') { g.save(); g.translate(x + 9, y + 10); g.rotate(o.r.x); g.globalAlpha = .38; g.fillStyle = '#5a2c00'; g.beginPath(); const u = s * R / PX; g.moveTo(-150 * u, -290 * u); g.lineTo(158 * u, -290 * u); g.lineTo(4 * u, 0); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 34 * u; g.strokeStyle = '#5a2c00'; g.fill(); g.restore(); }
  g.save(); if (o.ph === 'in') { g.beginPath(); g.rect(0, 0, W, Y(.12)); g.ellipse(X(0), Y(.12), .5 * R, .06 * R, 0, 0, 7); g.clip(); }
  if (o.ph === 'up' || o.ph === 'end') { g.shadowColor = 'rgba(30,8,0,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 20; g.shadowOffsetX = 12; }
  sp(im, o.load ? [280, 445] : ANCH.chip, x, y, s, o.r.x); g.restore();
}
/* chalk arrow that shows the move, gone at the first touch */
function drawHint() {
  const a = hintT * 2.4, tail = 3.9; g.save(); g.globalAlpha = hint; g.translate(cx, cy + .11 * R); g.scale(1, SQ); g.lineCap = 'round'; const r = .60 * R;
  for (const [col, wd] of [['rgba(20,12,8,.5)', .07], ['#fff', .044]]) { g.strokeStyle = g.fillStyle = col; for (let i = 0; i < 26; i++) { const u = i / 26; g.lineWidth = wd * R * (.35 + .65 * u); g.beginPath(); g.arc(0, 0, r, a + u * tail, a + (i + 1.05) / 26 * tail); g.stroke(); }
    g.save(); g.rotate(a + tail); g.translate(r, 0); const k = (wd + .065) * R; g.beginPath(); g.moveTo(-k, -.01 * R); g.lineTo(k, -.01 * R); g.lineTo(0, k * 1.35); g.closePath(); g.fill(); g.restore(); }
  g.restore();
}

/* layout */
function place(b, h) { b.style.left = h.x + 'px'; b.style.top = (h.y + h.oy) + 'px'; b.style.width = h.w + 'px'; b.style.height = h.h + 'px'; }
const world = loop(cv, step, draw);
canvas(cv, (ctx, w, h) => {
  g = ctx; W = w; H = h; phone = w <= 900; const old = home;
  if (phone) { R = Math.min(w * .395, h * .19, 220); cx = w / 2; cy = h * .462; iscale = .80; const y = cy + 1.06 * R + 70 * R / 154, u = R / 154; home = {chile: {x: cx - 104 * u, y, r: 0}, salt: {x: cx + 12 * u, y: y, r: 0}, tomato: {x: cx + 118 * u, y: y + 6 * u, r: 0}, chip: {x: cx + 118 * u, y: y + 26 * u, r: 0}}; }
  else { R = Math.min(w * .197, h * .318); cx = w / 2; cy = h * .603; iscale = .86; const rx = Math.max(cx + 1.62 * R, w * .842), sp2 = R * .36; home = {chile: {x: rx + .02 * R, y: h * .645, r: 0}, salt: {x: rx - sp2, y: h * .845, r: 0}, tomato: {x: rx + sp2, y: h * .865, r: 0}, chip: {x: rx + .26 * R, y: h * .86, r: 0}}; }
  const sz = {chile: [1.0, .36, -.06], salt: [.62, .54, -.01], tomato: [.62, .80, -.20], chip: [.6, .7, -.22]}; for (const k in home) { const o = home[k], z = sz[k], m = k === 'chip' ? .9 : iscale; o.w = Math.max(48, z[0] * R * m); o.h = Math.max(48, z[1] * R * m); o.oy = z[2] * R * m; place(ING[k], o); }
  zone.style.cssText = `left:${cx - R}px;top:${cy - .72 * R}px;width:${2 * R}px;height:${1.5 * R}px`;
  if (chipIn) { if (chipIn.ph === 'wait') { chipIn.x.snap(home.chip.x); chipIn.y.snap(home.chip.y); } else if (chipIn.ph === 'end') { chipIn.x.snap(cx - .20 * R); chipIn.y.snap(cy + .16 * R); } }
  if (old.chile) { decals = []; } draw(); world.wake();
});
reset();

/* hands */
const toFloor = o => { const b = zone.getBoundingClientRect(), h = cv.getBoundingClientRect(); let x = (o.x + b.left - h.left - cx) / (RAD * R), y = (o.y + b.top - h.top - cy - LV * R) / (RAD * SQ * R); return [x, y]; };
const aim = (x, y) => { const m = Math.hypot(x, y), k = m > .62 ? .62 / m * (1 + Math.min(.06, (m - .62) * .05)) : 1; px.to = x * k; py.to = y * k; ang = Math.atan2(y, x); };
let off = [0, 0];
drag(zone, {
  start(o) { if (state !== 'play') return state === 'dip' ? false : true; touched = true; auto = 0; kb = 0; const [x, y] = toFloor(o); held = true; const far = Math.hypot(x - px.x, y - py.x); off = far < .55 && !wasRest ? [px.x - x, py.x - y] : [0, 0]; aim(x + off[0], y + off[1]); S.tap(.6); press.kick(4); world.wake(); },
  move(o) { if (!held) return; const [x, y] = toFloor(o); off[0] *= .97; off[1] *= .97; aim(x + off[0], y + off[1]); idle = 0; world.wake(); },
  end() { held = null; world.wake(); },
  tap() { if (state === 'play') { auto = Math.max(auto, .85); world.wake(); } }
});
for (const k in ING) {
  const b = ING[k]; let dragged = false;
  drag(b, {
    start() { dragged = false; if (k === 'chip') { if (!chipIn || chipIn.ph !== 'wait') return false; } else lift = {k, on: true, x: spring({x: home[k].x, stiff: 700, damp: 40}), y: spring({x: home[k].y, stiff: 700, damp: 40}), s: spring({x: 1, stiff: 300, damp: 15}), r: spring({x: 0, stiff: 160, damp: 10})}; if (lift) lift.s.to = 1.1; S.tick(.8); world.wake(); },
    move(o) { if (Math.hypot(o.dx, o.dy) > 8) dragged = true; if (k === 'chip') { if (chipIn.ph === 'wait') { chipIn.x.to = home.chip.x + o.dx; chipIn.y.to = home.chip.y + o.dy; chipIn.r.to = .1; } } else if (lift) { lift.x.to = home[k].x + o.dx; lift.y.to = home[k].y + o.dy; lift.r.to = clamp(o.vx * .0006, -.4, .4); } world.wake(); },
    end(o) {
      const x = home[k].x + o.dx, y = home[k].y + o.dy, over = Math.hypot((x - cx) / R, (y - cy) / R / .8) < 1.15;
      if (k === 'chip') { if (dragged) { if (over && !o.cancelled) dip(); else { chipIn.x.to = home.chip.x; chipIn.y.to = home.chip.y; chipIn.r.to = .5; } } }
      else if (dragged && over && !o.cancelled) { lift = null; addIng(k, {x, y}); }
      else if (dragged && lift) { lift.on = false; lift.x.to = home[k].x; lift.y.to = home[k].y; lift.s.to = 1; lift.r.to = 0; }
      else lift = null;
      world.wake();
    }
  });
  b.addEventListener('click', () => { if (dragged) { dragged = false; return; } lift = null; k === 'chip' ? dip() : addIng(k); });
}
function next() {
  S.unlock(); touched = true; const n = need();
  if (n === 'again') { reset(); world.wake(); return; }
  if (n === 'grind') { auto = 5; } else if (n === 'dip') { if (!chipIn) showChip(); dip(); } else if (!toss.length) addIng(n);
  world.wake();
}
help.addEventListener('click', next);
zone.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) next(); }
  else if (/^Arrow/.test(e.key)) { e.preventDefault(); if (state !== 'play') return; S.unlock(); touched = true; auto = 0; kbDir = /Left|Up/.test(e.key) ? -1 : 1; kb = Math.min(kb + 1.3, 2.6); world.wake(); }
});
NAMES.forEach(n => { const i = new Image(); i.onload = () => { ready++; if (ready === NAMES.length) { draw(); world.wake(); } }; i.src = 'img/' + n + '.webp'; img[n] = i; });
const jug = $('.jugs li b'); if (jug) new ResizeObserver(() => { const l = $('.jugs li'); $('.jugs').style.setProperty('--sh', (jug.offsetHeight + $('span', l).offsetHeight) + 'px'); }).observe(jug);
window.__game = {get s() { return {state, need: need(), path, pasteWork, saucework, flung, chunks: chunks.length, bodies: bodies.length, order, now}; }};
})();
