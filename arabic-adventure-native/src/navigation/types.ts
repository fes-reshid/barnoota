export type RootStackParamList = {
  Welcome: undefined;
  Home: undefined;
  /** `nonce` marks a fresh arrival, so walkFrom animates once per finished lesson. */
  Map: { mapIndex?: number; walkFrom?: number; nonce?: number } | undefined;
  Lesson: { nodeIndex: number };
  Reward: {
    nodeIndex: number;
    title: string;
    subtitle: string;
    stars: number;
    coins: number;
    letter?: string;
    badge?: string;
    certMap?: number | null;
  };
  Certificate: { mapIndex: number };
  ParentGate: undefined;
  ParentDashboard: undefined;
};
