// Reads handwritten numbers on the device. No ink ever leaves the page.
// Strokes are arrays of [x, y]. Reader.read(strokes, answer) gives
//   text   the number it sees ('' when it can't tell)
//   sure   0..1, how sure it is of the weakest digit
//   fits   0..1, how well the ink also fits the expected answer
(root => {
const W = {};
for (const [k, [scale, b64]] of Object.entries(root.KM_WEIGHTS)) W[k] = Float32Array.from(atob(b64), c => ((c.charCodeAt(0) << 24) >> 24) * scale);

const box = ss => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const s of ss) for (const [x, y] of s) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x0:a, y0:b, x1:c, y1:d, w:c - a, h:d - b, cx:(a + c) / 2, cy:(b + d) / 2 }; };

// Same sums as render() and pen() in tools/train_digits.py.
function render(ss) {
  const b = box(ss), s = 18 / Math.max(b.w, b.h, 1e-6), seg = [];
  let L = 0, mx = 0, my = 0;
  for (const st of ss) {
    let p = null;
    for (const q of st) {
      const x = (q[0] - b.x0) * s, y = (q[1] - b.y0) * s;
      if (!p) { p = [x, y]; if (st.length === 1) seg.push([x, y, x, y]); continue; }
      const l = Math.hypot(x - p[0], y - p[1]);
      if (l < .35 && q !== st[st.length - 1]) continue;          // skip points too close to matter
      seg.push([p[0], p[1], x, y]); L += l; mx += (p[0] + x) / 2 * l; my += (p[1] + y) / 2 * l; p = [x, y];
    }
  }
  const cx = L ? mx / L : 9, cy = L ? my / L : 9, out = new Float32Array(784), r = 1.3 + .5, reach = r + .01;
  for (const [ax, ay, bx, by] of seg) {
    const x1 = ax - cx + 14, y1 = ay - cy + 14, dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy || 1e-9;
    const i0 = Math.max(0, Math.floor(Math.min(y1, y1 + dy) - reach - .5)), i1 = Math.min(27, Math.ceil(Math.max(y1, y1 + dy) + reach));
    const j0 = Math.max(0, Math.floor(Math.min(x1, x1 + dx) - reach - .5)), j1 = Math.min(27, Math.ceil(Math.max(x1, x1 + dx) + reach));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const px = j + .5 - x1, py = i + .5 - y1, t = Math.max(0, Math.min(1, (px * dx + py * dy) / d2));
      const v = r - Math.hypot(px - t * dx, py - t * dy);
      if (v > out[i * 28 + j]) out[i * 28 + j] = Math.min(1, v);
    }
  }
  return out;
}

function conv(x, n, ci, co, w, b) {             // 3x3, same size, relu, then 2x2 max pool
  const m = n / 2, y = new Float32Array(m * m * co), t = new Float32Array(co);
  y.fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    t.set(b);
    for (let di = 0; di < 3; di++) { const u = i + di - 1; if (u < 0 || u >= n) continue;
      for (let dj = 0; dj < 3; dj++) { const v = j + dj - 1; if (v < 0 || v >= n) continue;
        for (let c = 0; c < ci; c++) { const a = x[(u * n + v) * ci + c]; if (!a) continue;
          const o = ((di * 3 + dj) * ci + c) * co; for (let k = 0; k < co; k++) t[k] += a * w[o + k]; } } }
    const o = ((i >> 1) * m + (j >> 1)) * co;
    for (let k = 0; k < co; k++) if (t[k] > y[o + k]) y[o + k] = t[k];
  }
  return y;
}
function dense(x, w, b, relu) {
  const n = b.length, y = Float32Array.from(b);
  for (let i = 0; i < x.length; i++) { const a = x[i]; if (a) for (let k = 0; k < n; k++) y[k] += a * w[i * n + k]; }
  if (relu) for (let k = 0; k < n; k++) if (y[k] < 0) y[k] = 0;
  return y;
}
// chances for 0..9, then "not one digit"
function classify(img) {
  const z = dense(dense(conv(conv(img, 28, 1, 8, W.c1, W.b1), 14, 8, 16, W.c2, W.b2), W.d1, W.b3, true), W.d2, W.b4);
  const m = Math.max(...z), e = z.map(v => Math.exp(v - m)), s = e.reduce((a, b) => a + b);
  return e.map(v => v / s);
}

