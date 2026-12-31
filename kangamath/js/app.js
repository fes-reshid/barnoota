// KangaMath: screens, lessons, practice tests and saving. Everything is kept on this device only.
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const { LANDS, TOPICS, lesson, keyOf } = Topics, { icon, coin, star } = Art;
const app = $('#app'), pretty = t => String(t).replace('-', '−'), pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const say = t => { $('#live').textContent = ''; setTimeout(() => $('#live').textContent = t, 30); };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- saving ----
const KEY = 'kangamath.v1', LIVE = 'kangamath.live';
const disk = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const player = (name = '', year = 0) => ({ id:Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, year, voice:year < 3, coins:0, own:[], wear:{}, stars:{}, stat:{}, missed:[], days:[], daily:'', tests:[] });
let S = Object.assign({ players:[], active:0, sound:true, keys:false }, disk.get(KEY));
S.players = S.players.map(p => Object.assign(player(), p)); if (!S.players[S.active]) S.active = 0;
const P = () => S.players[S.active], save = () => disk.set(KEY, S);
const apply = () => { Sound.on = S.sound; Voice.on = !!P()?.voice; };

let view = 'journey', L = null, T = null, ink = null, land = P()?.year ?? 0, tick = 0;
const TABS = [['journey', 'Journey'], ['practice', 'Practice'], ['kanga', 'My Kanga'], ['grownups', 'Grown-ups']];
const drop = () => { ink?.end(); ink = null; clearTimeout(timer); clearInterval(tick); };
const purse = () => `<span class="purse" aria-label="${P().coins} coins">${coin}<b>${P().coins}</b></span>`;

function go(v) {
  drop(); Voice.hush(); $('.over')?.remove(); view = v;
  if (TABS.some(t => t[0] === v)) { app.innerHTML = `<div class="shell"><nav class="tabs" aria-label="Main">${TABS.map(([k, n]) => `<a href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${icon(k)}<span>${n}</span></a>`).join('')}</nav><main class="page ${v}" id="page">${SCREEN[v]()}</main></div>`; READY[v]?.(); }
  else { app.innerHTML = SCREEN[v](); READY[v]?.(); }
}
const route = () => { const h = location.hash.slice(1); if (!P()) return go('welcome'); if (L || T) return; go(TABS.some(t => t[0] === h) ? h : 'journey'); };
const tab = v => { if (location.hash === '#' + v) go(v); else location.hash = v; };

// ---- drawing a question ----
const token = t => t === '?' ? '<span class="blank" id="blank">?</span>'
  : typeof t === 'object' ? `<span class="fr">${[t.n, t.d].map(v => v === '?' ? '<span class="blank" id="blank">?</span>' : `<span>${v}</span>`).join('<i></i>')}</span>`
  : `<span class="${/^[+−×÷=:<>]$/.test(t) ? 'op' : ''}">${t}</span>`;
