/* The winding road from the web app's map, in a 1000x620 space. */
export const MAP_W = 1000;
export const MAP_H = 620;
export const ROAD_D = 'M 70 545 C 210 545 250 470 330 448 C 420 424 500 470 560 430 '
  + 'C 640 378 590 300 500 285 C 400 268 330 230 360 170 '
  + 'C 392 108 520 96 640 132 C 780 174 850 150 940 108';

export interface Point { x: number; y: number }

/* React Native has no getPointAtLength, so the curves are flattened once
   into short segments with their running length. */
const track = (() => {
  const n = ROAD_D.match(/-?\d+(\.\d+)?/g)!.map(Number);
  let from: Point = { x: n[0], y: n[1] };
  const pts: (Point & { at: number })[] = [{ ...from, at: 0 }];
  for (let i = 2; i < n.length; i += 6) {
    const [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
    for (let s = 1; s <= 60; s += 1) {
      const t = s / 60;
      const u = 1 - t;
      const x = u * u * u * from.x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
      const y = u * u * u * from.y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
      const prev = pts[pts.length - 1];
      pts.push({ x, y, at: prev.at + Math.hypot(x - prev.x, y - prev.y) });
    }
    from = { x: x3, y: y3 };
  }
  return pts;
})();

export function pointAt(frac: number): Point {
  const want = Math.max(0, Math.min(1, frac)) * track[track.length - 1].at;
  const i = Math.max(1, track.findIndex((p) => p.at >= want));
  const a = track[i - 1];
  const b = track[i];
  const t = (want - a.at) / (b.at - a.at);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export const stoneFrac = (i: number, count: number) => (i + 0.5) / count;

export interface Scene { sky: string; ground: string; deco: { e: string; x: number; y: number; s: number }[] }

export const SCENES: Record<string, Scene> = {
  g1: { sky: '#ffe9c2', ground: '#f3d79a', deco: [
    { e: '🕋', x: 90, y: 170, s: 56 }, { e: '🌴', x: 900, y: 520, s: 50 }, { e: '🐫', x: 800, y: 150, s: 40 },
    { e: '☀️', x: 500, y: 90, s: 44 }, { e: '🏜️', x: 250, y: 560, s: 36 }] },
  g2: { sky: '#ffe3b0', ground: '#f0cf8e', deco: [
    { e: '🐪', x: 110, y: 520, s: 56 }, { e: '🌵', x: 900, y: 170, s: 48 }, { e: '🏜️', x: 500, y: 100, s: 40 },
    { e: '☀️', x: 760, y: 540, s: 36 }, { e: '🪨', x: 260, y: 150, s: 34 }] },
  g3: { sky: '#d7f0c4', ground: '#bfe6a0', deco: [
    { e: '🌴', x: 100, y: 160, s: 56 }, { e: '💧', x: 900, y: 520, s: 44 }, { e: '🐦', x: 520, y: 100, s: 34 },
    { e: '🌿', x: 760, y: 170, s: 36 }, { e: '🦋', x: 280, y: 560, s: 32 }] },
  g4: { sky: '#cfe3ee', ground: '#b9cdd6', deco: [
    { e: '⛰️', x: 100, y: 160, s: 58 }, { e: '🦅', x: 880, y: 150, s: 40 }, { e: '☁️', x: 500, y: 90, s: 44 },
    { e: '🪨', x: 760, y: 540, s: 36 }, { e: '🏔️', x: 260, y: 540, s: 50 }] },
  g5: { sky: '#ffe6b5', ground: '#f2d79b', deco: [
    { e: '🏜️', x: 100, y: 170, s: 56 }, { e: '🐫', x: 880, y: 520, s: 52 }, { e: '☀️', x: 500, y: 90, s: 44 },
    { e: '🌵', x: 760, y: 150, s: 38 }, { e: '🌙', x: 250, y: 560, s: 32 }] },
  g6: { sky: '#cdeaff', ground: '#a9d8ee', deco: [
    { e: '💧', x: 100, y: 160, s: 52 }, { e: '🐐', x: 880, y: 520, s: 44 }, { e: '🪣', x: 520, y: 560, s: 36 },
    { e: '🌾', x: 760, y: 150, s: 38 }, { e: '☁️', x: 280, y: 560, s: 36 }] },
  g7: { sky: '#d7f0c4', ground: '#bfe6a0', deco: [
    { e: '🕌', x: 100, y: 160, s: 56 }, { e: '🌴', x: 880, y: 520, s: 52 }, { e: '🐦', x: 520, y: 90, s: 34 },
    { e: '🌿', x: 760, y: 560, s: 36 }, { e: '🦋', x: 260, y: 170, s: 32 }] },
  g8: { sky: '#dfd4ff', ground: '#cdeaff', deco: [
    { e: '🕌', x: 100, y: 160, s: 60 }, { e: '🏆', x: 880, y: 520, s: 52 }, { e: '⭐', x: 500, y: 90, s: 38 },
    { e: '🌙', x: 760, y: 150, s: 40 }, { e: '✨', x: 260, y: 560, s: 32 }] },
};
