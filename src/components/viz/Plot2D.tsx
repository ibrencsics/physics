import { scaleLinear, scaleLog, type ScaleContinuousNumeric } from 'd3-scale';
import { area as d3Area, line as d3Line } from 'd3-shape';
import { useMemo } from 'react';

import { seriesColor } from '../../lib/viz/palette';
import { useElementWidth } from '../../lib/viz/useCanvas2D';

export interface Series {
  id: string;
  x: ArrayLike<number>;
  y: ArrayLike<number>;
  label?: string;
  color?: string;
  type?: 'line' | 'scatter' | 'area';
  width?: number;
  dash?: string;
  opacity?: number;
}

export interface Plot2DProps {
  series: Series[];
  xLabel?: string;
  yLabel?: string;
  xDomain?: [number, number];
  yDomain?: [number, number];
  xScale?: 'linear' | 'log';
  yScale?: 'linear' | 'log';
  height?: number;
  grid?: boolean;
  legend?: boolean;
  /** Horizontal reference lines, e.g. a conserved quantity. */
  rules?: { y: number; label?: string; color?: string }[];
}

const MARGIN = { top: 12, right: 16, bottom: 42, left: 60 };

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Renders log-axis ticks as 10ⁿ. SI prefixes like "10m" read as units, not magnitudes. */
function powerOfTenLabel(value: number): string {
  const exponent = Math.round(Math.log10(value));
  if (Math.abs(Math.log10(value) - exponent) > 1e-6) return '';
  const digits = Math.abs(exponent)
    .toString()
    .split('')
    .map((d) => SUPERSCRIPTS[Number(d)])
    .join('');
  return `10${exponent < 0 ? '⁻' : ''}${digits}`;
}

