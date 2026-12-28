import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot } from '../components/art';
import { Ar, BigButton, GhostButton, H, T } from '../components/ui';
import { GameNode, MAPS, NODES } from '../data/nodes';
import type { RootStackParamList } from '../navigation/types';
import { certSubtitle, ensureCertRecord, mapComplete, mapMaxStars, mapNodeIdxs, mapStars } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { C, F } from '../theme';
import { prettyDate } from '../util';
import { useScaled } from '../zoom';

function nodeTitle(n: GameNode): string {
  switch (n.type) {
    case 'letter': return `${n.letter!.letter} · ${n.letter!.translit}`;
    case 'checkpoint': return '🌟 Review';
    case 'vocab': return `🗂️ ${n.module!.title}`;
    case 'story': return `📖 ${n.story!.title}`;
    default: return `🏆 ${n.group.title} Challenge`;
  }
}

export default function CertificateScreen({ navigation, route }: NativeStackScreenProps<RootStackParamList, 'Certificate'>) {
  const styles = useScaled(sheet);
  const { mapIndex: mi } = route.params;
  const { profile, update } = useProfile();
  const [renaming, setRenaming] = useState(false);
  const ready = mapComplete(profile, mi);

  useEffect(() => { if (ready) update((p) => ensureCertRecord(p, mi)); }, [ready, mi, update]);

  let body;
  if (!ready) body = <ToDo mi={mi} onPlay={(nodeIndex) => navigation.navigate('Lesson', { nodeIndex })} />;
  else if (!profile.certName || renaming) {
    body = <NameForm initial={profile.certName || profile.name} onSave={(name) => { update((p) => { p.certName = name; }); setRenaming(false); }} />;
  } else if (profile.certRecords[mi]) body = <Certificate mi={mi} />;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <GhostButton label="◀ Map" onPress={() => navigation.popTo('Map', { mapIndex: mi, nonce: Date.now() })} />
        <H style={styles.topTitle} numberOfLines={1}>Map {mi + 1} Certificate</H>
        {ready && profile.certName !== '' && !renaming && <GhostButton label="✏️ Name" onPress={() => setRenaming(true)} />}
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">{body}</ScrollView>
    </SafeAreaView>
  );
}

function ToDo({ mi, onPlay }: { mi: number; onPlay: (nodeIndex: number) => void }) {
  const styles = useScaled(sheet);
  const { profile } = useProfile();
  return (
    <View style={styles.todo}>
      <T style={styles.lead}>Almost there! Finish these to earn the {MAPS[mi].group.title} certificate.</T>
      {mapNodeIdxs(mi).map((i) => {
        const done = i < profile.unlockedIndex;
        return (
          <View key={i} style={[styles.todoRow, done && styles.todoDone]}>
            <T>{done ? '✅' : i === profile.unlockedIndex ? '⭕' : '🔒'}</T>
            <H style={styles.todoLabel}>{nodeTitle(NODES[i])}</H>
            {i === profile.unlockedIndex && <BigButton small tone="sun" label="Play" onPress={() => onPlay(i)} />}
          </View>
        );
      })}
    </View>
  );
}

function NameForm({ initial, onSave }: { initial: string; onSave: (name: string) => void }) {
  const styles = useScaled(sheet);
  const [name, setName] = useState(initial);
  const ok = name.trim().length > 0;
  return (
    <View style={styles.form}>
      <H style={styles.formTitle}>What name goes on the certificate?</H>
      <TextInput
        value={name} onChangeText={setName} maxLength={40} autoCapitalize="words" autoCorrect={false}
        accessibilityLabel="Name on the certificate" style={styles.input}
        returnKeyType="done" onSubmitEditing={() => ok && onSave(name.trim())}
      />
      <BigButton label="Save" disabled={!ok} onPress={() => onSave(name.trim())} />
    </View>
  );
}

