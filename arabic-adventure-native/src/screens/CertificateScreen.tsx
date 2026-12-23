import React, { useCallback, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MAPS } from '../data/nodes';
import { loadProfile, Profile, mapComplete, mapStars, mapMaxStars, certRecord, saveProfile } from '../state/profile';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Certificate'>;

/* Placeholder for the full landscape/calligraphy certificate design
   from the web app — next milestone once the core lesson flow is
   ported. This proves the data is there and the screen is reachable. */
export default function CertificateScreen({ navigation, route }: Props) {
  const mi = route.params?.mapIndex ?? 0;
  const [profile, setProfile] = useState<Profile | null>(null);

  useFocusEffect(useCallback(() => {
    loadProfile('Explorer').then(setProfile);
  }, []));

  if (!profile) return null;
  const map = MAPS[mi];
  const ready = mapComplete(profile, mi);

  if (!ready) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Map {mi + 1} Certificate</Text>
        <Text style={styles.body}>Finish every stop on this map to earn it!</Text>
        <Pressable style={styles.button} onPress={() => navigation.navigate('Map', {})}>
          <Text style={styles.buttonText}>🗺️ Back to map</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const rec = certRecord(profile, mi);
  saveProfile(profile);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.eyebrow}>ARABIC ADVENTURE</Text>
      <Text style={styles.title}>Certificate of Completion</Text>
      <Text style={styles.body}>This certifies that</Text>
      <Text style={styles.name}>{profile.name}</Text>
      <Text style={styles.body}>has finished every lesson on</Text>
      <Text style={styles.course}>{map.group.icon} Map {mi + 1} · {map.group.title}</Text>
      <Text style={styles.meta}>Stars: {mapStars(profile, mi)} / {mapMaxStars(mi)}</Text>
      <Text style={styles.meta}>Certificate ID: {rec.id}</Text>
      <Pressable style={styles.button} onPress={() => navigation.navigate('Map', {})}>
        <Text style={styles.buttonText}>🗺️ Back to map</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#e6f6ec', alignItems: 'center', justifyContent: 'center', padding: 24 },
  eyebrow: { fontWeight: '800', fontSize: 12, letterSpacing: 1, color: '#2c8350' },
  title: { fontSize: 22, fontWeight: '800', marginVertical: 8, textAlign: 'center' },
  body: { fontSize: 14, color: '#5a6b5c', marginTop: 4 },
  name: { fontSize: 24, fontWeight: '800', color: '#e0a422', fontStyle: 'italic', marginVertical: 6 },
  course: { fontSize: 16, fontWeight: '800', color: '#2c8350', marginTop: 8 },
  meta: { fontSize: 12, color: '#5a6b5c', marginTop: 6 },
  button: { backgroundColor: '#3fae6a', borderRadius: 20, paddingVertical: 12, paddingHorizontal: 28, marginTop: 28 },
  buttonText: { color: '#fff', fontWeight: '800' },
});
