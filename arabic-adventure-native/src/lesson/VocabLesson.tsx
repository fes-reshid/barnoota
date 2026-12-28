import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { playRight, playTap, playWrong, speakArabic, speakEnglish } from '../audio';
import { Picture } from '../components/art';
import { LessonShell } from '../components/LessonShell';
import { Ar, BigButton, GhostButton, H, T } from '../components/ui';
import { NODES } from '../data/nodes';
import type { VocabWord } from '../data/world1';
import { completeNode } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { C } from '../theme';
import { arabicGraphemes, shuffle, useLater } from '../util';
import type { LessonProps } from './types';
import { useScaled } from '../zoom';

/* Round one meets each word; round two rebuilds it from its letters. */
export function VocabLesson({ nodeIndex, onExit, onReward }: LessonProps) {
  const styles = useScaled(sheet);
  const module = NODES[nodeIndex].module!;
  const { words } = module;
  const { update } = useProfile();
  const [at, setAt] = useState(0);
  const word = words[at % words.length];
  const unscrambling = at >= words.length;

  useEffect(() => speakArabic(word.word), [at, word]);

  const next = () => {
    if (at + 1 < words.length * 2) { setAt(at + 1); return; }
    const certMap = update((p) => completeNode(p, nodeIndex, 3, 6));
    onReward({ title: `${module.title} complete!`, subtitle: `You met ${words.length} new words`, stars: 3, coins: 6, certMap });
  };

  return (
    <LessonShell
      title={`🗂️ ${module.title}`}
      progress={at / (words.length * 2)}
      onExit={onExit}
      onReplay={() => speakArabic(word.word)}
    >
      {unscrambling
        ? <Unscramble key={at} word={word} onSolved={next} />
        : (
          <>
            <Picture emoji={word.emoji} size={84} />
            <Ar size={40} style={styles.word}>{word.word}</Ar>
            <T style={styles.english}>{word.english}</T>
            <View style={styles.row}>
              <BigButton small quiet tone="sky" label="🔊 Arabic" onPress={() => speakArabic(word.word)} />
              <GhostButton label="🔊 English" onPress={() => speakEnglish(word.english)} />
            </View>
            <BigButton label={at + 1 < words.length ? 'Next word →' : 'Unscramble round →'} onPress={next} style={styles.next} />
          </>
        )}
    </LessonShell>
  );
}

export function mixUp(pieces: string[]): string[] {
  if (new Set(pieces).size < 2) return pieces;
  let mixed = shuffle(pieces);
  while (mixed.every((g, i) => g === pieces[i])) mixed = shuffle(pieces);
  return mixed;
}

function Unscramble({ word, onSolved }: { word: VocabWord; onSolved: () => void }) {
  const styles = useScaled(sheet);
  const target = useMemo(() => arabicGraphemes(word.word), [word]);
  const [bank] = useState(() => mixUp(target));
  const [placed, setPlaced] = useState<number[]>([]);
  const [result, setResult] = useState<'right' | 'wrong' | null>(null);
  const later = useLater();

  const place = (tile: number) => {
    if (result) return;
    const now = [...placed, tile];
    setPlaced(now);
    if (now.length < target.length) { playTap(); return; }
    // Compares letters, not tiles, so two identical letters can go either way round.
    if (now.every((b, i) => bank[b] === target[i])) {
      playRight();
      setResult('right');
      later(onSolved, 1200);
    } else {
      playWrong();
      setResult('wrong');
      later(() => { setPlaced([]); setResult(null); }, 900);
    }
  };

  return (
    <>
      <H style={styles.title}>Unscramble the word</H>
      <Picture emoji={word.emoji} size={60} />
      <T style={styles.english}>{word.english}</T>
      <BigButton small quiet tone="sky" label="🔊 Listen" onPress={() => speakArabic(word.word)} />
      <View style={styles.answer}>
        {target.map((_, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={i < placed.length ? `Take back ${bank[placed[i]]}` : 'Empty space'}
            disabled={i >= placed.length || result !== null}
            onPress={() => { playTap(); setPlaced(placed.filter((__, j) => j !== i)); }}
            style={[styles.slot, i < placed.length && styles.slotFull, result === 'right' && styles.slotRight, result === 'wrong' && styles.slotWrong]}
          >
            {i < placed.length && <Ar size={24}>{bank[placed[i]]}</Ar>}
          </Pressable>
        ))}
      </View>
      <View style={styles.bank}>
        {bank.map((g, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={g}
            testID={`tile-${i}`}
            disabled={placed.includes(i) || result !== null}
            onPress={() => place(i)}
            style={({ pressed }) => [styles.tile, pressed && styles.tileDown, placed.includes(i) && styles.used]}
          >
            <Ar size={24}>{g}</Ar>
          </Pressable>
        ))}
      </View>
      <View style={styles.result}>
        {result === 'right' && <Ar size={28} style={styles.solved}>{word.word}</Ar>}
        {result === 'wrong' && <H style={styles.retry}>Not quite — try again!</H>}
      </View>
    </>
  );
}

const sheet = StyleSheet.create({
  title: { fontSize: 20, lineHeight: 28 },
  word: { color: C.coralDark },
  english: { fontSize: 17, lineHeight: 26, color: C.inkSoft, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  next: { marginTop: 18 },
  answer: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 14 },
  slot: {
    width: 52, height: 58, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: '#b9c9b8',
    backgroundColor: C.cream, alignItems: 'center', justifyContent: 'center',
  },
  slotFull: { borderStyle: 'solid', borderColor: C.leaf, backgroundColor: '#fff' },
  slotRight: { backgroundColor: C.good },
  slotWrong: { backgroundColor: C.bad, borderColor: C.coral },
  bank: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 16 },
  tile: {
    width: 54, height: 60, borderRadius: 12, borderWidth: 3, borderBottomWidth: 6, borderColor: C.line,
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center',
  },
  tileDown: { borderBottomWidth: 3 },
  used: { opacity: 0 },
  result: { height: 54, justifyContent: 'center' },
  solved: { color: C.leafDark },
  retry: { color: C.coralDark, fontSize: 17, lineHeight: 26 },
});
