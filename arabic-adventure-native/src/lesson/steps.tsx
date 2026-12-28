import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { playRight, playTap, playWin, playWrong, speakArabic } from '../audio';
import { Picture, WordArt } from '../components/art';
import { ChoiceGrid, Option } from '../components/ChoiceGrid';
import { useStage } from '../components/LessonShell';
import { Ar, BigButton, GhostButton, H, T } from '../components/ui';
import { GLYPHS } from '../data/glyphs';
import { WORD_ART } from '../data/words';
import { Letter, LETTERS, LOOKALIKES } from '../data/world1';
import { bumpSkill, scaffold } from '../state/profile';
import { useProfile } from '../state/ProfileContext';
import { C, F } from '../theme';
import { sample, shuffle, useLater } from '../util';
import { coverSegment } from './coverage';
import { DrawPad } from './DrawPad';
import { useScaled, useZoom } from '../zoom';

export interface StepProps {
  letter: Letter;
  onNext: () => void;
  onMistake: () => void;
}

const others = (letter: Letter) => LETTERS.filter((l) => l.letter !== letter.letter);
const letterOption = (ch: string, answer: Letter): Option => ({ key: ch, arabic: ch, correct: ch === answer.letter });

function Feedback({ text, good = true }: { text: string; good?: boolean }) {
  const styles = useScaled(sheet);
  return <H style={[styles.feedback, { color: good ? C.leafDark : C.coralDark }]}>{text}</H>;
}

function Task({ title, children }: { title: string; children?: React.ReactNode }) {
  const styles = useScaled(sheet);
  return (
    <View style={styles.task}>
      <H style={styles.taskTitle}>{title}</H>
      {children && <T style={styles.taskSub}>{children}</T>}
    </View>
  );
}

const InlineLetter = ({ ch }: { ch: string }) => <T style={useScaled(sheet).inlineLetter}>{ch}</T>;

/* ---------- 1. meet ---------- */

// These never join to the letter after them, so they have no start or middle shape.
const NON_JOINING = ['ا', 'د', 'ذ', 'ر', 'ز', 'و'];

