import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { playRight, playWrong } from '../audio';
import { C } from '../theme';
import { useLater } from '../util';
import { Picture } from './art';
import { Ar, H } from './ui';
import { useScaled } from '../zoom';

export interface Option {
  key: string;
  correct: boolean;
  arabic?: string;
  emoji?: string;
  label?: string;
  /** Read out by screen readers when the option is a picture. */
  alt?: string;
}

interface Props {
  options: Option[];
  big?: boolean;
  /** Fires on the tap itself. */
  onPick?: (correct: boolean) => void;
  /** Fires after the child has seen whether they were right. */
  onDone?: (correct: boolean) => void;
}

/* One tap answers; the grid then locks. Mount with a new key to ask again. */
export function ChoiceGrid({ options, big, onPick, onDone }: Props) {
  const styles = useScaled(sheet);
  const [picked, setPicked] = useState<string | null>(null);
  const later = useLater();
  const basis = options.length === 4 ? '22%' : options.length === 2 ? '42%' : '29%';

  return (
    <View style={styles.grid}>
      {options.map((o) => (
        <ChoiceTile
          key={o.key}
          option={o}
          big={big}
          basis={basis}
          locked={picked !== null}
          state={picked === o.key ? (o.correct ? 'correct' : 'wrong') : 'idle'}
          onPress={() => {
            if (picked !== null) return;
            setPicked(o.key);
            if (o.correct) playRight(); else playWrong();
            onPick?.(o.correct);
            if (onDone) later(() => onDone(o.correct), 800);
          }}
        />
      ))}
    </View>
  );
}

function ChoiceTile({ option, big, basis, locked, state, onPress }: {
  option: Option; big?: boolean; basis: `${number}%`; locked: boolean;
  state: 'idle' | 'correct' | 'wrong'; onPress: () => void;
}) {
  const styles = useScaled(sheet);
  const move = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (state !== 'idle') Animated.timing(move, { toValue: 1, duration: 380, useNativeDriver: true }).start();
  }, [state, move]);

  const transform = state === 'wrong'
    ? [{ translateX: move.interpolate({ inputRange: [0, 0.25, 0.75, 1], outputRange: [0, -7, 7, 0] }) }]
    : [{ scale: move.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.12, 1] }) }];

  return (
    <Animated.View style={[styles.cell, { flexBasis: basis, transform }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={option.alt ?? option.label ?? option.arabic}
        testID={`choice-${option.correct ? 'right' : 'wrong'}`}
        disabled={locked}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile, big && styles.tileBig, pressed && styles.pressed,
          state === 'correct' && styles.correct, state === 'wrong' && styles.wrong,
        ]}
      >
        {option.arabic && <Ar size={big ? 52 : 42}>{option.arabic}</Ar>}
        {option.emoji && <Picture emoji={option.emoji} size={big ? 48 : 38} />}
        {option.label && <H style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{option.label}</H>}
      </Pressable>
    </Animated.View>
  );
}

const sheet = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, width: '100%', maxWidth: 440 },
  cell: { flexGrow: 1 },
  tile: {
    backgroundColor: C.cream, borderWidth: 3, borderColor: C.line, borderRadius: 18,
    minHeight: 88, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  tileBig: { minHeight: 104 },
  pressed: { borderColor: C.leaf },
  correct: { backgroundColor: C.good, borderColor: C.leaf },
  wrong: { backgroundColor: C.bad, borderColor: C.coral },
  label: { fontSize: 17, lineHeight: 26 },
});