function extent(series: Series[], axis: 'x' | 'y'): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of series) {
    const values = s[axis];
    for (let i = 0; i < values.length; i++) {
      const v = values[i]!;
      if (!Number.isFinite(v)) continue;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  if (lo === Infinity) return [0, 1];
  if (lo === hi) return [lo - 0.5, hi + 0.5];
  return [lo, hi];
}

export default function Plot2D({
  series,
  xLabel,
  yLabel,
  xDomain,
  yDomain,
  xScale = 'linear',
  yScale = 'linear',
  height = 300,
  grid = true,
  legend = true,
  rules = [],
}: Plot2DProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const innerHeight = Math.max(0, height - MARGIN.top - MARGIN.bottom);

  const { sx, sy, xTicks, yTicks } = useMemo(() => {
    const makeScale = (kind: 'linear' | 'log'): ScaleContinuousNumeric<number, number> =>
      kind === 'log' ? scaleLog() : scaleLinear();

    const xd = xDomain ?? extent(series, 'x');
    const yd = yDomain ?? extent(series, 'y');

    const scaleX = makeScale(xScale).domain(xd).range([0, innerWidth]);
    const scaleY = makeScale(yScale).domain(yd).range([innerHeight, 0]);
    if (!xDomain && xScale === 'linear') (scaleX as ReturnType<typeof scaleLinear>).nice();
    if (!yDomain && yScale === 'linear') (scaleY as ReturnType<typeof scaleLinear>).nice();

    const isPowerOfTen = (v: number) => Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-6;
    const tickValues = (
      scale: ScaleContinuousNumeric<number, number>,
      kind: 'linear' | 'log',
      count: number,
    ) => {
      const ticks = scale.ticks(count);
      // d3's log ticks include 2×10ⁿ, 3×10ⁿ … which clutters the axis at this size.
      return kind === 'log' ? ticks.filter(isPowerOfTen) : ticks;
    };

    return {
      sx: scaleX,
      sy: scaleY,
      xTicks: tickValues(scaleX, xScale, Math.max(2, Math.round(innerWidth / 80))),
      yTicks: tickValues(scaleY, yScale, Math.max(2, Math.round(innerHeight / 40))),
    };
  }, [series, xDomain, yDomain, xScale, yScale, innerWidth, innerHeight]);

  const paths = useMemo(() => {
    if (innerWidth <= 0) return [];
    return series.map((s, index) => {
      const n = Math.min(s.x.length, s.y.length);
      const indices = Array.from({ length: n }, (_, i) => i);
      const defined = (i: number) => Number.isFinite(s.x[i]!) && Number.isFinite(s.y[i]!);

      const lineGen = d3Line<number>()
        .defined(defined)
        .x((i) => sx(s.x[i]!))
        .y((i) => sy(s.y[i]!));

      const areaGen = d3Area<number>()
        .defined(defined)
        .x((i) => sx(s.x[i]!))
        .y0(sy(Math.max(sy.domain()[0]!, 0)))
        .y1((i) => sy(s.y[i]!));

      return {
        series: s,
        color: s.color ?? seriesColor(index),
        d: (s.type === 'area' ? areaGen : lineGen)(indices) ?? '',
        indices,
      };
    });
  }, [series, sx, sy, innerWidth]);

  const tickFormatX =
    xScale === 'log' ? powerOfTenLabel : sx.tickFormat(xTicks.length);
  const tickFormatY =
    yScale === 'log' ? powerOfTenLabel : sy.tickFormat(yTicks.length);

  return (
    <div ref={ref} className="plot2d">
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={yLabel ?? 'plot'}>
          <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
            {grid && (
              <g className="plot2d-grid">
                {yTicks.map((t) => (
                  <line key={`gy${t}`} x1={0} x2={innerWidth} y1={sy(t)} y2={sy(t)} />
                ))}
                {xTicks.map((t) => (
                  <line key={`gx${t}`} y1={0} y2={innerHeight} x1={sx(t)} x2={sx(t)} />
                ))}
              </g>
            )}

            {rules.map((rule, i) => (
              <line
                key={`rule${i}`}
                className="plot2d-rule"
                x1={0}
                x2={innerWidth}
                y1={sy(rule.y)}
                y2={sy(rule.y)}
                stroke={rule.color ?? 'currentColor'}
              />
            ))}

            {paths.map(({ series: s, color, d, indices }) =>
              s.type === 'scatter' ? (
                <g key={s.id} fill={color} opacity={s.opacity ?? 1}>
                  {indices.map((i) => (
                    <circle key={i} cx={sx(s.x[i]!)} cy={sy(s.y[i]!)} r={s.width ?? 2} />
                  ))}
                </g>
              ) : (
                <path
                  key={s.id}
                  d={d}
                  fill={s.type === 'area' ? color : 'none'}
                  fillOpacity={s.type === 'area' ? 0.18 : undefined}
                  stroke={color}
                  strokeWidth={s.width ?? 1.8}
                  strokeDasharray={s.dash}
                  opacity={s.opacity ?? 1}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ),
            )}

            <g className="plot2d-axis">
              <line x1={0} x2={innerWidth} y1={innerHeight} y2={innerHeight} />
              <line x1={0} x2={0} y1={0} y2={innerHeight} />
              {xTicks.map((t) => (
                <text key={`tx${t}`} x={sx(t)} y={innerHeight + 18} textAnchor="middle">
                  {tickFormatX(t)}
                </text>
              ))}
              {yTicks.map((t) => (
                <text key={`ty${t}`} x={-8} y={sy(t)} textAnchor="end" dominantBaseline="middle">
                  {tickFormatY(t)}
                </text>
              ))}
            </g>

            {xLabel && (
              <text
                className="plot2d-label"
                x={innerWidth / 2}
                y={innerHeight + MARGIN.bottom - 6}
                textAnchor="middle"
              >
                {xLabel}
              </text>
            )}
            {yLabel && (
              <text
                className="plot2d-label"
                transform={`translate(${-MARGIN.left + 14},${innerHeight / 2}) rotate(-90)`}
                textAnchor="middle"
              >
                {yLabel}
              </text>
            )}
          </g>
        </svg>
      )}

      {legend && series.some((s) => s.label) && (
        <ul className="plot2d-legend">
          {series.map((s, i) =>
            s.label ? (
              <li key={s.id}>
                <span style={{ background: s.color ?? seriesColor(i) }} />
                {s.label}
              </li>
            ) : null,
          )}
        </ul>
      )}
    </div>
  );
}
