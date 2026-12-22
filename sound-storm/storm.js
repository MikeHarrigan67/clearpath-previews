/* A record that is also a hurricane. The record stays put on screen and the chart slides under it:
   the faster it turns, the faster the storm moves toward Berlin. Map units are miles from the shop. */
(() => {
const {loop, drag, canvas, sound, calm, clamp, lerp, rand, buzz} = Play, $ = id => document.getElementById(id), cv = $('sea');
const TAU = Math.PI * 2, RPM = 60 / TAU, W33 = 100 / 3 / RPM, W78 = 78 / RPM, INK = '#15181a', CHALK = '#faf6ea', RED = '#cf2529', LAND = '#f1ebdc';
const START = {x: 104, y: 60}, FAR = 120; // FAR stays 120 miles; the heading and the chart scale follow the screen (see place)
let W = 0, H = 0, R = 0, S = {x: 0, y: 0}, k = 5, g;
let w = 0, a = .4, arm = 0, gone = 0, gale = 0, eye = 0, done = false, auto = false, held = null, clock = 0, note = 0, line = '', spun = false, back = false, landT = 0, hint = 0;
const photo = new Image(); photo.src = 'img/inside.jpg'; photo.onload = () => world && world.wake();

/* ---- drawn once: the disc, its label and the cloud arms ---- */
const sheet = n => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.translate(n / 2, n / 2); x.scale(n / 2, n / 2); return [c, x]; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (p, q) => p + rnd() * (q - p);
const swirl = (t, r) => .5 + .5 * Math.cos(2 * t + 5.4 * Math.log(r + .06)); // two arms, wound tighter near the eye
function curl(x, r, t, len, pull, wide, wob) { x.beginPath(); for (let i = 0; i <= 14; i++) { const f = i / 14, q = r * Math.exp(-pull * len * f) + Math.sin(f * 9 + t * 3) * wob, u = t + len * f; x[i ? 'lineTo' : 'moveTo'](Math.cos(u) * q, Math.sin(u) * q); } x.lineWidth = wide; x.stroke(); }
const disc = (() => { const [c, x] = sheet(1100); x.lineCap = 'round';
  x.fillStyle = INK; x.beginPath(); x.arc(0, 0, .985, 0, TAU); x.fill();
  for (let r = .36; r < .95; r += .0125) { x.strokeStyle = 'rgba(250,246,234,.13)'; x.lineWidth = .0022; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  x.strokeStyle = CHALK;
  for (let i = 0; i < 1500; i++) { const r = Math.sqrt(rr(.12, .87)), t = rr(0, TAU), d = swirl(t, r); if (rnd() > d * d * 1.05) continue; x.globalAlpha = rr(.45, 1); curl(x, r, t, rr(.12, .55) / (r + .25), .1, rr(.003, .0135), .0022); }
  x.globalAlpha = 1; return c; })();
const label = (() => { const [c, x] = sheet(520); x.fillStyle = RED; x.beginPath(); x.arc(0, 0, .97, 0, TAU); x.fill(); x.strokeStyle = CHALK; x.lineWidth = .018; x.beginPath(); x.arc(0, 0, .9, 0, TAU); x.stroke(); return c; })();
function lettering() { const x = label.getContext('2d'), round = (s, size, r, from, flip) => { x.font = `400 ${size}px "Protest Revolution"`; const wide = [...s].map(ch => x.measureText(ch).width / r + .035); let t = from - (flip ? -1 : 1) * wide.reduce((p, q) => p + q, 0) / 2; [...s].forEach((ch, i) => { t += (flip ? -1 : 1) * wide[i] / 2; x.save(); x.rotate(t); x.translate(0, flip ? r : -r); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 0, 0); x.restore(); t += (flip ? -1 : 1) * wide[i] / 2; }); };
  x.save(); x.scale(1 / 100, 1 / 100); x.fillStyle = CHALK; round('SOUND STORM', 30, 65, 0, false); round('BERLIN, MD', 24, 66, 0, true); x.font = '400 19px "Protest Revolution"'; x.textAlign = 'center'; x.fillText('SIDE A', -36, 6); x.fillText('33', 38, 6); x.restore(); world && world.wake(); }
document.fonts.load('400 30px "Protest Revolution"').then(lettering, lettering); document.fonts.ready.then(() => { place(); boxes(); world.wake(); });
const cloud = (() => { const [c, x] = sheet(1300); x.lineCap = 'round';
  for (let i = 0; i < 2100; i++) { const r = Math.pow(rr(.16, 1), .8), t = rr(0, TAU), d = swirl(t, r); if (rnd() > Math.pow(d, 1.7)) continue; const edge = clamp((1.02 - r) / .5, 0, 1); x.globalAlpha = edge * rr(.35, .95); x.strokeStyle = rnd() < .16 ? INK : CHALK; curl(x, Math.min(r, .93), t, rr(.15, .6), .17, rr(.004, .017) * (.5 + edge), .003); }
  return c; })();

/* ---- the chart ---- */
const coast = new Path2D(), lines = new Path2D();
for (const r of COAST.land) { for (let i = 0; i < r.length; i += 2) coast[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]); coast.closePath(); }
for (const r of COAST.lines) for (let i = 0; i < r.length; i += 2) lines[i ? 'lineTo' : 'moveTo'](r[i], r[i + 1]);
const at = (lat, lon) => [(lon + 75.2177) * 54.3, (38.3226 - lat) * 69];
const TOWNS = [['Ocean City', 38.3365, -75.0849, 1], ['Rehoboth Beach', 38.7209, -75.076, 1], ['Cape May', 38.9351, -74.906, 1], ['Chincoteague', 37.9332, -75.3788, -1], ['Salisbury', 38.3607, -75.5994, -1], ['Dover', 39.1582, -75.5244, -1], ['Atlantic City', 39.3643, -74.4229, 1], ['Annapolis', 38.9784, -76.4922, -1], ['Norfolk', 36.8508, -76.2859, -1]].map(([n, a, o, s]) => [n, ...at(a, o), s]);

/* ---- wind: short pen strokes that circle the storm ---- */
const wind = Array.from({length: calm ? 60 : 190}, () => ({r: rand(1.02, 3.1), t: rand(0, TAU), l: rand(.6, 1.4), h: rand(.6, 1.9), c: Math.random() < .55 ? INK : CHALK}));

/* town names step aside for the title and the links on top */
let solid = [], mine = [0, 0, 0, 0];
const place = () => { // Berlin starts somewhere clear: right of the title on wide screens, just under it on small ones
  const o = cv.getBoundingClientRect(), t = document.querySelector('.title h1').getBoundingClientRect(), small = innerWidth < 861, wide = Math.max(...[...document.querySelectorAll('.title h1 span')].map(e => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect().right; })) - o.left;
  const b = small ? {x: t.left - o.left + 10, y: t.bottom - o.top + 24} : {x: Math.min(wide + 24, S.x - R * 1.1), y: Math.max(58, H * .1)}, d = Math.hypot(S.x - b.x, S.y - b.y);
  k = d / FAR; START.x = (S.x - b.x) / k; START.y = (S.y - b.y) / k; };
