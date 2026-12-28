import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import mobileAds, { AgeRestrictedTreatment, BannerAd, BannerAdSize, MaxAdContentRating } from 'react-native-google-mobile-ads';
import { T } from '../components/ui';
import { useFullVersion } from '../state/FullVersionContext';
import { C } from '../theme';

/* Google's public test IDs, which only show "Test Ad" and earn nothing. Before
   release, put the real banner unit ID here and the real App ID in app.json. */
export const TEST_BANNER = 'ca-app-pub-3940256099942544/6300978111';
export const BANNER_UNIT_ID = TEST_BANNER;

let ready: Promise<unknown> | null = null;

/* The app is for children, so these are set before any ad is asked for: treat
   everyone as a child, and only show ads rated for all ages. */
function startAds() {
  ready ??= mobileAds()
    .setRequestConfiguration({
      ageRestrictedTreatment: AgeRestrictedTreatment.CHILD,
      maxAdContentRating: MaxAdContentRating.G,
    })
    .then(() => mobileAds().initialize());
  return ready;
}

/* One adaptive banner at the top, as in the Hisnul Muslim app: on Home, on the screen after
   a finished lesson, and in the Parent Area. Never in a lesson, and nothing to close before
   playing on. Google Play allows children's apps one ad per screen, and nothing that invites
   a tap by mistake, so it is labelled and its space is kept free from the start: buttons
   never move when it arrives. The full version has none. */
export function AdSlot() {
  const { full, checked } = useFullVersion();
  const wanted = checked && !full;
  const focused = useIsFocused();
  const { width, height } = useWindowDimensions();
  const [started, setStarted] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!wanted) return undefined;
    let here = true;
    startAds().then(() => { if (here) setStarted(true); }, () => { ready = null; });
    return () => { here = false; };
  }, [wanted]);

  if (full) return null;

  // An adaptive banner is 50 to 90 high, and never taller than this.
  const room = Math.round(Math.max(50, Math.min(90, height * 0.15, (width * 50) / 320)));
  return (
    // Offline there is no ad, so this stays an empty strip: no label, no line.
    <View style={[styles.slot, shown && styles.shown]}>
      <T style={styles.label}>{shown ? 'Advertisement' : ' '}</T>
      <View style={[styles.room, { height: room }]}>
        {wanted && started && focused && (
          <BannerAd
            unitId={__DEV__ ? TEST_BANNER : BANNER_UNIT_ID}
            size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
            onAdLoaded={() => setShown(true)}
            onAdFailedToLoad={() => setShown(false)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: 'center', borderBottomWidth: 1.5, borderBottomColor: 'transparent', paddingBottom: 4 },
  shown: { borderBottomColor: C.line },
  room: { justifyContent: 'center' },
  label: { fontSize: 10.5, lineHeight: 15, color: C.inkSoft },
});
