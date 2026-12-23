import AsyncStorage from '@react-native-async-storage/async-storage';
import { NODES, MAPS, mapIndexForNodeIdx } from '../data/nodes';

export const AVATARS = ['🐿️', '🦔', '🐝', '🐞', '🦋', '🐢', '🐌', '🦉', '🐛', '🐹', '🦜'];

export interface CertRecord {
  date: string;
  id: string;
}

export interface Profile {
  name: string;
  avatar: string;
  unlockedIndex: number;
  stars: Record<string, number>;
  coins: number;
  streak: number;
  lastPlayedDate: string;
  skillScores: Record<string, { recognition?: number; tracing?: number }>;
  groupBadges: Record<string, boolean>;
  certRecords: Record<number, CertRecord>;
}

const STORAGE_KEY = 'arabic-adventure-profile';

export function defaultProfile(name: string): Profile {
  return {
    name: name || 'Explorer',
    avatar: AVATARS[0],
    unlockedIndex: 0,
    stars: {},
    coins: 0,
    streak: 0,
    lastPlayedDate: '',
    skillScores: {},
    groupBadges: {},
    certRecords: {},
  };
}

export function normalizeProfile(d: Partial<Profile> | null, fallbackName?: string): Profile {
  const base = defaultProfile(fallbackName || 'Explorer');
  if (!d || typeof d !== 'object') return base;
  return {
    name: typeof d.name === 'string' && d.name ? d.name : base.name,
    avatar: typeof d.avatar === 'string' && d.avatar ? d.avatar : base.avatar,
    unlockedIndex: typeof d.unlockedIndex === 'number' ? d.unlockedIndex : 0,
    stars: d.stars && typeof d.stars === 'object' ? d.stars : {},
    coins: typeof d.coins === 'number' ? d.coins : 0,
    streak: typeof d.streak === 'number' ? d.streak : 0,
    lastPlayedDate: typeof d.lastPlayedDate === 'string' ? d.lastPlayedDate : '',
    skillScores: d.skillScores && typeof d.skillScores === 'object' ? d.skillScores : {},
    groupBadges: d.groupBadges && typeof d.groupBadges === 'object' ? d.groupBadges : {},
    certRecords: d.certRecords && typeof d.certRecords === 'object' ? d.certRecords : {},
  };
}

export async function loadProfile(name: string): Promise<Profile> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeProfile(JSON.parse(raw), name);
  } catch {
    // fall through to a fresh profile
  }
  return defaultProfile(name);
}

export async function saveProfile(profile: Profile): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // best-effort; progress just won't persist this time
  }
}

export function nodeStatus(profile: Profile, i: number): 'complete' | 'in_progress' | 'available' | 'locked' {
  if (i < profile.unlockedIndex) return 'complete';
  if (i === profile.unlockedIndex) return 'available';
  return 'locked';
}

export function currentContinueTarget(profile: Profile): number {
  return Math.min(profile.unlockedIndex, NODES.length - 1);
}

export function starsFor(profile: Profile, id: string): number {
  return profile.stars[id] || 0;
}

export function totalStars(profile: Profile): number {
  return Object.values(profile.stars).reduce((a, b) => a + b, 0);
}

/* Advances progress by one node; returns the map index that just
   became fully complete, or null if the group isn't finished yet —
   used to decide whether to offer that map's certificate. */
export function unlockNext(profile: Profile): number | null {
  const justFinishedIdx = profile.unlockedIndex;
  if (profile.unlockedIndex < NODES.length) profile.unlockedIndex += 1;
  const mi = mapIndexForNodeIdx(justFinishedIdx);
  return profile.unlockedIndex >= MAPS[mi].to ? mi : null;
}

export function mapNodeIdxs(mi: number): number[] {
  const out: number[] = [];
  for (let i = MAPS[mi].from; i < MAPS[mi].to; i += 1) out.push(i);
  return out;
}

export function mapDoneCount(profile: Profile, mi: number): number {
  return mapNodeIdxs(mi).filter((i) => i < profile.unlockedIndex).length;
}

export function mapComplete(profile: Profile, mi: number): boolean {
  return profile.unlockedIndex >= MAPS[mi].to;
}

export function mapStars(profile: Profile, mi: number): number {
  return mapNodeIdxs(mi).reduce((s, i) => {
    const n = NODES[i];
    return s + (n.type === 'letter' && n.letter ? starsFor(profile, n.id) : 0);
  }, 0);
}

export function mapMaxStars(mi: number): number {
  return mapNodeIdxs(mi).filter((i) => NODES[i].type === 'letter').length * 3;
}

export function latestCompleteMap(profile: Profile): number {
  let last = -1;
  MAPS.forEach((_m, mi) => { if (mapComplete(profile, mi)) last = mi; });
  return last;
}

export function certRecord(profile: Profile, mi: number): CertRecord {
  if (!profile.certRecords[mi]) {
    const d = new Date();
    profile.certRecords[mi] = {
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      id: `AA-M${mi + 1}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`,
    };
  }
  return profile.certRecords[mi];
}
