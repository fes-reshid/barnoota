import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { Ar, Emoji, H } from '../components/ui';
import { GameNode, MAPS, NODES } from '../data/nodes';
import { currentContinueTarget, NodeStatus, nodeStatus, Profile, starsFor } from '../state/profile';
import { C } from '../theme';
import { MAP_H, MAP_W, pointAt, ROAD_D, SCENES, stoneFrac } from './road';

const LOCKED = '#b7bdbc';
const COLOR: Record<string, string> = { checkpoint: C.berry, vocab: C.coral, story: C.skyDark, final: C.sun };
const GLYPH: Record<string, string> = { checkpoint: '🌟', vocab: '🗂️', story: '📖', final: '🔓' };

function look(n: GameNode, status: NodeStatus) {
  const done = status === 'complete';
  const label = { letter: n.letter?.translit, checkpoint: 'Review', vocab: n.module?.title, story: 'Story', final: n.group.title }[n.type]!;
  let color = COLOR[n.type] ?? (status === 'in_progress' ? C.sky : C.leaf);
  if (done) color = C.sun;
  if (status === 'locked') color = LOCKED;
  let emoji: string | null = GLYPH[n.type] ?? null;
  if (done && emoji) emoji = n.type === 'final' ? '🏆' : '✅';
  if (status === 'locked') emoji = '🔒';
  return { label, color, emoji };
}

interface Props {
  profile: Profile;
  mapIndex: number;
  width: number;
  height: number;
  /** Node the avatar walks from, after a lesson on this same map. */
  walkFrom: number | null;
  onOpen: (nodeIndex: number) => void;
}

/* Fills the height and scrolls sideways when the road is wider than the
   screen, so the stones stay big enough to tap on a phone. */
