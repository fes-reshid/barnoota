import React, { useRef, useState } from 'react';
import { speakArabic } from '../audio';
import { LessonShell } from '../components/LessonShell';
import { NODES } from '../data/nodes';
import { completeNode, logLesson } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import type { LessonProps } from './types';
import {
  ColourStep, FindStep, HuntGame, ListenStep, MatchStep, MeetStep, MemoryGame, PopGame, TraceStep, WordStep,
} from './steps';

const GAMES = [HuntGame, MemoryGame, PopGame];

const STEPS = [
  { icon: '👀', label: 'Meet', Step: MeetStep, scroll: true },
  { icon: '🔊', label: 'Listen', Step: ListenStep, scroll: true },
  { icon: '🔎', label: 'Find', Step: FindStep, scroll: true },
  { icon: '✍️', label: 'Trace', Step: TraceStep, scroll: false },
  { icon: '🧩', label: 'Match', Step: MatchStep, scroll: false },
  { icon: '🎨', label: 'Colour', Step: ColourStep, scroll: false },
  { icon: '🎮', label: 'Play', Step: null, scroll: true },
  { icon: '📖', label: 'Word', Step: WordStep, scroll: true },
];

export function LetterLesson({ nodeIndex, onExit, onReward }: LessonProps) {
  const node = NODES[nodeIndex];
  const letter = node.letter!;
  const { profile, update } = useProfile();
  const [step, setStep] = useState(() => Math.min(profile.nodeStepProgress[node.id] || 0, STEPS.length - 1));
  const mistakes = useRef(0);

  const nthLetter = NODES.slice(0, nodeIndex).filter((n) => n.type === 'letter').length;
  const Step = STEPS[step].Step ?? GAMES[nthLetter % GAMES.length];

  const next = () => {
    if (step + 1 < STEPS.length) {
      update((p) => { p.nodeStepProgress[node.id] = step + 1; });
      setStep(step + 1);
      return;
    }
    const stars = mistakes.current === 0 ? 3 : mistakes.current <= 2 ? 2 : 1;
    const coins = 5 + stars;
    const certMap = update((p) => { logLesson(p, letter); return completeNode(p, nodeIndex, stars, coins); });
    onReward({ title: 'Great job!', subtitle: `You finished ${letter.translit}`, stars, coins, letter: letter.letter, certMap });
  };

  return (
    <LessonShell
      title={`${letter.letter}  ·  ${letter.translit}`}
      progress={step / STEPS.length}
      steps={STEPS}
      stepIndex={step}
      scroll={STEPS[step].scroll}
      onExit={onExit}
      onReplay={() => speakArabic(letter.letter)}
    >
      <Step key={step} letter={letter} onNext={next} onMistake={() => { mistakes.current += 1; }} />
    </LessonShell>
  );
}