const row = (r, cls = '') => { const u = r.reduce((s, t) => s + (typeof t === 'object' ? Math.max(String(t.n).length, String(t.d).length, 1.3) * .62 + .2 : t === '?' ? 1.35 : t.length * .6) + .3, 0); return `<div class="eq ${cls}" style="--u:${u.toFixed(2)}">${r.map(token).join('')}</div>`; };
const group = (k, n) => `<span class="group" style="--c:${Math.min(n, 3)}">${Array(n).fill(Art.thing(k)).join('')}</span>`;
const box = (inner, blank, cls = '') => `<div class="nb ${cls}" ${blank ? 'id="blank"' : ''}>${inner}</div>`;
const SHOW = {
  none:() => '', story:s => s.row ? row(s.row, 'answer') : '<div class="eq answer" style="--u:4"><small>Answer</small><span class="blank" id="blank">?</span></div>', fig:s => Figs.draw(s.fig) + (s.row ? row(s.row, 'answer') : ''),
  eq:s => (s.bond ? bondMini(s.bond) : '') + (s.pics ? pics(s.pics) : '') + (s.bars ? `<div class="bars">${s.bars.map(([n, d]) => `<div style="grid-template-columns:repeat(${d},1fr)">${Array.from({ length:d }, (_, i) => `<i class="${n !== null && i < n ? 'on' : ''}"></i>`).join('')}</div>`).join('')}</div>` : '') + row(s.row) + (s.row2 ? row(s.row2) : ''),
  count:s => `<div class="things" style="--c:${Math.min(s.n, 5)}">${Array(s.n).fill(Art.thing(s.thing)).join('')}</div><div class="eq" style="--u:5"><span class="blank" id="blank">?</span></div>`,
  bond:s => { const part = k => s.gap === k ? `<div class="nb big write" data-k="${k}" id="slot"></div>` : `<div class="nb big" data-k="${k}">${{ w:s.whole, a:s.a, b:s.b }[k]}</div>`; return `<div class="bond">${part('w')}<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0L46 40M100 0L154 40" stroke="currentColor" stroke-width="5" vector-effect="non-scaling-stroke"/></svg>${part('a')}${part('b')}</div>`; },
  line:s => {
    const n = s.hi - s.lo, X = v => 26 + (v - s.lo) / n * 308, to = s.from + s.hop, dir = Math.sign(s.hop); let b = '';
    for (let v = s.lo; v <= s.hi; v++) { const lab = v === s.from || v === 0 || (v % 5 === 0 && v !== to); b += `<path d="M${X(v)} 92v${lab ? 16 : 11}" stroke="#3a1f1a" stroke-width="3" stroke-linecap="round"/>` + (lab ? `<text x="${X(v)}" y="127" text-anchor="middle" font-size="17" font-weight="${v === s.from ? 800 : 600}" fill="#3a1f1a">${pretty(v)}</text>` : ''); }
    for (let v = s.from; v !== to; v += dir) b += `<path d="M${X(v)} 90Q${(X(v) + X(v + dir)) / 2} 52 ${X(v + dir)} 90" fill="none" stroke="#d4502f" stroke-width="3.500" stroke-dasharray="6 5"/>`;
    return `<div class="nline"><svg viewBox="0 0 360 134" role="img" aria-label="A number line. Kanga starts at ${s.from} and makes ${Math.abs(s.hop)} hops ${dir > 0 ? 'right' : 'left'}."><path d="M10 92H350" stroke="#3a1f1a" stroke-width="4" stroke-linecap="round"/>${b}<circle cx="${X(to)}" cy="118" r="13" fill="#ffc53d"/><text x="${X(to)}" y="124" text-anchor="middle" font-size="17" font-weight="800" fill="#3a1f1a">?</text></svg><span class="rider ${dir < 0 ? 'back' : ''}" id="rider" style="left:${X(s.from) / 3.6}%" data-to="${X(to) / 3.6}"><i style="--n:${Math.abs(s.hop)}">${Art.side()}</i></span></div>` + row(s.row);
  },
  blocks:s => `<div class="blocks ${s.h ? 'big' : ''}">${s.h ? `<svg class="flat" viewBox="0 0 122 122" aria-hidden="true"><rect x="1" y="1" width="120" height="120" fill="#ef8a68" stroke="#8f2d12" stroke-width="2"/><path d="${Array.from({ length:9 }, (_, i) => `M${13 + i * 12} 1V121M1 ${13 + i * 12}H121`).join('')}" stroke="#8f2d12" stroke-width="1.200"/></svg>`.repeat(s.h) : ''}${`<svg viewBox="0 0 14 122" aria-hidden="true">${Array.from({ length:10 }, (_, i) => `<rect x="1" y="${1 + i * 12}" width="12" height="12" fill="#0f9c94" stroke="#075450" stroke-width="1.200"/>`).join('')}</svg>`.repeat(s.t)}${s.o ? `<span>${'<svg viewBox="0 0 14 14" aria-hidden="true"><rect x="1" y="1" width="12" height="12" fill="#ffc53d" stroke="#a86f05" stroke-width="1.200"/></svg>'.repeat(s.o)}</span>` : ''}</div><div class="eq" style="--u:5"><span class="blank" id="blank">?</span></div>`,
  array:s => `<div class="array" style="--c:${s.c}">${Art.thing(s.thing).repeat(s.r * s.c)}</div>` + row(s.row),
  share:s => `<div class="share"><div class="array" style="--c:${Math.min(10, s.n)}">${Art.thing(s.thing).repeat(s.n)}</div><div class="pouches">${`<svg viewBox="0 0 60 44" aria-hidden="true"><path d="M4 6Q30 18 56 6Q62 34 44 40Q30 45 16 40Q-2 34 4 6Z" fill="#e69a5f"/><path d="M4 6Q30 18 56 6" fill="none" stroke="#a9592c" stroke-width="5" stroke-linecap="round"/></svg>`.repeat(s.g)}</div></div>` + row(s.row),
  frac:s => Figs.draw({ k:'frac', n:s.n, d:s.d }) + row(s.row),
  col:s => { const w = Math.max(s.a.length, s.b.length) + 1; return `<div class="col" style="--w:${w}"><span>${s.a}</span><span><b>${s.op}</b>${s.b}</span><i></i><span class="blank" id="blank">?</span></div>`; },
  seq:s => `<div class="seq">${s.items.map(v => v === '?' ? '<span class="blank" id="blank">?</span>' : `<span>${v}</span>`).join('')}</div>`,
};
const bondMini = b => `<div class="bond mini">${[['w', b.whole], ['a', b.a], ['b', b.b]].map(([k, v]) => `<div class="nb ${b.gap === k ? 'gap' : ''}" data-k="${k}">${b.gap === k ? '?' : v}</div>`).join('')}<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0L46 40M100 0L154 40" stroke="currentColor" stroke-width="4" vector-effect="non-scaling-stroke"/></svg></div>`;
const pics = p => p.away ? `<div class="things" style="--c:${Math.min(p.a, 5)}">${Array.from({ length:p.a }, (_, i) => Art.thing(p.thing, i >= p.a - p.b ? 'gone' : '')).join('')}</div>` : `<div class="twogroups">${group(p.thing, p.a)}<b>+</b>${group(p.thing, p.b)}</div>`;
const SPOKEN = { '+':'plus', '−':'take away', '×':'times', '÷':'divided by', '=':'equals', '?':'what number', ':':'to', '%':'percent' };
const speech = q => { if (q.say) return q.say; const stop = /[.?]$/.test(q.ask) ? ' ' : '. '; if (q.opts && !q.opts.includes('<')) return `${q.ask}${typeof q.opts[0] === 'string' && !/ or /.test(q.ask) ? `${stop}${q.opts.slice(0, -1).join(', ')} or ${q.opts.at(-1)}?` : ''}`; const s = q.show || {}, r = s.row && !q.story && !/frac|fig|share/.test(s.type) ? s.row.map(t => typeof t === 'object' ? `${SPOKEN[t.n] || t.n} over ${SPOKEN[t.d] || t.d}` : SPOKEN[t] || t.replace('−', 'negative ')).join(' ') : ''; return s.type === 'bond' ? `${s.gap === 'w' ? 'What number' : s.whole} is ${s.gap === 'a' ? 'what number' : s.a} and ${s.gap === 'b' ? 'what number' : s.b}?` : s.type === 'seq' ? `${q.ask} ${s.items.map(x => x === '?' ? 'what' : x).join(', ')}` : (q.ask + stop + r).trim(); };
const right = q => { const s = q.show, fill = t => t === '?' ? q.ans : typeof t === 'object' ? `${t.n === '?' ? q.ans : t.n}/${t.d === '?' ? q.ans : t.d}` : t;
  if (s.type === 'bond') return `${s.whole} = ${s.a} + ${s.b}`; if (s.type === 'col') return `${s.a} ${s.op} ${s.b} = ${q.ans}`; if (s.type === 'seq') return s.items.map(v => v === '?' ? q.ans : v).join(', ');
  if (s.row2) return `${s.row.join(' ')}, x = ${q.ans}`; if (s.let) return `${s.let[0]} = ${s.let[1]}, so ${s.row.map(fill).join(' ')}`; if (s.row?.includes('=') || q.opts?.includes('<')) return pretty(s.row.map(fill).join(' ')); return `${esc(q.ask)} <b>${q.opts ? typeof q.opts[0] === 'string' ? esc(q.ans) : '' : pretty((s.row || ['?']).map(fill).join(' ').replace('$ ', '$'))}</b>`; };