export function MeetStep({ letter, onNext }: StepProps) {
  const styles = useScaled(sheet);
  const ch = letter.letter;
  useEffect(() => speakArabic(ch), [ch]);
  const forms = NON_JOINING.includes(ch)
    ? [[ch, 'alone'], [`ـ${ch}`, 'after a letter']]
    : [[ch, 'alone'], [`${ch}ـ`, 'start'], [`ـ${ch}ـ`, 'middle'], [`ـ${ch}`, 'end']];
  return (
    <>
      <Task title="Meet the letter" />
      <View style={styles.hero}><Ar size={84}>{ch}</Ar></View>
      <View style={styles.nameRow}>
        <H style={styles.heroName}>{letter.translit}</H>
        <Ar size={24}>{letter.name}</Ar>
      </View>
      <View style={styles.forms}>
        {forms.map(([shape, label]) => (
          <View key={label} style={styles.form}>
            <Ar size={26}>{shape}</Ar>
            <T style={styles.formLabel}>{label}</T>
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        <BigButton small quiet tone="sky" label="🔊 Listen again" onPress={() => speakArabic(ch)} />
        <BigButton small label="Continue" onPress={onNext} />
      </View>
    </>
  );
}

/* ---------- 2. listen ---------- */

export function ListenStep({ letter, onNext, onMistake }: StepProps) {
  const styles = useScaled(sheet);
  const { profile, update } = useProfile();
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [options] = useState(() => {
    const wrong = scaffold(profile, letter, 'listening').reduced ? 1 : 2;
    return shuffle([letter, ...sample(others(letter), wrong)]).map((l) => letterOption(l.letter, letter));
  });
  useEffect(() => speakArabic(letter.letter), [letter]);
  return (
    <>
      <Task title="Listen carefully">Tap 🔊, then tap the letter you heard.</Task>
      <BigButton small quiet tone="sky" label="🔊 Play sound" onPress={() => speakArabic(letter.letter)} style={styles.gapBelow} />
      <ChoiceGrid
        options={options}
        onPick={(ok) => {
          setAnswer(ok);
          update((p) => bumpSkill(p, letter, 'listening', ok));
          if (!ok) onMistake();
        }}
        onDone={onNext}
      />
      <Feedback good={answer !== false} text={answer === null ? '' : answer ? '🎉 That’s it!' : `🌱 It was ${letter.translit}. Keep listening!`} />
    </>
  );
}

/* ---------- 3. find ---------- */

export function FindStep({ letter, onNext, onMistake }: StepProps) {
  const { profile, update } = useProfile();
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [help] = useState(() => scaffold(profile, letter, 'recognition'));
  const [options] = useState(() => {
    const similar = (LOOKALIKES[letter.letter] || []).slice(0, 2);
    const rest = others(letter).map((l) => l.letter).filter((ch) => !similar.includes(ch));
    const extra = sample(rest, (help.reduced ? 1 : 3) - similar.length);
    return shuffle([letter.letter, ...similar, ...extra]).map((ch) => letterOption(ch, letter));
  });
  return (
    <>
      <Task title="Find the letter">Which one is <InlineLetter ch={letter.letter} /> ({letter.translit})?</Task>
      <ChoiceGrid
        options={options}
        big={help.big}
        onPick={(ok) => {
          setAnswer(ok);
          update((p) => bumpSkill(p, letter, 'recognition', ok));
          if (!ok) onMistake();
        }}
        onDone={onNext}
      />
      <Feedback good={answer !== false} text={answer === null ? '' : answer ? '⭐ Great job!' : '👀 Look carefully next time.'} />
    </>
  );
}

/* ---------- 4. trace ---------- */

function usePadSize() {
  const { width, height, wide } = useStage();
  const k = useZoom();
  return wide
    ? Math.max(170 * k, Math.min(420 * k, height - 36 * k, width * 0.55))
    : Math.max(200 * k, Math.min(420 * k, width - 40 * k, height - 230 * k));
}

const TRACE_BRUSH = 24;

export function TraceStep({ letter, onNext }: StepProps) {
  const styles = useScaled(sheet);
  const { update } = useProfile();
  const { wide } = useStage();
  const size = usePadSize();
  const [attempt, setAttempt] = useState(0);
  const [percent, setPercent] = useState(0);
  const covered = useRef(new Set<number>());
  const { cells } = GLYPHS[letter.letter];

  const onSegment = useCallback((x0: number, y0: number, x1: number, y1: number) => {
    coverSegment(cells, covered.current, x0, y0, x1, y1, TRACE_BRUSH / 2);
    setPercent(Math.round((covered.current.size / cells.length) * 100));
  }, [cells]);

  return (
    <View style={[styles.padLayout, wide && styles.padLayoutWide]}>
      {!wide && <Task title="Trace the letter">Draw over the letter with your finger.</Task>}
      <DrawPad key={attempt} letter={letter.letter} size={size} brush={TRACE_BRUSH} color={C.leaf} onSegment={onSegment} />
      <View style={styles.padTools}>
        {wide && <Task title="Trace the letter">Draw over the letter with your finger.</Task>}
        <View style={styles.actions}>
          <GhostButton
            label="↺ Clear"
            onPress={() => { covered.current.clear(); setPercent(0); setAttempt((a) => a + 1); }}
          />
          <H style={styles.score}>{percent}% covered</H>
        </View>
        <BigButton
          small quiet disabled={percent < 15}
          label="⭐ I traced it!"
          onPress={() => {
            playWin();
            update((p) => { p.statsTracingSessions += 1; bumpSkill(p, letter, 'tracing', percent >= 40); });
            onNext();
          }}
        />
      </View>
    </View>
  );
}

/* ---------- 5. match ---------- */

export function MatchStep({ letter, onNext, onMistake }: StepProps) {
  const styles = useScaled(sheet);
  const { update } = useProfile();
  const { wide } = useStage();
  const later = useLater();
  const [tiles] = useState(() => shuffle([letter, ...sample(others(letter), 2)]));
  const [answer, setAnswer] = useState<boolean | null>(null);
  const target = useRef<View>(null);

  const drop = (l: Letter) => {
    const ok = l.letter === letter.letter;
    setAnswer(ok);
    update((p) => bumpSkill(p, letter, 'recall', ok));
    if (ok) { playRight(); later(onNext, 900); } else { playWrong(); onMistake(); }
  };

  return (
    <>
      <Task title="Match the letter">
        Drag the picture that starts with <InlineLetter ch={letter.letter} /> into the box.
      </Task>
      <View style={[styles.matchStage, wide && styles.matchStageWide]}>
        <View ref={target} collapsable={false} testID="match-target" style={[styles.matchTarget, answer === true && styles.matchFilled]}>
          {answer ? <Picture emoji={letter.emoji} size={60} /> : <Ar size={60}>{letter.letter}</Ar>}
        </View>
        <View style={styles.matchTiles}>
          {tiles.map((l) => (
            <DragTile key={l.letter} letter={l} target={target} locked={answer === true} hidden={answer === true && l.letter === letter.letter} onDrop={() => drop(l)} />
          ))}
        </View>
      </View>
      <Feedback good={answer !== false} text={answer === null ? '' : answer ? '🎉 Perfect match!' : '🌱 Try dragging another one.'} />
    </>
  );
}

function DragTile({ letter, target, locked, hidden, onDrop }: {
  letter: Letter; target: React.RefObject<View | null>; locked: boolean; hidden: boolean; onDrop: () => void;
}) {
  const styles = useScaled(sheet);
  const offset = useRef(new Animated.ValueXY()).current;
  const [held, setHeld] = useState(false);
  const latest = useRef({ locked, onDrop });
  latest.current = { locked, onDrop };

  const responder = useMemo(() => {
    const goHome = () => {
      setHeld(false);
      Animated.spring(offset, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !latest.current.locked,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => setHeld(true),
      onPanResponderMove: Animated.event([null, { dx: offset.x, dy: offset.y }], { useNativeDriver: false }),
      onPanResponderRelease: (_, g) => {
        // pageX/pageY share the touch's own coordinate space.
        target.current?.measure((_x, _y, w, h, px, py) => {
          if (g.moveX >= px && g.moveX <= px + w && g.moveY >= py && g.moveY <= py + h) latest.current.onDrop();
        });
        goHome();
      },
      onPanResponderTerminate: goHome,
    });
  }, [offset, target]);

  return (
    <Animated.View
      testID={`tile-${letter.letter}`}
      {...responder.panHandlers}
      style={[
        styles.dragTile, held && styles.dragHeld, hidden && styles.invisible,
        { transform: offset.getTranslateTransform() },
      ]}
    >
      <Picture emoji={letter.emoji} size={34} />
      <Ar size={15}>{letter.word}</Ar>
    </Animated.View>
  );
}

/* ---------- 6. colour ---------- */

const COLOURS = ['#ff8a65', '#57c2e8', '#ffc94d', '#b877d8', '#3fae6a', '#ff6f91'];

export function ColourStep({ letter, onNext }: StepProps) {
  const styles = useScaled(sheet);
  const { wide } = useStage();
  const size = usePadSize();
  const [color, setColor] = useState(COLOURS[0]);
  return (
    <View style={[styles.padLayout, wide && styles.padLayoutWide]}>
      {!wide && <Task title="Colour Studio">Pick a colour and scribble inside the letter.</Task>}
      <DrawPad letter={letter.letter} size={size} brush={30} color={color} clip />
      <View style={styles.padTools}>
        {wide && <Task title="Colour Studio">Pick a colour and scribble inside the letter.</Task>}
        <View style={styles.swatches}>
          {COLOURS.map((c, i) => (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={`Colour ${i + 1}`}
              accessibilityState={{ selected: c === color }}
              hitSlop={4}
              onPress={() => { playTap(); setColor(c); }}
              style={[styles.swatch, { backgroundColor: c }, c === color && styles.swatchOn]}
            />
          ))}
        </View>
        <BigButton small quiet label="⭐ All done!" onPress={() => { playWin(); onNext(); }} />
      </View>
    </View>
  );
}

/* ---------- 7. play: the three games take turns, letter by letter ---------- */

const HUNT_TARGETS = 3;

export function HuntGame({ letter, onNext }: StepProps) {
  const styles = useScaled(sheet);
  const { update } = useProfile();
  const later = useLater();
  const [cells] = useState(() => shuffle([
    ...Array<string>(HUNT_TARGETS).fill(letter.letter),
    ...sample(others(letter), 12 - HUNT_TARGETS).map((l) => l.letter),
  ]));
  const [found, setFound] = useState<number[]>([]);
  const [miss, setMiss] = useState<number | null>(null);

  const tap = (i: number) => {
    if (found.includes(i) || found.length === HUNT_TARGETS) return;
    if (cells[i] !== letter.letter) {
      playWrong();
      setMiss(i);
      later(() => setMiss((m) => (m === i ? null : m)), 400);
      return;
    }
    playRight();
    const now = [...found, i];
    setFound(now);
    if (now.length === HUNT_TARGETS) {
      update((p) => bumpSkill(p, letter, 'recognition', true));
      later(onNext, 700);
    }
  };

  return (
    <>
      <Task title="Leaf Hunt 🍃">Tap every leaf with <InlineLetter ch={letter.letter} /> on it (find {HUNT_TARGETS}).</Task>
      <Board columns={4} columnsWide={6}>
        {(cell) => cells.map((ch, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={ch}
            testID={`hunt-${i}`}
            onPress={() => tap(i)}
            style={[styles.huntCell, cell, found.includes(i) && styles.cellGood, miss === i && styles.cellBad]}
          >
            <Ar size={30}>{ch}</Ar>
          </Pressable>
        ))}
      </Board>
      <Feedback text={found.length ? `${found.length} / ${HUNT_TARGETS} found!` : ''} />
    </>
  );
}

/* Lays out equal cells that always fit the stage without scrolling. */
function Board({ columns, columnsWide, tall = 1, count = 12, children }: {
  columns: number; columnsWide: number; tall?: number; count?: number;
  children: (cell: { width: number; height: number }) => React.ReactNode;
}) {
  const styles = useScaled(sheet);
  const { width, height, wide } = useStage();
  const cols = wide ? columnsWide : columns;
  const rows = Math.ceil(count / cols);
  const k = useZoom();
  const gap = 9 * k;
  const w = Math.floor(Math.min(90 * k, (width - 40 * k) / cols - gap, (height - 150 * k) / rows / tall - gap));
  const cell = { width: Math.max(44, w), height: Math.max(44, Math.round(w * tall)) };
  return <View style={[styles.board, { width: cols * (cell.width + gap) }]}>{children(cell)}</View>;
}

export function MemoryGame({ letter, onNext }: StepProps) {
  const styles = useScaled(sheet);
  const { update } = useProfile();
  const later = useLater();
  const [cards] = useState(() => {
    const set = [letter, ...sample(others(letter), 3)].map((l) => l.letter);
    return shuffle([...set, ...set]);
  });
  const pairs = cards.length / 2;
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);

  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.includes(cards[i])) return;
    if (open.length === 0) { playTap(); setOpen([i]); return; }
    setOpen([open[0], i]);
    if (cards[open[0]] === cards[i]) {
      playRight();
      const now = [...matched, cards[i]];
      setMatched(now);
      setOpen([]);
      if (now.length === pairs) {
        update((p) => bumpSkill(p, letter, 'recall', true));
        later(onNext, 700);
      }
    } else {
      playWrong();
      later(() => setOpen([]), 800);
    }
  };

  return (
    <>
      <Task title="Memory Petals 🌸">Flip two petals to find a matching pair.</Task>
      <Board columns={4} columnsWide={8} tall={1.3} count={cards.length}>
        {(cell) => cards.map((ch, i) => {
          const done = matched.includes(ch);
          const up = done || open.includes(i);
          return (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={up ? ch : `Petal ${i + 1}`}
              testID={`petal-${i}`}
              onPress={() => flip(i)}
              style={[styles.petal, cell, up && styles.petalUp, done && styles.cellGood]}
            >
              {up ? <Ar size={30}>{ch}</Ar> : <T style={styles.petalBack}>🌸</T>}
            </Pressable>
          );
        })}
      </Board>
      <Feedback text={matched.length ? `${matched.length} / ${pairs} pairs` : ''} />
    </>
  );
}

