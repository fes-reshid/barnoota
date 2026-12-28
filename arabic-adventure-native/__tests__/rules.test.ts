import { GLYPHS } from '../src/data/glyphs';
import { MAPS, NODES } from '../src/data/nodes';
import { LETTER_BY_CH, LETTERS } from '../src/data/world1';
import { coverSegment } from '../src/lesson/coverage';
import { buildQuestions } from '../src/lesson/questions';
import { mixUp } from '../src/lesson/VocabLesson';
import {
  bumpSkill, completeNode, defaultProfile, ensureCertRecord, nodeStatus, normalizeProfile, recommendation, touchStreak,
} from '../src/state/profile';

test('finishing the current node unlocks the next', () => {
  const p = defaultProfile('A');
  expect(completeNode(p, 0, 2, 7)).toBeNull();
  expect([p.unlockedIndex, p.coins, p.stars[NODES[0].id]]).toEqual([1, 7, 2]);
});

test('replaying a finished lesson never skips ahead or lowers stars', () => {
  const p = defaultProfile('A');
  completeNode(p, 0, 3, 8);
  expect(completeNode(p, 0, 1, 6)).toBeNull();
  expect([p.unlockedIndex, p.stars[NODES[0].id]]).toEqual([1, 3]);
  expect(nodeStatus(p, 2)).toBe('locked');
});

test('the last node of a map offers that map’s certificate, once', () => {
  const p = defaultProfile('A');
  const last = MAPS[0].to - 1;
  p.unlockedIndex = last;
  expect(completeNode(p, last, 3, 10)).toBe(0);
  expect(completeNode(p, last, 3, 10)).toBeNull();
});

test('streak counts consecutive days, across a month end', () => {
  const p = defaultProfile('A');
  touchStreak(p, new Date(2026, 0, 31));
  touchStreak(p, new Date(2026, 0, 31));
  expect(p.streak).toBe(1);
  touchStreak(p, new Date(2026, 1, 1));
  expect(p.streak).toBe(2);
  touchStreak(p, new Date(2026, 1, 3));
  expect(p.streak).toBe(1);
});

test('older or damaged saves still load', () => {
  expect(normalizeProfile({ name: 'Zed', unlockedIndex: 4, stars: null, coins: 'x' }))
    .toEqual({ ...defaultProfile('Zed'), unlockedIndex: 4 });
  expect(normalizeProfile('nonsense').unlockedIndex).toBe(0);
});

test('a certificate keeps its first date and ID', () => {
  const p = defaultProfile('A');
  ensureCertRecord(p, 0, new Date(2026, 4, 9));
  const first = { ...p.certRecords[0] };
  ensureCertRecord(p, 0, new Date(2027, 1, 1));
  expect(p.certRecords[0]).toEqual(first);
  expect(first.date).toBe('2026-05-09');
});

test('the parent tip names the weakest skill', () => {
  const p = defaultProfile('A');
  bumpSkill(p, LETTERS[1], 'recognition', true);
  expect(recommendation(p)).toContain('Ba');
});

test('tracing the whole letter covers it, a corner dot does not', () => {
  const { cells } = GLYPHS['ب'];
  const covered = new Set<number>();
  coverSegment(cells, covered, 2, 2, 2, 2, 12);
  expect(covered.size).toBe(0);
  for (let y = 0; y <= 280; y += 20) coverSegment(cells, covered, 0, y, 280, y, 12);
  expect(covered.size).toBe(cells.length);
});

test('quiz questions always have one right answer and no look-alike names', () => {
  for (let i = 0; i < 200; i += 1) {
    buildQuestions([LETTER_BY_CH['ح'], LETTER_BY_CH['ه'], ...LETTERS.slice(0, 3)], 8).forEach((q) => {
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(q.options).toHaveLength(q.kind === 'find' ? 4 : 3);
      if (q.kind === 'name') expect(new Set(q.options.map((o) => o.label)).size).toBe(3);
    });
  }
});

test('scrambled words never start solved', () => {
  for (let i = 0; i < 100; i += 1) expect(mixUp(['a', 'b', 'a']).join('')).not.toBe('aba');
  expect(mixUp(['a', 'a'])).toEqual(['a', 'a']);
});
