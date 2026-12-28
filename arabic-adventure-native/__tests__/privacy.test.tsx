import AsyncStorage from '@react-native-async-storage/async-storage';
import fs from 'fs';
import path from 'path';
import React from 'react';
import { Linking } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { PRIVACY_URL } from '../src/screens/ParentDashboardScreen';
import { defaultProfile } from '../src/state/profile';

jest.useFakeTimers();

test('the privacy notice is behind the grown-ups question and opens the policy', async () => {
  await AsyncStorage.setItem('arabic-adventure-profile', JSON.stringify(defaultProfile('Sara')));
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  let app!: TestRenderer.ReactTestRenderer;
  await act(async () => { app = TestRenderer.create(<App />); await jest.advanceTimersByTimeAsync(500); });

  const tap = async (label: string) => {
    const button = app.root.findAll((n) => n.props.label === label && typeof n.props.onPress === 'function')[0];
    if (!button) throw new Error(`No button: ${label}`);
    await act(async () => { button.props.onPress(); await jest.advanceTimersByTimeAsync(500); });
  };
  const text = () => JSON.stringify(app.toJSON());

  await tap('👪 PARENT AREA');
  expect(text()).not.toContain('Read the privacy policy');
  const [, a, b] = text().match(/"(\d+)"," × ","(\d+)"/)!;
  await tap(String(Number(a) * Number(b)));
  expect(text()).toContain('saved only on this device');
  await tap('Read the privacy policy');
  expect(open).toHaveBeenCalledWith(PRIVACY_URL);
  await act(async () => app.unmount());
});

// The policy promises these. If one has to change, the policy, the notice in the
// Parent Area and the Data safety answers on Google Play must change with it.
test('the released app still matches its privacy policy', () => {
  const root = path.join(__dirname, '..');
  const manifest = fs.readFileSync(path.join(root, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  expect(manifest).not.toContain('uses-permission');
  expect(manifest).toContain('android:allowBackup="false"');
  expect(fs.existsSync(path.join(root, '..', path.basename(PRIVACY_URL)))).toBe(true);
});
