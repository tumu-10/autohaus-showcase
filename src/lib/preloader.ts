import { createContext, useCallback, useContext, useEffect, useState } from "react";

export const PRELOADER_DURATION_MS = 3600;
export const PRELOADER_EXIT_SECONDS = 0.7;
/** Seconds from the same media-ready start, on every screen size. */
export const OPENING_TIMELINE = {
  headlights: 0.35,
  beamStart: 0.55,
  beamDuration: 1.65,
  logoStart: 1.2,
  logoDuration: 0.8,
  logoHoldEnd: 3.2,
  contentFade: 0.3,
} as const;
export const PRELOADER_FALLBACK_MS = 5000;
export const HERO_SCAN_DURATION_SECONDS = 0.9;
export const PreloaderContext = createContext(true);
export const useOpeningVisible = () => useContext(PreloaderContext);

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smoothstep = (from: number, to: number, value: number) => {
  const progress = clamp01((value - from) / (to - from));
  return progress * progress * (3 - 2 * progress);
};

export function wheelProgress(elapsedMs: number) {
  return clamp01(elapsedMs / PRELOADER_DURATION_MS);
}

/** Calm, precise roll: the tyre's position is the loading progress. */
export function wheelChoreography(value: number) {
  const progress = clamp01(value);
  const travel = smoothstep(0, 1, progress);
  return { travel, spin: travel * 14, drift: 0, bounce: 0, slip: 0, smoke: 0, speed: travel };
}

export function heroLetterDelay(line: number, letter: number) {
  return line * 0.17 + letter * 0.021;
}

/** Begin after media is ready; an explicit sound replay restarts the same clock. */
export function usePreloader() {
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(0);
  const signalReady = useCallback(() => setReady((value) => value + 1), []);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), ready ? PRELOADER_DURATION_MS : PRELOADER_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [ready]);
  return { visible, signalReady };
}
