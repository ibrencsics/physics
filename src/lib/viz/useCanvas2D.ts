import { useEffect, useRef, useState } from 'react';

export interface CanvasSize {
  /** CSS pixels — the coordinate system drawing code should use. */
  width: number;
  height: number;
  dpr: number;
}

/**
 * Keeps a canvas sized to its container and scaled for the device pixel ratio, so that
 * drawing code can work in plain CSS pixels and still render sharply on retina displays.
 */
export function useCanvas2D(aspectRatio = 16 / 9) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<CanvasSize>({ width: 0, height: 0, dpr: 1 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resize = () => {
      const width = container.clientWidth;
      if (width === 0) return;
      const height = Math.round(width / aspectRatio);
      const dpr = window.devicePixelRatio || 1;

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      setSize({ width, height, dpr });
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [aspectRatio]);

  return { containerRef, canvasRef, size };
}

/** Width of the element, tracked through a ResizeObserver. Used by the SVG plots. */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry?.contentRect.width ?? element.clientWidth);
    });
    observer.observe(element);
    setWidth(element.clientWidth);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}
