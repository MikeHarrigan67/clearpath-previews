// Wet ink, painted pixel by pixel on a canvas.
// A height field says how deep the ink is at each point. It is flooded from above, held back by the
// words the visitor keeps, roughened by paper noise, then lit from the upper left so it shines.
(function () {
  const T = 1024;                                   // noise tile size, device pixels
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  // smooth maximum: where two pools of ink meet they round into each other
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };

  let seed = 1911;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // Tiling value noise in the range -1..1. `cells` is the coarsest grid across the tile.
  function noise(cells, octaves, gain) {
    const out = new Float32Array(T * T); let amp = 1, sum = 0;
    for (let o = 0; o < octaves; o++, cells *= 2, amp *= gain) {
      sum += amp;
      const g = new Float32Array(cells * cells).map(() => rnd() * 2 - 1), s = T / cells;
      for (let y = 0; y < T; y++) {
        const gy = y / s, y0 = gy | 0, fy = step(0, 1, gy - y0), r0 = y0 * cells, r1 = ((y0 + 1) % cells) * cells;
        for (let x = 0; x < T; x++) {
          const gx = x / s, x0 = gx | 0, fx = step(0, 1, gx - x0), x1 = (x0 + 1) % cells;
          const a = g[r0 + x0] + (g[r0 + x1] - g[r0 + x0]) * fx, b = g[r1 + x0] + (g[r1 + x1] - g[r1 + x0]) * fx;
          out[y * T + x] += (a + (b - a) * fy) * amp;
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum;
    return out;
  }
  const tiles = {};
  function grain(R) {                                // noise is scaled so ink looks the same on any screen
    const key = Math.max(1, Math.round(R * 2) / 2);
    return tiles[key] || (tiles[key] = {
      edge: noise(Math.max(2, Math.round(16 / key)), 4, .5),
      fibre: noise(Math.max(64, Math.round(256 / key)), 2, .6),
      pool: noise(Math.max(2, Math.round(8 / key)), 2, .5)
    });
  }

  class Ink {
    // W,H in CSS px; R device px per CSS px. `side`: ink covers everything left of this x. `rag`: how ragged the outer edge is.
    constructor(canvas, o) {
      Object.assign(this, { words: [], level: 0, side: -999, inset: 11, rag: 7, drips: [] }, o);
      this.c = canvas; this.g = canvas.getContext('2d');
      canvas.width = Math.round(this.W * this.R); canvas.height = Math.round(this.H * this.R);
      this.n = grain(this.R);
    }
    // Repaint a rectangle, in CSS px. Only the part that changed is ever redrawn.
    paint(x0 = 0, y0 = 0, x1 = this.W, y1 = this.H) {
      const { R, W, H, level, side, inset, rag, n } = this, cw = this.c.width, ch = this.c.height;
      const X0 = clamp(Math.floor(x0 * R), 0, cw), Y0 = clamp(Math.floor(y0 * R), 0, ch), w = clamp(Math.ceil(x1 * R), 0, cw) - X0, h = clamp(Math.ceil(y1 * R), 0, ch) - Y0;
      if (w < 1 || h < 1) return;
      const px = X0 / R, py = Y0 / R, qx = (X0 + w) / R, qy = (Y0 + h) / R, pad = 16;
      const near = this.words.filter(k => (k.open > .01) && k.x - pad < qx && k.x + k.w + pad > px && k.y - pad < qy && k.y + k.h + pad > py);
      const drips = this.drips.filter(d => d.x > px - 40 && d.x < qx + 40);
      const fw = w + 2, field = new Float32Array(fw * (h + 2));   // field: smooth depth; the paper's tooth is added at the edge only

      for (let j = 0; j < h + 2; j++) {
        const Y = Y0 + j - 1, y = Y / R, row = ((Y + T) % T) * T;
        const ks = near.filter(k => y > k.y - pad && y < k.y + k.h + pad), dripRow = y > level - 70 && y < level + 130;
        for (let i = 0; i < fw; i++) {
          const X = X0 + i - 1, x = X / R, q = row + ((X + T) % T), a = n.edge[q], b = n.fibre[q];
          let p = level + a * 26 - y;                                            // the pour
          if (dripRow) for (const d of drips) {
            const dy = y - clamp(y, level - 30, level + d.len), dx = x - d.x - a * 5;
            p = smax(p, d.r * (.62 + .5 * step(level + d.len - 26, level + d.len, y)) - Math.sqrt(dx * dx + dy * dy), 16);
          }
          let f = side > -900 ? smax(side + a * 34 - x, p, 34) : p;              // ink that ran in from the facing page
          f = Math.min(f, Math.min(x, W - x, y, H - y) - inset + a * rag);
          if (ks.length) {
            let d = 99, kept = 99;
            for (const k of ks) {
              const dx = Math.abs(x - k.x - k.w / 2) - k.w / 2 + 5, dy = Math.abs(y - k.y - k.h / 2) - k.h / 2 + 5;
              const s = Math.sqrt(Math.max(dx, 0) ** 2 + Math.max(dy, 0) ** 2) + Math.min(Math.max(dx, dy), 0) - 5 + (1 - k.open) * (k.h / 2 + 3);
              if (s < d) d = s;
              if (k.kept && s < kept) kept = s;
            }
            const rough = a * 3;
            f = Math.min(f, d + rough);
            if (kept < 20) f = Math.max(f, 1.35 + a * 1.5 - Math.abs(kept + rough - 1.6));   // a drawn line round kept words
          }
          field[j * fw + i] = f;
        }
      }

      const img = this.g.createImageData(w, h), D = img.data;
      const depth = (v, q) => (v > 0 ? (1 - Math.exp(-v / 4.5)) * 4 : 0) + n.pool[q] * 17;
      for (let j = 0; j < h; j++) {
        const row = ((Y0 + j) % T) * T, up = ((Y0 + j - 1 + T) % T) * T;
        for (let i = 0; i < w; i++) {
          const f = field[(j + 1) * fw + i + 1], o = (j * w + i) * 4;
          if (f < -9) continue;
          const xq = (X0 + i) % T, b = n.fibre[row + xq];
          const cover = step(-.8, .8, f + b * 1.1);
          if (cover < 1) {                                                       // bleed: ink wicking into the paper just outside the edge
            const stain = .42 * Math.exp(Math.min(f, 0) / 2.4) * (.65 + b);
            D[o] = 34 * (1 - cover) + 9 * cover; D[o + 1] = 26 * (1 - cover) + 9 * cover; D[o + 2] = 24 * (1 - cover) + 11 * cover;
            D[o + 3] = 255 * clamp(Math.max(cover * .975, stain), 0, 1);
            if (cover === 0) continue;
          }
          const z = depth(f, row + xq);
          const zx = (z - depth(field[(j + 1) * fw + i], row + (xq + T - 1) % T)) * R, zy = (z - depth(field[j * fw + i + 1], up + xq)) * R;
          const s = (.30 * zx + .46 * zy + .835) / Math.sqrt(zx * zx + zy * zy + 1);
          const soft = step(.85, .985, s), hot = step(.955, .998, s);              // broad sheen, then the wet highlight
          const L = soft * 40 + hot * 105 * cover, body = 7 + b;
          if (cover === 1) { D[o] = body + L * .92; D[o + 1] = body + L * .97; D[o + 2] = body + 3 + L * 1.06; D[o + 3] = 249; }
          else { D[o] += L * .92; D[o + 1] += L * .97; D[o + 2] += L * 1.06; }
        }
      }
      this.g.putImageData(img, X0, Y0);
    }
  }

  // An aged page: toned at the edges, fibres in the stock, a few foxing spots.
  function paper(canvas, W, H, R, outer) {
    canvas.width = Math.round(W * R); canvas.height = Math.round(H * R);
    const g = canvas.getContext('2d'), n = grain(R), w = canvas.width, h = canvas.height, img = g.createImageData(w, h), D = img.data;
    const spots = []; seed = 1865;
    for (let i = 0; i < W * H / 15000; i++) spots.push([rnd() * W, rnd() * H, 1 + rnd() * rnd() * 7, .1 + rnd() * .3]);
    for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
      const x = X / R, y = Y / R, q = (Y % T) * T + X % T, a = n.edge[q], b = n.fibre[q];
      const e = Math.min(outer.left ? x : 999, outer.right ? W - x : 999, y, H - y) + a * 18;
      const tone = .17 * Math.exp(-Math.max(e, 0) / 22) + .10 * Math.exp(-Math.max(e, 0) / 120) + a * .035 + b * .03, o = (Y * w + X) * 4;
      D[o] = 230 * (1 - tone * .75); D[o + 1] = 215 * (1 - tone * .98); D[o + 2] = 178 * (1 - tone * 1.3); D[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (const [x, y, r, o] of spots) {
      const s = g.createRadialGradient(x * R, y * R, 0, x * R, y * R, r * R);
      s.addColorStop(0, `rgba(140,84,34,${o})`); s.addColorStop(.6, `rgba(140,84,34,${o * .5})`); s.addColorStop(1, 'rgba(140,84,34,0)');
      g.fillStyle = s; g.fillRect((x - r) * R, (y - r) * R, r * 2 * R, r * 2 * R);
    }
  }
  window.Ink = Ink; window.agedPaper = paper;
})();
