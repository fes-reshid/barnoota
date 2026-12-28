import type { Option } from '../components/ChoiceGrid';
import { Letter, LETTERS } from '../data/world1';
import { shuffle } from '../util';

export type QuestionKind = 'find' | 'listen' | 'word' | 'name';
export interface Question { letter: Letter; kind: QuestionKind; options: Option[] }

const KINDS: QuestionKind[] = ['find', 'listen', 'word', 'name'];

function optionsFor(letter: Letter, kind: QuestionKind): Option[] {
  let pool = shuffle(LETTERS.filter((l) => l.letter !== letter.letter));
  if (kind === 'name') {
    // ح and ه are both written "Ha", so a name may only be offered once.
    pool = pool.filter((l, i) => l.translit !== letter.translit && pool.findIndex((o) => o.translit === l.translit) === i);
  }
  return shuffle([letter, ...pool.slice(0, kind === 'find' ? 3 : 2)]).map((l) => {
    const base = { key: l.letter, correct: l.letter === letter.letter };
    if (kind === 'word') return { ...base, emoji: l.emoji, alt: l.english };
    if (kind === 'name') return { ...base, label: l.translit };
    return { ...base, arabic: l.letter };
  });
}

export function buildQuestions(pool: Letter[], count: number): Question[] {
  // Every letter comes up before any repeats.
  const order: Letter[] = [];
  while (order.length < count) order.push(...shuffle(pool));
  return order.slice(0, count).map((letter, i) => {
    const kind = KINDS[i % KINDS.length];
    return { letter, kind, options: optionsFor(letter, kind) };
  });
}