const POP_GOAL = 5;
const BUBBLE = 62;

export function PopGame({ letter, onNext }: StepProps) {
  const styles = useScaled(sheet);
  const { update } = useProfile();
  const { width, height } = useStage();
  const later = useLater();
  const k = useZoom();
  const bubble = BUBBLE * k;
  const box = { width: Math.min(460 * k, width - 30 * k), height: Math.max(150 * k, Math.min(400 * k, height - 150 * k)) };
  const [bubbles, setBubbles] = useState<{ id: number; ch: string; x: number; ms: number }[]>([]);
  const [popped, setPopped] = useState(0);
  const count = useRef({ id: 0, sinceTarget: 0, popped: 0 });

  const spawn = useCallback(() => {
    const c = count.current;
    if (c.popped >= POP_GOAL) return;
    // Never leave a child waiting more than three bubbles for the right one.
    const isTarget = Math.random() < 0.45 || c.sinceTarget >= 2;
    c.sinceTarget = isTarget ? 0 : c.sinceTarget + 1;
    c.id += 1;
    const ch = isTarget ? letter.letter : sample(others(letter), 1)[0].letter;
    const next = { id: c.id, ch, x: Math.random(), ms: 4500 + Math.random() * 2000 };
    setBubbles((b) => [...b, next]);
  }, [letter]);

  useEffect(() => {
    [0, 350, 700].forEach((ms) => later(spawn, ms));
    const timer = setInterval(spawn, 900);
    return () => clearInterval(timer);
  }, [spawn, later]);

  const remove = useCallback((id: number) => setBubbles((b) => b.filter((x) => x.id !== id)), []);

  const pop = (ch: string) => {
    if (count.current.popped >= POP_GOAL) return;
    if (ch !== letter.letter) { playWrong(); return; }
    playRight();
    count.current.popped += 1;
    setPopped(count.current.popped);
    if (count.current.popped === POP_GOAL) {
      update((p) => bumpSkill(p, letter, 'recognition', true));
      later(onNext, 700);
    }
  };

  return (
    <>
      <Task title="Sky Pop 🎈">Pop {POP_GOAL} bubbles with <InlineLetter ch={letter.letter} /> on them.</Task>
      <View style={[styles.sky, box]}>
        {bubbles.map((b) => (
          <Bubble key={b.id} ch={b.ch} left={b.x * (box.width - bubble - 6 * k)} rise={box.height + bubble} ms={b.ms} onPop={() => pop(b.ch)} onGone={() => remove(b.id)} />
        ))}
      </View>
      <Feedback text={popped ? `${popped} / ${POP_GOAL} popped` : ''} />
    </>
  );
}