const boxes = () => { const o = cv.getBoundingClientRect(); solid = [...document.querySelectorAll('.title h1 span, .title p, .top a')].map(e => { const b = e.getBoundingClientRect(); return [b.left - o.left - 8, b.top - o.top - 4, b.right - o.left + 8, b.bottom - o.top + 4]; }).filter(b => b[2] > b[0] + 20); };
const clear = (x, y, wide, tall, side) => { const l = side > 0 ? x : x - wide, u = y - tall / 2; return ![...solid, ...(tall < 25 ? [mine] : [])].some(b => l < b[2] && l + wide > b[0] && u < b[3] && u + tall > b[1]); };
function draw() {
  if (!W || !world) return;
  const f = clamp(gone / FAR, 0, 1), pos = {x: START.x * (1 - f), y: START.y * (1 - f)}, sway = calm ? 0 : Math.min(1, gale) * 3, sx = S.x + Math.sin(clock * 7) * sway * .3, sy = S.y + Math.cos(clock * 5.3) * sway * .3;
  g.fillStyle = '#b4c6bf'; g.fillRect(0, 0, W, H);
  g.save(); g.translate(sx - pos.x * k, sy - pos.y * k); g.scale(k, k); g.lineJoin = 'round';
  for (const [wide, col] of [[25, '#a9bdb5'], [15, '#9fb5ad'], [7, '#93aba2']]) { g.lineWidth = wide; g.strokeStyle = col; g.stroke(coast); }
  g.fillStyle = LAND; g.fill(coast); g.lineWidth = 1.5 / k; g.strokeStyle = INK; g.stroke(coast);
  g.setLineDash([7 / k, 5 / k]); g.globalAlpha = .4; g.lineWidth = 1 / k; g.stroke(lines); g.globalAlpha = 1;
  g.setLineDash([2.2, 1.8]); g.lineWidth = 2.6 / k; g.strokeStyle = RED; g.beginPath(); g.moveTo(pos.x, pos.y); g.lineTo(0, 0); g.stroke(); g.setLineDash([]);
  g.lineWidth = 4 / k; g.beginPath(); g.moveTo(START.x, START.y); g.lineTo(pos.x, pos.y); g.stroke();
  g.restore();
  const px = (x, y) => [sx + (x - pos.x) * k, sy + (y - pos.y) * k];
  g.font = `italic 400 ${W < 600 ? 14 : 16}px "Libre Caslon Text"`; g.textBaseline = 'middle';
  { const [X, Y] = px(0, 0), b = 1 + (calm ? 0 : .12 * Math.sin(clock * 3) * Math.min(1, gale)); g.fillStyle = RED; g.beginPath(); g.arc(X, Y, 9 * b, 0, TAU); g.fill(); g.strokeStyle = CHALK; g.lineWidth = 2.5; g.stroke(); g.fillStyle = RED; g.font = `400 ${W < 600 ? 28 : 38}px "Protest Revolution"`; g.textAlign = 'right'; g.strokeStyle = LAND; g.lineWidth = 6; const wd = g.measureText('Berlin').width, s = clear(X + 15, Y, wd, 30, 1) && X + wd + 20 < W ? 1 : clear(X - 15, Y, g.measureText('Berlin').width, 30, -1) ? -1 : 0; mine = [X - (s < 0 ? wd + 25 : 12), Y - 20, X + (s > 0 ? wd + 25 : 12), Y + 20]; g.textAlign = s < 0 ? 'right' : 'left'; if (s) { g.strokeText('Berlin', X + s * 15, Y + 2); g.fillText('Berlin', X + s * 15, Y + 2); } }
  g.font = `italic 400 ${W < 600 ? 14 : 16}px "Libre Caslon Text"`;
  for (const [n, x, y, s] of TOWNS) { const [X, Y] = px(x, y); if (X < -90 || X > W + 90 || Y < -20 || Y > H + 20) continue; g.fillStyle = INK; g.beginPath(); g.arc(X, Y, 3.2, 0, TAU); g.fill(); g.textAlign = s > 0 ? 'left' : 'right'; if (clear(X + s * 10, Y, g.measureText(n).width, 18, s)) g.fillText(n, X + s * 10, Y); }

  g.save(); g.translate(sx, sy);
  const dir = back ? -1 : 1, big = Math.min(1.35, gale);
  /* cloud arms swell with speed */
  if (gale > .02 || eye < 1) { const z = R * lerp(1.12, 2.15, clamp(gale, 0, 1.15)) * (1 + eye * .5); g.save(); g.rotate(arm); g.scale(dir, 1); g.globalAlpha = clamp(.32 + gale * .8, 0, 1) * (1 - eye); g.drawImage(cloud, -z, -z, z * 2, z * 2); g.restore(); }
  g.lineCap = 'round';
  for (const p of wind) { const r = p.r * R * (1 + eye * .35), vis = clamp(.12 + big * 1.1 - (p.r - 1) * .32, 0, .85) * (1 - eye * .9); if (vis <= .02) continue; const len = (.05 + big * .3) * p.l / p.r; g.globalAlpha = vis; g.strokeStyle = p.c; g.lineWidth = p.h * (1 + big * .5); g.beginPath(); for (let i = 0; i <= 5; i++) { const u = p.t - dir * len * i / 5, q = r * (1 + .1 * len * i / 5); g[i ? 'lineTo' : 'moveTo'](Math.cos(u) * q, Math.sin(u) * q); } g.stroke(); }
  g.globalAlpha = 1;
  /* the record */
  g.fillStyle = 'rgba(21,24,26,.26)'; g.beginPath(); g.ellipse(R * .05, R * .075, R * 1.0, R * 1.0, 0, 0, TAU); g.fill();
  const n = calm ? 1 : 1 + Math.min(5, Math.abs(w) / 2.4 | 0);
  for (let i = 0; i < n; i++) { g.save(); g.rotate(a - w * i * .011); g.globalAlpha = 1 / (i + 1); g.drawImage(disc, -R, -R, R * 2, R * 2); g.restore(); }
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,.07)'; for (const q of [-.55, 2.6]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .97, q - .17, q + .17); g.fill(); }
  /* the eye: at the end the label opens and the shop is inside it, like a picture disc */
  const l = R * .335; g.save(); g.rotate(a); g.drawImage(label, -l, -l, l * 2, l * 2); g.restore();
  if (eye > 0 && photo.complete && photo.naturalWidth) { const q = R * .8 * eye; g.save(); g.beginPath(); g.arc(0, 0, q, 0, TAU); g.clip(); const h = R * 1.75, ww = h * photo.naturalWidth / photo.naturalHeight; g.drawImage(photo, -ww * .5, -h / 2, ww, h); g.restore(); g.strokeStyle = CHALK; g.lineWidth = Math.max(2, R * .018); g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); }
  g.fillStyle = LAND; g.beginPath(); g.arc(0, 0, R * .024, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
  if (eye > .95) { const t = 'Inside their first shop, on Broad Street'; g.font = 'italic 400 16px "Libre Caslon Text"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = LAND; g.lineJoin = 'round'; g.strokeText(t, 0, R + 24); g.fillStyle = INK; g.fillText(t, 0, R + 24); }
  /* first-visit hint: an arrow that rides the rim */
  if (!spun && !done) { const q = R * 1.13, t = -1.1 + (calm ? 0 : Math.sin(hint * 2.2) * .22), e = t + .95; g.strokeStyle = RED; g.lineWidth = Math.max(5, R * .035); g.beginPath(); g.arc(0, 0, q, t, e); g.stroke(); g.fillStyle = RED; g.save(); g.translate(Math.cos(e) * q, Math.sin(e) * q); g.rotate(e + Math.PI / 2); const z = R * .1; g.beginPath(); g.moveTo(z * 1.3, 0); g.lineTo(-z * .4, -z); g.lineTo(-z * .4, z); g.fill(); g.restore(); }
  g.restore();
}

/* ---- sound: wind that rises with speed, and a riff that plays at whatever speed the record is turning ---- */
const howl = sound.rub(420, .7); let tape = null;
const RIFF = [110, 0, 164.8, 146.8, 0, 110, 130.8, 0, 98, 0, 146.8, 130.8, 0, 98, 110, 123.5];
function pluck(hz, vol) { const ac = sound.unlock(); if (!ac || sound.muted) return; if (!tape) { tape = ac.createBiquadFilter(); tape.type = 'lowpass'; tape.frequency.value = 1300; tape.connect(ac.destination); } const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(vol, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + .26); o.connect(v); v.connect(tape); o.start(t); o.stop(t + .3); }

const say = t => { if (line !== t) $('say').textContent = line = t; };
const LINES = [[.12, 'It\'s moving. Keep it above 33 or the storm stalls'], [.38, 'The Coast Guard has questions'], [.62, 'You can see the boardwalk from here'], [.84, 'Almost over Berlin. Once more']];
function step(dt) {
  clock += dt; const sp = Math.abs(w); let live = false;
  if (held) { const t = clamp(held.v, -19, 19); w += (t - w) * (1 - Math.exp(-16 * dt)); held.v *= Math.exp(-7 * dt); live = true; }
  else if (done) { landT += dt; w += ((landT < 4 ? W33 * (back ? -1 : 1) : 0) - w) * (1 - Math.exp(-1.6 * dt)); if (landT > 4 && Math.abs(w) < .02) w = 0; }
  else { w *= Math.exp(-.34 * dt); w -= Math.sign(w) * Math.min(Math.abs(w), .3 * dt); }
  if (auto && !done && sp < W33 * 1.35) kick(6.5);
  a = (a + w * dt) % TAU; arm = (arm + w * .34 * dt) % TAU; if (sp > .2) back = w < 0;
  const want = done ? 0 : clamp(sp / W78, 0, 1.4); gale += (want - gale) * (1 - Math.exp(-3 * dt)); if (Math.abs(want - gale) < .002) gale = want;
  for (const p of wind) { p.t = (p.t + w * .62 / Math.pow(p.r, 1.25) * dt) % TAU; p.r -= gale * .11 * dt; if (p.r < 1) p.r = 3.1; }
  if (!done && sp > W33) { gone += (sp - W33) * 2.6 * dt; const f = gone / FAR; for (const [at, t] of LINES) if (f > at && !(t in told)) { told[t] = 1; say(back && at < .2 ? 'Backwards, like a real hurricane. That works too' : t); } if (gone >= FAR) land(); }
  if (done && eye < 1) { eye = Math.min(1, eye + dt / .9); }
  if (sp > .8) { const beat = Math.floor((note += sp * dt / (TAU / 8))); if (beat !== lastBeat) { lastBeat = beat; const hz = RIFF[beat % RIFF.length]; if (hz) pluck(hz * clamp(sp / W33, .35, 2.6), done ? .13 : .09); } }
  howl.set(done ? 0 : clamp(gale - .12, 0, 1) * .8, .6 + gale * 1.5);
  if (!spun && !calm && clock < 9) { hint += dt; live = true; }
  meters();
  return live || w !== 0 || auto || gale !== want || (done && eye < 1);
}
let told = {}, lastBeat = 0, shownR = -1, shownF = -1;
function meters() { const r = Math.round(Math.abs(w) * RPM), f = Math.max(0, Math.ceil(FAR - gone)); if (r !== shownR) $('rpm').textContent = shownR = r; if (f !== shownF) $('far').textContent = shownF = f; }
function kick(v) { spun = true; if (calm) { gone = Math.min(FAR, gone + FAR / 5); a += .5; meters(); if (gone >= FAR) return land(); } else w += (w < -.5 ? -1 : 1) * v; w = clamp(w, -19, 19); sound.slice(clamp(.6 + Math.abs(w) / 14, .6, 1.6)); world.wake(); }
function land() {
  if (done) return; const had = [document.body, cv, $('spin'), $('help')].includes(document.activeElement); done = true; auto = false; held = null; gone = FAR; landT = 0; if (calm) { eye = 1; w = gale = 0; }
  sound.thud(.8); setTimeout(() => sound.win(), 350); buzz(40); meters();
  say('You\'re in the eye. Start at Just In, dead center, at 2 Stevenson Lane'); $('spin').hidden = $('help').hidden = true; $('go').hidden = $('again').hidden = false; if (had) $('go').focus({preventScroll: true}); world.wake();
}

const world = loop(cv, step, draw);
g = canvas(cv, (c, wd, h) => { g = c; W = wd; H = h; const small = innerWidth < 861; R = small ? Math.min(wd * .335, h * .255) : Math.min(h * .335, wd * .205); S = small ? {x: wd * (wd > 560 ? .66 : .56), y: h * .68} : {x: wd * .685, y: h * .53}; place(); boxes(); world.wake(); draw(); });

const ang = p => Math.atan2(p.y - S.y, p.x - S.x); let last = 0, when = 0;
drag(cv, {
  start(p) { if (done || Math.hypot(p.x - S.x, p.y - S.y) > R * 1.45) return false; auto = false; held = {v: w}; last = ang(p); when = performance.now(); cv.classList.add('hand'); cv.focus({preventScroll: true}); world.wake(); },
  move(p) { if (!held) return; const t = ang(p), n = performance.now(); let d = t - last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const s = Math.max(.006, (n - when) / 1000); held.v = lerp(held.v, clamp(d / s, -24, 24), .55); last = t; when = n; if (Math.abs(d) > .02) spun = true; world.wake(); },
  end(p) { if (!held) return; w = clamp(held.v * .35 + w * .75, -19, 19); held = null; if (Math.abs(w) > 1) sound.slice(clamp(.6 + Math.abs(w) / 14, .6, 1.6)); if (calm && spun) kick(0); world.wake(); },
  tap() { if (!done) kick(5); }
});
/* a finger on the record turns it; a finger anywhere else scrolls the page */
cv.addEventListener('touchstart', e => { const b = cv.getBoundingClientRect(), t = e.touches[0]; if (!done && Math.hypot(t.clientX - b.left - S.x, t.clientY - b.top - S.y) < R * 1.15) e.preventDefault(); }, {passive: false});
cv.addEventListener('blur', () => cv.classList.remove('hand'));
cv.addEventListener('keydown', e => { cv.classList.remove('hand'); if (done) return; if (['ArrowRight', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); sound.unlock(); auto = false; kick(3.6); } else if (e.key === 'ArrowLeft') { e.preventDefault(); auto = false; w -= 3.6; spun = true; world.wake(); } });
$('spin').onclick = () => { sound.unlock(); auto = false; kick(5); };
$('help').onclick = () => { sound.unlock(); cv.scrollIntoView({block: 'nearest', behavior: calm ? 'auto' : 'smooth'}); if (calm) { gone = FAR; return land(); } auto = true; say('Sit back. Storm\'s coming in'); world.wake(); };
$('again').onclick = () => { done = back = false; eye = gone = w = note = 0; told = {}; clock = 10; $('spin').hidden = $('help').hidden = false; $('go').hidden = $('again').hidden = true; $('spin').focus({preventScroll: true}); say('Back out to sea. Spin it again'); world.wake(); };
sound.muteButton($('mute'));
meters();
})();
