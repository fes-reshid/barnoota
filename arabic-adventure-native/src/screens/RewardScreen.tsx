import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdSlot } from '../ads/AdSlot';
import { playWin } from '../audio';
import { Confetti, Mascot } from '../components/art';
import { Ar, BigButton, Emoji, GhostButton, H, T } from '../components/ui';
import type { RootStackParamList } from '../navigation/types';
import { useFullVersion } from '../state/FullVersionContext';
import { C } from '../theme';
import { useScaled, useZoom } from '../zoom';

export default function RewardScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, 'Reward'>) {
  const styles = useScaled(sheet);
  const { nodeIndex, title, subtitle, stars, coins, letter, badge, certMap } = route.params;
  const { full } = useFullVersion();
  // The ad and the grown-ups button need room on a short screen.
  const tight = useWindowDimensions().height / useZoom() < 780 && !full;
  useEffect(playWin, []);

  return (
    <SafeAreaView style={styles.screen}>
      <AdSlot />
      <View style={styles.stage}>
        <ScrollView contentContainerStyle={[styles.content, tight && styles.contentTight]}>
          <View style={styles.box}>
            <Mascot size={tight ? 60 : 88} />
            <H style={styles.title}>{title}</H>
            <T style={styles.sub}>{subtitle}</T>
            {letter && <View style={styles.letter}><Ar size={56}>{letter}</Ar></View>}
            {badge && <Emoji size={48}>{badge}</Emoji>}
            <View accessible accessibilityLabel={`${stars} of 3 stars`} style={styles.stars}>
              {[1, 2, 3].map((n) => <Emoji key={n} size={32} style={n > stars && styles.missed}>⭐</Emoji>)}
            </View>
            <H style={styles.coins}>🪙 +{coins} coins</H>
            {typeof certMap === 'number' && (
              <BigButton tone="sun" label="🎓 My certificate" accessibilityLabel={`Get my Map ${certMap + 1} certificate`} onPress={() => navigation.replace('Certificate', { mapIndex: certMap })} />
            )}
            <BigButton label="▶ Continue" onPress={() => navigation.popTo('Map', { walkFrom: nodeIndex, nonce: Date.now() })} />
          </View>
          {!full && <GhostButton label="👪 Grown-ups: remove ads" onPress={() => navigation.navigate('ParentGate')} style={styles.offer} />}
        </ScrollView>
        <Confetti />
      </View>
    </SafeAreaView>
  );
}

const sheet = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page },
  // The confetti falls inside this, so it never covers the ad.
  stage: { flex: 1, overflow: 'hidden' },
  offer: { marginTop: 14 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  contentTight: { paddingVertical: 8 },
  box: {
    width: '100%', maxWidth: 460, backgroundColor: '#fff', borderWidth: 3, borderColor: C.sun, borderRadius: 26,
    padding: 22, alignItems: 'center', gap: 8,
  },
  title: { fontSize: 24, lineHeight: 33, color: C.leafDark, textAlign: 'center' },
  sub: { color: C.inkSoft, textAlign: 'center' },
  letter: { minWidth: 108, borderRadius: 24, borderWidth: 4, borderColor: C.leaf, backgroundColor: C.leafBg, alignItems: 'center' },
  stars: { flexDirection: 'row', gap: 6 },
  missed: { opacity: 0.2 },
  coins: { fontSize: 19, lineHeight: 27, color: '#8a5f00' },
});
