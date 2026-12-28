import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { NativeModules } from 'react-native';
import * as Ads from 'react-native-google-mobile-ads';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../src/screens/HomeScreen';
import ParentDashboardScreen from '../src/screens/ParentDashboardScreen';
import ParentGateScreen from '../src/screens/ParentGateScreen';
import RewardScreen from '../src/screens/RewardScreen';
import { FullVersionProvider } from '../src/state/FullVersionContext';
import { ProfileProvider, useProfile } from '../src/state/ProfileContext';
import { defaultProfile } from '../src/state/profile';

jest.useFakeTimers();

const play = NativeModules.FullVersion;
const adCalls = (Ads as unknown as { calls: unknown[] }).calls;
const Stack = createNativeStackNavigator();
const KEY = 'arabic-adventure-full-version';
let app: TestRenderer.ReactTestRenderer;

const wait = () => jest.advanceTimersByTimeAsync(500);
const text = () => JSON.stringify(app.toJSON());
const ads = () => app.root.findAll((n) => typeof n.type === 'string' && n.props.testID === 'ad').length;
const find = (label: string) => app.root.findAll((n) => n.props.label === label && typeof n.props.onPress === 'function')[0];
const tap = async (label: string) => {
  if (!find(label)) throw new Error(`No button: ${label}`);
  await act(async () => { find(label).props.onPress(); await wait(); });
};

/* Like the real app, which opens no screen before the child's profile is there. */
const WhenLoaded = ({ children }: { children: React.ReactNode }) => (useProfile().profile ? children : null);

/* The screen a child sees after finishing a lesson, or the one the app opens on. */
async function finishALesson() { await open('Reward'); }
async function open(first: 'Reward' | 'Home') {
  await act(async () => {
    app = TestRenderer.create(
      <FullVersionProvider>
        <ProfileProvider>
          <WhenLoaded>
            <NavigationContainer>
              <Stack.Navigator initialRouteName={first}>
                <Stack.Screen name="Home" component={HomeScreen as never} />
                <Stack.Screen
                  name="Reward" component={RewardScreen as never}
                  initialParams={{ nodeIndex: 0, title: 'Great job!', subtitle: 'You finished Alif', stars: 3, coins: 10 }}
                />
                <Stack.Screen name="ParentGate" component={ParentGateScreen as never} />
                <Stack.Screen name="ParentDashboard" component={ParentDashboardScreen as never} />
              </Stack.Navigator>
            </NavigationContainer>
          </WhenLoaded>
        </ProfileProvider>
      </FullVersionProvider>,
    );
    await wait();
  });
}

async function passTheGate() {
  await tap('👪 Grown-ups: buy full version');
  expect(text()).not.toContain('$4.99');
  const [, a, b] = text().match(/"(\d+)"," × ","(\d+)"/)!;
  await tap(String(Number(a) * Number(b)));
}

beforeEach(async () => {
  play.answer = { owned: false, pending: false, price: '$4.99' };
  play.buy.mockImplementation(async () => null);
  adCalls.length = 0;
  await AsyncStorage.setItem('arabic-adventure-profile', JSON.stringify(defaultProfile('Sara')));
  await AsyncStorage.setItem(KEY, 'no');
});
afterEach(async () => { await act(async () => app.unmount()); });

test('a family that owns the full version never has ads requested, even offline', async () => {
  await AsyncStorage.setItem(KEY, 'yes');
  play.check.mockRejectedValueOnce(new Error('offline'));
  await finishALesson();
  expect(text()).toContain('Great job!');
  expect(find('▶ Continue')).toBeTruthy();
  expect(find('👪 Grown-ups: buy full version')).toBeUndefined();
  expect(ads()).toBe(0);
  expect(adCalls).toEqual([]);
});

test('no ad is requested until Google Play has said whether the full version is owned', async () => {
  let answer!: (a: unknown) => void;
  play.check.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve; }));
  await finishALesson();
  expect(ads()).toBe(0);
  expect(adCalls).toEqual([]);
  await act(async () => { answer(play.answer); await wait(); });
  expect(ads()).toBe(1);

  // Labelled once there is an ad to label, and not when there is none, such as offline.
  const banner = () => app.root.find((n) => typeof n.type === 'string' && n.props.testID === 'ad');
  expect(text()).not.toContain('Advertisement');
  await act(async () => { banner().props.onAdLoaded(); });
  expect(text()).toContain('Advertisement');
  await act(async () => { banner().props.onAdFailedToLoad(new Error('offline')); });
  expect(text()).not.toContain('Advertisement');
});

test('a grown-up can buy it after a lesson, and the ads go away', async () => {
  await finishALesson();
  expect(ads()).toBe(1);
  expect(find('▶ Continue')).toBeTruthy();
  await passTheGate();
  play.buy.mockImplementation(async () => { play.answer = { ...play.answer, owned: true }; return null; });
  await tap('Buy full version · $4.99');
  expect(text()).toContain('You have the full version');
  expect(ads()).toBe(0);
  expect(await AsyncStorage.getItem(KEY)).toBe('yes');
});

test('a grown-up can buy it from Home too, and then the button is gone', async () => {
  await open('Home');
  await passTheGate();
  play.buy.mockImplementation(async () => { play.answer = { ...play.answer, owned: true }; return null; });
  await tap('Buy full version · $4.99');
  expect(text()).toContain('You have the full version');
  await tap('◀ Back');
  expect(text()).toContain('Welcome, ');
  expect(find('👪 Grown-ups: buy full version')).toBeUndefined();
  expect(ads()).toBe(0);
});

test('cancelling, failing or waiting for approval never counts as bought', async () => {
  await finishALesson();
  await passTheGate();
  await tap('Buy full version · $4.99');
  expect(text()).not.toContain('You have the full version');

  play.buy.mockImplementationOnce(async () => { throw new Error('declined'); });
  await tap('Buy full version · $4.99');
  expect(text()).toContain('could not finish the purchase');

  play.answer = { owned: false, pending: true, price: '$4.99' };
  await tap('Already bought it? Check again');
  expect(text()).toContain('waiting for approval');
  expect(find('Buy full version · $4.99')).toBeUndefined();
  expect(ads()).toBe(1);
});

test('a refund brings the free version back', async () => {
  await AsyncStorage.setItem(KEY, 'yes');
  await finishALesson();
  expect(ads()).toBe(1);
  expect(await AsyncStorage.getItem(KEY)).toBe('no');
});
