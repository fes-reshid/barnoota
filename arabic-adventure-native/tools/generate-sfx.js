/* eslint-env node */
// Renders the web app's oscillator beeps (playTap/playRight/playWrong/playWin
// in arabic-adventure.html) to WAV files, since React Native has no WebAudio.
const fs = require('fs');
const path = require('path');

const RATE = 22050;
const RAW = path.join(__dirname, '../android/app/src/main/res/raw');

const WAVES = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  triangle: (p) => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5),
  sawtooth: (p) => 2 * (p % 1) - 1,
};

// notes: [frequency, start seconds, duration seconds, wave]
const SOUNDS = {
  sfx_tap: [[430, 0, 0.07, 'triangle']],
  sfx_right: [[660, 0, 0.12, 'sine'], [880, 0.09, 0.16, 'sine']],
  sfx_wrong: [[180, 0, 0.2, 'sawtooth']],
  sfx_win: [523, 659, 784, 1047].map((f, i) => [f, i * 0.14, 0.2, 'sine']),
};

for (const [name, notes] of Object.entries(SOUNDS)) {
  const length = Math.max(...notes.map(([, start, dur]) => start + dur)) + 0.05;
  const samples = new Float64Array(Math.ceil(length * RATE));
  for (const [freq, start, dur, wave] of notes) {
    const first = Math.round(start * RATE);
    const count = Math.round(dur * RATE);
    for (let i = 0; i < count; i += 1) {
      const t = i / RATE;
      const attack = Math.min(1, t / 0.004);
      samples[first + i] += 0.3 * attack * (0.01 ** (t / dur)) * WAVES[wave](freq * t);
    }
  }
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(RAW, `${name}.wav`), Buffer.concat([head, data]));
}
