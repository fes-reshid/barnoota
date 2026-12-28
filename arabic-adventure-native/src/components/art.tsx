import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { WORD_ART, WORD_EM } from '../data/words';
import { C } from '../theme';
import { Emoji } from './ui';
import { useScaled, useZoom } from '../zoom';

export function Mascot({ size }: { size: number }) {
  const side = size * useZoom();
  return (
    <Svg width={side} height={side} viewBox="0 0 100 100">
      <Ellipse cx={50} cy={60} rx={34} ry={30} fill="#3fae6a" />
      <Path d="M50 30 Q40 8 25 12 Q35 24 42 30 Z" fill="#2c8350" />
      <Path d="M50 30 Q60 8 75 12 Q65 24 58 30 Z" fill="#2c8350" />
      <Circle cx={38} cy={58} r={6} fill="#26352a" />
      <Circle cx={62} cy={58} r={6} fill="#26352a" />
      <Circle cx={40} cy={56} r={1.8} fill="#fff" />
      <Circle cx={64} cy={56} r={1.8} fill="#fff" />
      <Path d="M40 72 Q50 82 60 72" stroke="#1c2a1f" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={26} cy={66} r={5} fill="#ffb199" opacity={0.7} />
      <Circle cx={74} cy={66} r={5} fill="#ffb199" opacity={0.7} />
    </Svg>
  );
}

/* A word's picture: an emoji, or one of the drawings used where no
   suitable emoji exists. */
export function Picture({ emoji, size }: { emoji: string; size: number }) {
  const side = size * 1.2 * useZoom();
  if (emoji === 'ICON:tail') {
    return (
      <Svg width={side} height={side} viewBox="0 0 100 100">
        <Path
          d="M20 80 Q10 50 30 30 Q50 10 75 20 Q60 25 55 40 Q70 42 78 30 Q78 55 55 65 Q35 73 20 80 Z"
          fill="#caa06b" stroke="#8a6a42" strokeWidth={3}
        />
      </Svg>
    );
  }
  if (emoji === 'ICON:table') {
    return (
      <Svg width={side} height={side} viewBox="0 0 100 100">
        <Rect x={15} y={35} width={70} height={10} rx={2} fill="#caa06b" stroke="#8a6a42" strokeWidth={2} />
        <Rect x={20} y={45} width={6} height={35} fill="#8a6a42" />
        <Rect x={74} y={45} width={6} height={35} fill="#8a6a42" />
      </Svg>
    );
  }
  return <Emoji size={size}>{emoji}</Emoji>;
}

const CONFETTI = ['#3fae6a', '#57c2e8', '#ffc94d', '#ff8a65', '#b877d8'];

export function Confetti() {
  const styles = useScaled(sheet);
  const { width, height } = useWindowDimensions();
  const fall = useRef(new Animated.Value(0)).current;
  const pieces = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
    left: Math.random(),
    color: CONFETTI[i % CONFETTI.length],
    round: Math.random() > 0.5,
    speed: 0.7 + Math.random() * 0.6,
    spin: `${Math.round(180 + Math.random() * 540)}deg`,
  })), []);

  useEffect(() => {
    Animated.timing(fall, { toValue: 1, duration: 3400, easing: Easing.linear, useNativeDriver: true }).start();
  }, [fall]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={[styles.piece, {
            left: p.left * width,
            backgroundColor: p.color,
            borderRadius: p.round ? 7 : 2,
            opacity: fall.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 0.9, 0] }),
            transform: [
              { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-20, height * p.speed * 1.4] }) },
              { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.spin] }) },
            ],
          }]}
        />
      ))}
    </View>
  );
}

const sheet = StyleSheet.create({
  piece: { position: 'absolute', top: 0, width: 10, height: 14 },
});

/* A letter's example word with one letter lit. Drawn, not typed: see
   tools/generate-glyphs.py. `size` matches the font size of <Ar>. */
export function WordArt({ word, size, lit }: { word: string; size: number; lit: number }) {
  const { w, h, parts } = WORD_ART[word];
  const k = (size * useZoom()) / WORD_EM;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={word}>
      <Svg width={w * k} height={h * k} viewBox={`0 0 ${w} ${h}`}>
        {parts.map((d, i) => <Path key={i} d={d} fill={i === lit ? C.coralDark : C.ink} />)}
      </Svg>
    </View>
  );
}
