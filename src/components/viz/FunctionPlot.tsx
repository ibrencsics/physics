import { useMemo } from 'react';

import Plot2D, { type Plot2DProps, type Series } from './Plot2D';

export interface Curve {
  id: string;
  label?: string;
  f: (x: number) => number;
  color?: string;
  dash?: string;
  width?: number;
}

export interface FunctionPlotProps extends Omit<Plot2DProps, 'series'> {
  curves: Curve[];
  domain: [number, number];
  samples?: number;
  /** Discards samples outside this band so vertical asymptotes do not flatten the view. */
  clampY?: [number, number];
}

/** Samples one or more functions over a domain and hands the result to `Plot2D`. */
export default function FunctionPlot({
  curves,
  domain,
  samples = 400,
  clampY,
  ...plotProps
}: FunctionPlotProps) {
  const series = useMemo<Series[]>(() => {
    const [a, b] = domain;
    const step = (b - a) / (samples - 1);

    return curves.map((curve) => {
      const x = new Float64Array(samples);
      const y = new Float64Array(samples);
      for (let i = 0; i < samples; i++) {
        const xi = a + i * step;
        const yi = curve.f(xi);
        x[i] = xi;
        y[i] = clampY && (yi < clampY[0] || yi > clampY[1]) ? NaN : yi;
      }
      return {
        id: curve.id,
        label: curve.label,
        color: curve.color,
        dash: curve.dash,
        width: curve.width,
        x,
        y,
      };
    });
  }, [curves, domain, samples, clampY]);

  return <Plot2D series={series} xDomain={domain} {...plotProps} />;
}
