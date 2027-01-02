// Can the narrator say everything? node tools/check-voice.js [questions per lesson] [list.json]
// Makes new questions for every lesson and looks for the recordings of each question, hint and answer. Also checks the set lines
// and the effects, and that every sound file opens. With a list from tools/voice/list.js it checks that list instead of sound/.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), N = +process.argv[2] || 3000, LIST = process.argv[3];
require('../js/topics.js'); require('../js/say.js');
const { LANDS } = globalThis.Topics, { speech, pieces, LINES } = globalThis.Say;
const clips = name => { const b = fs.readFileSync(path.join(root, 'sound', name + '.mp3')), end = 10 + [6, 7, 8, 9].reduce((n, i) => n << 7 | b[i], 0), d = JSON.parse(b.subarray(b.indexOf('{', 20), end)); for (const [k, [at, n, samples]] of Object.entries(d.clips)) if (b[end + at] !== 255 || end + at + n > b.length || !samples) throw Error(`${name}: "${k}" is broken`); return d.clips; };
const isNumber = k => /^_?(\d+( hundred( and)?| thousand( and)?)?|point \d|thousand( and)?)[_,.]$/.test(k);
let bad = 0, sentences = 0, joined = 0, used = new Set; const miss = new Map;
const list = LIST && JSON.parse(fs.readFileSync(LIST)), shared = list ? Object.fromEntries(list.filter(c => isNumber(c.k)).map(c => [c.k, 1])) : clips('numbers');
for (const L of LANDS) {
  const land = L.topics[0].land, mine = list ? Object.fromEntries(list.filter(c => c.l.includes(land)).map(c => [c.k, 1])) : clips(`year-${land}`), has = k => k in mine || land && k in shared;
  for (const t of L.topics) for (let i = 0; i < N; i++) {
    const q = t.make(); for (const text of [speech(q), q.hint, ...(q.opts ? [] : [`The answer is ${q.ans.replace('-', '−')}.`])]) {
      sentences++; const p = pieces(text, has); if (!p) { bad++; const k = text.replace(/\d+/g, '#'); if (!miss.has(k)) miss.set(k, `${t.id} ${t.name}: ${text}`); } else { joined += p.length > 1; p.forEach(x => used.add(land + x.key)); }
    }
  }
}
console.log(`${sentences} sentences, ${bad} without recordings`); [...miss.values()].slice(0, 25).forEach(m => console.log('  ' + m));
if (!list) {
  const lines = clips('lines'), fx = clips('effects'), want = [LINES.hello, ...LINES.hop, ...LINES.praise, ...LINES.well, ...LINES.stars].filter(Boolean), play = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/splash.js'), 'utf8');
  for (const w of want) if (!(w in lines)) { bad++; console.log('no line', w); } for (const [, k] of play.matchAll(/Sound\.play\('(\w+)'/g)) if (!(k in fx)) { bad++; console.log('no effect', k); }
  for (const f of fs.readdirSync(path.join(root, 'sound'))) console.log(f.padEnd(14), Object.keys(clips(f.replace('.mp3', ''))).length, 'recordings', (fs.statSync(path.join(root, 'sound', f)).size / 1e6).toFixed(2), 'MB');
}
process.exitCode = bad ? 1 : 0;
