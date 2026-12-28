/* eslint-env jest */
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k) => store.get(k) ?? null),
      setItem: jest.fn(async (k, v) => { store.set(k, v); }),
      clear: async () => store.clear(),
    },
  };
});

jest.mock('react-native-sound', () => {
  class Sound {
    constructor(name, _base, onLoad) {
      Sound.requested.push(name);
      setTimeout(() => onLoad(null), 0);
    }

    play(done) { if (done) setTimeout(() => done(true), 10); }

    stop(done) { if (done) done(); }

    release() {}
  }
  Sound.requested = [];
  Sound.MAIN_BUNDLE = '';
  Sound.setCategory = () => {};
  return { __esModule: true, default: Sound };
});

// Google Play, with nothing bought yet. Tests change `answer` to buy or refund.
const { NativeModules } = require('react-native');

NativeModules.FullVersion = {
  answer: { owned: false, pending: false, price: '$4.99' },
  check: jest.fn(async () => ({ ...NativeModules.FullVersion.answer })),
  buy: jest.fn(async () => null),
};

jest.mock('react-native-google-mobile-ads', () => {
  const { View } = require('react-native');
  const calls = [];
  const ads = {
    setRequestConfiguration: async (c) => { calls.push(['configure', c]); },
    initialize: async () => { calls.push(['initialize']); },
  };
  return {
    __esModule: true,
    default: () => ads,
    calls,
    BannerAd: (props) => require('react').createElement(View, { ...props, testID: 'ad' }),
    BannerAdSize: { ANCHORED_ADAPTIVE_BANNER: 'ANCHORED_ADAPTIVE_BANNER' },
    AgeRestrictedTreatment: { CHILD: 'CHILD' },
    MaxAdContentRating: { G: 'G' },
  };
});
