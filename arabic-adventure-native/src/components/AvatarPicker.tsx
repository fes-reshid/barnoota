import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { playTap } from '../audio';
import { AVATARS } from '../state/profile';
import { C } from '../theme';
import { BigButton, Emoji, H } from './ui';
import { useScaled } from '../zoom';

export function AvatarGrid({ value, onPick }: { value: string; onPick: (a: string) => void }) {
  const styles = useScaled(sheet);
  return (
    <View style={styles.grid}>
      {AVATARS.map((a) => (
        <Pressable
          key={a}
          accessibilityRole="button"
          accessibilityLabel={a}
          accessibilityState={{ selected: a === value }}
          onPress={() => { playTap(); onPick(a); }}
          style={[styles.pick, a === value && styles.on]}
        >
          <Emoji size={25}>{a}</Emoji>
        </Pressable>
      ))}
    </View>
  );
}

export function AvatarModal({ visible, value, onPick, onClose }: {
  visible: boolean; value: string; onPick: (a: string) => void; onClose: () => void;
}) {
  const styles = useScaled(sheet);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.back}>
        <View style={styles.box}>
          <H style={styles.title}>Choose your character</H>
          <AvatarGrid value={value} onPick={onPick} />
          <BigButton small label="Done" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const sheet = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginVertical: 12, maxWidth: 330 },
  pick: {
    width: 47, height: 47, borderRadius: 14, borderWidth: 3, borderColor: C.line, backgroundColor: C.cream,
    alignItems: 'center', justifyContent: 'center',
  },
  on: { borderColor: C.leaf, backgroundColor: C.leafBg },
  back: { flex: 1, backgroundColor: 'rgba(30,50,35,0.55)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: { backgroundColor: '#fff', borderRadius: 22, padding: 20, alignItems: 'center', maxWidth: 380, width: '100%' },
  title: { fontSize: 20, lineHeight: 28 },
});