function Bubble({ ch, left, rise, ms, onPop, onGone }: {
  ch: string; left: number; rise: number; ms: number; onPop: () => void; onGone: () => void;
}) {
  const styles = useScaled(sheet);
  const y = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const popped = useRef(false);
  const gone = useRef(onGone);
  gone.current = onGone;

  useEffect(() => {
    const float = Animated.timing(y, { toValue: -rise, duration: ms, useNativeDriver: true });
    float.start(({ finished }) => { if (finished) gone.current(); });
    return () => float.stop();
  }, [y, rise, ms]);

  return (
    <Animated.View
      style={[styles.bubbleWrap, {
        left,
        opacity: burst.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [{ translateY: y }, { scale: burst.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) }],
      }]}
    >
      {/* onPressIn: the bubble may have floated away from the finger by the time it lifts. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={ch}
        testID={`bubble-${ch}`}
        style={styles.bubble}
        onPressIn={() => {
          if (popped.current) return;
          popped.current = true;
          onPop();
          Animated.timing(burst, { toValue: 1, duration: 220, useNativeDriver: true }).start(() => gone.current());
        }}
      >
        <Ar size={26} style={styles.bubbleText}>{ch}</Ar>
      </Pressable>
    </Animated.View>
  );
}

/* ---------- 8. word ---------- */

export function WordStep({ letter, onNext, onMistake }: StepProps) {
  const styles = useScaled(sheet);
  const { update } = useProfile();
  const later = useLater();
  const letters = WORD_ART[letter.word].parts.length;
  const [lit, setLit] = useState(-1);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [options] = useState(() => shuffle([letter, ...sample(others(letter), 2)])
    .map((l) => ({ key: l.letter, emoji: l.emoji, alt: l.english, correct: l.letter === letter.letter })));

  const play = useCallback(() => {
    speakArabic(letter.word, () => {
      const beat = Math.max(220, 900 / letters);
      for (let i = 0; i <= letters; i += 1) later(() => setLit(i < letters ? i : -1), i * beat);
    });
  }, [letter, letters, later]);
  useEffect(play, [play]);

  return (
    <>
      <Task title="Read the word" />
      <View style={styles.word}><WordArt word={letter.word} size={52} lit={lit} /></View>
      <BigButton small quiet tone="sky" label="🔊 Play word" onPress={play} style={styles.gapBelow} />
      <T style={styles.taskSub}>Which picture matches this word?</T>
      <ChoiceGrid
        options={options}
        onPick={(ok) => {
          setAnswer(ok);
          update((p) => bumpSkill(p, letter, 'recall', ok));
          if (!ok) onMistake();
        }}
        onDone={onNext}
      />
      <Feedback good={answer !== false} text={answer === null ? '' : answer ? '📖 You read it!' : '🌱 Close — listen again next time.'} />
    </>
  );
}

const sheet = StyleSheet.create({
  task: { alignItems: 'center', marginBottom: 8 },
  taskTitle: { fontSize: 20, lineHeight: 28, textAlign: 'center' },
  word: { marginVertical: 14 },
  // Tall lines, or Android cuts the bottom off an inline ج; the margin takes the extra back.
  taskSub: { fontSize: 15, lineHeight: 36, marginVertical: -6, color: C.inkSoft, textAlign: 'center' },
  inlineLetter: { fontFamily: F.arabic, fontSize: 20, color: C.leafDark },
  feedback: { minHeight: 28, lineHeight: 26, fontSize: 17, marginTop: 10, textAlign: 'center' },
  gapBelow: { marginTop: 4, marginBottom: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', alignItems: 'center', marginTop: 10 },

  hero: {
    width: 150, height: 150, borderRadius: 26, borderWidth: 4, borderColor: C.leaf, backgroundColor: C.leafBg,
    alignItems: 'center', justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  heroName: { fontSize: 22, lineHeight: 32 },
  forms: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  form: {
    backgroundColor: C.skyBg, borderWidth: 1.5, borderColor: C.sky, borderRadius: 12,
    paddingHorizontal: 12, minWidth: 62, alignItems: 'center',
  },
  formLabel: { fontSize: 11.5, lineHeight: 17, color: '#1f6f92' },

  padLayout: { alignItems: 'center', gap: 6 },
  padLayoutWide: { flexDirection: 'row', gap: 24 },
  padTools: { alignItems: 'center', gap: 10, flexShrink: 1 },
  score: { fontSize: 15, color: C.leafDark, minWidth: 104, textAlign: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 10, maxWidth: 300 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 3, borderColor: '#fff' },
  swatchOn: { borderColor: C.ink },

  matchStage: { alignItems: 'center', gap: 20 },
  matchStageWide: { flexDirection: 'row', gap: 32 },
  matchTarget: {
    width: 130, height: 130, borderRadius: 22, borderWidth: 4, borderStyle: 'dashed',
    borderColor: C.leaf, backgroundColor: C.leafBg, alignItems: 'center', justifyContent: 'center',
  },
  matchFilled: { borderStyle: 'solid' },
  matchTiles: { flexDirection: 'row', gap: 12, justifyContent: 'center' },
  dragTile: {
    width: 92, height: 92, borderRadius: 18, backgroundColor: '#fff', borderWidth: 3, borderColor: C.line,
    alignItems: 'center', justifyContent: 'center', elevation: 1,
  },
  dragHeld: { elevation: 10, zIndex: 10, borderColor: C.leaf },
  invisible: { opacity: 0 },

  board: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, justifyContent: 'center' },
  huntCell: {
    borderRadius: 14, borderWidth: 3, borderColor: C.line, backgroundColor: C.cream,
    alignItems: 'center', justifyContent: 'center',
  },
  cellGood: { backgroundColor: C.good, borderColor: C.leaf },
  cellBad: { backgroundColor: C.bad, borderColor: C.coral },
  petal: { borderRadius: 14, backgroundColor: C.leaf, borderWidth: 3, borderColor: C.leafDark, alignItems: 'center', justifyContent: 'center' },
  petalUp: { backgroundColor: '#fff', borderColor: C.sky },
  petalBack: { fontSize: 22, lineHeight: 32 },

  sky: { backgroundColor: '#eaf8ff', borderWidth: 3, borderColor: '#cdeeff', borderRadius: 20, overflow: 'hidden' },
  bubbleWrap: { position: 'absolute', bottom: -BUBBLE },
  bubble: {
    width: BUBBLE, height: BUBBLE, borderRadius: BUBBLE / 2, borderWidth: 3, borderColor: C.sky,
    backgroundColor: '#d9f2fe', alignItems: 'center', justifyContent: 'center',
  },
  bubbleText: { color: '#1f6f92' },
});
