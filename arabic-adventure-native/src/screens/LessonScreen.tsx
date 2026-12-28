import React, { useEffect } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { stopSpeech } from '../audio';
import { NODES } from '../data/nodes';
import { LetterLesson } from '../lesson/LetterLesson';
import { QuizLesson } from '../lesson/QuizLesson';
import { StoryLesson } from '../lesson/StoryLesson';
import type { LessonProps } from '../lesson/types';
import { VocabLesson } from '../lesson/VocabLesson';
import type { RootStackParamList } from '../navigation/types';

const LESSONS: Record<string, React.ComponentType<LessonProps>> = {
  letter: LetterLesson, checkpoint: QuizLesson, final: QuizLesson, vocab: VocabLesson, story: StoryLesson,
};

export default function LessonScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, 'Lesson'>) {
  const { nodeIndex } = route.params;
  const Lesson = LESSONS[NODES[nodeIndex].type];
  useEffect(() => stopSpeech, []);
  return (
    <Lesson
      nodeIndex={nodeIndex}
      onExit={() => navigation.popTo('Map', undefined)}
      onReward={(reward) => navigation.replace('Reward', { nodeIndex, ...reward })}
    />
  );
}
