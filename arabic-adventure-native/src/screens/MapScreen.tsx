import React, { useCallback, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MAPS, NODES, mapIndexForNodeIdx } from '../data/nodes';
import {
  Profile, loadProfile, nodeStatus, currentContinueTarget, starsFor,
  mapDoneCount, totalStars,
} from '../state/profile';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Map'>;

function nodeLabel(n: (typeof NODES)[number]): string {
  if (n.type === 'letter' && n.letter) return n.letter.translit;
  if (n.type === 'checkpoint') return 'Review';
  if (n.type === 'vocab' && n.module) return n.module.title;
  if (n.type === 'story') return 'Story';
  if (n.type === 'final') return n.group.title;
  return '';
}

function nodeGlyph(n: (typeof NODES)[number], done: boolean): string {
  if (n.type === 'letter' && n.letter) return n.letter.letter;
  if (n.type === 'checkpoint') return done ? '✅' : '🌟';
  if (n.type === 'vocab') return done ? '✅' : '🗂️';
  if (n.type === 'story') return done ? '✅' : '📖';
  if (n.type === 'final') return done ? '🏆' : '🔓';
  return '';
}

function nodeColor(n: (typeof NODES)[number], status: string): string {
  if (status === 'locked') return '#b7bdbc';
  if (n.type === 'checkpoint') return '#b877d8';
  if (n.type === 'vocab') return '#ff8a65';
  if (n.type === 'story') return '#2f97c2';
  if (n.type === 'final') return '#ffc94d';
  if (status === 'complete') return '#ffc94d';
  return '#3fae6a';
}

export default function MapScreen({ navigation, route }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [viewMap, setViewMap] = useState(0);

  const refresh = useCallback(() => {
    loadProfile('Explorer').then((p) => {
      setProfile(p);
      const jumpTo = route.params?.jumpTo;
      const target = typeof jumpTo === 'number' ? jumpTo : currentContinueTarget(p);
      setViewMap(mapIndexForNodeIdx(target));
    });
  }, [route.params?.jumpTo]);

  useFocusEffect(refresh);

  if (!profile) return null;

  const map = MAPS[viewMap];
  const doneOnMap = mapDoneCount(profile, viewMap);
  const nodeCount = map.to - map.from;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topbar}>
        <Text style={styles.name}>{profile.avatar} {profile.name}</Text>
        <View style={styles.statsRow}>
          <Text style={styles.stat}>⭐ {totalStars(profile)}</Text>
          <Text style={styles.stat}>🪙 {profile.coins}</Text>
          <Text style={styles.stat}>📍 {Math.min(profile.unlockedIndex, NODES.length)}/{NODES.length}</Text>
        </View>
        <Pressable onPress={() => navigation.navigate('Home')}><Text style={styles.homeLink}>🏠 Home</Text></Pressable>
      </View>

      <View style={styles.navRow}>
        <Pressable disabled={viewMap === 0} onPress={() => setViewMap((v) => v - 1)} style={[styles.navBtn, viewMap === 0 && styles.navBtnDisabled]}>
          <Text style={styles.navBtnText}>◀</Text>
        </Pressable>
        <Text style={styles.mapTitle}>Map {viewMap + 1} · {map.group.icon} {map.group.title}</Text>
        <Pressable disabled={viewMap === MAPS.length - 1} onPress={() => setViewMap((v) => v + 1)} style={[styles.navBtn, viewMap === MAPS.length - 1 && styles.navBtnDisabled]}>
          <Text style={styles.navBtnText}>▶</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.nodeGrid}>
        {Array.from({ length: nodeCount }, (_, i) => map.from + i).map((idx) => {
          const n = NODES[idx];
          const status = nodeStatus(profile, idx);
          const done = status === 'complete';
          const stars = n.type === 'letter' ? starsFor(profile, n.id) : 0;
          const isFinal = n.type === 'final';
          return (
            <Pressable
              key={n.id}
              disabled={status === 'locked'}
              onPress={() => {
                if (n.type === 'letter') navigation.navigate('Letter', { nodeIndex: idx });
                else if (n.type === 'final') navigation.navigate('Certificate', { mapIndex: viewMap });
                // checkpoint / vocab / story screens: TODO, next milestone
              }}
              style={styles.nodeCol}
            >
              <View style={[
                styles.nodeCircle,
                isFinal && styles.nodeCircleFinal,
                { backgroundColor: nodeColor(n, status) },
              ]}
              >
                <Text style={styles.nodeGlyph}>{status === 'locked' ? '🔒' : nodeGlyph(n, done)}</Text>
              </View>
              <Text style={styles.nodeLabel}>{nodeLabel(n)}</Text>
              {stars > 0 && <Text style={styles.nodeStars}>{'★'.repeat(stars)}</Text>}
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={styles.helpText}>
        {doneOnMap === nodeCount ? 'This whole map is finished — tap ▶ for the next one!' : 'Tap the glowing stone to keep going!'}
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#e8f5ec' },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#dfe8dd' },
  name: { fontWeight: '800', fontSize: 15 },
  statsRow: { flexDirection: 'row', gap: 10 },
  stat: { fontWeight: '700', fontSize: 13 },
  homeLink: { fontWeight: '700', fontSize: 13 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  navBtn: { backgroundColor: '#ff8a65', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  navBtnDisabled: { opacity: 0.35 },
  navBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  mapTitle: { backgroundColor: '#6a4fb0', color: '#fff', fontWeight: '800', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 14, fontSize: 13 },
  nodeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 18, padding: 20 },
  nodeCol: { alignItems: 'center', width: 84 },
  nodeCircle: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#fff', elevation: 3 },
  nodeCircleFinal: { width: 80, height: 80, borderRadius: 40 },
  nodeGlyph: { fontSize: 26, fontFamily: undefined, color: '#fff' },
  nodeLabel: { fontSize: 12, fontWeight: '700', color: '#5a6b5c', marginTop: 4, textAlign: 'center' },
  nodeStars: { fontSize: 11, color: '#e0a422' },
  helpText: { textAlign: 'center', color: '#5a6b5c', paddingBottom: 16 },
});
