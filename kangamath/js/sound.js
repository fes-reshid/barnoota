// Sounds and speech. All sounds are made in the browser; there are no sound files.
{
let ac; const Sound = { on:(() => { try { return JSON.parse(localStorage.getItem('kangamath.v1')).sound !== false; } catch { return true; } })() };
const tone = (f0, f1, t, dur, type = 'sine', vol = .16) => { const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + dur); };
const FX = { tap:() => tone(520, 420, 0, .06), hop:() => { tone(180, 520, 0, .16, 'triangle', .22); tone(520, 210, .16, .18, 'triangle', .16); }, thud:() => tone(190, 90, 0, .2, 'triangle', .2), coin:() => { tone(880, 900, 0, .07); tone(1320, 1330, .07, .14); }, cheer:() => [0, .13, .26].forEach((t, i) => tone([240, 300, 380][i], [600, 720, 900][i], t, .2, 'triangle', .18)) };
// Phones only let a page make sound after a tap, so every tap wakes the sound up again.
const wake = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch {} return !!ac; };
Sound.play = k => { if (!Sound.on || !wake()) return; try { FX[k](); } catch {} };
Sound.awake = () => wake() && ac.state === 'running';

// The KangaMath tune: a bouncy marimba over a boing for each of Kanga's hops. Notes are steps from middle C.
const HOP = .78, hz = n => 261.63 * 2 ** (n / 12), TUNE = [[7, 0, 4, 7], [9, 0, 7, 4], [5, 0, 9, 12], [7, 0, 4, 2]], END = [[0, 4], [.13, 7], [.26, 12], [.39, 16], [.65, 12], [.78, 19]];
let band = null;
const note = (out, at, n, dur, type, vol) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(n); v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(vol, at + .012); v.gain.exponentialRampToValueAtTime(.0001, at + dur); o.connect(v).connect(out); o.start(at); o.stop(at + dur + .02); };
const marimba = (out, at, n, vol = .2) => { note(out, at, n, .34, 'sine', vol); note(out, at, n + 24, .09, 'sine', vol * .35); };
const boing = (out, at, a, b, vol = .22) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(a, at); o.frequency.exponentialRampToValueAtTime(b, at + .17); v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.0001, at + .24); o.connect(v).connect(out); o.start(at); o.stop(at + .26); };
// Start the tune so that its first beat falls "wait" seconds from now, when Kanga lands.
Sound.tune = (wait = 0) => {
  if (!Sound.on || band || !Sound.awake()) return; const out = ac.createGain(); out.gain.value = 1.4; out.connect(ac.destination); let bar = 0, next = ac.currentTime + Math.max(.03, wait);
  const fill = () => { while (next < ac.currentTime + 1) { const t = TUNE[bar % 4]; boing(out, next, 150, 330); t.forEach((n, i) => (i !== 1 || bar % 2) && marimba(out, next + i * HOP / 4, n)); if (bar % 4 === 3) marimba(out, next + HOP * .875, 5); next += HOP; bar++; } };
  fill(); band = { out, timer:setInterval(fill, 250) };
};
// Stop the tune, or play its happy ending.
Sound.hush = () => { if (!band) return; clearInterval(band.timer); band.out.gain.setTargetAtTime(0, ac.currentTime, .04); const o = band.out; setTimeout(() => o.disconnect(), 400); band = null; };
Sound.finale = () => { Sound.hush(); if (!Sound.on || !wake()) return; const out = ac.createGain(), go = () => { const t = ac.currentTime + .04; boing(out, t, 160, 520, .3); END.forEach(([d, n]) => marimba(out, t + .1 + d, n, .24)); [0, 7, 12].forEach(n => note(out, t + .9, n, 1.1, 'triangle', .07)); }; out.gain.value = 1.4; out.connect(ac.destination); ac.state === 'running' ? go() : ac.resume().then(go, () => {}); };

const Voice = { on:true, can:'speechSynthesis' in window };
Voice.say = (t, force) => { if (!Voice.can || (!Voice.on && !force)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices(); u.lang = 'en-AU'; u.voice = vs.find(v => /en.AU/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; u.rate = .9; speechSynthesis.speak(u); } catch {} };
Voice.wake = () => { if (Voice.can && Voice.on) try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch {} };      // phones only allow speech that begins with a tap
Voice.hush = () => { try { speechSynthesis.cancel(); } catch {} };
Object.assign(window, { Sound, Voice });
}
