import React, { createContext, useContext, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C } from '../theme';
import { GhostButton, H, T } from './ui';

/* Space available to a lesson step, so drawing pads can size to fit. */
const StageCtx = createContext({ width: 320, height: 480, wide: false });
export const useStage = () => useContext(StageCtx);

export interface ShellStep { icon: string; label: string }

interface Props {
  title: string;
  progress: number;
  onExit: () => void;
  onReplay?: () => void;
  steps?: ShellStep[];
  stepIndex?: number;
  /** Drawing and dragging steps must not have their touches taken by scrolling. */
  scroll?: boolean;
  children: React.ReactNode;
}

export function LessonShell({ title, progress, onExit, onReplay, steps, stepIndex = 0, scroll = true, children }: Props) {
  const win = useWindowDimensions();
  const wide = win.width > win.height;
  const [stage, setStage] = useState({ width: 0, height: 0 });

  const strip = steps && (
    <View style={wide ? styles.sideSteps : styles.rowSteps}>
      {steps.map((s, i) => (
        <View key={s.label} style={[styles.step, i < stepIndex && styles.stepDone, i === stepIndex && styles.stepNow]}>
          <T style={styles.stepIcon}>{s.icon}</T>
          {wide && win.height > 520 && <T style={[styles.stepLabel, i === stepIndex && styles.stepLabelNow]}>{s.label}</T>}
        </View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <GhostButton label="✕" accessibilityLabel="Close lesson" onPress={onExit} style={styles.topBtn} />
        <View style={styles.middle}>
          <H style={styles.title} numberOfLines={1}>{title}</H>
          <View style={styles.track}><View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} /></View>
        </View>
        {onReplay && <GhostButton label="🔊" accessibilityLabel="Hear it again" onPress={onReplay} style={styles.topBtn} />}
      </View>

      <View style={[styles.body, wide && styles.bodyWide]}>
        {wide && strip}
        <View
          style={styles.card}
          onLayout={(e) => setStage({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        >
          {stage.height > 0 && (
            <StageCtx.Provider value={{ ...stage, wide }}>
              <ScrollView
                scrollEnabled={scroll}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {children}
              </ScrollView>
            </StageCtx.Provider>
          )}
        </View>
        {!wide && strip}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page, paddingHorizontal: 12 },
  top: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff',
    borderWidth: 2, borderColor: C.line, borderRadius: 18, paddingHorizontal: 8, paddingVertical: 4, marginVertical: 8,
  },
  topBtn: { paddingHorizontal: 0, width: 48 },
  middle: { flex: 1 },
  title: { fontSize: 14.5, lineHeight: 21, textAlign: 'center', color: C.leafDark },
  track: { height: 12, borderRadius: 8, backgroundColor: C.leafBg, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 8, backgroundColor: C.leaf },
  body: { flex: 1, gap: 8, paddingBottom: 8 },
  bodyWide: { flexDirection: 'row' },
  card: { flex: 1, backgroundColor: '#fff', borderWidth: 3, borderColor: C.line, borderRadius: 24, overflow: 'hidden' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 14 },
  rowSteps: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: C.leaf, borderRadius: 18, padding: 6 },
  sideSteps: { justifyContent: 'space-evenly', backgroundColor: C.leaf, borderRadius: 18, padding: 5, gap: 2 },
  step: {
    flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12,
    paddingHorizontal: 7, paddingVertical: 1, backgroundColor: 'rgba(255,255,255,0.14)',
  },
  stepDone: { backgroundColor: 'rgba(255,255,255,0.38)' },
  stepNow: { backgroundColor: '#fff' },
  stepIcon: { fontSize: 16, lineHeight: 25 },
  stepLabel: { fontSize: 13, lineHeight: 20, color: '#fff' },
  stepLabelNow: { color: C.leafDark },
});
