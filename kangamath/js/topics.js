// KangaMath questions: 8 lands (Foundation to Year 7), 8 topics each.
// A topic makes plain-data questions, so a lesson can be saved and picked up again:
//   ans   what to write (or which option to tap)      show  the picture or sum to draw
//   ask   the line above the sum                      say   what the voice reads (default: ask)
//   hint  shown after a first miss                    opts  present only on "tap one" questions
//   neg   the keypad also offers a minus sign (answers use a plain "-")
(root => {
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const one = a => a[R(0, a.length - 1)];
const THINGS = ['mango', 'leaf', 'shell', 'boomerang', 'paw', 'star'];
const MANY = { mango:'mangoes', leaf:'leaves', shell:'shells', boomerang:'boomerangs', paw:'paw prints', star:'stars' };
const dec = (n, dp) => String(Number((n / 10 ** dp).toFixed(dp)));      // dec(125, 2) = "1.25"
const F = (n, d) => ({ n:String(n), d:String(d) });

// ---- hints ----
const hAdd = (a, b) => {
  if (a < 10 && b < 10 && a + b > 10) { const [x, y] = a >= b ? [a, b] : [b, a]; return `Make 10 first. ${x} + ${10 - x} = 10, then add ${y - (10 - x)} more.`; }
  if (a < 100 && b < 100 && a >= 10 && b >= 10) return `Add the tens: ${a - a%10} + ${b - b%10} = ${a - a%10 + b - b%10}. Then the ones: ${a%10} + ${b%10} = ${a%10 + b%10}.`;
  if (a + b > 100) return 'Start with the ones. If you get 10 or more, carry 1 to the next column.';
  return `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)} more.`;
};
const hSub = (a, b) => a > 20 && b > 9 ? 'Start with the ones. If the top number is too small, trade a ten.' : b > a / 2 ? `Think of adding: ${b} and how many more make ${a}?` : `Start at ${a} and hop back ${b}.`;
const hMul = (a, b) => {
  const [x, y] = a <= b ? [a, b] : [b, a];
  if (y > 10) return `Split it up: ${x} × ${y - y%10} = ${x * (y - y%10)}, and ${x} × ${y%10} = ${x * (y%10)}.`;
  if (x === 10 || y === 10) return 'Ten times a number: every digit moves up one place.';
  if (x > 5) return `5 × ${y} = ${5 * y}. Now add ${x - 5} more ${y}${x - 5 > 1 ? 's' : ''}.`;
  if (x === 5) return `10 × ${y} = ${10 * y}. Half of that is 5 × ${y}.`;
  if (x === 4) return `Double ${y} is ${2 * y}. Double it again.`;
  if (x === 3) return `Double ${y} is ${2 * y}. Now add one more ${y}.`;
  return `${x} × ${y} means ${x === 1 ? 'one' : 'double'} ${y}.`;
};
const hDiv = (n, d) => `Think of times tables: ? × ${d} = ${n}.`;

// ---- question shapes ----
const eq = (row, ans, hint, more = {}) => ({ ans:String(ans), ask:more.ask || 'Write the missing number', hint, show:{ type:'eq', row:row.map(t => typeof t === 'number' ? String(t) : t), ...more.show }, ...(more.say ? { say:more.say } : {}) });
const sum = (a, op, b, gap = 'r', more = {}) => {
  const r = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
  const hint = op === '+' ? (gap === 'r' ? hAdd(a, b) : `Start at ${gap === 'a' ? b : a}. How many more to reach ${r}?`)
    : op === '−' ? (gap === 'r' ? hSub(a, b) : gap === 'a' ? `Put them back together: ${r} + ${b}.` : `How far is it from ${a} down to ${r}?`)
    : op === '×' ? (gap === 'r' ? hMul(a, b) : `Count up in ${gap === 'a' ? b : a}s until you reach ${r}.`) : hDiv(a, b);
  return eq([gap === 'a' ? '?' : a, op, gap === 'b' ? '?' : b, '=', gap === 'r' ? '?' : r], { a, b, r }[gap], hint, more);
};
const bond = (whole, a, gap) => { const b = whole - a; return { ans:String({ w:whole, a, b }[gap]), ask:gap === 'w' ? 'Put the two parts together' : 'Find the missing part',
  hint:gap === 'w' ? `${a} and ${b} more. Count on from ${Math.max(a, b)}.` : `How many more does ${gap === 'a' ? b : a} need to make ${whole}?`, show:{ type:'bond', whole, a, b, gap } }; };
const col = (a, op, b) => ({ ans:String(op === '+' ? a + b : op === '−' ? a - b : a * b), ask:'Work it out', hint:op === '×' ? hMul(a, b) : op === '+' ? hAdd(a, b) : hSub(a, b), show:{ type:'col', a:String(a), b:String(b), op } });
const seq = (from, step, n, gapFrom = 1) => { const all = Array.from({ length:n }, (_, i) => from + i * step), g = R(gapFrom, n - 1);
  return { ans:String(all[g]), ask:'Which number goes on the empty stone?', hint:`Each stone goes ${step > 0 ? 'up' : 'down'} by ${Math.abs(step)}.`, show:{ type:'seq', items:all.map((v, i) => i === g ? '?' : String(v)) } }; };
const cmp = (a, b, hint, A = String(a), B = String(b)) => ({ ans:a < b ? '<' : a > b ? '>' : '=', ask:'Which sign makes this true?', say:`${A}, ${B}. Which one is bigger?`, hint, show:{ type:'eq', row:[A, '?', B] }, opts:['<', '=', '>'] });
const neat = n => String(n).replace('-', '−');
const line = (from, hop, neg) => { const to = from + hop, lo = Math.max(neg ? -99 : 0, Math.min(from, to) - 1), hi = Math.max(from, to) + 1;
  return { ans:String(to), ask:'Where does Kanga land?', say:`Kanga starts at ${neat(from).replace('−', 'negative ')} and hops ${hop > 0 ? 'forward' : 'back'} ${Math.abs(hop)}. Where does Kanga land?`, hint:`Say the numbers out loud: ${[0, 1, 2].map(k => neat(from + k * Math.sign(hop))).join(', ')} …`,
    show:{ type:'line', from, hop, lo, hi, row:[neat(from), hop > 0 ? '+' : '−', String(Math.abs(hop)), '=', '?'] } }; };
const story = (text, ans, hint) => ({ ans:String(ans), ask:text, story:true, hint, show:{ type:'story' } });
const who = () => one(['Amina', 'Yusuf', 'Zara', 'Sami', 'Layla', 'Omar', 'Ruby', 'Jack']);
const pair = () => { const a = who(); let b = who(); while (b === a) b = who(); return [a, b]; };

// a times-table pair with one number from the list
const tables = list => { const a = one(list), b = R(2, 10); return R(0, 1) ? [a, b] : [b, a]; };

const LANDS = [
 { year:'Foundation', short:'F', name:'Gum tree grove', topics:[
  ['Count to 5', () => { const n = R(1, 5), k = one(THINGS); return { ans:String(n), ask:`How many ${MANY[k]}?`, hint:'Touch each one as you count.', show:{ type:'count', thing:k, n } }; }],
  ['Count to 10', () => { const n = R(4, 10), k = one(THINGS); return { ans:String(n), ask:`How many ${MANY[k]}?`, hint:'The top row has 5. Count on from there.', show:{ type:'count', thing:k, n } }; }],
  ['What comes next', () => seq(R(0, 6), 1, 5, 2)],
  ['More or fewer', () => { const k = one(THINGS), a = R(1, 9); let b = R(1, 9); while (b === a) b = R(1, 9); const more = R(0, 1);
    return { ans:String((a > b) === !!more ? 0 : 1), ask:`Tap the group with ${more ? 'more' : 'fewer'}`, hint:'Count both groups. Which number is ' + (more ? 'bigger?' : 'smaller?'), show:{ type:'none' }, opts:[{ thing:k, n:a }, { thing:k, n:b }] }; }],
  ['Parts of 5', () => { const w = R(2, 5); return bond(w, R(1, w - 1), one(['a', 'b', 'w'])); }],
  ['Parts of 10', () => { const w = R(6, 10); return bond(w, R(1, w - 1), one(['a', 'b'])); }],
  ['Add to 10', () => { const a = R(1, 6), b = R(1, Math.min(4, 10 - a)); return sum(a, '+', b, 'r', { ask:'How many altogether?', show:{ pics:{ thing:one(THINGS), a, b } } }); }],
  ['Take away to 10', () => { const a = R(3, 10), b = R(1, Math.min(5, a - 1)); return sum(a, '−', b, 'r', { ask:'How many are left?', show:{ pics:{ thing:one(THINGS), a, b, away:true } } }); }],
 ]},
 { year:'Year 1', short:'1', name:'Billabong', topics:[
  ['Hop forward', () => { const a = R(2, 14); return line(a, R(2, 5)); }],
  ['Hop back', () => { const a = R(7, 20); return line(a, -R(2, 5)); }],
  ['Friends of 10', () => { const a = R(1, 9), g = one(['a', 'b']); return sum(a, '+', 10 - a, g, { show:{ bond:{ whole:10, a, b:10 - a, gap:g } } }); }],
  ['Parts of 20', () => { const w = R(11, 20); return bond(w, R(Math.max(2, w - 12), Math.min(10, w - 2)), one(['a', 'b', 'w'])); }],
  ['Tens and ones', () => { const t = R(1, 9), o = R(0, 9); return { ans:String(t * 10 + o), ask:'What number do the blocks make?', hint:`${t} ten${t > 1 ? 's are' : ' is'} ${t * 10}. Now count on the ones.`, show:{ type:'blocks', t, o } }; }],
  ['Skip counting', () => { const s = one([2, 5, 10]); return seq(s * R(0, 5), s, 5, 1); }],
  ['Add to 20', () => { const a = R(3, 11), b = R(2, Math.min(9, 20 - a)); return sum(a, '+', b); }],
  ['Take away to 20', () => { const a = R(8, 20), b = R(2, Math.min(9, a - 1)); return sum(a, '−', b); }],
 ]},
 { year:'Year 2', short:'2', name:'Golden beach', topics:[
  ['Which is bigger', () => { const a = R(12, 999), b = R(0, 5) ? (R(0, 1) ? a + one([-90, -9, 9, 90, 10, -10]) : R(12, 999)) : a; return cmp(a, Math.max(10, b), 'Look at the biggest place first: hundreds, then tens, then ones.'); }],
  ['Add tens', () => { const b = 10 * R(1, 5), a = R(11, 99 - b); return sum(a, '+', b, 'r', {}); }],
  ['Add two-digit numbers', () => { const a = R(12, 68), b = R(11, 99 - a > 11 ? 99 - a : 11); return col(a, '+', b); }],
  ['Take away two digits', () => { const a = R(31, 99), b = R(11, a - 5); return col(a, '−', b); }],
  ['Equal rows', () => { const r = R(2, 5), c = R(2, 5); return { ...sum(r, '×', c, 'r', { ask:`${r} rows of ${c}. How many?` }), hint:`Count in ${c}s, one row at a time.`, show:{ type:'array', r, c, thing:one(THINGS), row:[String(r), '×', String(c), '=', '?'] } }; }],
  ['Fair shares', () => { const g = R(2, 5), e = R(2, 5), k = one(THINGS); return { ans:String(e), ask:`Share ${g * e} ${MANY[k]} between ${g} pouches. How many in each?`, hint:`Think: ${g} times what makes ${g * e}?`, show:{ type:'share', n:g * e, g, thing:k, row:[String(g * e), '÷', String(g), '=', '?'] } }; }],
  ['Count in 2, 3, 5 and 10', () => { const s = one([2, 3, 5, 10]), back = R(0, 2) === 0; return back ? seq(s * R(5, 9), -s, 5, 1) : seq(s * R(0, 6), s, 5, 1); }],
  ['Beach stories', () => { const [p, q] = pair(), a = R(12, 48), b = R(5, 30); return one([
    () => story(`${p} finds ${a} shells. ${q} finds ${b} shells. How many shells do they have?`, a + b, hAdd(a, b)),
    () => story(`There are ${a + b} crabs on the sand. ${b} dig a hole and hide. How many can you still see?`, a, hSub(a + b, b)),
    () => story(`${p} has ${a} shells. ${q} has ${b} more than ${p}. How many does ${q} have?`, a + b, hAdd(a, b))])(); }],
 ]},
 { year:'Year 3', short:'3', name:'Red desert', topics:[
  ['Times 2, 5 and 10', () => sum(...((t => [t[0], '×', t[1]])(tables([2, 5, 10]))))],
  ['Times 3 and 4', () => sum(...((t => [t[0], '×', t[1]])(tables([3, 4]))))],
  ['First dividing', () => { const d = one([2, 3, 4, 5, 10]), q = R(2, 10); return sum(d * q, '÷', d); }],
  ['Add three digits', () => { const a = R(120, 640); return col(a, '+', R(110, 989 - a)); }],
  ['Take away three digits', () => { const a = R(320, 989); return col(a, '−', R(110, a - 60)); }],
  ['Name the fraction', () => { const d = one([2, 3, 4, 5, 6, 8]), n = R(1, d - 1), top = R(0, 1); return { ...eq([top ? { n:'?', d:String(d) } : { n:String(n), d:'?' }], top ? n : d, top ? 'The top number counts the coloured parts.' : 'The bottom number counts all the equal parts.', { ask:'What fraction is coloured?' }), show:{ type:'frac', n, d, row:[top ? { n:'?', d:String(d) } : { n:String(n), d:'?' }] } }; }],
  ['Missing times numbers', () => { const [a, b] = tables([2, 3, 4, 5, 10]); return sum(a, '×', b, one(['a', 'b'])); }],
  ['Desert stories', () => { const p = who(), a = one([2, 3, 4, 5, 10]), b = R(3, 9); return one([
    () => story(`${a} emus each lay ${b} eggs. How many eggs are there?`, a * b, hMul(a, b)),
    () => story(`${p} packs ${a * b} bottles of water into ${a} boxes. Every box gets the same. How many in each box?`, b, hDiv(a * b, a)),
    () => story(`A lizard walks ${a * 100 + b * 10} metres, then ${b * 10} metres more. How far does it walk?`, a * 100 + b * 20, 'Add the tens first, then the hundreds.')])(); }],
 ]},
 { year:'Year 4', short:'4', name:'Rainforest', topics:[
  ['All the times tables', () => sum(R(2, 10), '×', R(3, 10))],
  ['Dividing facts', () => { const d = R(2, 10), q = R(3, 10); return sum(d * q, '÷', d); }],
  ['Times bigger numbers', () => col(R(12, 98), '×', R(2, 9))],
  ['Equal fractions', () => { const [n, d] = one([[1,2],[1,3],[2,3],[1,4],[3,4],[1,5],[2,5]]), k = R(2, 4); return { ...eq([F(n, d), '=', { n:'?', d:String(d * k) }], n * k, `${d} × ${k} = ${d * k}, so do the same to the top number.`), show:{ type:'eq', row:[F(n, d), '=', { n:'?', d:String(d * k) }], bars:[[n, d], [null, d * k]] } }; }],
  ['Four-digit sums', () => { const a = R(1200, 6400); return R(0, 1) ? col(a, '+', R(1100, 3500)) : col(a, '−', R(300, a - 200)); }],
  ['Tenths', () => { const n = R(1, 9), w = R(0, 4); return R(0, 1) ? eq(w ? [String(w), F(n, 10), '=', '?'] : [F(n, 10), '=', '?'], dec(w * 10 + n, 1), 'Tenths go in the first place after the point.', { ask:'Write it as a decimal' }) : eq([dec(w * 10 + n, 1), '=', { n:'?', d:'10' }], w * 10 + n, `There are ${w * 10 + n} tenths in ${dec(w * 10 + n, 1)}.`, { ask:'How many tenths?' }); }],
  ['Fractions make one whole', () => { const d = one([3, 4, 5, 6, 8, 10]), n = R(1, d - 1); return eq([F(n, d), '+', { n:'?', d:String(d) }, '=', '1'], d - n, `One whole is ${d} out of ${d}. How many more than ${n}?`); }],
  ['Rainforest stories', () => { const p = who(), a = R(4, 9), b = R(12, 25); return one([
    () => story(`Each fern has ${b} leaves. How many leaves are on ${a} ferns?`, a * b, hMul(a, b)),
    () => story(`${a * b} tree frogs sit on ${a} branches, the same on each. How many on one branch?`, b, `Split ${a * b} into ${a * 10} and ${a * b - a * 10}. Divide each by ${a}.`),
    () => story(`${p} walks ${b * 100} metres and stops for lunch. The track is ${b * 100 + a * 50} metres long. How far is left?`, a * 50, 'Take away the part already walked.')])(); }],
 ]},
 { year:'Year 5', short:'5', name:'Coral reef', topics:[
  ['Long multiplying', () => R(0, 1) ? col(R(112, 498), '×', R(3, 9)) : col(R(12, 49), '×', R(11, 29))],
  ['Dividing bigger numbers', () => { const d = R(3, 9), q = R(12, 86); return { ...sum(d * q, '÷', d), hint:`${d} × 10 = ${d * 10}. How many lots of ${d * 10} fit in ${d * q}?` }; }],
  ['Missing factors', () => { const a = one([6, 7, 8, 9, 11, 12]), b = R(4, 12); return sum(a, '×', b, one(['a', 'b'])); }],
  ['Add and take fractions', () => { const d = one([5, 6, 7, 8, 9, 10, 12]), a = R(1, d - 2), b = R(1, d - a - 1), add = R(0, 1); return add ? eq([F(a, d), '+', F(b, d), '=', { n:'?', d:String(d) }], a + b, 'The parts are the same size, so only add the top numbers.') : eq([F(a + b, d), '−', F(b, d), '=', { n:'?', d:String(d) }], a, 'The parts are the same size, so only the top number changes.'); }],
  ['Compare decimals', () => { const a = R(11, 98), kind = R(0, 3), b = kind === 0 ? a * 10 : kind === 1 ? a * 10 + one([-5, 5, -1, 1]) : R(110, 989); return cmp(a * 10, b, 'Line up the points. Compare tenths first, then hundredths.', dec(a, 1), (b / 100).toFixed(2)); }],
  ['Add decimals', () => { let a, b; do { a = R(12, 89); b = R(11, 78); } while ((a + b) % 10 === 0 || a % 10 === 0 || b % 10 === 0); return eq([dec(a, 1), '+', dec(b, 1), '=', '?'], dec(a + b, 1), 'Line up the points and add like whole numbers. Then put the point back.'); }],
  ['Easy percentages', () => { const [p, d, tip] = one([[50, 2, 'half'], [25, 4, 'a quarter'], [10, 10, 'one tenth']]), n = d * R(2, 20); return eq([`${p}%`, 'of', n, '=', '?'], n / d, `${p}% is ${tip}. Divide by ${d}.`, { say:`What is ${p} percent of ${n}?` }); }],
  ['Reef stories', () => { const p = who(), a = R(12, 24), b = R(6, 9); return one([
    () => story(`A reef boat takes ${a} people on each trip. How many people can go on ${b} trips?`, a * b, hMul(b, a)),
    () => story(`${p} counts ${a * b} fish in ${b} equal schools. How many fish are in one school?`, a, `Think: ${b} × 10 = ${b * 10}. How many are left to share?`),
    () => story(`A turtle swims ${dec(a * 10 + 5, 1)} km on Monday and ${dec(b * 10 + 2, 1)} km on Tuesday. How many km altogether?`, dec(a * 10 + b * 10 + 7, 1), 'Add the whole numbers, then the tenths.')])(); }],
 ]},
 { year:'Year 6', short:'6', name:'Snowy peaks', topics:[
  ['Which part first', () => { const a = R(2, 9), b = R(2, 9), c = R(2, 6); return one([
    () => eq([a, '+', b, '×', c, '=', '?'], a + b * c, `Multiply before you add: ${b} × ${c} = ${b * c}.`),
    () => eq(['(', a, '+', b, ')', '×', c, '=', '?'], (a + b) * c, `Brackets first: ${a} + ${b} = ${a + b}.`),
    () => eq([a * c + b, '−', a, '×', c, '=', '?'], b, `Multiply first: ${a} × ${c} = ${a * c}.`),
    () => eq([a, '+', b * c, '÷', c, '=', '?'], a + b, `Divide before you add: ${b * c} ÷ ${c} = ${b}.`)])(); }],
  ['Fractions with new bottoms', () => { const [d, k] = one([[2, 2], [2, 3], [3, 2], [2, 4], [4, 2], [5, 2], [3, 3], [3, 4]]), big = d * k, a = R(1, d - 1), room = big - a * k, b = R(1, Math.max(1, room - 1)); return eq([F(a, d), '+', F(b, big), '=', { n:'?', d:String(big) }], a * k + b, `Change ${a}/${d} into ${a * k}/${big} first.`); }],
  ['Fraction of a number', () => { const d = one([3, 4, 5, 6, 8, 10]), n = R(2, d - 1), q = R(2, 9); return eq([F(n, d), 'of', d * q, '=', '?'], n * q, `One part is ${d * q} ÷ ${d} = ${q}. You need ${n} parts.`, { say:`What is ${n} over ${d} of ${d * q}?` }); }],
  ['Take away decimals', () => { let a, b; do { a = R(41, 98); b = R(11, a - 5); } while ((a - b) % 10 === 0 || a % 10 === 0 || b % 10 === 0); return eq([dec(a, 1), '−', dec(b, 1), '=', '?'], dec(a - b, 1), 'Line up the points and take away like whole numbers.'); }],
  ['Multiply decimals', () => { if (R(0, 1)) { let a = R(2, 19), b = R(2, 9); while (a % 10 === 0 || a * b % 10 === 0) { a = R(2, 19); b = R(2, 9); } return eq([dec(a, 1), '×', b, '=', '?'], dec(a * b, 1), `${a} × ${b} = ${a * b}. That is ${a * b} tenths.`); }
    const n = R(101, 989), k = one([10, 100]); return eq([(n / 100).toFixed(2), '×', k, '=', '?'], dec(n * k, 2), `Every digit moves up ${k === 10 ? 'one place' : 'two places'}.`); }],
  ['Percent of an amount', () => { const p = one([5, 20, 30, 40, 60, 75, 15]), n = 20 * R(1, 15); return eq([`${p}%`, 'of', n, '=', '?'], p * n / 100, p === 75 ? `A quarter is ${n / 4}. You need three quarters.` : `10% is ${n / 10}. Use that to build ${p}%.`, { say:`What is ${p} percent of ${n}?` }); }],
  ['Squares and cubes', () => { if (R(0, 3)) { const a = R(3, 12); return eq([`${a}²`, '=', '?'], a * a, `${a}² means ${a} × ${a}.`, { say:`What is ${a} squared?` }); } const a = R(2, 5); return eq([`${a}³`, '=', '?'], a ** 3, `${a}³ means ${a} × ${a} × ${a}.`, { say:`What is ${a} cubed?` }); }],
  ['Mountain stories', () => { const p = who(), a = R(3, 9), b = R(2, 8); return one([
    () => story(`It takes ${p} ${a * 10} minutes to climb 1 km. How many minutes for ${b} km?`, a * 10 * b, `${a} × ${b} = ${a * b}. Now times 10.`),
    () => story(`A snow jacket costs $${a * 20}. It is 25% off. How many dollars do you save?`, a * 5, '25% is a quarter. Divide by 4.'),
    () => { const c = R(4, 9), e = R(1, 3); return story(`${a + b} hikers share ${(a + b) * c} dates equally. ${p} eats ${e} of theirs. How many does ${p} have left?`, c - e, `Divide first: ${(a + b) * c} ÷ ${a + b}. Then take away ${e}.`); }])(); }],
 ]},
 { year:'Year 7', short:'7', name:'Starry outback', topics:[
  ['Below zero', () => ({ ...line(...(R(0, 1) ? [R(-8, -1), R(2, 9)] : [R(-3, 5), -R(3, 8)]), true), neg:true })],
  ['Add and take integers', () => { const a = R(-12, 12) || 4, b = R(-9, 9) || -5, add = R(0, 1), r = add ? a + b : a - b, B = b < 0 ? `(${neat(b)})` : b;
    return { ...eq([neat(a), add ? '+' : '−', B, '=', '?'], r, b < 0 ? (add ? `Adding ${neat(b)} is the same as taking away ${-b}.` : `Taking away ${neat(b)} is the same as adding ${-b}.`) : `Start at ${neat(a)} on a number line and move ${add ? 'right' : 'left'} ${b}.`), neg:true }; }],
  ['Powers and roots', () => { const a = R(2, 12); return one([
    () => eq([`√${a * a}`, '=', '?'], a, `Which number times itself makes ${a * a}?`, { say:`What is the square root of ${a * a}?` }),
    () => { const [b, p] = one([[2, 3], [2, 4], [2, 5], [3, 3], [3, 4], [10, 3], [5, 3], [4, 3]]); return eq([b + { 3:'³', 4:'⁴', 5:'⁵' }[p], '=', '?'], b ** p, `Multiply ${p} lots of ${b}: ${Array(p).fill(b).join(' × ')}.`, { say:`What is ${b} to the power of ${p}?` }); },
    () => { const c = R(2, 9), d = R(1, 20); return eq([`${c}²`, '+', d, '=', '?'], c * c + d, `Do the power first: ${c}² = ${c * c}.`, { say:`What is ${c} squared plus ${d}?` }); }])(); }],
  ['Find x', () => { const x = R(2, 12), a = R(2, 9), b = R(1, 15); const Q = (row, hint) => ({ ans:String(x), ask:'What number is x?', say:'What number is x?', hint, show:{ type:'eq', row, row2:['x', '=', '?'] } }); return one([
    () => Q(['x', '+', String(b), '=', String(x + b)], `Undo the + ${b}: take ${b} from both sides.`),
    () => Q([`${a}x`, '=', String(a * x)], `${a}x means ${a} × x. Divide both sides by ${a}.`),
    () => Q([`${a}x`, '+', String(b), '=', String(a * x + b)], `First take ${b} from both sides. Then divide by ${a}.`),
    () => Q([`${a}x`, '−', String(b), '=', neat(a * x - b)], `First add ${b} to both sides. Then divide by ${a}.`)])(); }],
  ['Use the rule', () => { const v = one(['n', 'a', 'm', 'k']), x = R(2, 10), a = R(2, 9), b = R(1, 12), minus = R(0, 1) && a * x > b; return { ans:String(minus ? a * x - b : a * x + b), ask:`${v} = ${x}. What is the answer?`, hint:`${a}${v} means ${a} × ${x} = ${a * x}.`, show:{ type:'eq', row:[a + v, minus ? '−' : '+', String(b), '=', '?'], let:[v, x] } }; }],
  ['Times and divide fractions', () => { if (R(0, 2)) { const b = R(2, 6), d = R(2, 6), a = R(1, b - 1), c = R(1, d - 1); return eq([F(a, b), '×', F(c, d), '=', { n:'?', d:String(b * d) }], a * c, 'Multiply the tops together, and the bottoms together.'); }
    const d = R(2, 9), w = R(2, 9); return eq([w, '÷', F(1, d), '=', '?'], w * d, `How many lots of 1/${d} are in one whole? Now do that ${w} times.`); }],
  ['Ratios', () => { const [a, b] = one([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [5, 3], [3, 2]]), k = R(2, 9); return R(0, 1) ? eq([a, ':', b, '=', '?', ':', b * k], a * k, `${b} was multiplied by ${k}. Do the same to ${a}.`) : eq([a, ':', b, '=', a * k, ':', '?'], b * k, `${a} was multiplied by ${k}. Do the same to ${b}.`); }],
  ['Starry stories', () => { const p = who(), a = R(2, 5), b = R(6, 9), k = R(3, 9); return one([
    () => story(`A telescope costs $${k * 40}. Today it is 15% off. How many dollars do you save?`, k * 6, `10% is $${k * 4}. 5% is half of that.`),
    () => { const m = R(8, 20), x = R(1, 4), y = R(1, 4); return story(`${p} counts shooting stars on three nights: ${m - x}, ${m + x + y} and ${m - y}. What is the mean (average)?`, m, `Add them up to get ${3 * m}. Then divide by 3.`); },
    () => story(`${p} mixes trail food with ${a} cups of nuts for every ${b} cups of oats. How many cups of nuts go with ${b * k} cups of oats?`, a * k, `${b} × ${k} = ${b * k}, so multiply the nuts by ${k} too.`),
    () => ({ ...story(`At sunset the desert is ${b + k}°C. By dawn it drops ${b + k + a} degrees. What is the temperature at dawn?`, -a, `Going down ${b + k} takes you to 0. Then ${a} more.`), neg:true })])(); }],
 ]},
];

const TOPICS = {};
LANDS.forEach((L, l) => { L.id = l; L.topics = L.topics.map(([name, make], i) => TOPICS[`${l}-${i}`] = { id:`${l}-${i}`, land:l, n:i, name, make }); });

const keyOf = q => JSON.stringify([q.ask, q.show, q.opts]);
// n different questions, no two the same where the topic allows it
function lesson(ids, n = 10) {
  const seen = new Set(), out = [];
  for (let i = 0; out.length < n; i++) {
    const id = ids[out.length % ids.length], q = TOPICS[id].make(), k = keyOf(q);
    if (seen.has(k) && i < 200) continue;
    if (out.length && out.at(-1).ans === q.ans && !q.opts && i < 100) continue;
    seen.add(k); out.push({ ...q, t:id });
  }
  return out;
}
root.Topics = { LANDS, TOPICS, lesson, keyOf };
})(typeof window === 'undefined' ? globalThis : window);
