// What the narrator says: a question becomes words, and the words become a list of recordings from sound/.
//   speech(q)          the sentence for a question                "9 plus 10 equals what number?"
//   words(text)        its words, with every number taken apart   9 plus 10 equals what number ?
//   pieces(text, has)  the recordings that say it, longest first  9_  _plus_  _10_  _equals what number?
// A recording's name shows how it was spoken: "_" where the sentence goes on, or the mark it ends with. So "_7_" is
// a seven in the middle of a sentence and "_7." is one at the end. tools/voice/ makes the recordings.
(root => {
// ---- question -> sentence ----
const SIGN = { '+':'plus', '−':'take away', '×':'times', '÷':'divided by', '=':'equals', ':':'to', '%':'percent' };
const part = (t, i, row) => typeof t === 'object' ? `${part(t.n)} over ${part(t.d)}` : t === '?' ? (row?.[i + 1] === '%' ? 'what' : /^[a-z]/i.test(row?.[i + 1] || '') ? 'how many' : 'what number') : SIGN[t] || t;
const list = o => `${o.slice(0, -1).join(', ')}, or ${o.at(-1)}?`;
const speech = q => {
  if (q.say) return q.say;
  const s = q.show || {}, ask = /[.?]$/.test(q.ask) ? q.ask : q.ask + '.';
  if (q.opts && !q.opts.includes('<')) return typeof q.opts[0] === 'string' && !/ or /.test(q.ask) ? `${ask} ${list(q.opts)}` : ask;
  if (s.type === 'bond') { const [w, a, b] = ['whole', 'a', 'b'].map(k => s.gap === k[0] ? 'what number' : s[k]); return `${w} is ${a} and ${b}?`; }
  if (s.type === 'seq') return `${ask} ${s.items.map(x => x === '?' ? 'what' : x).join(', ')}?`;
  if (s.type === 'col') return `${ask} ${s.a} ${SIGN[s.op]} ${s.b}.`;
  const row = s.row && !q.story && !/frac|fig|share/.test(s.type) ? s.row.map(part).join(' ') : '';
  return row && !ask.toLowerCase().includes(row.split(' equals')[0]) ? `${ask} ${row}?` : ask;
};

// ---- sentence -> words ----
const UNIT = { km:'kilometre', m:'metre', cm:'centimetre', mm:'millimetre', kg:'kilogram', g:'gram', L:'litre', mL:'millilitre' };
const LOTS = { 2:'twos', 3:'threes', 4:'fours', 5:'fives', 6:'sixes', 7:'sevens', 8:'eights', 9:'nines', 10:'tens', 11:'elevens', 12:'twelves', 20:'twenties', 25:'twenty-fives', 50:'fifties', 100:'hundreds' };
const STOP = /^[,;.?]$/;
const whole = n => n < 100 ? [String(n)] : n < 1000 ? [String(n / 100 | 0), 'hundred', ...(n % 100 ? ['and', String(n % 100)] : [])] : [...whole(n / 1000 | 0), 'thousand', ...(n % 1000 ? [...(n % 1000 < 100 ? ['and'] : []), ...whole(n % 1000)] : [])];
const number = s => { const [a, b] = s.replace(/~/g, '').split('.'); return [...whole(+a), ...(b ? ['point', ...b] : [])]; };
const words = text => {
  const out = [], put = (...a) => out.push(...a); let s = text.replace(/\u00a0/g, '~').replace(/(^| )\?(?= )/g, '$1what').trim(), m;
  const eat = re => (m = s.match(re)) && (s = s.slice(m[0].length), true), many = (w, n) => w + (n === '1' ? '' : 's');
  while (s) {
    if (eat(/^\s+/)) continue;
    if (eat(/^\(average\)/)) put('or', 'average');
    else if (eat(/^\((−?)(\d+), (−?)(\d+)\)(,?)/)) put(...(m[1] ? ['negative'] : []), m[2], ',', ...(m[3] ? ['negative'] : []), m[4], ...(m[5] ? [';'] : []));      // (3, −2)
    else if (eat(/^\((negative \d+)\)/)) s = m[1] + s;
    else if (eat(/^\(/)) put('open', 'bracket');
    else if (eat(/^\)/)) put('close', 'bracket');
    else if (eat(/^\$(\d+)(?:\.(\d\d))?( (?:coin|note)s?\b)?/)) { const [d, c] = [m[1], +(m[2] || 0)]; if (+d || !c) put(...number(d), m[3] ? 'dollar' : many('dollar', d)); if (c) put(...(+d && c < 10 ? ['and'] : []), String(c), ...(!+d || c < 10 ? ['cents'] : [])); if (m[3]) put(m[3].trim()); }
    else if (eat(/^(\d\d?):(\d\d)(?: (am|pm))?/)) { const [h, x, half] = [m[1], +m[2], m[3]]; put(...(h[0] === '0' ? ['oh'] : []), String(+h), ...(x ? [...(x < 10 ? ['oh'] : []), String(x)] : half ? [] : ['hundred']), ...(half ? [half] : [])); }
    else if (eat(/^(\d+)\/(\d+)/)) put(...number(m[1]), 'over', ...number(m[2]));
    else if (eat(/^([A-G])(\d)(?!\d)/)) put(m[1], m[2]);      // a map square
    else if (eat(/^−(?=\d)/)) put('negative');
    else if (eat(/^(\d+(?:~\d{3})*(?:\.\d+)?)/)) {
      const n = m[1]; if (eat(/^s\b/)) { put(LOTS[n] || n + 's'); continue; }
      put(...number(n));
      if (eat(/^c\b/)) put(many('cent', n)); else if (eat(/^°C?/)) put(many('degree', n)); else if (eat(/^%/)) put('percent'); else if (eat(/^²/)) put('squared'); else if (eat(/^³/)) put('cubed'); else if (eat(/^-hour/)) put('hour');
      else if (eat(/^([a-z])\b/)) put(m[1].toUpperCase()); else if (eat(/^ m²/)) put('square', 'metres'); else if (eat(/^ (km|cm|mm|kg|mL|m|g|L)(?![\w’])/)) put(many(UNIT[m[1]], n));
    }
    else if (eat(/^(km|cm|mm|kg|mL|m|g|L)(?![\w’])(?! =)/)) put(UNIT[m[1]] + 's');
    else if (eat(/^(?:([a-z])(?= =)|(x)\b|([B-Z])\b|(A)(?=[,.?]| or))/)) put(m[0].toUpperCase());      // letters that stand for something
    else if (eat(/^[+−×÷=]/)) put(...SIGN[m[0]].split(' '));
    else if (eat(/^[a-z’'-]+/i)) put(m[0].toLowerCase());
    else if (eat(/^[…:;.,?!]/)) put({ '…':',', ':':',', '!':'.' }[m[0]] || m[0]);
    else { put(s[0]); s = s.slice(1); }      // no recording will match this, so the checker reports it
  }
  return out.filter((w, i) => !(STOP.test(w) && (!i || STOP.test(out[i - 1]))));
};

// ---- words -> recordings ----
const NUMBER = /^_?(\d+( hundred| thousand)?|point \d|thousand)[,.?]$/;      // a number before a stop sounds the same in any sentence
const PAUSE = { ',':.2, ';':.5, '.':.45, '?':.45 };
const name = (w, i, j) => { const end = w[j - 1], key = (i && !STOP.test(w[i - 1]) ? '_' : '') + w.slice(i, j).join(' ').replace(/ ([,;.?])/g, '$1').replace(/;/g, ',') + (STOP.test(end) ? '' : '_'); return NUMBER.test(key) ? key.replace('?', '.').replace('_', '') : key; };
// How much a join can be heard. Between a number and the words after it, hardly; before a number, more.
const seam = (w, j) => STOP.test(w[j - 1]) ? .01 : /^\d|^(point|thousand)$/.test(w[j]) ? 1 : .35;
const pieces = (text, has) => {
  const w = words(text), best = []; if (!STOP.test(w.at(-1))) w.push('.');
  for (let i = w.length - 1; i >= 0; i--) for (let j = i + 1; j <= w.length; j++) {      // the fewest joins from word i to the end
    if (j < w.length && (!best[j] || STOP.test(w[j])) || !has(name(w, i, j))) continue;
    const c = j < w.length ? best[j].c + seam(w, j) : 0; if (!best[i] || c < best[i].c) best[i] = { c, j };
  }
  if (!best[0]) return null; const out = [];
  for (let i = 0; i < w.length; i = best[i].j) out.push({ key:name(w, i, best[i].j), pause:PAUSE[w[best[i].j - 1]] || 0 });
  return out;
};

// ---- set lines: the opening screen, praise and the finish screen ----
const LINES = {
  hello:'Welcome to KangaMath!', hop:['Let’s get hopping!', 'Ready to hop?', 'Let’s go hopping!'],
  praise:['Nice one!', 'Well done!', 'Great work!', 'You got it!', 'Exactly right!', 'Nice hopping!', 'Lovely work!', 'Brilliant work!', 'Great thinking!', 'That is right!', 'Super hopping!', 'Fantastic!', 'Well worked out!', 'Wonderful!'],
  well:['', 'You made it!', 'Great hopping!', 'Amazing hopping!'], stars:['', 'One star!', 'Two stars!', 'Three stars!'],
};
root.Say = { speech, words, pieces, name, seam, STOP, LINES };
})(globalThis);
