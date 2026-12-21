// The found poem. Words the visitor keeps stay on paper, and ink takes the rest.
(function () {
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  // Three public-domain pages. [Brackets] mark the poem each one starts with.
  const PAGES = [
    { credit: 'Alice’s Adventures in Wonderland, Lewis Carroll, 1865', text:
      `Alice was beginning to get very tired of sitting by her sister on the bank, and of having [nothing to do:] once or twice [she] had [peeped into the book] her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice “without pictures or conversations?” So she was considering [in her own mind] (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly [a White Rabbit] with pink eyes [ran] close by her.` },
    { credit: 'The Wind in the Willows, Kenneth Grahame, 1908', text:
      `The Mole had been working very hard all the morning, spring-cleaning [his little home.] First with brooms, then with dusters; then on ladders and steps and chairs, with a brush and a pail of whitewash; till he had [dust in his throat] and eyes, and splashes of whitewash all over his black fur, and an aching back and weary arms. [Spring was moving] in the air above and [in the earth below] and around him, penetrating even his dark and lowly little house with its spirit of divine discontent and longing. It was small wonder, then, that [he suddenly] flung down his brush on the floor, said “Bother!” and “O blow!” and also “Hang spring-cleaning!” and [bolted out] of the house [without] even waiting to put on [his coat.]` },
    { credit: 'Just So Stories, Rudyard Kipling, 1902', text:
      `Hear and attend and [listen;] for this befell and behappened and became and was, [O my Best Beloved,] when the Tame animals were wild. The Dog was wild, and the Horse was wild, and the Cow was wild, and the Sheep was wild, and the Pig was wild, as wild as wild could be, and they walked [in the Wet Wild Woods] by their wild lones. But the wildest of all the wild animals was [the Cat.] He [walked by himself,] and all places were alike to him.` }
  ];
  PAGES.forEach(p => {
    let on = false; p.words = [];
    p.text.split(/\s+/).forEach(t => {
      if (t[0] === '[') on = true;
      p.words.push({ t: t.replace(/[\[\]]/g, ''), kept: on });
      if (t.includes(']')) on = false;
    });
  });

  const book = $('book'), page = $('page'), nameBox = book.querySelector('.name');
  let cur = 0, ink, words = [], full = false, running = false, pour = null, focus = 0, W = 0, H = 0, offX = 0;
  const live = new Set();                             // words whose ink is moving right now

  /* ---- setting the page ---- */
  function setWords() {
    const P = PAGES[cur]; page.textContent = ''; focus = 0;
    words = P.words.map((w, i) => {
      const el = document.createElement('span');
      el.className = 'word'; el.textContent = w.t; el.setAttribute('role', 'option'); el.tabIndex = i ? -1 : 0; el.dataset.i = i;
      page.append(el, ' ');
      const o = { el, src: w, open: w.kept ? 1 : 0, get kept() { return w.kept; }, peek: false, x: 0, y: 0, w: 0, h: 0 };
      el.setAttribute('aria-selected', w.kept); return o;
    });
    page.setAttribute('aria-label', 'Page from ' + P.credit + '. Arrow keys move between words, space keeps or inks out a word.');
    $('credit').textContent = P.credit + '.';
  }
  function measure() {
    const b = book.getBoundingClientRect(); W = b.width; H = b.height;
    words.forEach(o => {
      const r = o.el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(page).fontSize), h = fs * 1.34;
      o.x = r.left - b.left - 4; o.w = r.width + 8; o.y = r.top - b.top + (r.height - h) / 2 + fs * .02; o.h = h;
    });
    const p = page.getBoundingClientRect(); offX = p.left - b.left;
  }
  const phone = () => offX < 10;
  const lifted = () => phone() ? nameBox.offsetHeight - 4 : -40;
  const flooded = () => H + 60;
  function resting() {                                // the ink first stops between two lines, about two thirds down
    const ys = [...new Set(words.map(o => Math.round(o.y)))].sort((a, b) => a - b), k = Math.round(ys.length * .62);
    return ys[k] - 5;
  }
  function build(level) {
    measure();
    const dpr = Math.min(devicePixelRatio || 1, 2), R = dpr > 1 ? (W * H * dpr * dpr > 2.6e6 ? 1.5 : Math.round(dpr * 2) / 2) : 1;
    agedPaper($('paper'), W, H, 1, { left: true, right: true });
    const a = phone() ? 0 : offX, span = W - a;
    ink = new Ink($('ink'), { W, H, R, words, level, side: phone() ? -999 : offX + 14,
      drips: [[.16, 34, 4.4], [.215, 15, 3.2], [.47, 52, 5.2], [.73, 24, 3.6], [.9, 66, 4.8]].map(d => ({ x: a + span * d[0], len: d[1], r: d[2] })) });
    ink.paint();
  }

  /* ---- animation: only the strip or word that moved is repainted ---- */
  function wake() { if (!running) { running = true; requestAnimationFrame(tick); } }
  let last = 0;
  function tick(now) {
    const dt = Math.min(now - (last || now), 50); last = now;
    if (pour) {
      const t = Math.min((now - pour.at) / pour.ms, 1), old = ink.level;
      ink.level = pour.from + (pour.to - pour.from) * ease(Math.max(t, 0));
      ink.paint(phone() ? 0 : offX - 40, Math.min(old, ink.level) - 60, W, Math.max(old, ink.level) + 130);
      if (t === 1) pour = null;
    }
    live.forEach(o => {
      const to = o.kept || o.peek ? 1 : 0, d = dt / (to ? 170 : 420);
      o.open = to > o.open ? Math.min(to, o.open + d) : Math.max(to, o.open - d);
      ink.paint(o.x - 18, o.y - 18, o.x + o.w + 18, o.y + o.h + 18);
      if (o.open === to) live.delete(o);
    });
    if (pour || live.size) requestAnimationFrame(tick); else { running = false; last = 0; }
  }
  function move(o, now) {
    if (still || now) { o.open = o.kept || o.peek ? 1 : 0; ink.paint(o.x - 18, o.y - 18, o.x + o.w + 18, o.y + o.h + 18); }
    else { live.add(o); wake(); }
  }
  function pourTo(level, ms) {
    if (still) { ink.level = level; ink.paint(); return; }
    pour = { from: ink.level, to: level, at: performance.now(), ms }; wake();
  }

  /* ---- the poem ---- */
  const trim = s => s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  function lines(P = PAGES[cur]) {                    // words kept side by side make one line
    const out = []; let run = [];
    P.words.concat({ kept: false }).forEach(w => { if (w.kept) run.push(w.t); else if (run.length) { out.push(trim(run.join(' '))); run = []; } });
    return out;
  }
  function showPoem() {
    const L = lines(), ol = $('poem'); ol.textContent = '';
    (L.length ? L : ['Nothing kept yet']).forEach(t => { const li = document.createElement('li'); li.textContent = t; ol.append(li); });
    ol.style.setProperty('--fs', L.length > 16 ? '2.4vw' : L.length > 9 ? '3.2vw' : '4.4vw');
    $('from').textContent = L.length ? 'This is the poem on your page right now, found in ' + PAGES[cur].credit + '.' : 'Keep a few words on the page above and your poem will be written here.';
    drawPool();
  }
  let sayT;
  function say(t, wait) { clearTimeout(sayT); sayT = setTimeout(() => { $('say').textContent = t; }, wait || 30); }
  function keep(o, on, fromKeys) {
    if (o.src.kept === on) return;
    o.src.kept = on; o.el.setAttribute('aria-selected', on); move(o, fromKeys); showPoem();
    const L = lines(); say(L.length ? 'Your poem: ' + L.join(', ') : 'No words kept.', 600);
  }
  function setFull(on) { full = on; $('pour').textContent = on ? 'Lift the ink' : 'Pour the ink'; }

  /* ---- mouse and touch: tap, or drag sideways across words ---- */
  let drag = null, peeked = null;
  const at = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.dataset && e.dataset.i && words[e.dataset.i]; };
  function peek(o) {                                  // ink shies away from the pointer so the word underneath can be read
    if (peeked === o) return;
    if (peeked) { peeked.peek = false; move(peeked); }
    peeked = o || null;
    if (o) { o.peek = true; move(o); }
  }
  function setFocus(i, really) {
    words[focus].el.tabIndex = -1; focus = i; words[i].el.tabIndex = 0;
    if (really) words[i].el.focus({ preventScroll: true });
  }
  page.addEventListener('pointerdown', e => {
    const o = at(e.clientX, e.clientY); if (!o || e.button) return;
    e.preventDefault();
    drag = { mode: !o.kept, x: e.clientX, y: e.clientY, first: o, sx: e.clientX, moved: false };
    setFocus(+o.el.dataset.i, false); page.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') { drag.moved = true; keep(o, drag.mode); }   // touch waits, in case it's a scroll
  });
  page.addEventListener('pointermove', e => {
    if (!drag) { if (e.pointerType === 'mouse') peek(at(e.clientX, e.clientY)); return; }
    if (!drag.moved) { if (Math.abs(e.clientX - drag.sx) < 8) return; drag.moved = true; keep(drag.first, drag.mode); }
    const n = Math.ceil(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) / 7) || 1;
    for (let k = 1; k <= n; k++) { const o = at(drag.x + (e.clientX - drag.x) * k / n, drag.y + (e.clientY - drag.y) * k / n); if (o) keep(o, drag.mode); }
    drag.x = e.clientX; drag.y = e.clientY;
  });
  page.addEventListener('pointerup', () => { if (drag && !drag.moved) keep(drag.first, drag.mode); drag = null; });
  page.addEventListener('pointercancel', () => { drag = null; });
  page.addEventListener('pointerleave', () => peek(null));

  /* ---- keyboard: one tab stop, arrows inside the page ---- */
  page.addEventListener('focusin', e => { const o = words[e.target.dataset.i]; if (o && e.target.matches(':focus-visible')) peek(o); });
  page.addEventListener('focusout', () => peek(null));
  page.addEventListener('keydown', e => {
    const o = words[focus]; let to = null;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); return keep(o, !o.kept, true); }
    if (e.key === 'ArrowRight') to = focus + 1; if (e.key === 'ArrowLeft') to = focus - 1;
    if (e.key === 'Home') to = 0; if (e.key === 'End') to = words.length - 1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const s = e.key === 'ArrowDown' ? 1 : -1, cx = o.x + o.w / 2, rest = words.filter(k => (k.y - o.y) * s > 4);
      if (rest.length) { const y = s * Math.min(...rest.map(k => k.y * s)); to = words.indexOf(rest.filter(k => Math.abs(k.y - y) < 4).sort((a, b) => Math.abs(a.x + a.w / 2 - cx) - Math.abs(b.x + b.w / 2 - cx))[0]); }
    }
    if (to !== null) { e.preventDefault(); if (words[to]) setFocus(to, true); }
  });

  /* ---- buttons ---- */
  $('pour').onclick = () => { setFull(!full); pourTo(full ? flooded() : lifted(), 1700); say(full ? 'The page is inked. Your poem: ' + lines().join(', ') : 'The ink is lifted. You can read the whole page.'); };
  $('clean').onclick = () => { words.forEach(o => { if (o.kept) { o.src.kept = false; o.el.setAttribute('aria-selected', false); o.open = 0; } }); setFull(false); pourTo(lifted(), 900); ink.paint(); showPoem(); say('Clean page. No words kept.'); };
  $('turn').onclick = () => {
    if (!still) {                                     // the old leaf swings up on its fold and away
      const leaf = document.createElement('canvas'), x = phone() ? 0 : offX, pw = W - x;
      leaf.width = pw * ink.R; leaf.height = H * ink.R; leaf.className = 'leaf';
      const g = leaf.getContext('2d'); g.scale(ink.R, ink.R);
      g.drawImage($('paper'), x, 0, pw, H, 0, 0, pw, H); type(g, x, 0);
      g.drawImage($('ink'), x * ink.R, 0, pw * ink.R, H * ink.R, 0, 0, pw, H);
      book.append(leaf);
      leaf.animate([{ transform: 'rotateY(0deg)', filter: 'brightness(1)' }, { transform: 'rotateY(-89deg)', filter: 'brightness(.55)' }], { duration: 480, easing: 'cubic-bezier(.6,.04,.7,.5)' }).onfinish = () => leaf.remove();
    }
    cur = (cur + 1) % PAGES.length; pour = null; live.clear(); peeked = null;
    setWords(); setFull(false); build(still ? 0 : -40); if (phone()) { ink.level = lifted(); }
    ink.level = still ? resting() : lifted(); ink.paint(); if (!still) pourTo(resting(), 1500);
    showPoem(); say('New page: ' + PAGES[cur].credit + '. It starts with this poem: ' + lines().join(', '));
  };
  $('copy').onclick = async e => {
    const L = lines(), b = e.currentTarget; if (!L.length) return note(b, 'Keep a word first');
    const t = L.join('\n') + '\n\nFound in ' + PAGES[cur].credit + '\nInklings Books & Such, Rushland, PA';
    try { await navigator.clipboard.writeText(t); }
    catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); b.focus(); }
    note(b, 'Poem copied');
  };
  function note(b, t) {
    b.dataset.label = b.dataset.label || b.textContent; b.style.minWidth = b.offsetWidth + 'px'; b.textContent = t; say(t);
    clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = b.dataset.label; }, 1900);
  }

  /* ---- the picture: the page again, fully inked, with the shop's lettering at the foot ---- */
  function type(g, x, y) {                            // set the words on a canvas exactly where they sit on the page
    const s = getComputedStyle(page); g.font = s.fontSize + ' ' + s.fontFamily; g.fillStyle = '#2a1b0f'; g.textBaseline = 'alphabetic';
    const fs = parseFloat(s.fontSize);
    words.forEach(o => g.fillText(o.src.t, o.x + 4 - x, o.y - y + o.h / 2 + fs * .29));
  }
  function picture() {
    const top = Math.min(...words.map(o => o.y)) - 44, end = Math.max(...words.map(o => o.y + o.h)), x = phone() ? 0 : offX + 18, w = W - x, h = end - top + 150, R = 1200 / w;
    const out = document.createElement('canvas'), wet = document.createElement('canvas');
    agedPaper(out, w, h, R, { left: true, right: true });
    const g = out.getContext('2d'); g.setTransform(R, 0, 0, R, 0, 0); type(g, x, top);
    new Ink(wet, { W: w, H: h, R, level: h + 99, inset: 15, rag: 10, words: words.map(o => ({ x: o.x - x, y: o.y - top, w: o.w, h: o.h, open: o.kept ? 1 : 0, kept: o.kept })) }).paint();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(wet, 0, 0); g.setTransform(R, 0, 0, R, 0, 0);
    const lw = 150, k = lw / 1147, ly = h - 98, lx = w - lw - 44, gold = g.createLinearGradient(lx, ly, lx + lw, ly + 30);
    [[0, '#e9b06a'], [.35, '#f2d48a'], [.5, '#eda94a'], [.7, '#f6dc5c'], [.86, '#f3ecc6'], [1, '#efd277']].forEach(c => gold.addColorStop(...c));
    g.fillStyle = '#e6d6ab'; g.font = "13px 'Goudy Bookletter 1911',Georgia,serif";
    const [title, by, yr] = PAGES[cur].credit.split(', '); g.fillText('Found in ' + title, 44, h - 62); g.fillText(by + ', ' + yr, 44, h - 45);
    g.save(); g.translate(lx, ly); g.scale(k, k); g.fillStyle = gold; g.fill(new Path2D($('lettering').getAttribute('d')), 'evenodd'); g.restore();
    g.fillStyle = '#eec765'; g.font = "12px 'Sanchez',serif"; g.textAlign = 'right'; g.fillText('Rushland, PA', w - 44, h - 38); g.textAlign = 'left';
    return out;
  }
  window.inkPicture = picture;
  $('save').onclick = e => {
    const b = e.currentTarget; if (!lines().length) return note(b, 'Keep a word first');
    picture().toBlob(f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = 'my-inklings-poem.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); note(b, 'Picture saved'); }, 'image/png');
  };

  /* ---- the big pool behind the poem ---- */
  let poolKey = '';
  function drawPool() {
    const s = $('pool'), r = s.getBoundingClientRect(), key = Math.round(r.width) + 'x' + Math.round(r.height);
    if (key === poolKey) return; poolKey = key;
    new Ink($('poolink'), { W: r.width, H: r.height, R: 1, level: r.height + 99, inset: 24, rag: 40 }).paint();
  }

  /* ---- paw prints from the foot of the page down to Sebastian ---- */
  const walk = $('walk'), N = 9;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#paw'); s.append(u);
    s.style.cssText = `--i:${i};left:${78 - t * 48}%;top:${4 + t * 62 + Math.sin(t * 5) * 8 + (i % 2 ? 13 : 0)}%;transform:rotate(${-112 - t * 18}deg)`;
    walk.append(s);
  }
  new IntersectionObserver((e, ob) => { if (e.some(x => x.isIntersecting)) { walk.classList.add('on'); ob.disconnect(); } }, { threshold: .35 }).observe(walk);

  /* ---- go ---- */
  setWords();
  document.fonts.load("20px 'Goudy Bookletter 1911'").then(() => document.fonts.ready).then(() => {
    build(0); ink.level = still ? resting() : lifted(); ink.paint(); showPoem();
    if (!still) pourTo(resting(), 1500);
  });
  let w0 = innerWidth, rt;
  addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(rt); rt = setTimeout(() => { pour = null; build(0); ink.level = full ? flooded() : resting(); ink.paint(); poolKey = ''; drawPool(); }, 180); });
})();
