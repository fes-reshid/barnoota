import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { speakArabic } from '../audio';
import { Picture } from '../components/art';
import { ChoiceGrid } from '../components/ChoiceGrid';
import { LessonShell } from '../components/LessonShell';
import { Ar, BigButton, H } from '../components/ui';
import { NODES } from '../data/nodes';
import { completeNode } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { shuffle } from '../util';
import type { LessonProps } from './types';
import { useScaled } from '../zoom';

export function StoryLesson({ nodeIndex, onExit, onReward }: LessonProps) {
  const styles = useScaled(sheet);
  const story = NODES[nodeIndex].story!;
  const { update } = useProfile();
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const page = story.pages[index];
  const options = useMemo(
    () => page.question && shuffle(page.question.options).map((o) => ({ ...o, key: o.emoji, alt: o.emoji })),
    [page],
  );

  useEffect(() => speakArabic(page.text), [page]);

  const next = () => {
    if (index + 1 < story.pages.length) { setIndex(index + 1); setAnswered(false); return; }
    const certMap = update((p) => completeNode(p, nodeIndex, 3, 8));
    onReward({ title: 'Story complete!', subtitle: story.title, stars: 3, coins: 8, certMap });
  };

  return (
    <LessonShell
      title={`📖 ${story.title}`}
      progress={index / story.pages.length}
      onExit={onExit}
      onReplay={() => speakArabic(page.text)}
    >
      <Picture emoji={page.emoji} size={92} />
      <Ar size={36}>{page.text}</Ar>
      <BigButton small quiet tone="sky" label="🔊 Read aloud" onPress={() => speakArabic(page.text)} />
      {page.question && options && (
        <>
          <H style={styles.question}>{page.question.prompt}</H>
          <ChoiceGrid key={index} options={options} onPick={() => setAnswered(true)} />
        </>
      )}
      {(!page.question || answered) && (
        <BigButton label={index + 1 < story.pages.length ? 'Next →' : 'Finish story'} onPress={next} style={styles.next} />
      )}
    </LessonShell>
  );
}

const sheet = StyleSheet.create({
  question: { fontSize: 18, lineHeight: 26, marginTop: 14, marginBottom: 10, textAlign: 'center' },
  next: { marginTop: 18 },
});
