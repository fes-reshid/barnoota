import React, { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdSlot } from '../ads/AdSlot';
import { AvatarModal } from '../components/AvatarPicker';
import { Mascot } from '../components/art';
import { FullVersionButton } from '../components/FullVersionCard';
import { BigButton, Chip, Emoji, GhostButton, H, T } from '../components/ui';
import { GROUPS } from '../data/world1';
import type { RootStackParamList } from '../navigation/types';
import { currentContinueTarget, latestCompleteMap, lettersMastered, totalStars, touchStreak } from '../state/profile';
import { useFullVersion } from '../state/FullVersionContext';
import { useProfile } from '../state/ProfileContext';
import { C } from '../theme';
import { useScaled, useZoom } from '../zoom';

export default function HomeScreen({ navigation }: NativeStackScreenProps<RootStackParamList, 'Home'>) {
  const styles = useScaled(sheet);
  const { profile, update } = useProfile();
  const { full } = useFullVersion();
  // A smaller mascot on a short screen, so the badges still fit. The ad and the offer need more room.
  const tight = useWindowDimensions().height / useZoom() < (full ? 700 : 840);
  const [picking, setPicking] = useState(false);
  const certMap = latestCompleteMap(profile);

  useFocusEffect(React.useCallback(() => { update((p) => touchStreak(p)); }, [update]));

  return (
    <SafeAreaView style={styles.screen}>
      <AdSlot />
      <ScrollView contentContainerStyle={styles.content}>
        <Mascot size={!tight ? 112 : full ? 72 : 56} />
        <H style={styles.title}>Welcome, {profile.name}!</H>
        {(full || !tight) && <T style={styles.sub}>Ready for today’s adventure?</T>}

        <View style={styles.chips}>
          <Chip>⭐ {totalStars(profile)}</Chip>
          <Chip>🔥 {profile.streak}-day streak</Chip>
          <Chip>🔤 {lettersMastered(profile)}/28 letters</Chip>
        </View>

        <View style={styles.actions}>
          <BigButton label="▶ CONTINUE" onPress={() => navigation.navigate('Lesson', { nodeIndex: currentContinueTarget(profile) })} />
          <BigButton tone="sky" label="🗺️ MAP" onPress={() => navigation.navigate('Map')} />
          <BigButton tone="sun" label="👪 PARENT AREA" onPress={() => navigation.navigate('ParentGate')} />
        </View>

        <View style={styles.chips}>
          {certMap >= 0 && <GhostButton label="🎓 My certificate" onPress={() => navigation.navigate('Certificate', { mapIndex: certMap })} />}
          <GhostButton label={`${profile.avatar} Change character`} onPress={() => setPicking(true)} />
          <FullVersionButton />
        </View>

        <View style={styles.badges}>
          {GROUPS.filter((g) => g.letters.length).map((g) => {
            const won = !!profile.groupBadges[g.id];
            return (
              <View key={g.id} accessibilityLabel={`${g.title} badge${won ? '' : ', not earned yet'}`} style={[styles.badge, won && styles.won]}>
                <Emoji size={22} style={!won && styles.faded}>{g.icon}</Emoji>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <AvatarModal visible={picking} value={profile.avatar} onClose={() => setPicking(false)} onPick={(a) => update((p) => { p.avatar = a; })} />
    </SafeAreaView>
  );
}

const sheet = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { fontSize: 24, lineHeight: 34, color: C.leafDark, textAlign: 'center' },
  sub: { color: C.inkSoft },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginVertical: 14 },
  actions: { width: '100%', maxWidth: 340, gap: 12 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  badge: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: C.line, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
  },
  won: { backgroundColor: C.sunBg, borderColor: C.sun },
  faded: { opacity: 0.3 },
});
