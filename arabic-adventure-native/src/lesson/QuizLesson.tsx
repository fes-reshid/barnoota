import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { speakArabic } from '../audio';
import { ChoiceGrid } from '../components/ChoiceGrid';
import { LessonShell } from '../components/LessonShell';
import { Ar, BigButton, H } from '../components/ui';
import { NODES } from '../data/nodes';
import { LETTER_BY_CH, LETTERS } from '../data/world1';
import { completeNode } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { C } from '../theme';
import { sample } from '../util';
import { buildQuestions } from './questions';
import type { LessonProps } from './types';
import { useScaled } from '../zoom';

const PROMPT = {
  find: 'Which one is this letter?',
  listen: 'Listen and pick the letter',
  word: 'Which word starts with this letter?',
  name: 'What is the name of this letter?',
};

/* A group's review, or the final challenge over the whole alphabet. */
export function QuizLesson({ nodeIndex, onExit, onReward }: LessonProps) {
  const styles = useScaled(sheet);
  const node = NODES[nodeIndex];
  const final = node.type === 'final';
  const { update } = useProfile();
  const [questions] = useState(() => {
    if (final) return buildQuestions(LETTERS, 8);
    const own = node.group.letters.map((ch) => LETTER_BY_CH[ch]);
    const earlier = NODES.slice(0, nodeIndex).flatMap((n) => (n.letter && !own.includes(n.letter) ? [n.letter] : []));
    return buildQuestions([...own, ...sample(earlier, 2)], 5);
  });
  const [index, setIndex] = useState(0);
  const right = useRef(0);
  const { letter, kind, options } = questions[index];

  useEffect(() => { if (kind === 'listen') speakArabic(letter.letter); }, [index, kind, letter]);

  const answered = (ok: boolean) => {
    if (ok) right.current += 1;
    if (index + 1 < questions.length) { setIndex(index + 1); return; }
    const pct = (right.current / questions.length) * 100;
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    const coins = final ? 20 : 10;
    const certMap = update((p) => {
      if (!final) p.groupBadges[node.group.id] = true;
      return completeNode(p, nodeIndex, stars, coins);
    });
    onReward(final
      ? { title: '🏆 Garden Challenge complete!', subtitle: 'You finished World 1 — every letter of the Arabic alphabet!', stars, coins, certMap }
      : { title: `${node.group.title} badge earned!`, subtitle: 'Review complete', stars, coins, badge: node.group.icon, certMap });
  };

  return (
    <LessonShell
      title={final ? '🏆 Garden Challenge' : `🌟 ${node.group.title} Review`}
      progress={index / questions.length}
      onExit={onExit}
    >
      <H style={styles.prompt}>{PROMPT[kind]}</H>
      {kind === 'listen'
        ? <BigButton small quiet tone="sky" label="🔊 Play" onPress={() => speakArabic(letter.letter)} style={styles.play} />
        : <View style={styles.letter}><Ar size={52}>{letter.letter}</Ar></View>}
      <ChoiceGrid key={index} options={options} onDone={answered} />
    </LessonShell>
  );
}

const sheet = StyleSheet.create({
  prompt: { fontSize: 20, lineHeight: 28, textAlign: 'center', marginBottom: 10 },
  play: { marginBottom: 16 },
  letter: {
    minWidth: 100, borderRadius: 20, borderWidth: 3, borderColor: C.leaf, backgroundColor: C.leafBg,
    alignItems: 'center', marginBottom: 16,
  },
});
