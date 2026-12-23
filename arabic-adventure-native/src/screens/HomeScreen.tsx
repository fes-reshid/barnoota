import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { loadProfile, Profile, totalStars } from '../state/profile';
import { currentContinueTarget } from '../state/profile';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);

  const refresh = useCallback(() => {
    loadProfile('Explorer').then(setProfile);
  }, []);

  useEffect(refresh, [refresh]);
  useFocusEffect(refresh);

  if (!profile) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#3fae6a" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>🐿️ Arabic Adventure</Text>
      <Text style={styles.subtitle}>رحلة الحروف</Text>
      <Text style={styles.welcome}>Welcome back, {profile.name}!</Text>

      <View style={styles.statsRow}>
        <View style={styles.statChip}><Text style={styles.statText}>⭐ {totalStars(profile)}</Text></View>
        <View style={styles.statChip}><Text style={styles.statText}>🔥 {profile.streak}</Text></View>
        <View style={styles.statChip}><Text style={styles.statText}>🪙 {profile.coins}</Text></View>
      </View>

      <Pressable
        style={styles.bigButton}
        onPress={() => navigation.navigate('Map', { jumpTo: currentContinueTarget(profile) })}
      >
        <Text style={styles.bigButtonText}>▶ Continue</Text>
      </Pressable>
      <Pressable
        style={[styles.bigButton, styles.secondaryButton]}
        onPress={() => navigation.navigate('Map', {})}
      >
        <Text style={[styles.bigButtonText, styles.secondaryButtonText]}>🗺️ Map</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fbf8ef', padding: 24, alignItems: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '800', color: '#2c8350', marginTop: 24 },
  subtitle: { fontSize: 18, color: '#2f97c2', marginBottom: 20 },
  welcome: { fontSize: 18, fontWeight: '700', color: '#26352a', marginBottom: 16 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 32 },
  statChip: { backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#dfe8dd', borderRadius: 18, paddingVertical: 8, paddingHorizontal: 16 },
  statText: { fontWeight: '800', fontSize: 15 },
  bigButton: { backgroundColor: '#3fae6a', borderRadius: 24, paddingVertical: 14, paddingHorizontal: 36, marginBottom: 12, width: '80%', alignItems: 'center' },
  bigButtonText: { color: '#fff', fontWeight: '800', fontSize: 17 },
  secondaryButton: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#dfe8dd' },
  secondaryButtonText: { color: '#26352a' },
});
