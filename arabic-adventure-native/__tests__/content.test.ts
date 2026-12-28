import fs from 'fs';
import path from 'path';
import { AUDIO_MANIFEST } from '../src/audio/manifest';
import { CELL_SIZE, GLYPHS, PAD_SIZE } from '../src/data/glyphs';
import { MAPS, NODES } from '../src/data/nodes';
import { GROUPS, LETTERS, STORIES, VOCAB_MODULES } from '../src/data/world1';
import { WORD_ART } from '../src/data/words';
import { MAP_H, MAP_W, pointAt, SCENES, stoneFrac } from '../src/map/road';
import { arabicGraphemes } from '../src/util';

const RAW = path.join(__dirname, '../android/app/src/main/res/raw');
const vocab = Object.values(VOCAB_MODULES).flatMap((m) => m.words);

test('matches the web app curriculum', () => {
  const win: Record<string, any> = {};
  // eslint-disable-next-line no-new-func
  new Function('window', fs.readFileSync(path.join(__dirname, '../../data/arabic-adventure-world1.js'), 'utf8'))(win);
  const web = win.ARABIC_ADVENTURE_WORLD1;
  const plain = (x: unknown) => JSON.parse(JSON.stringify(x));
  expect(plain(LETTERS)).toEqual(plain(web.letters).map((l: any) => expect.objectContaining({
    letter: l.letter, name: l.name, translit: l.translit, word: l.word, english: l.english,
  })));
  expect(plain(GROUPS).map((g: any) => [g.id, g.title, g.letters, g.vocabModule, g.storyAfter]))
    .toEqual(plain(web.groups).map((g: any) => [g.id, g.title, g.letters, g.vocabModule, g.storyAfter]));
  Object.entries<any>(web.vocabModules).forEach(([key, m]) => {
    expect(VOCAB_MODULES[key].words.map((w) => [w.word, w.english])).toEqual(m.words.map((w: any) => [w.word, w.english]));
  });
  Object.entries<any>(web.stories).forEach(([key, s]) => {
    expect(STORIES[key].pages.map((p) => p.text)).toEqual(s.pages.map((p: any) => p.text));
  });
});

test('every spoken line has a clip on disk', () => {
  const arabic = [
    ...LETTERS.flatMap((l) => [l.letter, l.word]),
    ...vocab.map((w) => w.word),
    ...Object.values(STORIES).flatMap((s) => s.pages.map((p) => p.text)),
  ];
  expect(arabic.filter((t) => !AUDIO_MANIFEST.ar[t])).toEqual([]);
  expect(vocab.map((w) => w.english).filter((t) => !AUDIO_MANIFEST.en[t])).toEqual([]);
  const files = [...Object.values(AUDIO_MANIFEST.ar), ...Object.values(AUDIO_MANIFEST.en)];
  expect(files.filter((f) => !/^[a-z][a-z0-9_]*$/.test(f) || !fs.existsSync(path.join(RAW, `${f}.mp3`)))).toEqual([]);
  ['tap', 'right', 'wrong', 'win'].forEach((s) => expect(fs.existsSync(path.join(RAW, `sfx_${s}.wav`))).toBe(true));
});

test('every letter has a traceable outline', () => {
  const max = (PAD_SIZE / CELL_SIZE) ** 2;
  LETTERS.forEach((l) => {
    expect(GLYPHS[l.letter].d.startsWith('M')).toBe(true);
    expect(GLYPHS[l.letter].cells.length).toBeGreaterThan(100);
    expect(Math.max(...GLYPHS[l.letter].cells)).toBeLessThan(max);
  });
});

test('every letter word is drawn with one piece per letter', () => {
  LETTERS.forEach((l) => {
    expect(WORD_ART[l.word].parts).toHaveLength(arabicGraphemes(l.word).length);
    expect(WORD_ART[l.word].parts.every((d) => d.startsWith('M'))).toBe(true);
  });
});

test('maps cover every node once and have a scene', () => {
  expect(MAPS[0].from).toBe(0);
  MAPS.slice(1).forEach((m, i) => expect(m.from).toBe(MAPS[i].to));
  expect(MAPS[MAPS.length - 1].to).toBe(NODES.length);
  MAPS.forEach((m) => expect(SCENES[m.group.id]).toBeDefined());
});

test('stones sit on the road, inside the picture and clear of each other', () => {
  expect(pointAt(0)).toEqual({ x: 70, y: 545 });
  expect(pointAt(1).x).toBeCloseTo(940);
  MAPS.forEach((m) => {
    const n = m.to - m.from;
    const pts = Array.from({ length: n }, (_, i) => pointAt(stoneFrac(i, n)));
    pts.forEach((p, i) => {
      expect(p.x > 0 && p.x < MAP_W && p.y > 0 && p.y < MAP_H).toBe(true);
      if (i) expect(Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y)).toBeGreaterThan(124);
    });
  });
});

test('splitting words into letters keeps harakat attached', () => {
  expect(arabicGraphemes('بُرْتُقَالَةٌ')).toEqual(['بُ', 'رْ', 'تُ', 'قَ', 'ا', 'لَ', 'ةٌ']);
  expect(arabicGraphemes('سَبُّورَةٌ')).toEqual(['سَ', 'بُّ', 'و', 'رَ', 'ةٌ']);
  [...vocab, ...LETTERS].forEach((w) => expect(arabicGraphemes(w.word).join('')).toBe(w.word));
});
