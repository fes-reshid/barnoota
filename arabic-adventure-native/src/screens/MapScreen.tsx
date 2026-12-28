import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { playTap } from '../audio';
import { AvatarModal } from '../components/AvatarPicker';
import { BigButton, Emoji, GhostButton, H, T } from '../components/ui';
import { mapIndexForNodeIdx, MAPS, NODES } from '../data/nodes';
import { MapBoard } from '../map/MapBoard';
import type { RootStackParamList } from '../navigation/types';
import { currentContinueTarget, mapDoneCount, mapNodeIdxs, Profile, totalStars } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { C } from '../theme';

function helpText(p: Profile, mi: number): string {
  const current = currentContinueTarget(p);
  if (p.unlockedIndex >= MAPS[mi].to) {
    return mi < MAPS.length - 1 ? 'This whole map is finished — tap ▶ for the next one!' : 'You finished the whole adventure!';
  }
  return current < MAPS[mi].from ? 'Finish the earlier maps first, then this one unlocks.' : 'Tap the glowing stone to keep going!';
}

export default function MapScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, 'Map'>) {
  const { profile, update } = useProfile();
  const win = useWindowDimensions();
  const wide = win.width > win.height;
  const { mapIndex, walkFrom, nonce } = route.params ?? {};
  const current = currentContinueTarget(profile);
  const [mi, setMi] = useState(mapIndex ?? mapIndexForNodeIdx(current));
  const [walk, setWalk] = useState<number | null>(null);
  const [picking, setPicking] = useState(false);
  const [board, setBoard] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (nonce === undefined) return;
    const to = mapIndex ?? mapIndexForNodeIdx(current);
    setMi(to);
    setWalk(walkFrom !== undefined && walkFrom !== current && mapIndexForNodeIdx(walkFrom) === to ? walkFrom : null);
    // Only a fresh arrival should move the map or start a walk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nonce]);

  const flip = (by: number) => { playTap(); setWalk(null); setMi(mi + by); };
  const { group } = MAPS[mi];
  const done = mapDoneCount(profile, mi);
  const total = mapNodeIdxs(mi).length;

  const certificate = (
    <BigButton
      small
      tone={done === total ? 'leaf' : 'sun'}
      label={done === total ? '🎓 Get my certificate' : `🎓 ${done} of ${total} done`}
      accessibilityLabel={done === total ? `Get my Map ${mi + 1} certificate` : `Map ${mi + 1} certificate, ${done} of ${total} done`}
      onPress={() => navigation.navigate('Certificate', { mapIndex: mi })}
    />
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Change character" style={styles.avatar} onPress={() => { playTap(); setPicking(true); }}>
          <Emoji size={22}>{profile.avatar}</Emoji>
        </Pressable>
        {win.width > 420 && <H style={styles.name} numberOfLines={1}>{profile.name}</H>}
        <H style={styles.stats} numberOfLines={1} adjustsFontSizeToFit>
          🪙 {profile.coins}   ⭐ {totalStars(profile)}   📍 {Math.min(profile.unlockedIndex, NODES.length)}/{NODES.length}
        </H>
        {wide && certificate}
        <GhostButton label="🏠" accessibilityLabel="Home" onPress={() => navigation.popTo('Home')} />
      </View>

      <View style={styles.frame} onLayout={(e) => setBoard({ width: e.nativeEvent.layout.width - 6, height: e.nativeEvent.layout.height - 6 })}>
        {board.height > 0 && (
          <MapBoard
            key={mi}
            profile={profile}
            mapIndex={mi}
            width={board.width}
            height={board.height}
            walkFrom={walk}
            onOpen={(nodeIndex) => { playTap(); navigation.navigate('Lesson', { nodeIndex }); }}
          />
        )}
        <View style={styles.titleWrap} pointerEvents="none">
          <H style={styles.title}>Map {mi + 1} · {group.icon} {group.title}</H>
        </View>
        {mi > 0 && <Arrow side="left" onPress={() => flip(-1)} />}
        {mi < MAPS.length - 1 && <Arrow side="right" onPress={() => flip(1)} />}
      </View>

      {!wide && (
        <View style={styles.bottom}>
          <T style={styles.help}>{helpText(profile, mi)}</T>
          {certificate}
        </View>
      )}
      <AvatarModal visible={picking} value={profile.avatar} onClose={() => setPicking(false)} onPick={(a) => update((p) => { p.avatar = a; })} />
    </SafeAreaView>
  );
}

function Arrow({ side, onPress }: { side: 'left' | 'right'; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={side === 'left' ? 'Previous map' : 'Next map'}
      onPress={onPress}
      style={({ pressed }) => [styles.arrow, side === 'left' ? styles.left : styles.right, pressed && styles.arrowDown]}
    >
      <H style={styles.arrowText}>{side === 'left' ? '◀' : '▶'}</H>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page, paddingHorizontal: 10 },
  top: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 2, borderColor: C.line,
    borderRadius: 18, paddingHorizontal: 8, paddingVertical: 4, marginVertical: 8,
  },
  avatar: {
    width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: C.leaf, backgroundColor: C.leafBg,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: 15, lineHeight: 22, flexShrink: 1 },
  stats: { flex: 1, fontSize: 15, lineHeight: 24, textAlign: 'center' },
  frame: { flex: 1, borderWidth: 3, borderColor: C.sunDark, borderRadius: 22, overflow: 'hidden', marginBottom: 8 },
  titleWrap: { position: 'absolute', top: 8, left: 0, right: 0, alignItems: 'center' },
  title: {
    backgroundColor: C.purple, color: '#fff', fontSize: 14.5, lineHeight: 22, paddingHorizontal: 16, paddingVertical: 3,
    borderRadius: 14, borderWidth: 2, borderColor: '#fff', overflow: 'hidden',
  },
  arrow: {
    position: 'absolute', top: '50%', marginTop: -24, width: 48, height: 48, borderRadius: 24,
    borderWidth: 3, borderColor: '#fff', backgroundColor: C.coral, alignItems: 'center', justifyContent: 'center',
  },
  left: { left: 6 },
  right: { right: 6 },
  arrowDown: { backgroundColor: C.coralDark },
  arrowText: { color: '#fff', fontSize: 17, lineHeight: 24 },
  bottom: { alignItems: 'center', gap: 4, paddingBottom: 8 },
  help: { color: C.inkSoft, textAlign: 'center' },
});
