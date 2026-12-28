import { GROUPS, Group, LETTER_BY_CH, STORIES, VOCAB_MODULES } from './world1';

export type NodeType = 'letter' | 'checkpoint' | 'vocab' | 'story' | 'final';

export interface GameNode {
  id: string;
  type: NodeType;
  group: Group;
  letter?: ReturnType<typeof letterFor>;
  moduleKey?: string;
  module?: (typeof VOCAB_MODULES)[string];
  story?: (typeof STORIES)[string];
  storyId?: string;
}

function letterFor(ch: string) {
  return LETTER_BY_CH[ch];
}

/* Same ordering rule as the web app: letters, then an optional story,
   then an optional vocab module, then a checkpoint (if the group has
   letters), then an optional final challenge. */
function buildNodes(): GameNode[] {
  const nodes: GameNode[] = [];
  GROUPS.forEach((g) => {
    g.letters.forEach((ch) => {
      nodes.push({ id: 'L_' + ch, type: 'letter', group: g, letter: letterFor(ch) });
    });
    if (g.storyAfter && STORIES[g.storyAfter]) {
      nodes.push({ id: 'S_' + g.storyAfter, type: 'story', group: g, story: STORIES[g.storyAfter], storyId: g.storyAfter });
    }
    if (g.vocabModule) {
      nodes.push({ id: 'V_' + g.vocabModule, type: 'vocab', group: g, moduleKey: g.vocabModule, module: VOCAB_MODULES[g.vocabModule] });
    }
    if (g.letters.length) {
      nodes.push({ id: 'C_' + g.id, type: 'checkpoint', group: g });
    }
    if (g.finalChallenge) {
      nodes.push({ id: 'F_' + g.id, type: 'final', group: g });
    }
  });
  return nodes;
}

export const NODES: GameNode[] = buildNodes();

export function nodeIndex(id: string): number {
  return NODES.findIndex((n) => n.id === id);
}

export interface MapChapter {
  group: Group;
  from: number;
  to: number;
}

/* One "map" per group, same as the web app's buildMaps(). */
function buildMaps(): MapChapter[] {
  const maps: MapChapter[] = [];
  let cur: MapChapter | null = null;
  NODES.forEach((n, i) => {
    if (!cur || cur.group !== n.group) {
      cur = { group: n.group, from: i, to: i + 1 };
      maps.push(cur);
    } else {
      cur.to = i + 1;
    }
  });
  return maps;
}

export const MAPS: MapChapter[] = buildMaps();

export function mapIndexForNodeIdx(idx: number): number {
  const mi = MAPS.findIndex((m) => idx >= m.from && idx < m.to);
  return mi < 0 ? 0 : mi;
}