const PAD = tip => `<div class="ghost" id="ghost" aria-hidden="true"></div><span class="tip">${tip}</span>`;
const KEYPAD = (dot, neg) => `<div class="keys" role="group" aria-label="Number keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-act="key" data-v="${n}">${n}</button>`).join('')}<button data-act="key" data-v="back" aria-label="Delete">${icon('back')}</button><button data-act="key" data-v="0">0</button>${neg ? '<button data-act="key" data-v="-" aria-label="Minus">−</button>' : dot ? '<button data-act="key" data-v="." aria-label="Point">.</button>' : ''}<button class="ok" data-act="key" data-v="ok">Check</button></div>`;

// ---- lessons ----
let typed = '', state = 'ask', miss = 0, timer = 0, inkAt = 0;
function begin(kind, ids, title, qs) { L = { kind, ids, title, land:TOPICS[ids[0]].land, qs:qs || lesson(ids), i:0, res:[], run:0, best:0, ms:0, who:P().id }; keep(); go('lesson'); }
const keep = () => disk.set(LIVE, L ? { L, at:Date.now() } : T ? { T, at:Date.now() } : null);
const cur = () => L.qs[L.i];

// one choice on a "tap one" question: words, things to count, or a picture
const isPic = o => typeof o === 'object', face = o => o.thing ? group(o.thing, o.n) : o.fig ? Figs.draw(o.fig) : esc(o);
const optsBox = q => { const o = q.opts, kind = o[0].thing ? `groups ${q.line ? 'line' : ''}` : o[0].fig ? `figs ${q.long ? 'long' : ''}` : o.some(t => t.length > 3) ? 'words' : ''; return `<div class="opts n${o.length} ${kind}">${o.map((o, i) => `<button data-act="opt" data-v="${isPic(o) ? i : esc(o)}" ${o.thing ? `aria-label="${o.n} ${o.thing}"` : ''}>${face(o)}</button>`).join('')}</div>`; };
const lessonScreen = () => `<div class="lesson ${Lands.night(L.land) ? 'night' : ''}"><header class="trail">${Lands.strip(L.land)}
  <button class="round" data-act="pause" aria-label="Pause">${icon('pause')}</button><p class="ltitle">${esc(L.title)}</p><p class="run" id="run" hidden></p>
  <div class="stones" role="img" aria-label="Question ${L.i + 1} of ${L.qs.length}" id="stones">${L.qs.map(() => '<i></i>').join('')}<span class="flag">${star()}</span><span class="hopper-at" id="hopper">${Art.side()}</span></div></header>
  <section class="work" id="work"></section></div>`;

function trail() {
  $$('#stones i').forEach((e, i) => e.className = i < L.res.length ? ['no', 'help', 'yes'][L.res[i]] : i === L.i ? 'now' : '');
  const h = $('#hopper'), to = `${L.res.length / L.qs.length * 100}%`; if (h.style.left && h.style.left !== to) { h.classList.add('hop'); setTimeout(() => h.classList.remove('hop'), 500); } h.style.left = to; $('#stones').setAttribute('aria-label', `Question ${Math.min(L.i + 1, L.qs.length)} of ${L.qs.length}`);
  const r = $('#run'); r.hidden = L.run < 3; r.textContent = `${L.run} in a row!`;
}
function ask() {
  ink?.end(); ink = null; clearTimeout(timer); typed = ''; state = 'ask'; miss = 0; const q = cur(), slot = q.show.type === 'bond', keys = S.keys && !q.opts;
  $('#work').className = `work ${q.opts ? 'tap' : ''} ${slot ? 'inbox' : ''} ${keys ? 'keyed' : ''}`;
  $('#work').innerHTML = `<div class="q"><p class="ask ${q.story ? 'story' : ''}">${Voice.can ? `<button class="say" data-act="say" aria-label="Read it to me">${icon('say')}</button>` : ''}<span>${esc(q.ask).replace(/ ([×÷+]) /g, '\u00a0$1\u00a0')}</span></p><div class="show is-${q.show.type}">${SHOW[q.show.type](q.show)}</div></div>
   <div class="side"><div class="note" id="note" hidden></div>${q.opts ? optsBox(q) : keys ? KEYPAD(q.ans.includes('.') || q.show.row?.some(t => /\d\.\d/.test(t)), q.neg) : slot ? '' : `<div class="pad" id="pad">${PAD('Write your answer here')}</div>`}
   <div class="tools">${q.opts ? '' : `<button data-act="mode">${icon(keys ? 'pencil' : 'keys')}<span>${keys ? 'Write' : 'Keypad'}</span></button>${keys ? '' : `<button data-act="rub">${icon('rub')}<span>Rub out</span></button>`}`}<button data-act="skip" class="skip"><span>Skip</span></button></div></div>`;
  if (!q.opts && !keys) { const host = slot ? $('#slot') : $('#pad'); if (slot) host.innerHTML = PAD('Write here'); ink = Ink(host, lift, () => { clearTimeout(timer); host.classList.add('used'); if (state === 'ask') $('#note').hidden = true; }); }
  else if (slot) { $('#slot').id = 'blank'; $('#blank').textContent = '?'; }
  trail(); inkAt = performance.now(); if (P().voice) Voice.say(speech(q));
}
const blank = (t, cls) => { const b = $('#blank'); if (b) { b.textContent = t === '' ? '?' : pretty(t); b.classList.toggle('good', cls === 'good'); b.classList.toggle('bad', cls === 'bad'); b.classList.toggle('live', cls === 'live'); } };
const ghost = (t, cls = '') => { const g = $('#ghost'); if (g) { g.textContent = pretty(t); g.className = `ghost ${cls}`; g.style.setProperty('--n', String(t).length); } };
const note = (html, cls = '') => { const n = $('#note'); n.hidden = false; n.className = `note ${cls}`; n.innerHTML = html; say(n.textContent); };
const wipe = () => { ink?.clear(); (ink && ($('#pad') || $('#slot')))?.classList.remove('used'); };

function lift(strokes) {
  clearTimeout(timer);
  if (state === 'trace') { timer = setTimeout(() => { if (strokes.length) next(); }, 1100); return; }
  if (state !== 'ask') return;
  timer = setTimeout(() => {
    const q = cur(), r = Reader.read(strokes, q.ans);
    if (r.text && r.sure > .5) blank(r.text, 'live');
    if (r.text && (r.text === q.ans || +r.text === +q.ans) || r.fits > .2) return good();
    timer = setTimeout(() => settle(r, strokes), r.text.length < q.ans.length || r.noPoint ? 1700 : 800);       // more digits may be coming
  }, 380);
}
function settle(r, strokes) {
  const q = cur();
  if (q.ans.length === 1 && Reader.flipped(strokes, q.ans)) { note(`That is ${q.ans}, but back to front. Trace it this way.`); blank(''); wipe(); return ghost(q.ans, 'trace'); }
  if (!r.text || r.sure < .45) { note('I can’t read that yet. Try writing it a bit bigger.'); blank(''); return wipe(); }
  if (r.noPoint) return note('Good digits! Where does the point go?');
  bad(r.text);
}
const PRAISE = ['Great hop!', 'You got it!', 'Top job!', 'Ripper!', 'Spot on!', 'Nice one!'];
function good(el) {
  if (state !== 'ask') return; state = 'done'; clearTimeout(timer); Voice.hush(); const q = cur(); blank(q.ans, 'good'); el?.classList.add('good'); ink?.stop(); ink?.colour('#0d7d7855'); ghost(q.ans, 'good');
  const mark = miss ? 1 : 2; L.run = miss ? 0 : L.run + 1; L.best = Math.max(L.best, L.run); score(mark); const rd = $('#rider'); if (rd) { rd.style.left = rd.dataset.to + '%'; rd.classList.add('hop'); setTimeout(() => rd.classList.remove('hop'), 800); }
  const p = document.createElement('p'); p.className = 'praise'; p.innerHTML = `${Art.bust({ mood:'cheer', wear:P().wear })}<b>${PRAISE[Math.floor(Math.random() * PRAISE.length)]}</b>`; $('#work').append(p); $('#note').hidden = true; say(p.textContent);
  Sound.play('hop'); trail(); timer = setTimeout(next, 1150);
}
function bad(given, el) {
  if (state !== 'ask') return; miss++; clearTimeout(timer); Sound.play('thud'); el?.classList.add('bad'); if (el) el.disabled = true; blank(given ?? '', 'bad'); typed = '';
  const q = cur(); if (miss > 1) return reveal();
  note(`${Art.bust({ mood:'think', wear:P().wear })}<span>${given && !el ? `<b>I read ${pretty(given)}.</b> ` : ''}${esc(q.hint)}</span>`, 'hint'); if (P().voice) Voice.say(q.hint); const pad = ink; setTimeout(() => { if (state === 'ask' && ink === pad) wipe(); }, 420);      // not on the next question's pad
}
function reveal() {
  const q = cur(); state = ink ? 'trace' : 'shown'; L.run = 0; score(0); blank(q.ans, 'good'); wipe(); ghost(q.ans, 'trace');
  $$('.opts button').forEach(b => { b.disabled = true; if (b.dataset.v === q.ans) b.classList.add('good'); });
  const ans = q.opts && isPic(q.opts[0]) ? 'It is the green one.' : `The answer is ${pretty(q.ans)}.`;
  note(`${Art.bust({ mood:'happy', wear:P().wear })}<span><b>${ans}</b> ${ink ? 'Trace it, or tap Next.' : 'You will get another go at this one later.'}</span><button class="btn small" data-act="next">Next</button>`, 'hint'); trail();
}
function score(v) {
  L.res[L.i] = v; L.ms += Math.min(120000, performance.now() - inkAt); const q = cur(), p = P(), s = p.stat[q.t] ??= [0, 0]; s[1]++; if (v === 2) s[0]++;
  const k = keyOf(q); p.missed = p.missed.filter(m => keyOf(m) !== k); if (v < 2) p.missed = [q, ...p.missed].slice(0, 30); save(); keep();
}
function next() { if (state === 'ask') return; clearTimeout(timer); L.i++; if (L.i >= L.qs.length) return finish(); keep(); ask(); }

function finish() {
  const p = P(), first = L.res.filter(r => r === 2).length, n = L.qs.length, st = first >= n * .9 ? 3 : first >= n * .7 ? 2 : 1, d = today();
  L.stars = st; L.won = first; if (L.kind === 'topic') { const id = L.ids[0], old = p.stars[id] || 0; if (st > old) { L.won += (st - old) * 3; p.stars[id] = st; } }
  if (L.kind === 'daily' && p.daily !== d) { p.daily = d; L.won += 10; L.bonus = true; }
  if (!p.days.includes(d)) p.days = [...p.days, d].slice(-400); p.coins += L.won; save(); disk.set(LIVE, null); go('done'); Sound.play('cheer');
}

// ---- screens ----
let newYear = 0;
const YEARS = LANDS.map(l => l.year), yearPick = (v, act = 'year') => `<div class="years" role="radiogroup" aria-label="School year">${LANDS.map((l, i) => `<button role="radio" aria-checked="${i === v}" aria-label="${l.year}" data-act="${act}" data-v="${i}">${l.short}</button>`).join('')}</div>`;
const SCREEN = {
  welcome:() => `<main class="welcome">${Lands.poster()}<div class="hero">${Art.front({ mood:'happy', wear:{ pouch:'joey', neck:'bandana' }, cls:'wavy', out:true })}</div><div class="start"><h1>KangaMath</h1><p>Hop across Australia, one sum at a time.</p><label for="who">Your name <input id="who" maxlength="14" autocomplete="off" placeholder="You can leave this empty"></label><p class="lab">School year <b id="yname">${YEARS[newYear]}</b></p>${yearPick(newYear)}<button class="btn" data-act="start">Start hopping</button></div></main>`,
  journey:() => { const l = LANDS[land], got = l.topics.reduce((s, t) => s + (P().stars[t.id] || 0), 0); return `<header class="mapbar"><button class="round" data-act="land" data-v="-1" ${land ? '' : 'disabled'} aria-label="Land before">${icon('left')}</button><h1>${l.name}<small>${l.year}</small></h1><button class="round" data-act="land" data-v="1" ${land < LANDS.length - 1 ? '' : 'disabled'} aria-label="Next land">${icon('right')}</button><div class="tally">${purse()}<span class="purse" aria-label="${got} of ${l.topics.length * 3} stars">${star()}<b>${got}/${l.topics.length * 3}</b></span></div></header><div class="map" id="map"></div>`; },
  practice:() => { const p = P(), l = p.daily === today(); return `<h1>Practice</h1><section class="daily">${Art.front({ mood:'happy', pose:'rest', wear:p.wear })}<div><h2>Today’s ten</h2><p>${l ? 'Done for today! You can play it again for more coins.' : p.missed.length ? 'Ten questions, with another go at ones you missed.' : 'Ten questions picked for you. Earn 10 extra coins.'}</p><button class="btn" data-act="daily">${l ? 'Play again' : 'Start'}</button></div></section>
   <section class="naplan"><h2>NAPLAN-style tests</h2><p>Real test feeling: no hints, a clock, then every answer explained.</p><div class="pickrow"><span>Year</span><div class="seg" role="radiogroup" aria-label="Test year">${[3, 5, 7].map(y => `<button role="radio" aria-checked="${y === setup.yr}" data-act="tyr" data-v="${y}">${y}</button>`).join('')}</div></div><div class="pickrow"><span>Length</span><div class="seg" role="radiogroup" aria-label="Test length">${[[12, 15], [32, 40]].map(([n, m]) => `<button role="radio" aria-checked="${n === setup.n}" data-act="tn" data-v="${n}">${n} questions<small>${m} minutes</small></button>`).join('')}</div></div><button class="btn" data-act="test">Start Year ${setup.yr} test</button><p class="fine">All questions are our own. KangaMath is not made or approved by ACARA, which runs NAPLAN.</p></section>
   <h2>All topics</h2><div class="lands">${LANDS.map((l, i) => `<details ${i === p.year ? 'open' : ''}><summary><span class="thumb">${Lands.strip(i, 150, 100, 34)}</span><span><b>${l.year}</b>${l.name}</span>${icon('right')}</summary><ul>${l.topics.map(t => `<li><button data-act="topic" data-v="${t.id}"><span>${t.name}</span><span class="stars3" aria-label="${p.stars[t.id] || 0} stars">${[1, 2, 3].map(k => star(k <= (p.stars[t.id] || 0))).join('')}</span></button></li>`).join('')}</ul></details>`).join('')}</div>`; },
  kanga:() => { const p = P(); return `<section class="room">${Lands.strip(p.year, 700, 420, 110)}<div id="model">${Art.front({ mood:'happy', wear:p.wear, out:true })}</div>${purse()}</section><section class="shop"><h1>My Kanga</h1><p>Tap to buy with your coins. Tap again to wear it or take it off.</p><div class="goods">${Object.entries(Art.WEAR).map(([k, w]) => { const own = p.own.includes(k), on = p.wear[w.slot] === k; return `<button data-act="wear" data-v="${k}" class="${on ? 'on' : own ? 'own' : ''}" aria-pressed="${on}"><span class="mini">${Art.mini(k)}</span><b>${w.name}</b><span class="tag">${on ? 'Wearing' : own ? 'Put on' : `${coin}${w.cost}`}</span></button>`; }).join('')}</div><p class="fine" id="shopnote" role="status"></p></section>`; },
  grownups:() => { const p = P(), tot = Object.values(p.stat).reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]); return `<h1>Grown-ups</h1><section class="players"><h2>Players</h2><div class="chips">${S.players.map((q, i) => `<button data-act="player" data-v="${i}" aria-pressed="${i === S.active}">${esc(q.name || 'Player ' + (i + 1))}<small>${YEARS[q.year]}</small></button>`).join('')}${S.players.length < 6 ? '<button data-act="addplayer" class="add">Add a player</button>' : ''}</div>
   <label for="pname">Name <input id="pname" maxlength="14" autocomplete="off" value="${esc(p.name)}" placeholder="Player ${S.active + 1}"></label><p class="lab">School year <b>${YEARS[p.year]}</b></p>${yearPick(p.year, 'setyear')}</section>
   <section><h2>How it is going</h2>${tot[1] ? `<div class="facts"><div><b>${tot[1]}</b>questions answered</div><div><b>${pct(...tot)}%</b>right first go</div><div><b>${p.days.length}</b>day${p.days.length === 1 ? '' : 's'} played</div></div><div class="bars2">${Object.entries(p.stat).map(([id, s]) => [TOPICS[id], ...s]).filter(x => x[0]).sort((a, b) => a[1] / a[2] - b[1] / b[2]).slice(0, 12).map(([t, a, b]) => `<div><span>${t.name}<small>${YEARS[t.land]}</small></span><i><u style="width:${pct(a, b)}%"></u></i><b>${pct(a, b)}%</b></div>`).join('')}</div><p class="fine">Lowest first. The number is how often the answer was right on the first go.</p>` : '<p>Nothing yet. Play a lesson and each topic’s score will show here, weakest first.</p>'}
   ${p.tests.length ? `<h3>NAPLAN-style tests</h3><ul class="tests">${p.tests.slice(0, 8).map(t => `<li><span>Year ${t.yr}, ${t.n} questions<small>${new Date(t.at).toLocaleDateString()}</small></span><b>${t.right} of ${t.n}</b></li>`).join('')}</ul>` : ''}</section>
   <section class="sets"><h2>Settings</h2>${[['sound', 'Sound effects', S.sound], ['voice', 'Read questions aloud', p.voice], ['keys', 'Use the keypad, not handwriting', S.keys]].map(([k, n, v]) => `<button role="switch" aria-checked="${!!v}" data-act="set" data-v="${k}"><span>${n}</span><i></i></button>`).join('')}<button class="btn plain" data-act="wipe">Remove ${esc(p.name || 'this player')} and their progress</button><p class="fine">Handwriting is read on this device. Names, answers and progress are never sent anywhere.</p></section>`; },
  lesson:lessonScreen,
  done:() => { const n = L.qs.length, first = L.res.filter(r => r === 2).length, look = L.qs.filter((q, i) => L.res[i] < 2), s = Math.round(L.ms / 1000), t = L.kind === 'topic' && TOPICS[L.ids[0]], nx = t && LANDS[t.land].topics[t.n + 1]; return `<main class="donepage"><section class="victory">${Lands.strip(L.land, 900, 460, 120)}<div class="threestars" role="img" aria-label="${L.stars} of 3 stars">${[1, 2, 3].map(k => star(k <= L.stars)).join('')}</div>${Art.front({ mood:'cheer', pose:'cheer', wear:P().wear, cls:'bounce', out:true })}</section><section class="sum"><h1>${L.stars === 3 ? 'Amazing hopping!' : L.stars === 2 ? 'Great hopping!' : 'You made it!'}</h1><p>${esc(L.title)}</p><div class="facts"><div><b>${first} of ${n}</b>right first go</div><div><b>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</b>minutes</div><div><b>+${L.won}</b>coins${L.bonus ? ', with 10 extra' : ''}</div></div>${look.length ? `<h2>Look again</h2><ul class="look">${look.map(q => `<li>${right(q)}</li>`).join('')}</ul>` : ''}<div class="btns">${nx ? `<button class="btn" data-act="topic" data-v="${nx.id}">Next: ${nx.name}</button>` : ''}<button class="btn ${nx ? 'plain' : ''}" data-act="again">Play again</button><button class="btn plain" data-act="leave">${L.kind === 'topic' ? 'Back to the map' : 'Back to practice'}</button></div></section></main>`; },
  test:() => `<div class="test"><header class="testbar"><button class="round" data-act="pause" aria-label="Pause">${icon('pause')}</button><p><b>Year ${T.yr} practice test</b><span id="tnow"></span></p><p class="clock" id="clock" role="timer"></p></header><nav class="strip" id="strip" aria-label="Questions"></nav><main class="tq" id="tq"></main><footer class="tfoot"><button class="btn plain" data-act="tgo" data-v="-1" id="tback">Back</button><button class="btn plain" data-act="flag" id="tflag">Flag it</button><button class="btn" data-act="tgo" data-v="1" id="tnext">Next</button></footer></div>`,
  review,
};

// ---- Kanga on the map ----
let stood = null, spot = null, busy = false;      // stood: the last stop Kanga was on, [land, stop]
const nap = ms => new Promise(r => setTimeout(r, ms)), calm = matchMedia('(prefers-reduced-motion:reduce)');
const place = (k, i) => { const [x, y, left] = spot(i); k.style.left = x + 'px'; k.style.top = y + 'px'; k.classList.toggle('flip', left); k.dataset.i = i; };
// Leap along the path to stop n, one stop at a time, with the joey just behind.
async function bound(n, most, each) {
  const k = $('.mapkanga'); if (!k || calm.matches) return; let i = +k.dataset.i; const way = Math.sign(n - i); if (!way) return;
  if (Math.abs(n - i) > most) place(k, i = n - way * most);
  const jump = (el, high, delay) => el?.animate([{ translate:'0 0', scale:'1.06 .92', easing:'cubic-bezier(.2,.6,.4,1)' }, { translate:`0 ${-high}px`, scale:'1 1', easing:'cubic-bezier(.6,0,.8,.4)' }, { translate:'0 0', scale:'1.06 .92' }], { duration:each, delay });
  k.classList.add('go');
  while (i !== n && k.isConnected) {
    const [x, y] = spot(i); place(k, i += way); const [X, Y] = spot(i); k.classList.toggle('flip', X < x); Sound.play('hop');
    k.animate([{ translate:`${x - X}px ${y - Y}px` }, { translate:'0 0' }], { duration:each }); jump($('.hopper', k), 74, 0); jump($('.joey', k), 48, 70); await nap(each + 60);
  }
  k.classList.remove('go'); place(k, n);
}

const READY = {
  journey() {
    const el = $('#map'); let old = 0; const draw = () => { const w = el.clientWidth; if (!w || w === old) return; const old0 = old; old = w; const p = P(), l = LANDS[land], pts = Lands.spots(w, l.topics.length), open = l.topics.map((t, i) => !i || p.stars[l.topics[i-1].id] > 0 || p.stars[t.id] > 0), at = Math.max(0, open.reduce((b, o, i) => o && !p.stars[l.topics[i].id] ? (b < 0 ? i : b) : b, -1)), all = l.topics.every(t => p.stars[t.id]);
      const here = all ? l.topics.length - 1 : at, last = !old0 && stood?.[0] === land ? Math.max(here - 4, Math.min(here + 4, stood[1])) : here, top = i => pts[i][1] - $('#page').clientHeight * .55; spot = i => { const [x, y] = pts[i], right = x > w / 2; return [x + (right ? -84 : 84), y + 2, !right]; }; stood = [land, here]; el.style.height = Lands.height(l.topics.length) + 'px'; el.innerHTML = Lands.land(land, w, l.topics.length) + l.topics.map((t, i) => { const [x, y] = pts[i], s = p.stars[t.id] || 0; return `<button class="stop ${s ? 'won' : ''} ${i === here && !all ? 'here' : ''}" style="left:${x}px;top:${y}px" data-act="topic" data-v="${t.id}" ${open[i] ? '' : 'disabled'} aria-label="${t.name}${open[i] ? s ? `, ${s} stars` : '' : ', locked'}"><span class="disc">${open[i] ? i + 1 : icon('lock')}</span><span class="name">${t.name}</span>${s ? `<span class="stars3">${[1, 2, 3].map(k => star(k <= s)).join('')}</span>` : ''}</button>`; }).join('') + `<span class="mapkanga">${Art.side()}${p.wear.pouch === 'joey' ? Art.kidside() : ''}</span>`;
      const k = $('.mapkanga', el), page = $('#page'); place(k, last); page.scrollTop = top(last);
      if (last !== here) setTimeout(() => { if (!k.isConnected || busy) return; page.scrollTo({ top:top(here), behavior:calm.matches ? 'auto' : 'smooth' }); calm.matches ? place(k, here) : bound(here, 4, 560); }, 500); };      // stop 1 is at the bottom, so open where Kanga is
    draw(); const ro = new ResizeObserver(() => el.isConnected ? draw() : ro.disconnect()); ro.observe(el);
  },
  lesson() { ask(); }, test() { tdraw(); let was = Date.now(); tick = setInterval(() => { const now = Date.now(), d = now - was; was = now; if ($('.over') || document.hidden || d > 5000) return; T.left -= d; if (T.left <= 0) { T.left = 0; T.late = true; return tfinish(); } clock(); if (Math.random() < .1) keep(); }, 1000); },
};

function daily() {
  const p = P(), old = p.missed.slice(0, 4), topics = LANDS[p.year].topics, rate = t => { const s = p.stat[t.id]; return s ? s[0] / s[1] : t.n < 4 ? .75 : 1.1; };
  const ids = [...topics].sort((a, b) => rate(a) - rate(b)).slice(0, 5).map(t => t.id), qs = mix([...old, ...lesson(ids, 10 - old.length)]); begin('daily', ids, 'Today’s ten', qs);
}

// ---- NAPLAN-style tests ----
const setup = { yr:[3, 3, 3, 3, 5, 5, 7, 7][P()?.year ?? 0], n:12 };
const clock = () => { const s = Math.ceil(T.left / 1000), c = $('#clock'); if (c) { c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; c.classList.toggle('low', s < 120); } };
const TOPT = (o, i, q, g, mark = '') => { const v = o.fig ? String(i) : o, on = g === v; return `<button data-act="topt" data-v="${esc(v)}" role="radio" aria-checked="${on}" class="${mark ? v === q.ans ? 'good' : on ? 'bad' : '' : ''}" ${mark ? 'disabled' : ''} ${o.fig ? `aria-label="Choice ${'ABCD'[i]}"` : ''}><span class="dot"></span>${o.fig ? Figs.draw(o.fig) : `<span>${esc(o)}</span>`}</button>`; };
const FIG = q => q.fig ? `<div class="figbox ${q.fig.k}">${Figs.draw(q.fig)}</div>` : '';
function tdraw() {
  ink?.end(); ink = null; clearTimeout(timer); const q = T.qs[T.i], g = T.got[T.i]; $('#tnow').textContent = `Question ${T.i + 1} of ${T.qs.length}`; clock();
  $('#strip').innerHTML = T.qs.map((_, i) => `<button data-act="tjump" data-v="${i}" class="${T.got[i] ? 'has' : ''} ${T.flag[i] ? 'flagged' : ''}" ${i === T.i ? 'aria-current="true"' : ''} aria-label="Question ${i + 1}${T.got[i] ? ', answered' : ''}${T.flag[i] ? ', flagged' : ''}">${i + 1}</button>`).join('');
  const cur = $('#strip [aria-current]'), st = $('#strip'); st.scrollLeft = cur.offsetLeft - st.clientWidth / 2 + 22;
  $('#tq').innerHTML = `<div class="tcol"><h1 class="ask">${esc(q.ask).replace(/ ([×÷+]) /g, "\u00a0$1\u00a0")}</h1>${q.more ? `<p>${esc(q.more)}</p>` : ''}${FIG(q)}</div><div class="tcol">${q.opts ? `<div class="topts ${q.opts[0].fig ? 'pics' : ''}" role="radiogroup" aria-label="Choices">${q.opts.map((o, i) => TOPT(o, i, q, g)).join('')}</div>` : `<div class="tans"><span>${q.before || ''}</span><output id="blank">${g ? pretty(g) : ''}</output><span>${q.unit || ''}</span></div>${S.keys ? KEYPAD().replace('data-v="ok">Check', 'data-v="ok">Next') : `<div class="pad" id="pad">${PAD(g ? 'Write again to change it' : 'Write your answer here')}</div>`}<p class="read" id="note" hidden></p><div class="tools"><button data-act="mode">${icon(S.keys ? 'pencil' : 'keys')}<span>${S.keys ? 'Write' : 'Keypad'}</span></button>${S.keys ? '' : `<button data-act="rub">${icon('rub')}<span>Rub out</span></button>`}</div>`}</div>`;
  if (!q.opts && !S.keys) ink = Ink($('#pad'), st => { clearTimeout(timer); timer = setTimeout(() => { const r = Reader.read(st, q.ans); const n = $('#note'); if (r.text && r.sure > .45) { n.hidden = true; tset(r.text); } else { n.hidden = false; n.textContent = 'I can’t read that yet. Rub it out and write it bigger.'; tset(''); } }, 420); }, () => { clearTimeout(timer); $('#pad').classList.add('used'); });
  typed = S.keys && g ? g : ''; $('#tback').disabled = !T.i; $('#tflag').setAttribute('aria-pressed', !!T.flag[T.i]); $('#tflag').textContent = T.flag[T.i] ? 'Flagged' : 'Flag it'; $('#tnext').textContent = T.i === T.qs.length - 1 ? 'Finish' : 'Next'; $('#tq').scrollTop = 0; keep();
}
const tset = v => { T.got[T.i] = v; const b = $('#blank'); if (b) b.textContent = pretty(v); $$('#strip button')[T.i].classList.toggle('has', !!v); keep(); };
function tgo(i) { if (i >= T.qs.length) { const left = T.qs.filter((_, k) => !T.got[k]).length, f = T.flag.filter(Boolean).length; return over(`<h2>Finish the test?</h2><p>${left ? `${left} question${left > 1 ? 's have' : ' has'} no answer.` : 'You answered every question.'}${f ? ` You flagged ${f}.` : ''}</p><button class="btn" data-act="tend">Finish and see my answers</button><button class="btn plain" data-act="close">Keep working</button>`); } T.i = Math.max(0, i); tdraw(); }
const ok = (q, g) => !!g && (q.opts ? g === q.ans : +g === +q.ans);
function tfinish() { const p = P(), n = T.qs.filter((q, i) => ok(q, T.got[i])).length, d = today(); T.right = n; T.won = n; p.coins += n; if (!p.days.includes(d)) p.days.push(d); p.tests = [{ yr:T.yr, n:T.qs.length, right:n, at:Date.now() }, ...p.tests].slice(0, 30); save(); disk.set(LIVE, null); go('review'); Sound.play('cheer'); }
function review() {
  const by = {}; T.qs.forEach((q, i) => { const s = by[q.strand] ??= [0, 0]; s[1]++; if (ok(q, T.got[i])) s[0]++; }); const n = T.qs.length;
  const show = (q, g) => !g ? 'No answer' : q.opts?.[0].fig ? `Choice ${'ABCD'[g]}` : `${q.before || ''}${pretty(g)}${q.unit ? ' ' + q.unit : ''}`;
  return `<main class="review"><section class="rtop">${Art.front({ mood:T.right / n > .5 ? 'cheer' : 'happy', pose:'cheer', wear:P().wear })}<div><h1>${T.right} of ${n} right</h1><p>${T.late ? 'The clock ran out, so the test stopped there. ' : ''}Year ${T.yr} practice test. You earned ${T.won} coins.</p><div class="bars2">${Object.entries(by).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).map(([k, [a, b]]) => `<div><span>${k}</span><i><u style="width:${pct(a, b)}%"></u></i><b>${a} of ${b}</b></div>`).join('')}</div><div class="btns"><button class="btn" data-act="retest">New Year ${T.yr} test</button><button class="btn plain" data-act="leave">Back to practice</button></div></div></section>
  <section class="rlist"><h2>Every answer, explained</h2>${T.qs.map((q, i) => { const y = ok(q, T.got[i]), g = T.got[i]; return `<details ${y ? '' : 'open'}><summary><span class="mark ${y ? 'yes' : 'no'}">${y ? icon('tick') : i + 1}</span><span>${esc(q.ask)}</span></summary><div class="rbody">${q.more ? `<p>${esc(q.more)}</p>` : ''}${FIG(q)}${q.opts?.[0].fig ? `<div class="topts pics">${q.opts.map((o, k) => TOPT(o, k, q, g, 'mark')).join('')}</div>` : ''}<p>Your answer: <b>${esc(show(q, g))}</b>${y ? '' : `<br>Right answer: <b class="ans">${esc(show(q, q.ans))}</b>`}</p><p>${esc(q.why)}</p></div></details>`; }).join('')}</section></main>`;
}

// ---- overlay ----
function over(html) { $('.over')?.remove(); const d = document.createElement('div'); d.className = 'over'; d.innerHTML = `<div class="card" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; app.append(d); $('.card', d).focus(); }
const pauseCard = back => `${Art.bust({ mood:'happy', wear:P().wear })}<h2>${back ? 'Keep going?' : 'Taking a break'}</h2><p>${L ? `${esc(L.title)}, question ${Math.min(L.i + 1, L.qs.length)} of ${L.qs.length}.` : `Year ${T.yr} practice test, question ${T.i + 1} of ${T.qs.length}. The clock has stopped.`}</p><button class="btn" data-act="resume">Keep going</button><button class="btn plain" data-act="set" data-v="sound">${S.sound ? 'Turn sound off' : 'Turn sound on'}</button><button class="btn plain" data-act="leave">Stop and leave</button>`;

