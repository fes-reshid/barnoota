// node tools/check-topics.js : makes thousands of questions and re-works every sum to be sure the answer is right.
require('../js/topics.js');
const { LANDS, TOPICS, lesson } = globalThis.Topics;
let bad = 0, made = 0; const fail = (t, why, q) => { if (bad++ < 20) console.log(t.id, t.name, '-', why, JSON.stringify(q)); };
const val = t => typeof t === 'object' ? `(${t.n}/${t.d})` : t.replace('%', '/100').replace('²', '**2').replace('³', '**3').replace('⁴', '**4').replace('⁵', '**5').replace(/√(\d+)/, 'Math.sqrt($1)').replace(':', '/').replace('×', '*').replace('÷', '/').replace(/−/g, '-').replace('of', '*');
for (const t of Object.values(TOPICS)) {
  for (let i = 0; i < 1500; i++) {
    const q = t.make(), s = q.show; made++;
    if (/NaN|undefined|null,"d"|Infinity/.test(JSON.stringify({ ...q, show:{ ...s, bars:0 } }))) fail(t, 'broken text', q);
    if (!q.hint || !q.ask) fail(t, 'no hint', q);
    if (q.opts) { if (s.row) { const [a, , b] = s.row.map(Number); if (q.ans !== (a < b ? '<' : a > b ? '>' : '=')) fail(t, 'wrong sign', q); }
      else { const more = /more/.test(q.ask), [x, y] = q.opts.map(o => o.n), pick = +q.ans; if (x === y || (pick ? y > x : x > y) !== more) fail(t, 'wrong group', q); } continue; }
    if (q.ans[0] === '-' && !q.neg) fail(t, 'needs a minus key', q);
    if (!/^-?\d{1,5}(\.\d{1,2})?$/.test(q.ans)) fail(t, 'answer cannot be written', q);
    if (s.row2) { const [l, r] = s.row.map(x => x.replace(/(\d+)x/, `$1*${q.ans}`).replace('x', q.ans).replace('−', '-')).join(' ').split('='); if (eval(l) !== eval(r)) fail(t, 'x is wrong', q); }
    else if (s.let) { if (eval(s.row.slice(0, 3).map(x => val(x).replace(s.let[0], '*' + s.let[1])).join(' ')) !== +q.ans) fail(t, 'rule is wrong', q); }
    else if (s.row && s.type !== 'frac') {
      const fill = s.row.map(x => typeof x === 'object' ? { n:x.n.replace('?', q.ans), d:x.d.replace('?', q.ans) } : x === '?' ? q.ans : x);
      let src = fill.map((x, k) => (k && typeof x === 'object' && /^\d+$/.test(fill[k-1]) ? '+' : '') + val(x)).join(' '), [l, r] = src.split('=');
      if (Math.abs(eval(l) - eval(r)) > 1e-9) fail(t, 'sum is wrong: ' + src, q);
    }
    if (s.type === 'col' && eval(`${s.a}${val(s.op)}${s.b}`) !== +q.ans) fail(t, 'column is wrong', q);
    if (s.type === 'bond' && (s.a + s.b !== s.whole || +q.ans !== { w:s.whole, a:s.a, b:s.b }[s.gap] || s.a < 1 || s.b < 1)) fail(t, 'bond is wrong', q);
    if (s.type === 'count' && s.n !== +q.ans) fail(t, 'count is wrong', q);
    if (s.type === 'line' && (s.from + s.hop !== +q.ans || (+q.ans < 0 && !q.neg))) fail(t, 'line is wrong', q);
    if (s.type === 'seq') { const v = s.items.map(x => +(x === '?' ? q.ans : x)); if (v.some((x, k) => k > 1 && x - v[k-1] !== v[1] - v[0]) || v.some(x => x < 0)) fail(t, 'pattern is wrong', q); }
    if (s.type === 'frac' && +q.ans !== (s.row[0].n === '?' ? s.n : s.d)) fail(t, 'fraction is wrong', q);
  }
  if (lesson([t.id]).length !== 10) fail(t, 'short lesson');
}
console.log(`${LANDS.length} lands, ${Object.keys(TOPICS).length} topics, ${made} questions, ${bad} problems`);
process.exit(bad ? 1 : 0);
