// node tools/check-topics.js : makes thousands of questions and re-works each one from what the child sees.
// Sums are re-worked from the numbers on screen. Pictures and word questions have their own check in LOOK,
// written separately from the question makers, so a slip in one shows up against the other.
require('../js/topics.js');
const { LANDS, TOPICS, lesson } = globalThis.Topics;
let bad = 0, made = 0; const fail = (t, why, q) => { if (bad++ < 20) console.log(t.id, t.name, '-', why, JSON.stringify(q)); };
const val = t => typeof t === 'object' ? `(${t.n}/${t.d})` : t.replace('\u00a0', '').replace('$', '').replace('%', '/100').replace('²', '**2').replace('³', '**3').replace('⁴', '**4').replace('⁵', '**5').replace(/√(\d+)/, 'Math.sqrt($1)').replace(':', '/').replace('×', '*').replace('÷', '/').replace(/−/g, '-').replace('half of', '0.5*').replace('double', '2*').replace('of', '*');
const near = (a, b) => Math.abs(a - b) < 1e-9, nums = t => (t.replace(/\u00a0/g, '').replace(/−/g, '-').match(/-?\d+(\.\d+)?/g) || []).map(Number), sum = a => a.reduce((x, y) => x + y, 0);
const sorted = a => [...a].sort((x, y) => x - y), times = (list, x) => list.filter(y => y === x).length, factors = n => { let k = 0; for (let i = 1; i <= n; i++) if (n % i === 0) k++; return k; };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, cents = c => c[0] === '$' ? c.slice(1) * 100 : parseInt(c);
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], COLOUR = ['red', 'green', 'yellow', 'purple', 'blue'];
const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CORNERS = { triangle:3, square:4, rectangle:4, kite:4, pentagon:5, hexagon:6 }, FOLDS = { square:4, rectangle:2, triangle:3, pentagon:5, hexagon:6, isosceles:1, kite:1, arrow:1 };
const inOrder = list => q => { const [, w, from] = q.ask.match(/comes (after|before) (\w+)/); return list[(list.indexOf(from) + (w === 'after' ? 1 : -1) + list.length) % list.length]; };
const pickFig = (q, test) => { const hit = q.opts.map((o, i) => test(o.fig || o.thing) ? i : -1).filter(i => i >= 0); return hit.length === 1 ? String(hit[0]) : 'not exactly one right picture'; };
const round = (n, s) => Math.floor(n / s + .5) * s, cell = ([c, r]) => 'ABCDEFG'[c] + (r + 1), coord = p => `(${p[0]}, ${p[1]})`.replace(/-/g, '−');
const shape = q => q.show.fig ? q.show.fig.is : pickFig(q, f => q.ask === `Tap the ${f.is}`);
const graph = (names, vals, key) => q => { const low = q.ask.toLowerCase(), at = names.map((n, i) => [low.indexOf(n.toLowerCase()), vals[i]]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]).map(x => x[1] * key); return /more/.test(low) ? at[0] - at[1] : /altogether/.test(low) ? at[0] + at[1] : at[0]; };
const change = q => { const m = q.ask.match(/costs (\S+?)\. .* \$(\d+) (coin|note)/), c = m[1].endsWith('c') ? parseInt(m[1]) : Math.round(m[1].slice(1) * 100), left = m[2] * 100 - c; return /cents/.test(q.ask) ? left : left / 100; };
const spinner = q => { const w = COLOUR.indexOf(q.ask.match(/(red|green|yellow|purple|blue)/)[1]); return [times(q.show.fig.parts, w), q.show.fig.parts.length]; };
const middle = q => { const s = sorted(q.show.fig.v), modes = s.filter(x => times(s, x) === 2); if (/mode/.test(q.ask)) return s.every(x => times(s, x) < 3) && modes.length === 2 ? modes[0] : 'no single mode'; return /range/.test(q.ask) ? s.at(-1) - s[0] : s.length % 2 ? s[(s.length - 1) / 2] : 'even count'; };
const rect = q => { const { w, h, tw, th } = q.show.fig, [a, b] = [tw, th].map(parseFloat), n = nums(q.ask)[0]; if (b !== h || (a && a !== w)) return 'label does not match'; return /perimeter is/.test(q.ask) ? n / 2 - b : /area is/.test(q.ask) ? n / b : /perimeter/.test(q.ask) ? 2 * (a + b) : a * b; };
const LOOK = {
  '0-8':q => WORD.indexOf(q.show.row[0]), '0-9':q => sum(q.show.fig.v), '0-10':q => q.show.items[1] - 1, '0-11':q => q.show.fig.n, '0-12':shape,
  '0-13':q => pickFig(q, f => f.len === Math[/longer/.test(q.ask) ? 'max' : 'min'](...q.opts.map(o => o.fig.len))),
  '0-14':q => { const f = q.show.fig, heavy = f.down === 'l' ? f.l : f.r, light = f.down === 'l' ? f.r : f.l; return pickFig(q, k => k === (/heavier/.test(q.ask) ? heavy : light)); },
  '0-15':q => { const p = q.show.fig.items; for (const n of [2, 3]) if (p.every((x, i) => i < n || x === p[i - n])) return pickFig(q, k => k === p[p.length - n]); return 'no pattern'; },
  '0-16':inOrder(DAY), '0-17':q => ['first', 'second', 'third', 'fourth', 'fifth'].indexOf(q.ask.split(' ')[2]), '0-19':q => q.show.n / q.show.g,
  '1-10':q => Math[/biggest/.test(q.ask) ? 'max' : 'min'](...q.opts), '1-12':q => q.show.row.includes('half past') === (q.show.fig.m === 30) ? q.show.fig.h : 'wrong words',
  '1-13':q => q.opts ? pickFig(q, f => f.n / f.d === .5 && !f.wrong) : nums(q.ask)[0] / 2, '1-14':q => sum(q.show.fig.items.map(cents)) / (/dollars/.test(q.ask) ? 100 : 1),
  '1-15':q => q.show.fig.n, '1-16':q => CORNERS[q.show.fig.is], '1-17':q => graph(q.show.fig.rows.map(r => r[0]), q.show.fig.rows.map(r => r[1]), q.show.fig.key)(q),
  '1-19':q => { const [a, b] = nums(q.ask); return /still|need/.test(q.ask) ? a - b : a + b; },
  '2-10':q => { const { h, m } = q.show.fig, w = q.show.row[0]; return { 'quarter past':15, 'half past':30, 'quarter to':45 }[w] !== m ? 'wrong words' : m === 45 ? h % 12 + 1 : h; },
  '2-11':q => q.show.fig ? { 2:'one half', 4:'one quarter', 8:'one eighth' }[q.show.fig.d] : null, '2-12':q => sum(q.show.fig.items.map(cents)) / (/dollars/.test(q.ask) ? 100 : 1),
  '2-13':q => q.show.fig.to < q.show.fig.max ? q.show.fig.to : 'off the ruler', '2-14':shape, '2-15':q => graph(q.show.fig.labels, q.show.fig.vals, 1)(q), '2-18':inOrder(MONTH), '2-19':q => q.show.row[0] / 2 % 1 ? 'odd' : 'even',
  '3-8':q => { if (q.show.row) return null; const [d, n] = nums(q.ask), s = String(n); return d * 10 ** (s.length - 1 - s.indexOf(d)); }, '3-9':q => { const [n, s] = nums(q.ask), f = q.show.fig; return f.mark === n && f.hi - f.lo === s && f.lo % s === 0 ? round(n, s) : 'wrong line'; },
  '3-10':q => String(q.show.fig.h) === q.show.row[2] ? q.show.fig.m : 'wrong hour', '3-11':change, '3-12':q => q.show.fig.deg < 90 ? 'smaller' : q.show.fig.deg > 90 ? 'bigger' : 'the same',
  '3-13':q => { const m = q.show.fig.marks, k = q.ask.match(/is the (\w+)/); return k ? cell(m.find(x => x[2] === k[1])) : pickFig(q, o => o === m.find(x => cell(x) === q.ask.match(/at (\w\d)/)[1])[2]); },
  '3-14':q => { const f = q.show.fig; return f.level % f.step === 0 && f.max % f.every === 0 ? f.level : 'off the marks'; }, '3-15':q => graph(q.show.fig.rows.map(r => r[0]), q.show.fig.rows.map(r => r[1]), q.show.fig.key)(q),
  '3-16':q => { const [k, n] = spinner(q); return k === 0 ? 'impossible' : k === n ? 'certain' : k / n < .4 ? 'unlikely' : k / n > .6 ? 'likely' : 'too close'; }, '3-18':q => Math.round(q.show.fig.mark / q.show.fig.tick),
  '4-8':q => { if (q.show.row) return null; const [d, n] = nums(q.ask), s = String(n); return d * 10 ** (s.length - 1 - s.indexOf(d)); }, '4-9':q => { const [n, s] = nums(q.ask), f = q.show.fig; return f.mark === n && f.hi - f.lo === s && f.lo % s === 0 ? round(n, s) : 'wrong line'; },
  '4-10':q => new Set(q.show.fig.cells.map(c => c.join())).size, '4-11':q => q.show.fig.k === 'rect' ? rect(q) : CORNERS[q.show.fig.is] * nums(q.ask)[0],
  '4-13':q => { const S = { seconds:1, minutes:60, hours:3600, days:86400, weeks:604800, months:1, years:12 }, r = q.show.row; return r[0] === '?' ? 0 : r[2] === '=' && r[3] === '?' ? r[0] * S[r[1]] / S[r[4]] : 'odd row'; },
  '4-14':q => { const d = q.show.fig.deg; return d < 90 ? 'acute' : d === 90 ? 'right' : d < 180 ? 'obtuse' : 'straight'; }, '4-15':q => FOLDS[q.show.fig.is],
  '5-8':q => { const n = nums(q.ask)[0], ok = q.opts.filter(o => /factor/.test(q.ask) ? n % o === 0 : o % n === 0); return ok.length === 1 ? ok[0] : 'not exactly one'; },
  '5-9':rect, '5-10':rect, '5-11':q => { const [n, k] = nums(q.ask), near2 = sorted(q.opts.map(Number).map(o => Math.abs(o - n * k))), best = q.opts.find(o => Math.abs(o - n * k) === near2[0]); return near2[0] < near2[1] ? best : 'tie'; },
  '5-12':q => { const t = q.ask.match(/(\d+):(\d+)( pm)?/); return t[3] ? `${+t[1] + 12}:${t[2]}` : `${t[1] - 12}:${t[2]} pm`; }, '5-13':q => q.show.fig.deg,
  '5-14':q => { const S = { km:1e6, m:1e3, cm:10, mm:1, kg:1e6, g:1e3, L:1e6, mL:1e3 }, r = q.show.row; return r[0] * S[r[1]] / S[r[4]]; }, '5-16':q => q.show.row[0] % q.show.row[2] === q.show.row[0] - q.show.row[2] * q.show.row[4] ? q.show.row[0] % q.show.row[2] : 'wrong whole',
  '5-17':q => spinner(q)[0], '5-18':q => { const [x, y] = q.show.fig.marks[0], h = q.ask.match(/hops (\d) (left|right), then (\d) (up|down)/); return cell([x + h[1] * (h[2] === 'left' ? -1 : 1), y + h[3] * (h[4] === 'down' ? -1 : 1)]); }, '5-19':q => graph(q.show.fig.labels, q.show.fig.vals, 1)(q),
  '6-8':q => { if (q.show.row) return factors(+q.show.row[0]) === 2 ? 'prime' : 'composite'; const ok = q.opts.filter(o => factors(+o) === 2); return ok.length === 1 ? ok[0] : 'not exactly one'; },
  '6-9':q => q.opts ? (v => `${Math[/coldest/.test(q.ask) ? 'min' : 'max'](...v)}°C`.replace('-', '−'))(q.opts.map(o => nums(o)[0])) : q.show.fig.mark,
  '6-12':q => q.show.fig.k === 'straight' || q.show.fig.want === 'adj' ? 180 - q.show.fig.a : q.show.fig.a, '6-13':q => { const { a, b, c, d } = q.show.fig; return (a - c) * d + a * (b - d); },
  '6-14':q => { const [, bus, from, to] = q.ask.match(/Bus (\d) take from (\w+) to (\w+)/), at = s => mins(q.show.fig.rows.find(r => r[0] === s)[+bus]); return at(to) - at(from); },
  '6-15':q => { const x = q.show.fig.head.slice(1), y = q.show.fig.rows[0].slice(1, 4), m = y[1] - y[0]; return y[2] - y[1] === m ? y[0] + m * (x[3] - 1) : 'not a rule'; },
  '6-16':q => { const p = q.show.fig.pts, one = q.ask.match(/point ([A-D])/); return one ? coord(p.find(x => x[2] === one[1])) : p.find(x => q.ask.includes(coord(x)))[2]; }, '6-18':middle, '6-19':q => { const [c, p] = nums(q.ask); return c * (100 - p) / 100; },
  '7-9':q => 180 - q.show.fig.a - q.show.fig.b, '7-10':q => q.show.fig.kind === 'co' ? 180 - q.show.fig.a : q.show.fig.a, '7-11':q => q.show.fig.b * q.show.fig.h / (q.show.fig.k === 'tri' ? 2 : 1), '7-12':q => q.show.fig.l * q.show.fig.w * q.show.fig.h,
  '7-13':q => q.show.fig.v.every(x => x > 0) ? sum(q.show.fig.v) / q.show.fig.v.length : 'below zero', '7-14':middle, '7-15':q => { const [n, p] = nums(q.ask); return n * (100 + (/Increase/.test(q.ask) ? p : -p)) / 100; },
  '7-17':q => { const { balls, names } = q.show.fig, i = names.findIndex(n => q.ask.includes(n)); return +q.show.row[0].d !== sum(balls) ? 'wrong total' : /not/.test(q.ask) ? sum(balls) - balls[i] : balls[i]; },
  '7-18':q => { const v = nums(q.ask); return q.show.fig ? 4 + 3 * (v[0] - 1) : v[1] - v[0] === v[2] - v[1] && v[3] - v[2] === v[1] - v[0] ? v[0] + (v[4] - 1) * (v[1] - v[0]) : 'not a pattern'; },
  '7-19':q => { const n = q.ask.match(/[\d.]+/)[0], dp = /whole/.test(q.ask) ? 0 : +q.ask.match(/(\d) dec/)[1]; return Number(Math.round(+(n + 'e' + dp)) + 'e-' + dp); },
};
// stories: find the numbers in the words and work it out again
const tale = rules => q => { const n = nums(q.ask), r = rules.find(([re]) => re.test(q.ask)); return r ? r[1](...n) : 'a story with no check'; };
Object.assign(LOOK, {
  '2-7':tale([[/still see/, (a, b) => a - b], [/do they have|more than/, (a, b) => a + b]]),
  '3-7':tale([[/each lay/, (a, b) => a * b], [/in each box/, (n, a) => n / a], [/metres more/, (a, b) => a + b]]),
  '4-7':tale([[/Each fern/, (a, b) => a * b], [/on one branch/, (n, a) => n / a], [/How far is left/, (a, b) => b - a]]),
  '5-7':tale([[/on each trip/, (a, b) => a * b], [/equal schools/, (n, a) => n / a], [/km altogether/, (a, b) => a + b]]),
  '6-7':tale([[/to climb 1 km/, (a, _, b) => a * b], [/do you save/, (c, p) => c * p / 100], [/share/, (n, m, e) => m / n - e]]),
  '7-7':tale([[/do you save/, (c, p) => c * p / 100], [/mean/, (a, b, c) => (a + b + c) / 3], [/cups of nuts go/, (a, b, x) => a * x / b], [/at dawn/, (a, b) => a - b]]),
});
const mentions = q => JSON.stringify([q.ask, q.show, q.opts, q.hint]);
for (const t of Object.values(TOPICS)) {
  for (let i = 0; i < 1500; i++) {
    const q = t.make(), s = q.show, look = LOOK[t.id]?.(q); made++;
    if (/NaN|undefined|null,"d"|Infinity|\[object/.test(JSON.stringify({ ...q, show:{ ...s, bars:0 } })) || /  /.test(mentions(q))) fail(t, 'broken text', q);
    if (!q.hint || !q.ask) fail(t, 'no hint', q);
    if (look != null && (typeof look === 'number' || !q.opts ? !near(+look, +q.ans) : String(look) !== q.ans)) fail(t, `answer should be ${look}`, q);
    if (q.opts) {
      const seen = q.opts.map(o => JSON.stringify(o)); if (new Set(seen).size !== seen.length || seen.length < 2) fail(t, 'choices repeat', q);
      if (typeof q.opts[0] === 'string' ? !q.opts.includes(q.ans) : !q.opts[+q.ans]) fail(t, 'right answer is missing', q);
      if (q.opts.includes('<')) { const [a, b] = [s.row[0], s.row[2]].map(x => eval(val(x))); if (q.ans !== (near(a, b) ? '=' : a < b ? '<' : '>')) fail(t, 'wrong sign', q); }
      else if (t.id === '0-3') { const more = /more/.test(q.ask), [x, y] = q.opts.map(o => o.n), pick = +q.ans; if (x === y || (pick ? y > x : x > y) !== more) fail(t, 'wrong group', q); }
      else if (look == null) fail(t, 'nothing checks this one', q);
      continue;
    }
    if (q.ans[0] === '-' && !q.neg) fail(t, 'needs a minus key', q);
    if (!/^-?\d{1,5}(\.\d{1,2})?$/.test(q.ans)) fail(t, 'answer cannot be written', q);
    if (/fig|story/.test(s.type) && look == null) fail(t, 'nothing checks this one', q);
    if (s.row2) { const [l, r] = s.row.map(x => x.replace(/(\d+)x/, `$1*${q.ans}`).replace('x', q.ans).replace('−', '-')).join(' ').split('='); if (eval(l) !== eval(r)) fail(t, 'x is wrong', q); }
    else if (s.let) { if (eval(s.row.slice(0, 3).map(x => val(x).replace(s.let[0], '*' + s.let[1])).join(' ')) !== +q.ans) fail(t, 'rule is wrong', q); }
    else if (s.row?.includes('=') && look == null) {
      const fill = s.row.map(x => typeof x === 'object' ? { n:x.n.replace('?', q.ans), d:x.d.replace('?', q.ans) } : x === '?' ? q.ans : x);
      let src = fill.map((x, k) => (k && typeof x === 'object' && /^\d+$/.test(fill[k-1]) ? '+' : '') + val(x)).join(' '), [l, r] = src.split('=');
      if (Math.abs(eval(l) - eval(r)) > 1e-9) fail(t, 'sum is wrong: ' + src, q);
    }
    if (s.type === 'col' && eval(`${s.a}${val(s.op)}${s.b}`) !== +q.ans) fail(t, 'column is wrong', q);
    if (s.type === 'blocks' && (s.h || 0) * 100 + s.t * 10 + s.o !== +q.ans) fail(t, 'blocks are wrong', q);
    if (s.type === 'array' && s.r * s.c !== (t.id === '1-13' ? 2 * q.ans : +q.ans)) fail(t, 'rows are wrong', q);
    if (s.pics && (s.pics.a !== +s.row[0] || s.pics.b !== +s.row[2] || (s.row[1] === '−') !== !!s.pics.away)) fail(t, 'picture does not match', q);
    if (s.type === 'bond' && (s.a + s.b !== s.whole || +q.ans !== { w:s.whole, a:s.a, b:s.b }[s.gap] || s.a < 1 || s.b < 1)) fail(t, 'bond is wrong', q);
    if (s.type === 'count' && s.n !== +q.ans) fail(t, 'count is wrong', q);
    if (s.type === 'line' && (s.from + s.hop !== +q.ans || (+q.ans < 0 && !q.neg))) fail(t, 'line is wrong', q);
    if (s.type === 'seq') { const v = s.items.map(x => +(x === '?' ? q.ans : x)); if (v.some((x, k) => k > 1 && x - v[k-1] !== v[1] - v[0]) || v.some(x => x < 0)) fail(t, 'pattern is wrong', q); }
    if (s.type === 'frac' && +q.ans !== (s.row[0].n === '?' ? s.n : s.d)) fail(t, 'fraction is wrong', q);
  }
  const L = lesson([t.id]); if (L.length !== 10) fail(t, 'short lesson'); t.kinds = new Set(Array.from({ length:300 }, () => globalThis.Topics.keyOf(t.make()))).size;
}
for (const l of LANDS) { if (new Set(l.topics.map(t => t.id)).size !== 20 || new Set(l.topics.map(t => t.name)).size !== 20) fail(l, 'path misses a topic or repeats a name'); l.topics.forEach((t, i) => t.n === i || fail(t, 'wrong stop')); }
const few = Object.values(TOPICS).filter(t => t.kinds < 10); if (few.length) console.log('fewer than 10 different questions:', few.map(t => `${t.id} ${t.name} (${t.kinds})`).join(', '));
console.log(`${LANDS.length} lands, ${Object.keys(TOPICS).length} topics, ${made} questions, ${bad} problems`);
process.exit(bad ? 1 : 0);