// ---- taps ----
let sure = 0;
const press = v => {
  if (v === 'ok') { if (T) return tgo(T.i + 1); if (typed && state === 'ask') { const q = cur(); +typed === +q.ans ? good() : bad(typed); } else if (state === 'shown') next(); return; }
  if (L && state !== 'ask') return; if (v === 'back') typed = typed.slice(0, -1); else if (v === '-') typed = typed[0] === '-' ? typed.slice(1) : '-' + typed; else if (typed.replace(/\D/g, '').length < 6 && !(v === '.' && typed.includes('.'))) typed += v;
  if (T) tset(typed); else blank(typed, 'live'); Sound.play('tap');
};
const ACT = {
  year(v) { newYear = +v; $('#yname').textContent = YEARS[newYear]; $$('.years button').forEach((b, i) => b.setAttribute('aria-checked', i === newYear)); },
  start() { S.players.push(player($('#who').value.trim(), newYear)); S.active = S.players.length - 1; land = newYear; setup.yr = [3, 3, 3, 3, 5, 5, 7, 7][newYear]; save(); apply(); Sound.play('hop'); tab('journey'); },
  land(v) { land = Math.max(0, Math.min(LANDS.length - 1, land + +v)); go('journey'); },
  async topic(v, b) {
    Sound.play('tap'); const t = TOPICS[v];
    if (b.classList.contains('stop')) { if (busy) return; busy = true; Voice.wake(); try { if (!$('.mapkanga.go')) await bound(t.n, 2, 480); } finally { busy = false; } if (!b.isConnected) return; }      // Kanga gets there first
    stood = [t.land, t.n]; begin('topic', [v], t.name);
  },
  daily, again() { L.kind === 'daily' ? daily() : begin(L.kind, L.ids, L.title); },
  leave() { const to = L && L.kind === 'topic' ? 'journey' : 'practice'; if (L && to === 'journey') land = L.land; L = T = null; disk.set(LIVE, null); drop(); tab(to); },
  pause() { clearTimeout(timer); Voice.hush(); over(pauseCard()); }, close() { $('.over').remove(); }, resume() { $('.over').remove(); if (L && state === 'done') next(); else if (L && ink?.strokes.length) lift(ink.strokes); },
  say() { Voice.say(speech(cur()), true); }, rub() { clearTimeout(timer); if (T) { T.got[T.i] = ''; return tdraw(); } if (state === 'ask') { wipe(); blank(''); } }, mode() { S.keys = !S.keys; save(); if (T) return tdraw(); if (state !== 'ask') return; const m = miss; ask(); miss = m; },
  skip() { if (state === 'ask') reveal(); else if (state !== 'done') next(); }, next, key:press,
  opt(v, el) { if (state !== 'ask') return; v === cur().ans ? good(el) : bad(v, el); },
  wear(k) { const p = P(), w = Art.WEAR[k]; let msg; if (!p.own.includes(k)) { if (p.coins < w.cost) { msg = `You need ${w.cost - p.coins} more coins for the ${w.name.toLowerCase()}.`; Sound.play('thud'); $('#shopnote').textContent = msg; return; } p.coins -= w.cost; p.own.push(k); p.wear[w.slot] = k; Sound.play('coin'); msg = `${w.name} is yours!`; } else { if (p.wear[w.slot] === k) delete p.wear[w.slot]; else p.wear[w.slot] = k; Sound.play('tap'); } save(); const y = $('#page').scrollTop, s = $('.shop').scrollTop; go('kanga'); $('#page').scrollTop = y; $('.shop').scrollTop = s; $('#shopnote').textContent = msg || ''; $(`[data-v="${k}"]`).focus({ preventScroll:true }); },
  player(v) { S.active = +v; land = P().year; setup.yr = [3, 3, 3, 3, 5, 5, 7, 7][land]; save(); apply(); go('grownups'); }, addplayer() { S.players.push(player('', P().year)); ACT.player(S.players.length - 1); $('#pname').focus(); },
  setyear(v) { P().year = land = +v; setup.yr = [3, 3, 3, 3, 5, 5, 7, 7][land]; save(); go('grownups'); },
  set(k, el) { if (k === 'voice') P().voice = !P().voice; else S[k] = !S[k]; save(); apply(); if ($('.over')) el.textContent = S.sound ? 'Turn sound off' : 'Turn sound on'; else { el.setAttribute('aria-checked', !!(k === 'voice' ? P().voice : S[k])); } Sound.play('tap'); },
  wipe(_, el) { if (Date.now() - sure > 5000) { sure = Date.now(); el.classList.add('danger'); el.textContent = 'Tap again to remove for good'; return; } sure = 0; S.players.splice(S.active, 1); S.active = 0; land = P()?.year ?? 0; save(); apply(); P() ? go('grownups') : go('welcome'); },
  tyr(v) { setup.yr = +v; const y = $('#page').scrollTop; go('practice'); $('#page').scrollTop = y; }, tn(v) { setup.n = +v; const y = $('#page').scrollTop; go('practice'); $('#page').scrollTop = y; },
  test() { L = null; const n = setup.n; T = { yr:setup.yr, qs:Naplan.test(setup.yr, n), i:0, got:[], flag:[], left:(n === 12 ? 15 : 40) * 60000, who:P().id }; keep(); go('test'); },
  retest() { const { yr, qs } = T; setup.yr = yr; setup.n = qs.length; ACT.test(); }, topt(v) { T.got[T.i] = v; Sound.play('tap'); tdraw(); }, tgo(v) { tgo(T.i + +v); }, tjump(v) { tgo(+v); }, flag() { T.flag[T.i] = !T.flag[T.i]; tdraw(); }, tend() { tfinish(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b.dataset.v, b); });
