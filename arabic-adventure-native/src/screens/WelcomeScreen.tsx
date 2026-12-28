import React, { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AvatarGrid } from '../components/AvatarPicker';
import { Mascot } from '../components/art';
import { Ar, BigButton, H, T } from '../components/ui';
import { AVATARS } from '../state/profile';
import { useProfileStore } from '../state/ProfileContext';
import { C, F } from '../theme';
import { useScaled } from '../zoom';

export default function WelcomeScreen() {
  const styles = useScaled(sheet);
  const { create } = useProfileStore();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const ready = name.trim().length > 0;

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.box}>
            <Mascot size={92} />
            <H style={styles.title}>Arabic Adventure</H>
            <Ar size={22} style={styles.sub}>رَحْلَةُ الْحُرُوف</Ar>
            <T style={styles.body}>Meet every Arabic letter: hear it, find it, trace it, and read it in a real word.</T>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your first name"
              placeholderTextColor="#7c8c7e"
              maxLength={24}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={() => ready && create(name.trim(), avatar)}
              accessibilityLabel="Your first name"
              style={styles.input}
            />
            <T style={styles.pick}>Pick a character</T>
            <AvatarGrid value={avatar} onPick={setAvatar} />
            <BigButton label="▶ Start Adventure" disabled={!ready} onPress={() => create(name.trim(), avatar)} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const sheet = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.page },
  fill: { flex: 1 },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  box: {
    width: '100%', maxWidth: 420, backgroundColor: '#fff', borderWidth: 3, borderColor: C.leafBg,
    borderRadius: 26, padding: 22, alignItems: 'center',
  },
  title: { fontSize: 26, lineHeight: 36, color: C.leafDark },
  sub: { color: C.skyDark },
  body: { color: C.inkSoft, textAlign: 'center', lineHeight: 23, marginBottom: 14 },
  input: {
    width: '100%', borderWidth: 2, borderColor: C.line, borderRadius: 16, backgroundColor: C.cream,
    minHeight: 52, fontSize: 18, fontFamily: F.body, color: C.ink, textAlign: 'center',
  },
  pick: { marginTop: 14, color: C.inkSoft },
});
