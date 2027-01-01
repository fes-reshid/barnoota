// Sounds and the narrator. Every sound is a recording from sound/: effects (soft landings, glints, clapping), lines (welcome and
// praise), numbers, and one file for each school year. tools/voice/ makes them. There is no music.
{
const VERSION = 1;      // raise this when a recording changes, so that phones fetch the new files
const AC = window.AudioContext || window.webkitAudioContext; let ac, soft;      // soft: the effects, turned down while the narrator speaks
const Sound = { on:(() => { try { return JSON.parse(localStorage.getItem('kangamath.v1')).sound !== false; } catch { return true; } })() };
const make = () => { if (!ac && AC) { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac = new AC(); soft = ac.createGain(); soft.connect(ac.destination); } return !!ac; };      // 'playback': an iPhone on silent still reads to a child who taps Play
// Phones only let a page make sound after a tap, so every tap wakes the sound up again.
const wake = () => { try { if (make() && ac.state !== 'running') ac.resume().catch(() => {}); } catch {} return !!ac; };

// ---- sound files ----
// Each file is an MP3 of many short recordings. Its opening tag lists them: { name:[first byte, bytes, samples] }.
// Files are kept on the device after the first time, so the narrator works with no internet and is ready at once.
const files = {}, early = {}, away = new Set, link = name => `sound/${name}.mp3?v=${VERSION}`, fetched = async name => {
  const url = link(name); let shelf;
  try { shelf = await caches.open('kangamath-sound'); const kept = await shelf.match(url); if (kept) return kept.arrayBuffer(); } catch {}
  away.add(name); const r = await fetch(url); if (!r.ok) throw Error(`${url} ${r.status}`);      // not on the device yet
  if (shelf) { const copy = r.clone(); shelf.keys().then(ks => Promise.all(ks.filter(k => k.url.includes(`/sound/${name}.mp3`)).map(k => shelf.delete(k)))).then(() => shelf.put(url, copy)).catch(() => {}); }
  return r.arrayBuffer();
};
const contents = (u, part) => { const end = 10 + [6, 7, 8, 9].reduce((n, i) => n << 7 | u[i], 0), tag = new TextDecoder().decode(u.subarray(10, end)); return { ...JSON.parse(tag.slice(tag.indexOf('{'))), heard:new Map, part:(at, n) => part(end + at, end + at + n) }; };
const open = name => files[name] ??= fetched(name).then(b => { const u = new Uint8Array(b); return contents(u, async (a, z) => u.subarray(a, z)); }).catch(e => { delete files[name]; throw e; });
// The first time, a year's file takes a while to arrive. Until then, fetch its list and just the recordings that are needed.
const some = async (name, a, z) => { const r = await fetch(link(name), { headers:{ Range:`bytes=${a}-${z - 1}` } }); if (r.status !== 206) { r.body?.cancel(); throw Error('no parts'); } return new Uint8Array(await r.arrayBuffer()); };
const glance = name => early[name] ??= some(name, 0, 65536).then(u => contents(u, (a, z) => some(name, a, z))).catch(e => { delete early[name]; throw e; });
const soonest = name => Promise.any([open(name), new Promise(ok => setTimeout(ok, 250)).then(() => away.has(name) ? glance(name) : open(name))]);
const decode = (f, k) => {
  if (!f.heard.has(k)) { f.heard.set(k, f.part(...f.clips[k]).then(x => { const d = new Uint8Array(x.length + 10); d.set([73, 68, 51, 3]); d.set(x, 10); make(); return new Promise((ok, no) => { ac.decodeAudioData(d.buffer, ok, no)?.catch?.(() => {}); }); })); f.heard.get(k).catch(() => f.heard.delete(k)); if (f.heard.size > 60) f.heard.delete(f.heard.keys().next().value); }
  return f.heard.get(k);
};
// MP3 decoders start a little late, and not all by the same amount. The first recording, "-", is a tick exactly in the middle, so it shows how late this one is.
const lateness = f => f.late ??= decode(f, '-').then(b => { const d = b.getChannelData(0); let m = 0; for (let i = 1; i < d.length; i++) if (Math.abs(d[i]) > Math.abs(d[m])) m = i; return Math.max(0, m / b.sampleRate - f.clips['-'][2] / f.rate / 2); });
const take = async (f, k) => ({ buf:await decode(f, k), late:await lateness(f), secs:f.clips[k][2] / f.rate });
const start = (c, to, at, rate = 1) => { const s = ac.createBufferSource(); s.buffer = c.buf; s.playbackRate.value = rate; s.connect(to); s.start(at, c.late, c.secs); return s; };

// ---- effects ----
const fx = {}; Sound.ready = open('effects').then(async f => { for (const k in f.clips) if (k !== '-') fx[k] = await take(f, k); });
Sound.play = (k, wait = 0) => { if (!Sound.on || !wake() || !fx[k]) return; try { start(fx[k], soft, ac.currentTime + wait, .97 + Math.random() * .06); } catch {} };      // never quite the same twice
Sound.awake = () => wake() && ac.state === 'running';
// Kanga and the joey hopping along: soft landings in step with their feet, "wait" seconds from now, fading out after a while.
let feet = null;
Sound.steps = wait => {
  if (!Sound.on || feet || !fx.land || !Sound.awake()) return; const g = ac.createGain(), t0 = ac.currentTime + wait; g.connect(soft); g.gain.setValueAtTime(1, t0 + 6); g.gain.linearRampToValueAtTime(0, t0 + 10);
  const walk = [['hop', .04, .78], ['land', .7, .78], ['pat', .46, .52]].map(([k, at, every]) => ({ k, every, next:t0 + at }));
  const fill = () => { for (const w of walk) while (w.next < ac.currentTime + 1 && w.next < t0 + 10) { if (w.next > ac.currentTime) start(fx[w.k], g, w.next, .95 + Math.random() * .1); w.next += w.every; } };
  fill(); feet = { g, timer:setInterval(fill, 250) };
};
Sound.hush = () => { if (!feet) return; clearInterval(feet.timer); feet.g.gain.cancelScheduledValues(0); feet.g.gain.setTargetAtTime(0, ac.currentTime, .05); feet = null; };

// ---- the narrator ----
const LAP = .03;      // recordings that are joined inside a sentence fade into each other for this long. tools/voice/speak.py cuts them to fit
const Voice = { on:true, can:!!AC || 'speechSynthesis' in window }; let turn = 0, talk = null;
Voice.hush = () => {
  turn++; if (talk) { const t = ac.currentTime; talk.g.gain.setTargetAtTime(0, t, .02); talk.list.forEach(s => s.stop(t + .15)); soft.gain.cancelScheduledValues(0); soft.gain.setTargetAtTime(1, t, .1); talk = null; }
  try { if (speechSynthesis.speaking) speechSynthesis.cancel(); } catch {}
};
const speak = async (list, find, wait) => {
  const me = turn, got = await Promise.all(list.map(({ key }) => take(find(key), key))); if (me !== turn) return;
  const g = ac.createGain(); g.connect(ac.destination); let t = ac.currentTime + .05 + wait; soft.gain.setTargetAtTime(.35, t - .05, .03); talk = { g, list:[] };
  got.forEach((c, i) => { talk.list.push(start(c, g, t)); t += c.secs + (list[i].pause || -LAP); }); soft.gain.setTargetAtTime(1, t, .15);
};
const phone = t => { try { const u = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices(); u.lang = 'en-AU'; u.voice = vs.find(v => /en.AU/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; u.rate = .9; speechSynthesis.speak(u); } catch {} };
const parts = land => land ? [`year-${land}`, 'numbers'] : ['year-0'];      // Foundation's few numbers are in its own file
const soon = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, 'slow'))]);
// Read a question or a hint. "land" is its school year. The phone's own voice only steps in if the recordings can't be fetched.
Voice.say = async (text, land, { force, wait = 0 } = {}) => {
  if (!Voice.on && !force) return; Voice.hush(); const me = turn;
  try { if (!wake()) throw 0; const from = await soon(Promise.all(parts(land).map(soonest)), 9000); if (me !== turn) return; const find = k => from.find(f => k in f.clips), list = Say.pieces(text, find); if (!list) throw 0; await speak(list, find, wait); }
  catch { if (me === turn) phone(text); }
};
// Say one of the set lines: the welcome, praise, or the words on the finish screen.
Voice.line = async (text, wait = 0) => { Voice.hush(); const me = turn; try { if (wake()) { const f = await open('lines'); if (me === turn) await speak(text.match(/[^.!?]+[.!?]/g).map(s => ({ key:s.trim(), pause:.25 })).filter(c => c.key in f.clips), () => f, wait); } } catch {} };
// Fetch a year's recordings ahead of time, once the pictures are in.
Voice.ready = land => { const go = () => parts(land).forEach(n => open(n).catch(() => {})); document.readyState === 'complete' ? go() : addEventListener('load', go, { once:true }); };
open('lines').catch(() => {}); Sound.ready.catch(() => {});
Object.assign(window, { Sound, Voice });
}
