// Writing surface, sounds and voice.
{
// Ink(host, onLift) : draws on a canvas that fills host; onLift(strokes) runs each time the pen comes up.
function Ink(host, onLift, onDown) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.className = 'ink'; host.prepend(cv);
  let strokes = [], cur = null, id = null, penSeen = false, colour = '#3a1f1a', dead = false;
  const width = () => Math.max(7, Math.min(14, Math.min(cv.clientWidth, cv.clientHeight) / 24));
  function line(s) {
    g.beginPath(); g.moveTo(...s[0]);
    if (s.length < 3) g.lineTo(s.at(-1)[0] + .1, s.at(-1)[1]);
    else { for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(s[i][0], s[i][1], (s[i][0] + s[i+1][0]) / 2, (s[i][1] + s[i+1][1]) / 2); g.lineTo(...s.at(-1)); }
    g.stroke();
  }
  function paint() { const r = window.devicePixelRatio || 1; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.lineCap = g.lineJoin = 'round'; g.lineWidth = width(); g.strokeStyle = colour; strokes.forEach(line); }
  const size = () => { const r = window.devicePixelRatio || 1, w = Math.round(host.clientWidth * r), h = Math.round(host.clientHeight * r); if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; paint(); } };
  const ro = new ResizeObserver(size); ro.observe(host); size();
  const at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * (cv.clientWidth / b.width || 1), (e.clientY - b.top) * (cv.clientHeight / b.height || 1)]; };
  cv.addEventListener('pointerdown', e => {
    if (dead || id !== null || e.button > 0) return; if (e.pointerType === 'pen') penSeen = true; else if (penSeen && e.pointerType === 'touch') return;   // a resting palm
    e.preventDefault(); id = e.pointerId; try { cv.setPointerCapture(id); } catch {} cur = [at(e)]; strokes.push(cur); onDown?.(); paint();
  });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(m), q = cur.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5) cur.push(p); } paint(); });
  const up = e => { if (e.pointerId !== id) return; id = null; cur = null; if (!dead) onLift(strokes); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, e => e.preventDefault(), { passive:false });
  return { get strokes() { return strokes; }, clear() { strokes = []; paint(); }, colour(c) { colour = c; paint(); }, stop() { dead = true; }, end() { dead = true; ro.disconnect(); } };
}

// Short effects made on the spot; there is no music.
let ac; const Sound = { on:true };
const tone = (f0, f1, t, dur, type = 'sine', vol = .16) => { const o = ac.createOscillator(), v = ac.createGain(), at = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(v).connect(ac.destination); o.start(at); o.stop(at + dur); };
const FX = { tap:() => tone(520, 420, 0, .06), hop:() => { tone(180, 520, 0, .16, 'triangle', .22); tone(520, 210, .16, .18, 'triangle', .16); }, thud:() => tone(190, 90, 0, .2, 'triangle', .2), coin:() => { tone(880, 900, 0, .07); tone(1320, 1330, .07, .14); }, cheer:() => [0, .13, .26].forEach((t, i) => tone([240, 300, 380][i], [600, 720, 900][i], t, .2, 'triangle', .18)) };
Sound.play = k => { if (!Sound.on) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); FX[k](); } catch {} };

const Voice = { on:true, can:'speechSynthesis' in window };
Voice.say = (t, force) => { if (!Voice.can || (!Voice.on && !force)) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t), vs = speechSynthesis.getVoices(); u.lang = 'en-AU'; u.voice = vs.find(v => /en.AU/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null; u.rate = .9; speechSynthesis.speak(u); } catch {} };
Voice.wake = () => { if (Voice.can && Voice.on) try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch {} };      // phones only allow speech that begins with a tap
Voice.hush = () => { try { speechSynthesis.cancel(); } catch {} };
Object.assign(window, { Ink, Sound, Voice });
}
