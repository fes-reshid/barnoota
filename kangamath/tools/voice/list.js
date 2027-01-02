// Which recordings the narrator needs: node tools/voice/list.js [questions per lesson] > list.json
// Every phrase can be joined from small pieces: "Share" | "12" | "into" | "4" | "equal groups." But each join is a chance to hear
// it, so each year also gets larger pieces ("Share 12" | "into 4 equal groups.") and whole phrases. It gets the ones that save
// its children the most joins for each second of sound, for as long as a minute of sound saves enough of them (ENOUGH).
require('../../js/topics.js'); require('../../js/say.js');
const { LANDS } = globalThis.Topics, { speech, words, name, seam, STOP } = globalThis.Say, N = +process.argv[2] || 4000, ENOUGH = +process.argv[3] || .08;      // joins saved in an average question by one more minute of sound
let seed = 11; Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const isN = w => /^\d+$/.test(w), SYL = [2, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 3, 1, 2, 2, 2, 2, 3, 2, 2];
const beats = w => isN(w) ? (w < 20 ? SYL[w] : 2 + (w % 10 ? SYL[w % 10] : 0)) : STOP.test(w) ? .47 : Math.max(1, (w.match(/[aeiouy]+/g) || []).length - (/[^l]e$/.test(w) ? 1 : 0));
const secs = w => .07 + w.reduce((a, x) => a + beats(x) * .244, 0) + (STOP.test(w.at(-1)) ? .2 : 0);      // how long the narrator takes
const NUMBER = /^_?(\d+( hundred( and)?| thousand( and)?)?|point \d|thousand( and)?)[_,.]$/;      // Years 1 to 7 share these, in a file of their own
// the smallest pieces: 7 hundred and | 19,  83 | thousand | 7 hundred and | 19,  9 | point 2 | 5
const atoms = w => {
  const out = []; if (w.some((x, i) => /^[A-G]$/.test(x) && isN(w[i + 1]))) return [[0, w.length]];      // squares of a map, like "or E 3?", are only clear in one piece
  for (let i = 0, j; i < w.length; i = j) {
    j = i + 1;
    if (isN(w[i])) { if (w[j] === 'hundred') { j++; if (w[j] === 'and' && isN(w[j + 1])) j++; } else if (w[j] === 'thousand' && w[i] < 10) { j++; if (w[j] === 'and' && isN(w[j + 1])) j++; } }
    else if (w[i] === 'point' && isN(w[j])) j++;
    else if (w[i] === 'thousand') { if (w[j] === 'and' && isN(w[j + 1])) j++; }
    else while (j < w.length && !isN(w[j]) && !(w[j] === 'point' && isN(w[j + 1])) && !(w[j] === 'thousand' && isN(w[j - 1]))) j++;
    if (STOP.test(w[j])) j++; out.push([i, j]);
  }
  return out;
};
const clips = new Map, need = (w, i, j, land) => { const k = name(w, i, j), c = clips.get(k) || clips.set(k, { k, w, i, j, l:new Set }).get(k); c.l.add(land); if (w.length < c.w.length) Object.assign(c, { w, i, j }); };
for (const L of LANDS) {
  const land = L.topics[0].land, sents = new Map;      // every sentence of this year, and how often it is heard
  for (const t of L.topics) for (let n = 0; n < N; n++) { const q = t.make(); for (const [text, weight] of [[speech(q), 1], [q.hint, .2], ...(q.opts ? [] : [[`The answer is ${q.ans.replace('-', '−')}.`, .1]])]) { const w = words(text); if (!STOP.test(w.at(-1))) w.push('.'); let a = 0; w.forEach((c, i) => { if (/^[.?]$/.test(c) || i === w.length - 1) { const s = w.slice(a, i + 1), k = s.join(' '); a = i + 1; (sents.get(k) || sents.set(k, { s, f:0 }).get(k)).f += weight; } }); } }
  const phrases = new Map, bank = new Map, put = (w, i, j) => { bank.set(name(w, i, j), 1); need(w, i, j, land); };
  for (const { s, f } of sents.values()) {
    if (f > N / 100 && s.slice(0, -1).some(x => STOP.test(x))) { put(s, 0, s.length); continue; }      // a set sentence with a comma in it, spoken in one go
    let a = 0; s.forEach((c, i) => { if (!STOP.test(c)) return; const k = (a ? '' : '^') + s.slice(a, i + 1).join(' '), p = phrases.get(k); if (p) { p.f += f; if (p.s.length > s.length) Object.assign(p, { s, a, b:i + 1 }); } else phrases.set(k, { s, a, b:i + 1, f }); a = i + 1; });
  }
  // every run of pieces that might be worth a recording of its own, with the phrases it is in
  const runs = new Map, all = [...phrases.values()];
  for (const p of all) {
    p.at = atoms(p.s.slice(p.a, p.b)).map(([i, j]) => [i + p.a, j + p.a]); p.at.forEach(([i, j]) => put(p.s, i, j)); const n = p.at.length; p.k = [];
    p.cost = p.at.map(([i]) => i === p.a ? 0 : seam(p.s, i));      // what it costs to join at the start of each piece
    for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) { const i = p.at[x][0], j = p.at[y][1], k = name(p.s, i, j), r = runs.get(k) || runs.set(k, { k, s:p.s, i, j, t:secs(p.s.slice(i, j)), in:[] }).get(k); r.in.push([p, x, y]); (p.k[x] ??= [])[y] = k; }
  }
  const joins = (p, extra) => { const n = p.at.length, best = Array(n + 1).fill(0); for (let x = n - 1; x >= 0; x--) { best[x] = Infinity; for (let y = x; y < n; y++) if (y === x || p.k[x][y] === extra || bank.has(p.k[x][y])) best[x] = Math.min(best[x], best[y + 1] + (y + 1 < n ? p.cost[y + 1] : 0)); } return best[0]; };
  for (const p of all) p.now = joins(p); const total = () => all.reduce((a, p) => a + p.f * p.now, 0) / (20 * N), before = total();
  const worth = r => r.in.reduce((a, [p]) => a + p.f * (p.now - joins(p, r.k)), 0) / r.t, heap = [...runs.values()]; for (const r of heap) r.v = worth(r);
  const sink = i => { for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c].v > heap[m].v) m = c; if (m === i) return; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }; for (let i = heap.length >> 1; i >= 0; i--) sink(i);
  while (heap.length) {      // the most useful first. Its worth can only fall as others are chosen, so look again before taking it
    const r = heap[0], v = worth(r); if (v < r.v - 1e-9 && v < Math.max(heap[1]?.v || 0, heap[2]?.v || 0)) { r.v = v; sink(0); continue; }
    if (v * 60 / (20 * N) < ENOUGH) break; put(r.s, r.i, r.j); for (const [p] of r.in) p.now = joins(p); heap[0] = heap.at(-1); heap.pop(); sink(0);
  }
  const mine = [...clips.values()].filter(c => c.l.has(land) && !(land && NUMBER.test(c.k))); console.error(`year ${land}: ${mine.length} recordings, about ${(mine.reduce((a, c) => a + secs(c.w.slice(c.i, c.j)), 0) / 60).toFixed(1)} minutes; joins a question ${before.toFixed(2)} -> ${total().toFixed(2)}; phrases heard whole ${Math.round(100 * all.filter(p => !p.now).reduce((a, p) => a + p.f, 0) / all.reduce((a, p) => a + p.f, 0))}%`);
}
console.log(JSON.stringify([...clips.values()].map(c => ({ ...c, l:[...c.l] }))));