export function MapBoard({ profile, mapIndex, width, height, walkFrom, onOpen }: Props) {
  const map = MAPS[mapIndex];
  const scene = SCENES[map.group.id];
  const count = map.to - map.from;
  const k = height / MAP_H;
  const boardW = MAP_W * k;
  const current = currentContinueTarget(profile);
  const here = current >= map.from && current < map.to;
  const stones = useMemo(() => Array.from({ length: count }, (_, i) => pointAt(stoneFrac(i, count))), [count]);

  const deco = scene.deco.filter((d) => stones.every((s) => Math.hypot(s.x - d.x, s.y - (d.y - d.s / 2)) > 62 + d.s / 2));

  const focus = here ? stones[current - map.from].x : (current < map.from ? 0 : MAP_W);
  const scrollX = Math.max(0, Math.min(boardW - width, focus * k - width / 2));
  const scroller = useRef<ScrollView>(null);
  useEffect(() => {
    const id = setTimeout(() => scroller.current?.scrollTo({ x: scrollX, animated: false }), 0);
    return () => clearTimeout(id);
  }, [scrollX, mapIndex]);

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={scene.sky} />
            <Stop offset="1" stopColor={scene.ground} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#sky)" />
        <Ellipse cx={width / 2} cy={height * 1.03} rx={width * 0.62} ry={height * 0.24} fill="#fff" fillOpacity={0.22} />
      </Svg>
      <ScrollView
        ref={scroller}
        horizontal
        contentOffset={{ x: scrollX, y: 0 }}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={{ width: boardW, height }}>
          <Svg width={boardW} height={height} viewBox={`0 0 ${MAP_W} ${MAP_H}`} style={StyleSheet.absoluteFill}>
            <Path d={ROAD_D} fill="none" stroke="#fff7e2" strokeWidth={46} strokeLinecap="round" />
            <Path d={ROAD_D} fill="none" stroke="#e5c98a" strokeWidth={34} strokeLinecap="round" />
            <Path d={ROAD_D} fill="none" stroke="#fff7e2" strokeWidth={5} strokeLinecap="round" strokeDasharray="2 26" />
          </Svg>

          {deco.map((d) => (
            <View key={d.e} pointerEvents="none" style={[styles.deco, { left: d.x * k - 50, top: (d.y - d.s) * k }]}>
              <Emoji size={d.s * k}>{d.e}</Emoji>
            </View>
          ))}

          {stones.map((pt, i) => {
            const idx = map.from + i;
            return (
              <Stone
                key={idx}
                node={NODES[idx]}
                status={nodeStatus(profile, idx)}
                stars={NODES[idx].type === 'letter' ? starsFor(profile, NODES[idx].id) : 0}
                x={pt.x * k}
                y={pt.y * k}
                k={k}
                current={idx === current}
                onPress={() => onOpen(idx)}
              />
            );
          })}

          {here && (
            <Walker
              key={`${walkFrom}-${current}`}
              avatar={profile.avatar}
              k={k}
              from={stoneFrac((walkFrom ?? current) - map.from, count)}
              to={stoneFrac(current - map.from, count)}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Stone({ node, status, stars, x, y, k, current, onPress }: {
  node: GameNode; status: NodeStatus; stars: number; x: number; y: number; k: number; current: boolean; onPress: () => void;
}) {
  const { label, color, emoji } = look(node, status);
  const r = (node.type === 'final' ? 76 : 62) * k;
  const labelSize = Math.max(11, 17 * k);
  const box = Math.max(r * 2, 84);
  return (
    <View style={[styles.stone, { left: x - box / 2, top: y - r, width: box }]} pointerEvents="box-none">
      {current && <Pulse r={r} />}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}${status === 'locked' ? ', locked' : status === 'complete' ? ', finished' : ''}`}
        testID={`node-${node.id}`}
        disabled={status === 'locked'}
        onPress={onPress}
        style={({ pressed }) => [
          styles.disc,
          { width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color, borderWidth: Math.max(2, 6 * k) },
          pressed && styles.discDown,
        ]}
      >
        {emoji ? <Emoji size={42 * k}>{emoji}</Emoji> : <Ar size={54 * k} style={styles.letter}>{node.letter!.letter}</Ar>}
      </Pressable>
      <H style={[styles.label, { fontSize: labelSize, lineHeight: labelSize * 1.4 }]} numberOfLines={1}>{label}</H>
      {stars > 0 && <H style={[styles.stars, { fontSize: labelSize, lineHeight: labelSize * 1.25 }]}>{'★'.repeat(stars)}</H>}
    </View>
  );
}

function Pulse({ r }: { r: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.pulse, {
        width: r * 2, height: r * 2, borderRadius: r,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
      }]}
    />
  );
}

const SAMPLES = 24;

function Walker({ avatar, k, from, to }: { avatar: string; k: number; from: number; to: number }) {
  const walk = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const [path] = useState(() => Array.from({ length: SAMPLES + 1 }, (_, i) => pointAt(from + ((to - from) * i) / SAMPLES)));

  useEffect(() => {
    const go = Animated.timing(walk, {
      toValue: 1, delay: 350, duration: from === to ? 0 : 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true,
    });
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    go.start();
    loop.start();
    return () => { go.stop(); loop.stop(); };
  }, [walk, bob, from, to]);

  const size = Math.max(26, 44 * k);
  const steps = path.map((_, i) => i / SAMPLES);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.walker, {
        transform: [
          { translateX: walk.interpolate({ inputRange: steps, outputRange: path.map((p) => p.x * k - 40) }) },
          { translateY: walk.interpolate({ inputRange: steps, outputRange: path.map((p) => (p.y - 62) * k - size * 1.25) }) },
          { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
        ],
      }]}
    >
      <Emoji size={size}>{avatar}</Emoji>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'center' },
  deco: { position: 'absolute', width: 100, alignItems: 'center' },
  stone: { position: 'absolute', alignItems: 'center' },
  disc: { borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  discDown: { transform: [{ scale: 1.08 }] },
  letter: { color: '#fff8ea' },
  label: { color: '#54451f', textAlign: 'center' },
  stars: { color: '#a86f00', textAlign: 'center' },
  pulse: { position: 'absolute', top: 0, borderWidth: 5, borderColor: C.leafDark },
  walker: { position: 'absolute', left: 0, top: 0, width: 80, alignItems: 'center' },
});
