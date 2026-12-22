/* play.js: shared feel toolkit for preview-site games. No dependencies. Copy it into the site folder.
   It holds only feel (springs, loop, drag, sound, bits), never a look. Guide: ../GAMES.md */
(() => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);

  /* spring({x, stiff, damp}): set .to, call .step(dt), read .x. Interrupt it any time; it keeps its speed.
     damp below 2*sqrt(stiff) overshoots. 260/14 is lively, 180/26 is calm, 420/12 is a wobble. */
  function spring({x = 0, stiff = 220, damp = 18} = {}) {
    return {x, v: 0, to: x, stiff, damp,
      step(dt) {
        this.v += ((this.to - this.x) * this.stiff - this.v * this.damp) * dt;
        this.x += this.v * dt;
        if (Math.abs(this.v) < .01 && Math.abs(this.to - this.x) < .001) { this.x = this.to; this.v = 0; return false; }
        return true;
      },
      kick(v) { this.v += v; }, snap(x) { this.x = this.to = x; this.v = 0; }};
  }

  /* loop(el, step, draw): fixed 120 Hz physics, one draw a frame. step(dt) returns true while something still moves.
     Sleeps when it returns false, when the tab is hidden and when el is off screen. Call .wake() on any input.
     .stop(ms) is hit stop: freeze the world briefly on a big impact. */
  function loop(el, step, draw) {
    let raf = 0, last = 0, acc = 0, hold = 0, seen = true, live = false;
    const DT = 1 / 120;
    function frame(t) {
      raf = 0;
      let d = Math.max(0, Math.min(.05, (t - last) / 1000)); last = t;
      if (hold > 0) { hold -= d * 1000; d = 0; live = true; }
      else { acc += d; if (acc >= DT) live = false; while (acc >= DT) { live = step(DT) || live; acc -= DT; } }
      draw();
      if (live) ask();
    }
    function ask() { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame); }
    const api = {wake() { if (!raf) { last = performance.now(); acc = DT; live = true; } ask(); }, stop(ms) { if (!calm) hold = ms; }, get running() { return !!raf; }};
    new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) api.wake(); }).observe(el);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) api.wake(); });
    return api;
  }

  /* canvas(cv, onSize): sharp on every screen, never more than 2x. onSize(g, width, height) in CSS pixels. */
  function canvas(cv, onSize) {
    const g = cv.getContext('2d');
    const fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1);
      if (!w || !h) return;
      cv.width = Math.round(w * r); cv.height = Math.round(h * r); g.setTransform(r, 0, 0, r, 0, 0); onSize(g, w, h);
    };
    new ResizeObserver(fit).observe(cv); fit();
    return g;
  }

  /* drag(el, {start, move, end, tap}): one finger, captured, with speed. start(p) may return false to refuse, and the page scrolls.
     p = {x, y, dx, dy, vx, vy, w, h}: position inside el, distance since start, speed in px/s, size of el.
     A cancelled touch still ends, with p.cancelled true. Give el touch-action: pan-y (sideways games) or none (all directions). */
  function drag(el, on) {
    let id = null, x0, y0, t0, trail = [], far = 0, box;
    const at = e => {
      const x = e.clientX - box.left, y = e.clientY - box.top, now = performance.now();
      trail.push([now, x, y]); while (trail.length > 2 && now - trail[0][0] > 90) trail.shift();
      const a = trail[0], s = Math.max(.008, (now - a[0]) / 1000);
      return {x, y, dx: x - x0, dy: y - y0, vx: (x - a[1]) / s, vy: (y - a[2]) / s, w: box.width, h: box.height, type: e.pointerType};
    };
    el.addEventListener('pointerdown', e => {
      if (id !== null || e.button > 0) return;
      box = el.getBoundingClientRect(); trail = []; far = 0; t0 = performance.now(); x0 = e.clientX - box.left; y0 = e.clientY - box.top;
      if (on.start && on.start(at(e)) === false) return;
      id = e.pointerId; el.setPointerCapture(id); el.classList.add('is-held'); sound.unlock();
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      box = el.getBoundingClientRect(); const p = at(e); far = Math.max(far, Math.hypot(p.dx, p.dy)); on.move && on.move(p);
    });
    const up = e => {
      if (e.pointerId !== id) return;
      id = null; el.classList.remove('is-held'); const p = at(e); p.cancelled = e.type !== 'pointerup';
      on.end && on.end(p);
      if (!p.cancelled && far < 8 && performance.now() - t0 < 350) on.tap && on.tap(p);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  /* sound: made in the browser, no files. Nothing plays before the visitor touches the game. Each hit varies a little,
     so repeats don't grate. muteButton(btn) wires a visible on/off that is remembered. */
  const sound = (() => {
    let ac, out, noise, off = false, gap = {};
    try { off = localStorage.getItem('play-muted') === '1'; } catch {}
    function unlock() {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C || off) return null;
      if (!ac) {
        ac = new C(); out = ac.createGain(); out.gain.value = .5;
        const lim = ac.createDynamicsCompressor(); out.connect(lim); lim.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') ac.resume();
      return ac;
    }
    const ready = (name, ms) => { if (off || !unlock()) return false; const n = performance.now(); if (n - (gap[name] || 0) < ms) return false; gap[name] = n; return true; };
    const env = (vol, len, t = ac.currentTime, up = .004) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(out); return g; };
    function tone(f0, f1, len, vol, type = 'sine', wait = 0) { const t = ac.currentTime + wait, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); o.connect(env(vol, len, t)); o.start(t); o.stop(t + len + .02); }
    function hiss(freq, len, vol, q = 1, type = 'bandpass', to = freq) { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(f); f.connect(env(vol, len, t)); s.start(t, rand(0, 1.5)); s.stop(t + len + .02); }
    const v = () => rand(.92, 1.08);
    return {
      unlock,
      get muted() { return off; },
      tick(p = 1) { if (ready('tick', 25)) hiss(3200 * p * v(), .03, .35, 4); },                                   // detents, dials, counters
      tap(p = 1) { if (ready('tap', 30)) { hiss(1800 * p * v(), .04, .4, 2); tone(420 * p * v(), 180, .06, .3); } },  // wood, plastic, a key set down
      pop(p = 1) { if (ready('pop', 40)) tone(300 * p * v(), 820 * p, .09, .4); },                                   // something appears or lets go
      thud(p = 1, vol = 1) { if (ready('thud', 50)) { tone(150 * p * v(), 48, .2, .8 * vol, 'sine'); hiss(500, .06, .4 * vol, .7, 'lowpass'); } }, // weight landing
      slice(p = 1) { if (ready('slice', 60)) hiss(1400 * p * v(), .16, .32, 1.2, 'bandpass', 5200 * p); },          // cut, swipe, whoosh
      ring(p = 1) { if (ready('ring', 60)) [1, 2.76, 5.4].forEach((m, i) => tone(880 * p * m, 880 * p * m, 1.3 / (i + 1), .22 / (i + 1))); }, // bell, glass, metal
      win() { if (ready('win', 300)) [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .5, .22, 'triangle', i * .085)); },
      /* rub(freq): a continuous sound. .set(0..1, pitch) while the hand moves, .set(0) when it rests. */
      rub(freq = 900, q = .8) { let g, f; return {set(level, p = 1) { if (off) { if (g) g.gain.setTargetAtTime(0, ac.currentTime, .03); return; } if (!g) { if (!level || !unlock()) return; const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; g = ac.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); } g.gain.setTargetAtTime(clamp(level, 0, 1) * .4, ac.currentTime, .04); f.frequency.setTargetAtTime(freq * p, ac.currentTime, .04); }}; },
      muteButton(b) { const show = () => { b.setAttribute('aria-pressed', String(!off)); b.textContent = off ? 'Sound off' : 'Sound on'; }; show(); b.addEventListener('click', () => { off = !off; try { localStorage.setItem('play-muted', off ? '1' : '0'); } catch {} if (out) out.gain.value = off ? 0 : .5; show(); if (!off) sound.pop(); }); }
    };
  })();

  /* bits(): small debris in canvas pixels. Capped, and it falls with gravity. The shape is yours: draw(g, bit) with g already moved. */
  function bits(max = 140) {
    const a = [];
    return {list: a,
      burst(n, make) { if (calm) n = Math.min(n, 3); for (let i = 0; i < n; i++) { if (a.length >= max) a.shift(); a.push(Object.assign({x: 0, y: 0, vx: 0, vy: 0, r: rand(0, 6.3), vr: rand(-8, 8), life: 1, fade: 1.4, gravity: 900, drag: .6}, make(i))); } },
      step(dt) { for (let i = a.length - 1; i >= 0; i--) { const b = a[i]; b.vy += b.gravity * dt; const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.life -= b.fade * dt; if (b.life <= 0) a.splice(i, 1); } return a.length > 0; },
      draw(g, fn) { for (const b of a) { g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.globalAlpha = Math.min(1, b.life * 2.5); fn(g, b); g.restore(); } }};
  }

  /* shake(): .hit(px) on impact, .step(dt), then translate the canvas by .x, .y. Fades in about a fifth of a second. */
  function shake() { let a = 0; return {x: 0, y: 0, hit(px) { if (!calm) a = Math.max(a, px); }, step(dt) { a *= Math.exp(-14 * dt); if (a < .15) { a = this.x = this.y = 0; return false; } this.x = rand(-a, a); this.y = rand(-a, a); return true; }}; }

  /* buzz(ms): Android only. iPhones ignore it, so never let it be the only feedback. */
  const buzz = ms => { try { navigator.vibrate && !calm && navigator.vibrate(ms); } catch {} };

  window.Play = {calm, clamp, lerp, rand, spring, loop, canvas, drag, sound, bits, shake, buzz};
})();