function Certificate({ mi }: { mi: number }) {
  const styles = useScaled(sheet);
  const { profile } = useProfile();
  const { width, height } = useWindowDimensions();
  const wide = width > height;
  const { group } = MAPS[mi];
  const record = profile.certRecords[mi];
  const max = mapMaxStars(mi);
  const subtitle = certSubtitle(mi);
  return (
    <View style={styles.cert}>
      <View style={[styles.certInner, wide && styles.certWide]}>
        {(['tl', 'tr', 'bl', 'br'] as const).map((c) => <View key={c} style={[styles.corner, styles[c]]} />)}
        <View style={[styles.side, wide && styles.sideWide]}>
          <Mascot size={56} />
          <Ar size={30} style={styles.green}>شَهَادَةُ إِتْمَام</Ar>
          <Ar size={15} style={styles.green}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Ar>
        </View>
        <View style={[styles.main, wide && styles.mainWide]}>
          <H style={styles.eyebrow}>ARABIC ADVENTURE · KIDS CORNER</H>
          <H style={styles.certTitle}>Certificate of Completion</H>
          <T style={styles.soft}>This certifies that</T>
          <H style={styles.certName}>{profile.certName}</H>
          <T style={styles.soft}>has finished every lesson on</T>
          <H style={styles.course}>{group.icon} Map {mi + 1} · {group.title}</H>
          <T style={styles.soft}>{subtitle}</T>
          <View style={styles.meta}>
            {max > 0 && <Meta label="Stars" value={`${mapStars(profile, mi)} / ${max}`} />}
            <Meta label="Date" value={prettyDate(record.date)} />
            <Meta label="Certificate ID" value={record.id} />
          </View>
        </View>
      </View>
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  const styles = useScaled(sheet);
  return (
    <View style={styles.metaItem}>
      <T style={styles.metaLabel}>{label}</T>
      <H style={styles.metaValue}>{value}</H>
    </View>
  );
}

const sheet = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.leafBg, paddingHorizontal: 10 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 8 },
  topTitle: { flex: 1, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 12 },

  todo: { width: '100%', maxWidth: 520, gap: 9 },
  lead: { color: C.inkSoft, textAlign: 'center', marginBottom: 6 },
  todoRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, backgroundColor: '#fff',
    borderWidth: 2, borderColor: C.sunDark, borderRadius: 16, paddingHorizontal: 14,
  },
  todoDone: { borderColor: C.leaf, backgroundColor: '#f2faf4' },
  todoLabel: { flex: 1, fontSize: 15.5, lineHeight: 26 },

  form: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 22, padding: 20, gap: 14, alignItems: 'center' },
  formTitle: { fontSize: 18, lineHeight: 26, textAlign: 'center' },
  input: {
    width: '100%', borderWidth: 2, borderColor: C.line, borderRadius: 16, backgroundColor: C.cream,
    minHeight: 52, fontSize: 18, fontFamily: F.body, color: C.ink, textAlign: 'center',
  },

  cert: { width: '100%', maxWidth: 960, borderWidth: 3, borderColor: C.leafDark, borderRadius: 12, padding: 5, backgroundColor: '#d7f0dd' },
  certInner: {
    borderWidth: 1.5, borderColor: C.leafDark, borderRadius: 8, backgroundColor: '#f5fbf7',
    alignItems: 'center', padding: 20, gap: 12,
  },
  certWide: { flexDirection: 'row', paddingHorizontal: 30, gap: 24 },
  corner: { position: 'absolute', width: 14, height: 14, borderWidth: 2, borderColor: C.leafDark, transform: [{ rotate: '45deg' }], opacity: 0.55 },
  tl: { top: 10, left: 10 }, tr: { top: 10, right: 10 }, bl: { bottom: 10, left: 10 }, br: { bottom: 10, right: 10 },
  side: { alignItems: 'center', borderBottomWidth: 2, borderColor: C.leafDark, paddingBottom: 8, paddingHorizontal: 16 },
  sideWide: { borderBottomWidth: 0, borderRightWidth: 2, paddingBottom: 0, paddingLeft: 0, paddingRight: 24, width: '30%' },
  green: { color: C.leafDark },
  main: { alignItems: 'center' },
  mainWide: { flex: 1 },
  eyebrow: { fontSize: 12, lineHeight: 18, letterSpacing: 1, color: C.leafDark, textAlign: 'center' },
  certTitle: { fontSize: 24, lineHeight: 34, textAlign: 'center' },
  soft: { color: C.inkSoft, textAlign: 'center' },
  certName: { fontSize: 28, lineHeight: 40, color: C.leafDark, textAlign: 'center' },
  course: { fontSize: 17, lineHeight: 26, color: C.leafDark, textAlign: 'center' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 24, rowGap: 6, marginTop: 14 },
  metaItem: { alignItems: 'center' },
  metaLabel: { fontSize: 12.5, lineHeight: 18, color: C.inkSoft },
  metaValue: { fontSize: 14.5, lineHeight: 21 },
});