document.addEventListener('input', e => { if (e.target.id === 'pname') { P().name = e.target.value.trim(); save(); $(`.chips [data-v="${S.active}"]`).firstChild.textContent = P().name || `Player ${S.active + 1}`; } });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT/.test(e.target.tagName)) { if (e.key === 'Enter' && e.target.id === 'who') ACT.start(); return; }
  if ($('.over')) { if (e.key === 'Escape') $('.over [data-act=resume], .over [data-act=close]')?.click(); return; }
  const q = view === 'lesson' ? cur() : view === 'test' ? T.qs[T.i] : null; if (!q || q.opts) return;
  const k = e.key === 'Backspace' ? 'back' : e.key === 'Enter' && e.target.tagName !== 'BUTTON' ? 'ok' : /^[\d.-]$/.test(e.key) ? e.key : ''; if (k) { e.preventDefault(); press(k); }
});
addEventListener('hashchange', route);
document.addEventListener('visibilitychange', () => { if (document.hidden) { Voice.hush(); keepNow(); } });
const keepNow = () => { if (view === 'lesson' || view === 'test') keep(); };

// ---- start ----
apply();
{ const live = disk.get(LIVE), fresh = live && Date.now() - live.at < 6 * 3600e3 && P() && (live.L || live.T).who === P().id;
  if (fresh && live.T) { T = live.T; go('test'); over(pauseCard(true)); }
  else if (fresh && live.L.i < live.L.qs.length) { L = live.L; if (L.res.length > L.i) L.i = L.res.length; if (L.i < L.qs.length) { go('lesson'); over(pauseCard(true)); } else finish(); }
  else route(); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
