import { useEffect, useRef, useState, type RefObject } from 'react';

export interface AnimationOptions {
  /** Start running as soon as the widget becomes visible. */
  autoStart?: boolean;
  /**
   * Largest timestep handed to the callback, in seconds. Clamping prevents a huge jump
   * after the tab has been backgrounded from exploding the simulation.
   */
  maxDelta?: number;
  /** When provided, the loop pauses whenever this element scrolls out of view. */
  viewportRef?: RefObject<Element | null>;
}

export interface AnimationApi {
  running: boolean;
  setRunning: (running: boolean) => void;
  toggle: () => void;
  /** Re-runs the frame callback once while paused, e.g. after a parameter change. */
  tick: () => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Drives a `requestAnimationFrame` loop.
 *
 * The callback is kept in a ref so that it always sees fresh props without restarting
 * the loop, which would otherwise reset timing on every React render.
 */
export function useAnimationFrame(
  onFrame: (dt: number, elapsed: number) => void,
  options: AnimationOptions = {},
): AnimationApi {
  const { autoStart = true, maxDelta = 1 / 20, viewportRef } = options;

  const callbackRef = useRef(onFrame);
  callbackRef.current = onFrame;

  const [running, setRunning] = useState(autoStart && !prefersReducedMotion());
  const [visible, setVisible] = useState(!viewportRef);
  const elapsedRef = useRef(0);

  useEffect(() => {
    const element = viewportRef?.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? false));
    observer.observe(element);
    return () => observer.disconnect();
  }, [viewportRef]);

  useEffect(() => {
    if (!running || !visible) return;

    let frame = 0;
    let previous = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - previous) / 1000, maxDelta);
      previous = now;
      elapsedRef.current += dt;
      callbackRef.current(dt, elapsedRef.current);
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running, visible, maxDelta]);

  return {
    running,
    setRunning,
    toggle: () => setRunning((r) => !r),
    tick: () => callbackRef.current(0, elapsedRef.current),
  };
}
