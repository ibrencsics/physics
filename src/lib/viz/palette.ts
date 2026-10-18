/** Colour-blind-safe qualitative palette (Okabe–Ito), reused across every figure. */
export const PALETTE = [
  '#0072b2',
  '#d55e00',
  '#009e73',
  '#cc79a7',
  '#e69f00',
  '#56b4e9',
  '#f0e442',
  '#333333',
] as const;

export const seriesColor = (index: number) => PALETTE[index % PALETTE.length]!;

/** Diverging ramp for signed scalar fields (potential, charge density). */
export function divergingColor(t: number): [number, number, number] {
  const x = Math.max(-1, Math.min(1, t));
  if (x < 0) {
    const s = -x;
    return [Math.round(255 - 180 * s), Math.round(255 - 160 * s), 255];
  }
  return [255, Math.round(255 - 160 * x), Math.round(255 - 190 * x)];
}

/** Perceptual ramp for unsigned magnitudes (field strength, energy density). */
export function magnitudeColor(t: number): [number, number, number] {
  const x = Math.max(0, Math.min(1, t));
  return [
    Math.round(255 * Math.min(1, 1.4 * x)),
    Math.round(255 * Math.max(0, Math.min(1, 1.6 * x - 0.4))),
    Math.round(255 * Math.max(0, Math.min(1, 2.2 * x - 1.2))),
  ];
}

export const rgb = ([r, g, b]: [number, number, number]) => `rgb(${r},${g},${b})`;
