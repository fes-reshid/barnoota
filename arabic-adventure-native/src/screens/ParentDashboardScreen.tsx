import React from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdSlot } from '../ads/AdSlot';
import { FullVersionOffer } from '../components/FullVersionCard';
import { Ar, GhostButton, H, T } from '../components/ui';
import { LETTERS } from '../data/world1';
import type { RootStackParamList } from '../navigation/types';
import { lettersMastered, recommendation, Skill, SKILLS, totalStars, weeklyStats } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { C } from '../theme';
import { ZoomLimit, useScaled } from '../zoom';

// Google Play asks for a privacy notice inside the app as well as on the store page.
export const PRIVACY_URL = 'https://diinislaam.com/arabic-adventure-privacy.html';

const SKILL_COLOR: Record<Skill, string> = { recognition: C.leaf, listening: C.sky, tracing: C.berry, recall: C.sunDark };

type Props = NativeStackScreenProps<RootStackParamList, 'ParentDashboard'>;

export default function ParentDashboardScreen(props: Props) {
  return <ZoomLimit max={1.3}><Dashboard {...props} /></ZoomLimit>;
}

function Dashboard({ navigation }: Props) {
  const styles = useScaled(sheet);
  const { profile } = useProfile();
  const mastered = lettersMastered(profile);
  const week = weeklyStats(profile);
  const attempted = LETTERS.filter((l) => profile.skillScores[l.letter]);

  return (
    <SafeAreaView style={styles.screen}>
      <AdSlot />
      <View style={styles.top}>
        <GhostButton label="◀ Back" onPress={() => navigation.goBack()} />
        <H style={styles.title} numberOfLines={1}>{profile.name}’s progress</H>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Card title="Full version: no ads"><FullVersionOffer /></Card>

        <Card title="Overall progress">
          <View style={styles.track}><View style={[styles.fill, { width: `${(mastered / LETTERS.length) * 100}%` }]} /></View>
          <T><H style={styles.strong}>{mastered} / {LETTERS.length}</H> letters mastered</T>
          <T style={styles.soft}>{totalStars(profile)} stars · {profile.coins} coins earned</T>
        </Card>

        <Card title="This week">
          <View style={styles.row}>
            <Stat value={week.lessons} label="Lessons" />
            <Stat value={week.letters} label="Letters practised" />
            <Stat value={profile.statsTracingSessions} label="Traced (all time)" />
          </View>
        </Card>

        <Card title="Recommended next step">
          <T style={styles.tip}>💡 {recommendation(profile)}</T>
        </Card>

        <Card title="Skill breakdown">
          {attempted.length === 0 && <T style={styles.soft}>No lessons started yet.</T>}
          {attempted.length > 0 && (
            <View style={styles.legend}>
              {SKILLS.map((s) => (
                <View key={s} style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: SKILL_COLOR[s] }]} />
                  <T style={styles.legendText}>{s}</T>
                </View>
              ))}
            </View>
          )}
          {attempted.map((l) => (
            <View key={l.letter} style={styles.skillRow}>
              <Ar size={20} style={styles.skillLetter}>{l.letter}</Ar>
              {SKILLS.map((s) => (
                <View key={s} accessibilityLabel={`${l.translit} ${s} ${profile.skillScores[l.letter][s]} percent`} style={styles.bar}>
                  <View style={[styles.barFill, { width: `${profile.skillScores[l.letter][s]}%`, backgroundColor: SKILL_COLOR[s] }]} />
                </View>
              ))}
            </View>
          ))}
        </Card>

        <Card title="Privacy">
          <T style={styles.soft}>
            Your child’s first name, character and learning progress are saved only on this device. There are no
            accounts, and we never receive any of it.
          </T>
          <T style={styles.soft}>
            In the free version, Google AdMob shows one small ad on the home screen, on the “Great job!” screen and
            in this Parent Area, never in a lesson. Ads are rated for all ages and are not based on your child’s
            interests. To show them, Google receives technical details from this device, such as its internet (IP)
            address. The full version has no ads.
          </T>
          <T style={styles.soft}>To delete everything, uninstall the app or clear its storage in your device’s settings.</T>
          <GhostButton label="Read the privacy policy" onPress={() => { Linking.openURL(PRIVACY_URL).catch(() => {}); }} />
          <T style={styles.link} selectable>{PRIVACY_URL.replace('https://', '')}</T>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useScaled(sheet);
  return <View style={styles.card}><H style={styles.cardTitle}>{title}</H>{children}</View>;
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useScaled(sheet);
  return (
    <View style={styles.stat}>
      <H style={styles.statValue}>{value}</H>
      <T style={styles.statLabel}>{label}</T>
    </View>
  );
}

const sheet = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page, paddingHorizontal: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 8 },
  title: { flex: 1, fontSize: 18, lineHeight: 26 },
  content: { gap: 12, paddingBottom: 20, width: '100%', maxWidth: 720, alignSelf: 'center' },
  card: { backgroundColor: '#fff', borderWidth: 2, borderColor: C.line, borderRadius: 18, padding: 14, gap: 6 },
  cardTitle: { fontSize: 16, lineHeight: 24, color: C.leafDark },
  strong: { fontSize: 15 },
  soft: { color: C.inkSoft, fontSize: 13.5 },
  link: { color: C.inkSoft, fontSize: 12.5, textAlign: 'center' },
  track: { height: 14, borderRadius: 8, backgroundColor: C.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: C.leaf },
  row: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: C.cream, borderRadius: 12, padding: 8, alignItems: 'center' },
  statValue: { fontSize: 20, lineHeight: 28, color: C.leafDark },
  statLabel: { fontSize: 12.5, lineHeight: 17, textAlign: 'center' },
  tip: { backgroundColor: C.leafBg, borderRadius: 14, padding: 12, color: C.leafDark, lineHeight: 24 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 12.5, color: C.inkSoft },
  dot: { width: 10, height: 10, borderRadius: 5 },
  skillRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  skillLetter: { width: 30 },
  bar: { flex: 1, height: 10, borderRadius: 6, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: '100%' },
});
