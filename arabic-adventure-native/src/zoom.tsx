import React, { createContext, useContext } from 'react';
import { useWindowDimensions } from 'react-native';

/* Every size in this app is written for a phone. On a tablet each component
   multiplies its own sizes by the zoom, so letters, pictures and buttons fill
   the bigger screen. Sizes passed as props (size={84}) are phone sizes too: the
   component that receives them does the multiplying. */

/* The space the phone design needs: upright, a whole phone; sideways, enough
   height for Home and every lesson step to fit without scrolling. */
const UPRIGHT = { width: 411, height: 731 };
const SIDEWAYS = { width: 731, height: 640 };

export function zoomFor(width: number, height: number): number {
  if (Math.min(width, height) < 600) return 1; // Android's own line between phones and tablets
  const needs = width > height ? SIDEWAYS : UPRIGHT;
  const k = Math.min(width / needs.width, height / needs.height, 2);
  return Math.max(1, Math.round(k * 100) / 100);
}

export const Zoom = createContext(1);
export const useZoom = () => useContext(Zoom);

export function ZoomProvider({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  return <Zoom.Provider value={zoomFor(width, height)}>{children}</Zoom.Provider>;
}

/* For screens made for reading, where full size would only mean more scrolling. */
export function ZoomLimit({ max, children }: { max: number; children: React.ReactNode }) {
  return <Zoom.Provider value={Math.min(max, useZoom())}>{children}</Zoom.Provider>;
}

const SIZE = /^(width|height|min|max|padding|margin|gap|rowGap|columnGap|top|bottom|left|right|fontSize|lineHeight|letterSpacing|border\w*(Width|Radius)$)/;
type Sheet = Record<string, object>;
const done = new WeakMap<Sheet, Map<number, Sheet>>();

export function scaleSheet<S extends Sheet>(sheet: S, k: number): S {
  if (k === 1) return sheet;
  let sizes = done.get(sheet);
  if (!sizes) { sizes = new Map(); done.set(sheet, sizes); }
  let scaled = sizes.get(k);
  if (!scaled) {
    scaled = Object.fromEntries(Object.entries(sheet).map(([name, style]) => [
      name,
      Object.fromEntries(Object.entries(style).map(([key, v]) => [key, typeof v === 'number' && SIZE.test(key) ? v * k : v])),
    ]));
    sizes.set(k, scaled);
  }
  return scaled as S;
}

export const useScaled = <S extends Sheet>(sheet: S): S => scaleSheet(sheet, useZoom());
