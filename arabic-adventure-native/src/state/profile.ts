import AsyncStorage from '@react-native-async-storage/async-storage';
import { LETTERS, LETTER_BY_CH, Letter, VOCAB_MODULES } from '../data/world1';
import { NODES, MAPS, mapIndexForNodeIdx } from '../data/nodes';
import { isoDate } from '../util';

export const AVATARS = ['🐿️', '🦔', '🐝', '🐞', '🦋', '🐢', '🐌', '🦉', '🐛', '🐹', '🦜', '🐪'];

export type Skill = 'recognition' | 'listening' | 'tracing' | 'recall';
export const SKILLS: Skill[] = ['recognition', 'listening', 'tracing', 'recall'];
export type SkillScores = Record<Skill, number>;

export interface CertRecord { date: string; id: string }
export interface Activity { ts: number; type: string; letter: string | null }

export interface Profile {
  name: string;
  avatar: string;
  certName: string;
  unlockedIndex: number;
  stars: Record<string, number>;
  coins: number;
  streak: number;
  lastPlayedDate: string;
  skillScores: Record<string, SkillScores>;
  groupBadges: Record<string, boolean>;
  statsLessonsCompleted: number;
  statsTracingSessions: number;
  activityHistory: Activity[];
  nodeStepProgress: Record<string, number>;
  certRecords: Record<string, CertRecord>;
}

const STORAGE_KEY = 'arabic-adventure-profile';

export function defaultProfile(name: string, avatar = AVATARS[0]): Profile {
  return {
    name, avatar, certName: '',
    unlockedIndex: 0, stars: {}, coins: 0,
    streak: 0, lastPlayedDate: '',
    skillScores: {}, groupBadges: {},
    statsLessonsCompleted: 0, statsTracingSessions: 0,
    activityHistory: [], nodeStepProgress: {}, certRecords: {},
  };
}

/* Fills in fields missing from saves written by an older app version. */
export function normalizeProfile(saved: unknown): Profile {
  const out = defaultProfile('Explorer') as unknown as Record<string, unknown>;
  if (saved && typeof saved === 'object') {
    for (const [key, value] of Object.entries(saved)) {
      const base = out[key];
      if (typeof value === typeof base && value !== null && Array.isArray(value) === Array.isArray(base)) {
        out[key] = value;
      }
    }
  }
  return out as unknown as Profile;
}

export async function loadProfile(): Promise<Profile | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? normalizeProfile(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function saveProfile(profile: Profile): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Progress stays in memory for this session.
  }
}

/* ---------- reading ---------- */

export type NodeStatus = 'complete' | 'in_progress' | 'available' | 'locked';

export function nodeStatus(p: Profile, i: number): NodeStatus {
  if (i < p.unlockedIndex) return 'complete';
  if (i > p.unlockedIndex) return 'locked';
  return p.nodeStepProgress[NODES[i].id] ? 'in_progress' : 'available';
}

export function currentContinueTarget(p: Profile): number {
  return Math.min(p.unlockedIndex, NODES.length - 1);
}

export function starsFor(p: Profile, id: string): number {
  return p.stars[id] || 0;
}

export function totalStars(p: Profile): number {
  return Object.values(p.stars).reduce((a, b) => a + b, 0);
}

export function lettersMastered(p: Profile): number {
  return LETTERS.filter((l) => {
    const s = p.skillScores[l.letter];
    return s && s.recognition >= 70 && s.tracing >= 50;
  }).length;
}

/* Struggling children get fewer and bigger choices. */
export function scaffold(p: Profile, letter: Letter, skill: Skill): { reduced: boolean; big: boolean } {
  const v = p.skillScores[letter.letter]?.[skill] ?? 0;
  return { reduced: v > 0 && v < 60, big: v > 0 && v < 40 };
}

export function mapNodeIdxs(mi: number): number[] {
  const { from, to } = MAPS[mi];
  return Array.from({ length: to - from }, (_, i) => from + i);
}

export function mapDoneCount(p: Profile, mi: number): number {
  return mapNodeIdxs(mi).filter((i) => i < p.unlockedIndex).length;
}

export function mapComplete(p: Profile, mi: number): boolean {
  return p.unlockedIndex >= MAPS[mi].to;
}

