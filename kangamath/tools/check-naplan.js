// node tools/check-naplan.js : makes thousands of test questions and checks their shape, choices and pictures.
globalThis.window = globalThis;
for (const f of ['art', 'figs', 'naplan']) require(`../js/${f}.js`);
let bad = 0, made = 0; const told = {}, fail = (y, i, why, q) => { bad++; if (!told[y + i + why]) told[y + i + why] = 1, console.log(`Year ${y} #${i} ${why}`, JSON.stringify(q)); };
const near = (a, b) => Math.abs(a - b) < 1e-9, n = s => Number(String(s).replace('−', '-').replace(/[^\d.-]/g, ''));
for (const [y, makers] of Object.entries(Naplan.YEARS)) makers.forEach((make, i) => {
  for (let k = 0; k < 1500; k++) {
    const q = make(), f = q.fig, a = q.ans, no = why => fail(y, i, why, q); made++;
    if (/NaN|undefined|Infinity/.test(JSON.stringify(q)) || !q.strand || !q.why || !q.ask.trim()) no('broken text');
    if (q.opts) {
      if (q.opts.length !== 4 || new Set(q.opts.map(o => JSON.stringify(o))).size !== 4) no('needs four different choices');
      if (q.opts[0].fig ? !q.opts[+a] : !q.opts.includes(a)) no('right answer is not a choice');
      if (q.opts.every(o => typeof o === 'string' && /^[$−\d.]+/.test(o)) && q.opts.some(o => o.includes('-') || n(o) < 0)) no('odd negative choice');
      if (q.opts.every(o => /^\d+(\/| out of )\d+$/.test(o)) && q.opts.filter(o => near(eval(o.replace(' out of ', '/')), eval(a.replace(' out of ', '/')))).length !== 1) no('two choices are equal');
    } else if (!/^\d{1,5}(\.\d)?$/.test(a)) no('answer cannot be written');
    for (const g of [f, ...(q.opts || []).map(o => o.fig)]) if (g && /NaN|undefined|Infinity/.test(Figs.draw(g))) no('broken picture');
    if (!f) continue;                                            // re-work the answer from the picture alone
    if (f.k === 'rect' && !near(n(a), /perimeter/.test(q.ask) ? 2 * (f.w + f.h) : f.w * f.h)) no('rectangle');
    if (f.k === 'grid' && f.cells.length !== +a) no('grid'); if (f.k === 'tangles' && 180 - f.a - f.b !== +a) no('triangle'); if (f.k === 'straight' && 180 - f.a !== +a) no('line');
    if (f.k === 'tri' && f.b * f.h / 2 !== n(a.split(' ')[0])) no('triangle area'); if (f.k === 'box' && f.l * f.w * f.h !== +a) no('box'); if (f.k === 'jug' && f.level !== +a) no('jug');
    if (f.k === 'ell' && (f.a - f.c) * f.b + f.c * (f.b - f.d) !== n(a.split(' ')[0])) no('L shape');
    if (f.k === 'therm' && f.vals[1] - f.vals[0] !== +a) no('thermometer'); if (f.k === 'nline' && !near(f.mark, /\//.test(a) ? eval(a) : +a)) no('number line');
    if (f.k === 'plane' && a !== `(${f.pts[0][0]}, ${f.pts[0][1]})`.replace(/-/g, '−')) no('plane'); if (f.k === 'bal') { const x = (+f.right[0] - +f.left.at(-1)) / (f.left.length - 1); if (x !== +a) no('scale'); }
    if (f.k === 'bag') { const c = f.names.findIndex(c => q.ask.includes(c)); if (f.balls.reduce((s, v) => s + v) > 13 || a !== `${f.balls[c]}/${f.balls.reduce((s, v) => s + v)}`) no('bag'); }
    if (f.k === 'spin' && y == 5) { const c = f.names.findIndex(c => q.ask.includes(c)), m = f.parts.filter(p => p === c).length; if (a !== `${m} out of ${f.parts.length}`) no('spinner'); }
    if (f.k === 'spin' && y == 3) { const c = f.parts.filter(p => f.names[p] === a).length; if (q.opts.some(o => o !== a && f.parts.filter(p => f.names[p] === o).length >= c)) no('spinner'); }
    if (f.k === 'picto') { const v = f.rows.filter(r => q.ask.includes(r[0].toLowerCase())).map(r => r[1]); if (Math.abs(v[0] - v[1]) * f.key !== +a || +a < 1) no('picture graph'); }
    if (f.k === 'cols' && /more/.test(q.ask)) { const v = f.labels.map((l, j) => [q.ask.indexOf(l), f.vals[j]]).filter(x => x[0] >= 0).sort((p, r) => p[0] - r[0]); if (v[0][1] - v[1][1] !== +a) no('column graph'); }
    if (f.k === 'sticks' && +q.ask.match(/shape (\d+)/)[1] * 3 + 1 !== +a) no('sticks'); if (f.k === 'clock' && a !== `${f.h}:${String(f.m).padStart(2, '0')}`) no('clock');
  }
});
for (const y of [3, 5, 7]) if (Naplan.test(y, 32).length !== 32) { bad++; console.log('short test', y); }
console.log(`${made} test questions, ${bad} problems`); process.exit(bad ? 1 : 0);