// Every way of cutting the strokes, left to right, into digits; keep the best for each count.
function split(ss) {
  if (!ss.length) return [];
  const st = ss.map(s => ({ s, b:box([s]) })).sort((a, b) => a.b.cx - b.b.cx), n = st.length, H = box(ss).h || 1, memo = {};
  const group = (i, j) => memo[i * 99 + j] ??= (() => {
    const g = st.slice(i, j), p = classify(render(g.map(x => x.s)));
    let d = 0; for (let k = 1; k < 10; k++) if (p[k] > p[d]) d = k;
    let cost = 0, right = g[0].b.x1;                              // ink of one digit has no wide gaps
    for (const x of [...g].sort((a, b) => a.b.x0 - b.b.x0)) { cost += 6 * Math.max(0, (x.b.x0 - right) / H - .1); right = Math.max(right, x.b.x1); }
    return { p, d, b:box(g.map(x => x.s)), score:Math.log(p[d] + 1e-6) - cost };
  })();
  const best = {};
  const walk = (i, out, score) => {
    if (i === n) { const k = out.length; if (!best[k] || score > best[k].score) best[k] = { score, out }; return; }
    for (let j = i + 1; j <= n; j++) {
      const g = group(i, j), last = out.at(-1); let s = score + g.score;
      if (last) { const ov = (Math.min(last.b.x1, g.b.x1) - Math.max(last.b.x0, g.b.x0)) / Math.max(.12 * H, Math.min(last.b.w, g.b.w)); s -= 6 * Math.max(0, ov - .3); }
      if (out.length < 6) walk(j, [...out, g], s);
    }
  };
  walk(0, [], 0);
  return best;
}

function part(ss, want) {                         // one run of digits, no decimal point
  while (ss.length > 9) {                         // very broken-up ink: join the closest neighbours first
    let k = 0, near = 1e9; const c = ss.map(s => box([s]));
    for (let i = 1; i < ss.length; i++) { const d = Math.abs(c[i].cx - c[i-1].cx); if (d < near) { near = d; k = i; } }
    ss = [...ss.slice(0, k - 1), [...ss[k-1], ...ss[k]], ...ss.slice(k + 1)];
  }
  const all = split(ss), rank = Object.values(all).map(o => ({ ...o, v:o.score + (o.out.length === want.length ? .6 : 0) })).sort((a, b) => b.v - a.v), top = rank[0];
  if (!top) return { text:'', sure:0, fits:0 };
  const fit = all[want.length], ok = fit && fit.score > top.score - 2;
  return { text:top.out.map(g => g.d).join(''), sure:Math.min(...top.out.map(g => g.p[g.d])), fits:ok ? Math.min(...fit.out.map((g, i) => g.p[+want[i]])) : 0 };
}

// A short flat stroke sitting clear to the left of everything else is a minus sign.
function minus(ss) {
  if (ss.length < 2) return null;
  const st = ss.map(s => ({ s, b:box([s]) })).sort((a, b) => a.b.x0 - b.b.x0), m = st[0].b, rest = box(st.slice(1).map(x => x.s));
  const flat = m.w > m.h * 2.2 && m.w > rest.h * .12 && m.w < rest.h * 1.1, clear = m.x1 < rest.x0 + rest.h * .04, mid = m.cy > rest.y0 + rest.h * .2 && m.cy < rest.y0 + rest.h * .85;
  return flat && clear && mid ? st[0].s : null;
}

function read(strokes, answer = '') {
  let ss = strokes.filter(s => s.length); if (!ss.length) return { text:'', sure:0, fits:0 };
  const m = minus(ss);
  if (m) { const r = read(ss.filter(s => s !== m), answer.replace('-', '')); return { ...r, text:r.text && '-' + r.text, fits:answer[0] === '-' ? r.fits : 0 }; }
  if (answer[0] === '-') return { ...read(ss, answer.slice(1)), fits:0 };
  const all = box(ss), big = Math.max(...ss.map(s => { const b = box([s]); return Math.max(b.w, b.h); }));
  const tiny = s => { const b = box([s]); return Math.max(b.w, b.h) < big * .2; };
  const dots = ss.filter(tiny).map(s => box([s])); ss = ss.filter(s => !tiny(s));
  if (!ss.length || big < 14) return { text:'', sure:0, fits:0 };
  if (answer.includes('.')) {
    const [l, r] = answer.split('.'), low = dots.filter(d => d.cy > all.y0 + all.h * .5)[0];
    if (!low) { const a = part(ss, l + r); return { ...a, noPoint:a.text === l + r, fits:0 }; }
    const a = part(ss.filter(s => box([s]).cx < low.cx), l), b = part(ss.filter(s => box([s]).cx >= low.cx), r);
    return { text:`${a.text || '0'}.${b.text}`, sure:Math.min(a.sure, b.sure), fits:Math.min(a.fits, b.fits) };
  }
  return part(ss, answer);
}
// Is this the right digit, written back to front? (2 and 5 are left out: each is the other's mirror.)
const flipped = (strokes, digit) => /^[34679]$/.test(digit) && classify(render(strokes.map(s => s.map(([x, y]) => [-x, y]))))[+digit] > .8;

root.Reader = { read, flipped, classify, render };
})(typeof window === 'undefined' ? globalThis : window);
