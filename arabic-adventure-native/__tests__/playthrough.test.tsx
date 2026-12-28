import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { TextInput } from 'react-native';
import TestRenderer, { act, ReactTestInstance } from 'react-test-renderer';
import App from '../App';
import { DrawPad } from '../src/lesson/DrawPad';
import { MemoryGame, PopGame } from '../src/lesson/steps';
import { MAPS, NODES } from '../src/data/nodes';
import type { Profile } from '../src/state/profile';

jest.useFakeTimers();

let app: TestRenderer.ReactTestRenderer;
const wait = (ms: number) => act(async () => { await jest.advanceTimersByTimeAsync(ms); });
const saved = async (): Promise<Profile> => JSON.parse((await AsyncStorage.getItem('arabic-adventure-profile'))!);

const pressables = (test: (n: ReactTestInstance) => boolean) => app.root.findAll(
  (n) => typeof n.props.onPress === 'function' && !n.props.disabled && typeof n.type !== 'string' && test(n),
);
const byLabel = (label: RegExp) => pressables((n) => label.test(n.props.label ?? n.props.accessibilityLabel ?? ''));
const byId = (id: RegExp) => app.root.findAll((n) => typeof n.type !== 'string' && id.test(n.props.testID ?? '')
  && (n.props.onPress || n.props.onPressIn));

async function press(n: ReactTestInstance | undefined, what: string) {
  if (!n) throw new Error(`Nothing to press: ${what}`);
  await act(async () => { (n.props.onPress ?? n.props.onPressIn)(); });
}
const tap = (label: RegExp) => press(byLabel(label)[0], String(label));

async function layOut() {
  await act(async () => {
    app.root.findAll((n) => typeof n.type === 'string' && typeof n.props.onLayout === 'function')
      .forEach((n) => n.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 380, height: 620 } } }));
  });
}

async function playLetter(wrongAnswers: number) {
  await tap(/^Continue$/);
  await press(byId(wrongAnswers > 0 ? /^choice-wrong$/ : /^choice-right$/)[0], 'listen');
  await wait(1000);
  await press(byId(/^choice-right$/)[0], 'find');
  await wait(1000);

  expect(byLabel(/I traced it/).length).toBe(0);
  await act(async () => {
    const pad = app.root.findByType(DrawPad);
    for (let y = 0; y <= 280; y += 20) pad.props.onSegment(0, y, 280, y);
  });
  await tap(/I traced it/);

  const right = app.root.findAll((n) => n.props.onDrop && n.props.letter && n.props.target);
  const target = app.root.findAll((n) => n.props.testID === 'match-target')[0];
  expect(right).toHaveLength(3);
  expect(target).toBeDefined();
  const answer = NODES[(await saved()).unlockedIndex].letter!.letter;
  await act(async () => { right.find((n) => n.props.letter.letter === answer)!.props.onDrop(); });
  await wait(1200);

  await tap(/All done/);

  if (app.root.findAllByType(MemoryGame).length) {
    const shut = (i: number) => byLabel(new RegExp(`^Petal ${i + 1}$`))[0];
    for (let a = 0; a < 8; a += 1) {
      for (let b = a + 1; b < 8; b += 1) {
        if (shut(a) && shut(b)) {
          await press(shut(a), 'first petal');
          await press(shut(b), 'second petal');
          await wait(1000);
        }
      }
    }
  } else if (app.root.findAllByType(PopGame).length) {
    for (let guard = 0; guard < 60 && app.root.findAllByType(PopGame).length; guard += 1) {
      const hit = byId(new RegExp(`^bubble-${answer}$`))[0];
      if (hit) await press(hit, 'bubble');
      await wait(900);
    }
  } else {
    const cells = new Set(pressables((n) => /^hunt-/.test(n.props.testID ?? '') && n.props.accessibilityLabel === answer).map((n) => n.props.testID));
    expect(cells.size).toBe(3);
    for (const id of cells) await press(pressables((n) => n.props.testID === id)[0], String(id));
    await wait(1000);
  }

  await press(byId(/^choice-right$/)[0], 'word');
  await wait(1000);
}

async function playQuiz(count: number) {
  for (let i = 0; i < count; i += 1) {
    await press(byId(/^choice-right$/)[0], `question ${i + 1}`);
    await wait(1000);
  }
}

async function playVocab(nodeIndex: number) {
  const { words } = NODES[nodeIndex].module!;
  for (let i = 0; i < words.length; i += 1) await tap(/Next word|Unscramble round/);
  for (const w of words) {
    let left = w.word;
    while (left) {
      const next = byId(/^tile-/).find((n) => !n.props.disabled && left.startsWith(n.props.accessibilityLabel)
        // A bare letter must not match where a voweled one belongs.
        && !/^[\u064B-\u0652\u0670]/.test(left.slice(n.props.accessibilityLabel.length)));
      await press(next, `tile for ${left}`);
      left = left.slice(next!.props.accessibilityLabel.length);
    }
    await wait(1500);
  }
}

async function playStory(nodeIndex: number) {
  for (const page of NODES[nodeIndex].story!.pages) {
    if (page.question) {
      expect(byLabel(/^(Next →|Finish story)/).length).toBe(0);
      await press(byId(/^choice-right$/)[0], 'story question');
    }
    await tap(/^(Next →|Finish story)/);
  }
}

test('a child can play from the first letter to the last certificate', async () => {
  await act(async () => { app = TestRenderer.create(<App />); });
  await wait(100);
  expect(byLabel(/Start Adventure/).length).toBe(0);
  await act(async () => { app.root.findByType(TextInput).props.onChangeText('  Amina '); });
  await tap(/Start Adventure/);
  await wait(100);
  await tap(/^▶ CONTINUE$/);

  for (let i = 0; i < NODES.length; i += 1) {
    await wait(50);
    await layOut();
    const { type } = NODES[i];
    if (type === 'letter') await playLetter(i === 0 ? 1 : 0);
    else if (type === 'story') await playStory(i);
    else if (type === 'vocab') await playVocab(i);
    else await playQuiz(type === 'final' ? 8 : 5);
    await wait(100);

    const p = await saved();
    expect([i, p.unlockedIndex]).toEqual([i, i + 1]);
    expect(p.stars[NODES[i].id]).toBe(i === 0 ? 2 : 3);

    const finishedMap = MAPS.findIndex((m) => m.to === i + 1);
    expect(byLabel(/Get my Map \d certificate/).length > 0).toBe(finishedMap >= 0);
    await tap(/^▶ Continue$/);
    await wait(2000);
    await layOut();
    if (i + 1 < NODES.length) {
      await press(pressables((n) => n.props.testID === `node-${NODES[i + 1].id}`)[0], `stone ${i + 1}`);
    }
  }

  await tap(/Get my Map 8 certificate/);
  await wait(100);
  await tap(/^Save$/);
  const text = JSON.stringify(app.toJSON());
  expect(text).toContain('Certificate of Completion');
  expect(text).toContain('Amina');
  expect((await saved()).certRecords[7].id).toMatch(/^AA-M8-\d{8}-\d{4}$/);
}, 120000);