export function mapStars(p: Profile, mi: number): number {
  return mapNodeIdxs(mi)
    .filter((i) => NODES[i].type === 'letter')
    .reduce((sum, i) => sum + starsFor(p, NODES[i].id), 0);
}

export function mapMaxStars(mi: number): number {
  return mapNodeIdxs(mi).filter((i) => NODES[i].type === 'letter').length * 3;
}

export function latestCompleteMap(p: Profile): number {
  let last = -1;
  MAPS.forEach((_, mi) => { if (mapComplete(p, mi)) last = mi; });
  return last;
}

export function certSubtitle(mi: number): string {
  const { group } = MAPS[mi];
  const parts = [];
  if (group.letters.length) parts.push(group.letters.map((ch) => LETTER_BY_CH[ch].translit).join(', '));
  if (group.vocabModule) parts.push(`${VOCAB_MODULES[group.vocabModule].title.toLowerCase()} words`);
  return parts.join(' — plus ');
}

export function weeklyStats(p: Profile, now = Date.now()): { lessons: number; letters: number } {
  const recent = p.activityHistory.filter((a) => a.ts >= now - 7 * 24 * 60 * 60 * 1000);
  return {
    lessons: recent.filter((a) => a.type === 'lesson').length,
    letters: new Set(recent.map((a) => a.letter).filter(Boolean)).size,
  };
}

export function recommendation(p: Profile): string {
  let worst: { letter: Letter; skill: Skill; value: number } | null = null;
  for (const letter of LETTERS) {
    const s = p.skillScores[letter.letter];
    if (!s) continue;
    for (const skill of SKILLS) {
      if (!worst || s[skill] < worst.value) worst = { letter, skill, value: s[skill] };
    }
  }
  if (!worst) return 'Start the adventure to see personalised tips here!';
  if (worst.value >= 80) return 'Great progress! Ready for new letters — keep the streak going.';
  const verb = { recognition: 'recognising', listening: 'listening to', tracing: 'tracing', recall: 'remembering' }[worst.skill];
  return `Practise ${verb} the letter ${worst.letter.letter} (${worst.letter.translit}) for a few minutes today.`;
}

/* ---------- changing: each of these mutates the draft passed to update() ---------- */

export function bumpSkill(p: Profile, letter: Letter, skill: Skill, correct: boolean): void {
  if (!p.skillScores[letter.letter]) {
    p.skillScores[letter.letter] = { recognition: 0, listening: 0, tracing: 0, recall: 0 };
  }
  const s = p.skillScores[letter.letter];
  s[skill] = Math.round(s[skill] + ((correct ? 100 : 20) - s[skill]) * 0.35);
}

export function touchStreak(p: Profile, now = new Date()): void {
  const today = isoDate(now);
  if (p.lastPlayedDate === today) return;
  const yesterday = isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  p.streak = p.lastPlayedDate === yesterday ? p.streak + 1 : 1;
  p.lastPlayedDate = today;
}

/* Records a finished node. Only finishing the current node moves the
   child forward; replaying an earlier one just improves its stars.
   Returns the map this completed, if it was that map's last node. */
export function completeNode(p: Profile, nodeIdx: number, stars: number, coins: number): number | null {
  const node = NODES[nodeIdx];
  delete p.nodeStepProgress[node.id];
  p.stars[node.id] = Math.max(starsFor(p, node.id), stars);
  p.coins += coins;
  if (nodeIdx !== p.unlockedIndex) return null;
  p.unlockedIndex += 1;
  const mi = mapIndexForNodeIdx(nodeIdx);
  return mapComplete(p, mi) ? mi : null;
}

export function logLesson(p: Profile, letter: Letter): void {
  p.statsLessonsCompleted += 1;
  p.activityHistory = [...p.activityHistory, { ts: Date.now(), type: 'lesson', letter: letter.letter }].slice(-300);
}

/* The date and ID are fixed the first time, so the certificate never changes. */
export function ensureCertRecord(p: Profile, mi: number, now = new Date()): void {
  if (p.certRecords[mi]) return;
  const date = isoDate(now);
  p.certRecords[mi] = {
    date,
    id: `AA-M${mi + 1}-${date.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`,
  };
}
