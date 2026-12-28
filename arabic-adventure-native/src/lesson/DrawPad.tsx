import React, { memo, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, PanResponder, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import { GLYPHS, PAD_SIZE } from '../data/glyphs';
import { C } from '../theme';
import { useScaled } from '../zoom';

interface Stroke { d: string; color: string }

interface Props {
  letter: string;
  size: number;
  brush: number;
  color: string;
  /** Keep the ink inside the letter's shape. */
  clip?: boolean;
  onSegment?: (x0: number, y0: number, x1: number, y1: number) => void;
}

// Long strokes are split so each touch move only redraws a short path.
const MAX_POINTS = 40;

/* Remount with a new key to clear. Coordinates are in PAD_SIZE units. */
export function DrawPad(props: Props) {
  const styles = useScaled(sheet);
  const { letter, size, brush, color, clip } = props;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [live, setLive] = useState<Stroke | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const pen = useRef({ x: 0, y: 0, d: '', points: 0 });

  const responder = useMemo(() => {
    const at = (e: GestureResponderEvent) => {
      const k = PAD_SIZE / latest.current.size;
      return { x: e.nativeEvent.locationX * k, y: e.nativeEvent.locationY * k };
    };
    const xy = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const finish = () => {
      const { d } = pen.current;
      if (d) setStrokes((s) => [...s, { d, color: latest.current.color }]);
      pen.current.d = '';
      setLive(null);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const { x, y } = at(e);
        // The tiny line makes a tap leave a round dot, for letters like ب.
        pen.current = { x, y, d: `M${xy(x, y)} l0.1 0`, points: 1 };
        setLive({ d: pen.current.d, color: latest.current.color });
        latest.current.onSegment?.(x, y, x, y);
      },
      onPanResponderMove: (e) => {
        const { x, y } = at(e);
        const p = pen.current;
        latest.current.onSegment?.(p.x, p.y, x, y);
        if (p.points >= MAX_POINTS) {
          const { d } = p;
          setStrokes((s) => [...s, { d, color: latest.current.color }]);
          p.d = `M${xy(p.x, p.y)}`;
          p.points = 0;
        }
        p.d += ` L${xy(x, y)}`;
        p.x = x; p.y = y; p.points += 1;
        setLive({ d: p.d, color: latest.current.color });
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
    });
  }, []);

  const glyph = GLYPHS[letter].d;
  return (
    <View testID="draw-pad" style={[styles.pad, { width: size, height: size }]} {...responder.panHandlers}>
      <View pointerEvents="none">
        <Svg width={size} height={size} viewBox={`0 0 ${PAD_SIZE} ${PAD_SIZE}`}>
          <Defs><ClipPath id="glyph"><Path d={glyph} /></ClipPath></Defs>
          <Path d={glyph} fill="#cfdecd" />
          <G clipPath={clip ? 'url(#glyph)' : undefined}>
            <Ink strokes={strokes} brush={brush} />
            {live && <Line stroke={live} brush={brush} />}
          </G>
        </Svg>
      </View>
      <View pointerEvents="none" style={[styles.border, { borderColor: clip ? color : C.line }]} />
    </View>
  );
}

const Ink = memo(({ strokes, brush }: { strokes: Stroke[]; brush: number }) => (
  <>{strokes.map((s, i) => <Line key={i} stroke={s} brush={brush} />)}</>
));

function Line({ stroke, brush }: { stroke: Stroke; brush: number }) {
  return (
    <Path d={stroke.d} stroke={stroke.color} strokeWidth={brush} strokeLinecap="round" strokeLinejoin="round" fill="none" />
  );
}

const sheet = StyleSheet.create({
  pad: { backgroundColor: '#fff', borderRadius: 20 },
  border: { ...StyleSheet.absoluteFillObject, borderWidth: 3, borderStyle: 'dashed', borderRadius: 20 },
});
