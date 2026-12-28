import React from 'react';
import {
  Pressable, PressableProps, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { playTap } from '../audio';
import { C, F } from '../theme';
import { useScaled, useZoom } from '../zoom';

export function T({ style, ...rest }: TextProps) {
  const styles = useScaled(sheet);
  return <Text maxFontSizeMultiplier={1.3} {...rest} style={[styles.text, style]} />;
}

export function H({ style, ...rest }: TextProps) {
  const styles = useScaled(sheet);
  return <Text maxFontSizeMultiplier={1.3} {...rest} style={[styles.heavy, style]} />;
}

/* Android cuts off anything drawn outside a line of text. Across the app's
   Arabic, stacked harakat reach 1.34em above the baseline and 0.76em below, so
   the line has to be 2.25em. The negative margin gives back the extra space, so
   the text still takes up 1.75em on screen. */
export function Ar({ size: phoneSize, style, ...rest }: TextProps & { size: number }) {
  const size = phoneSize * useZoom();
  return (
    <Text
      allowFontScaling={false}
      {...rest}
      style={[sheet.arabic, { fontSize: size, lineHeight: Math.round(size * 2.25), marginVertical: -size / 4 }, style]}
    />
  );
}

export function Emoji({ size: phoneSize, children, style }: { size: number; children: string; style?: StyleProp<TextStyle> }) {
  const size = phoneSize * useZoom();
  return (
    <Text allowFontScaling={false} style={[sheet.emoji, { fontSize: size, lineHeight: Math.round(size * 1.3) }, style]}>
      {children}
    </Text>
  );
}

const TONES = {
  leaf: { bg: C.leaf, edge: C.leafDark, fg: '#fff' },
  sky: { bg: C.sky, edge: C.skyDark, fg: '#fff' },
  sun: { bg: C.sun, edge: C.sunDark, fg: '#5a4300' },
};

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  onPress: () => void;
  tone?: keyof typeof TONES;
  small?: boolean;
  quiet?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function BigButton({ label, onPress, tone = 'leaf', small, quiet, disabled, style, ...rest }: ButtonProps) {
  const styles = useScaled(sheet);
  const t = TONES[tone];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => { if (!quiet) playTap(); onPress(); }}
      style={({ pressed }) => [
        styles.big, small && styles.bigSmall,
        { backgroundColor: t.bg, borderBottomColor: t.edge },
        pressed && styles.bigPressed, disabled && styles.disabled, style,
      ]}
      {...rest}
    >
      <H style={[styles.bigLabel, small && styles.bigLabelSmall, { color: t.fg }]}>{label}</H>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, style, ...rest }: ButtonProps) {
  const styles = useScaled(sheet);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => { playTap(); onPress(); }}
      style={({ pressed }) => [styles.ghost, pressed && styles.ghostPressed, style]}
      {...rest}
    >
      <T style={styles.ghostLabel}>{label}</T>
    </Pressable>
  );
}

export function Chip({ children }: { children: React.ReactNode }) {
  const styles = useScaled(sheet);
  return <View style={styles.chip}><H style={styles.chipText}>{children}</H></View>;
}

const sheet = StyleSheet.create({
  text: { fontFamily: F.body, color: C.ink, fontSize: 15 },
  heavy: { fontFamily: F.heavy, color: C.ink, fontSize: 18 },
  arabic: { fontFamily: F.arabic, color: C.ink, textAlign: 'center', writingDirection: 'rtl' },
  emoji: { textAlign: 'center', color: C.ink },
  big: {
    borderRadius: 24, borderBottomWidth: 5, minHeight: 54, paddingHorizontal: 28,
    alignItems: 'center', justifyContent: 'center',
  },
  bigSmall: { minHeight: 48, paddingHorizontal: 20 },
  bigPressed: { borderBottomWidth: 2, marginTop: 3 },
  bigLabel: { fontSize: 18, lineHeight: 26, textAlign: 'center' },
  bigLabelSmall: { fontSize: 15.5, lineHeight: 22 },
  disabled: { opacity: 0.45 },
  ghost: {
    backgroundColor: '#fff', borderWidth: 2, borderColor: C.line, borderRadius: 20,
    minHeight: 48, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center',
  },
  ghostPressed: { backgroundColor: C.leafBg },
  ghostLabel: { fontSize: 14.5, lineHeight: 21 },
  chip: {
    backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.line, borderRadius: 18,
    paddingHorizontal: 12, paddingVertical: 4,
  },
  chipText: { fontSize: 14.5, lineHeight: 22 },
});
