import React, { useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useFullVersion } from '../state/FullVersionContext';
import { C } from '../theme';
import { BigButton, GhostButton, T } from './ui';
import { useScaled } from '../zoom';

/* The way to the offer from the children's screens. It speaks to grown-ups, and their question comes first. */
export function FullVersionButton({ style }: { style?: StyleProp<ViewStyle> }) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { full } = useFullVersion();
  if (full) return null;
  return <GhostButton label="👪 Grown-ups: buy full version" onPress={() => navigation.navigate('ParentGate')} style={style} />;
}

/* Only shown in the Parent Area, behind the grown-ups question. */
export function FullVersionOffer() {
  const { soft } = useScaled(sheet);
  const { full, checked, pending, price, buy, check } = useFullVersion();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const run = async (work: () => Promise<void>, problem: string) => {
    setBusy(true); setNote('');
    try { await work(); } catch { setNote(problem); } finally { setBusy(false); }
  };

  if (full) return <T>✅ You have the full version. Thank you! There are no ads in the app.</T>;
  return (
    <>
      <T>Pay once to remove every ad, for good. All the lessons stay free either way.</T>
      {pending && <T style={soft}>Your payment is waiting for approval. The ads go away as soon as it is approved.</T>}
      {!pending && price && (
        <BigButton
          small tone="sun" disabled={busy} label={`Buy full version · ${price}`}
          onPress={() => run(buy, 'Google Play could not finish the purchase. Please try again.')}
        />
      )}
      {!pending && !price && checked && (
        <T style={soft}>It can’t be bought right now. Check that you are online and signed in to Google Play.</T>
      )}
      {note !== '' && <T style={soft}>{note}</T>}
      <GhostButton label={busy ? 'Checking…' : 'Already bought it? Check again'} disabled={busy} onPress={() => run(check, '')} />
    </>
  );
}

const sheet = { soft: { color: C.inkSoft, fontSize: 13.5 } };
