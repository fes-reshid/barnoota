import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { playRight, playWrong } from '../audio';
import { BigButton, GhostButton, H, T } from '../components/ui';
import type { RootStackParamList } from '../navigation/types';
import { C } from '../theme';
import { shuffle } from '../util';
import { useScaled } from '../zoom';

function newSum() {
  const a = 6 + Math.floor(Math.random() * 4);
  const b = 3 + Math.floor(Math.random() * 7);
  const answer = a * b;
  return { a, b, answer, options: shuffle([answer, answer + a, answer - b]) };
}

/* Multiplication, because a child using this app may already manage small sums. */
export default function ParentGateScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'ParentGate'>) {
  const styles = useScaled(sheet);
  const [sum, setSum] = useState(newSum);
  const [missed, setMissed] = useState(false);
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.box}>
        <H style={styles.title}>For grown-ups</H>
        <T style={styles.soft}>Answer this to continue.</T>
        <H style={styles.sum}>{sum.a} × {sum.b} = ?</H>
        <View style={styles.row}>
          {sum.options.map((v) => (
            <BigButton
              key={v} small quiet tone="sun" label={String(v)}
              onPress={() => {
                if (v === sum.answer) { playRight(); navigation.replace('ParentDashboard'); return; }
                playWrong(); setMissed(true); setSum(newSum());
              }}
            />
          ))}
        </View>
        <T style={styles.miss}>{missed ? 'Not quite — try this one.' : ''}</T>
        <GhostButton label="Back" onPress={() => navigation.goBack()} />
      </View>
    </SafeAreaView>
  );
}

const sheet = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { width: '100%', maxWidth: 360, backgroundColor: '#fff', borderWidth: 3, borderColor: C.line, borderRadius: 24, padding: 22, alignItems: 'center' },
  title: { fontSize: 21, lineHeight: 30 },
  soft: { color: C.inkSoft },
  sum: { fontSize: 28, lineHeight: 40, marginVertical: 12 },
  row: { flexDirection: 'row', gap: 10 },
  miss: { color: C.coralDark, minHeight: 24, marginVertical: 8 },
});
