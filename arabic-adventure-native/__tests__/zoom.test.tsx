import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Dimensions, StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { Ar } from '../src/components/ui';
import { MapBoard } from '../src/map/MapBoard';
import { defaultProfile } from '../src/state/profile';
import { scaleSheet, Zoom, zoomFor, ZoomLimit } from '../src/zoom';

jest.useFakeTimers();

const setWindow = (width: number, height: number) => {
  const size = { width, height, scale: 2, fontScale: 1 };
  Dimensions.set({ window: size, screen: size });
};
const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });

test('phones keep their sizes; tablets get bigger ones, less so sideways, where there is less height', () => {
  for (const [w, h] of [[320, 568], [411, 731], [480, 1040]]) {
    expect(zoomFor(w, h)).toBe(1);
    expect(zoomFor(h, w)).toBe(1);
  }
  expect(zoomFor(600, 960)).toBeCloseTo(1.31);
  expect(zoomFor(800, 1280)).toBeCloseTo(1.75);
  expect(zoomFor(1280, 800)).toBeCloseTo(1.25);
  expect(zoomFor(960, 600)).toBe(1);
  expect(zoomFor(2000, 3000)).toBe(2);
});

test('only sizes are multiplied', () => {
  const sheet = StyleSheet.create({ a: { flex: 1, width: '100%', maxWidth: 300, paddingTop: 8, borderBottomWidth: 5, borderRadius: 6, fontSize: 10, opacity: 0.5, elevation: 3, zIndex: 4 } });
  expect(scaleSheet(sheet, 1)).toBe(sheet);
  expect(scaleSheet(sheet, 2).a).toEqual({ flex: 1, width: '100%', maxWidth: 600, paddingTop: 16, borderBottomWidth: 10, borderRadius: 12, fontSize: 20, opacity: 0.5, elevation: 3, zIndex: 4 });
  expect(scaleSheet(sheet, 2)).toBe(scaleSheet(sheet, 2));
});

test('text is drawn at the zoomed size, and a reading screen can hold it back', async () => {
  const sizeAt = async (tree: React.ReactElement) => {
    let r!: TestRenderer.ReactTestRenderer;
    await act(async () => { r = TestRenderer.create(tree); });
    return StyleSheet.flatten(r.root.findByType(Text).props.style).fontSize;
  };
  const letter = <Ar size={20}>ب</Ar>;
  expect(await sizeAt(letter)).toBe(20);
  expect(await sizeAt(<Zoom.Provider value={1.5}>{letter}</Zoom.Provider>)).toBe(30);
  expect(await sizeAt(<Zoom.Provider value={2}><ZoomLimit max={1.3}>{letter}</ZoomLimit></Zoom.Provider>)).toBe(26);
});

test('on a tablet the app zooms, but the map, which already fills its space, does not zoom twice', async () => {
  setWindow(800, 1280);
  await AsyncStorage.setItem('arabic-adventure-profile', JSON.stringify(defaultProfile('Sara', '🐿️')));
  let app!: TestRenderer.ReactTestRenderer;
  await act(async () => { app = TestRenderer.create(<App />); });
  await wait(500);
  const title = app.root.findAll((n) => n.type === Text && [n.props.children].flat().join('') === 'Welcome, Sara!')[0];
  expect(StyleSheet.flatten(title.props.style).fontSize).toBeCloseTo(24 * 1.75);

  await act(async () => { app.root.findAll((n) => n.props.label === '🗺️ MAP')[0].props.onPress(); });
  await wait(500);
  await act(async () => {
    app.root.findAll((n) => typeof n.type === 'string' && typeof n.props.onLayout === 'function')
      .forEach((n) => n.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 780, height: 1000 } } }));
  });
  const board = app.root.findByType(MapBoard);
  const k = board.props.height / 620;
  const alif = board.findAll((n) => n.type === Text && n.props.children === 'ا')[0];
  expect(StyleSheet.flatten(alif.props.style).fontSize).toBeCloseTo(54 * k);
  await act(async () => { app.unmount(); });
  setWindow(750, 1334);
});
