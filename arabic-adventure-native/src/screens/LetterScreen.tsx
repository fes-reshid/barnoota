import React, { useCallback, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { NODES } from '../data/nodes';
import { loadProfile, Profile, saveProfile, starsFor, unlockNext } from '../state/profile';
import { speakArabic, speakEnglish } from '../audio';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Letter'>;

/* First vertical slice of the letter lesson: meet the letter, hear its
   name and example word, then mark it done. The web app's full step
   sequence (trace, find, match, colour, word-match minigame) ports
   next — this proves the data/audio/navigation/persistence pipeline
   end-to-end first. */
export default function LetterScreen({ navigation, route }: Props) {
  const { nodeIndex } = route.params;
  const node = NODES[nodeIndex];
  const letter = node.letter!;
  const [profile, setProfile] = useState<Profile | null>(null);

  useFocusEffect(useCallback(() => {
    loadProfile('Explorer').then(setProfile);
  }, []));

  if (!profile) return null;

  async function finish() {
    const stars = Math.max(starsFor(profile!, node.id), 3);
    profile!.stars[node.id] = stars;
    profile!.coins += 8;
    unlockNext(profile!);
    await saveProfile(profile!);
    navigation.replace('Map', { jumpTo: Math.min(profile!.unlockedIndex, NODES.length - 1) });
  }

  return (
    <SafeAreaView style={styles.container}>
      <Pressable style={styles.closeBtn} onPress={() => navigation.navigate('Map', {})}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>

      <Text style={styles.heroLetter}>{letter.letter}</Text>
      <Text style={styles.heroName}>{letter.translit} · <Text style={styles.arabic}>{letter.name}</Text></Text>

      <Pressable style={styles.speakBtn} onPress={() => speakArabic(letter.letter)}>
        <Text style={styles.speakText}>🔊 Listen</Text>
      </Pressable>

      <View style={styles.wordCard}>
        <Text style={styles.wordEmoji}>{letter.emoji.startsWith('ICON:') ? '🏷️' : letter.emoji}</Text>
        <Text style={styles.wordArabic}>{letter.word}</Text>
        <Text style={styles.wordEnglish}>{letter.english}</Text>
        <View style={styles.wordButtons}>
          <Pressable style={styles.smallSpeakBtn} onPress={() => speakArabic(letter.word)}>
            <Text style={styles.smallSpeakText}>🔊 Word</Text>
          </Pressable>
          <Pressable style={styles.smallSpeakBtnEn} onPress={() => speakEnglish(letter.english)}>
            <Text style={styles.smallSpeakText}>🔊 English</Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.bigButton} onPress={finish}>
        <Text style={styles.bigButtonText}>✓ I've learned it!</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', alignItems: 'center', padding: 24 },
  closeBtn: { position: 'absolute', top: 16, left: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: '#f2f1ee', alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, fontWeight: '800' },
  heroLetter: { fontSize: 96, fontWeight: '800', color: '#2c8350', marginTop: 48 },
  heroName: { fontSize: 20, fontWeight: '700', color: '#26352a', marginBottom: 16 },
  arabic: { fontSize: 22 },
  speakBtn: { backgroundColor: '#57c2e8', borderRadius: 22, paddingVertical: 10, paddingHorizontal: 22, marginBottom: 24 },
  speakText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  wordCard: { backgroundColor: '#fbf8ef', borderRadius: 20, padding: 20, alignItems: 'center', width: '100%', marginBottom: 24 },
  wordEmoji: { fontSize: 56, marginBottom: 8 },
  wordArabic: { fontSize: 30, fontWeight: '700', color: '#e0603a' },
  wordEnglish: { fontSize: 16, color: '#5a6b5c', marginBottom: 12 },
  wordButtons: { flexDirection: 'row', gap: 10 },
  smallSpeakBtn: { backgroundColor: '#57c2e8', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 14 },
  smallSpeakBtnEn: { backgroundColor: '#ff8a65', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 14 },
  smallSpeakText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  bigButton: { backgroundColor: '#3fae6a', borderRadius: 24, paddingVertical: 14, paddingHorizontal: 36, marginTop: 'auto', marginBottom: 24, width: '80%', alignItems: 'center' },
  bigButtonText: { color: '#fff', fontWeight: '800', fontSize: 17 },
});
