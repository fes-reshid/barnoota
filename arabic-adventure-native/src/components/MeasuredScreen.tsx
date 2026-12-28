import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { useZoom } from '../zoom';

/* For screens whose content is sized with onLayout. SafeAreaView adds the
   system bars' margins after the first layout, and on a slow phone the content
   could keep that first, too-tall size. Here the margins are in from the start. */
export function MeasuredScreen({ gutter, children }: { gutter: number; children: React.ReactNode }) {
  const { top, bottom, left, right } = useSafeAreaInsets();
  const side = gutter * useZoom();
  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom, paddingLeft: left + side, paddingRight: right + side }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: C.page } });
