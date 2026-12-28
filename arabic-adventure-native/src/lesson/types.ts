import type { RootStackParamList } from '../navigation/types';

export interface LessonProps {
  nodeIndex: number;
  onExit: () => void;
  onReward: (reward: Omit<RootStackParamList['Reward'], 'nodeIndex'>) => void;
}
