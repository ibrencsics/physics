import { useMemo } from 'react';

import {
  sawtoothPartialSum,
  squareWavePartialSum,
  trianglePartialSum,
} from '../../lib/math/fft';
import { wrapAngle } from '../../lib/math/util';
import { seriesColor } from '../../lib/viz/palette';
import { choice, num, useParams } from '../../lib/viz/params';
import Controls from './Controls';
import Figure from './Figure';
import FunctionPlot from './FunctionPlot';
import Plot2D, { type Series } from './Plot2D';

const SCHEMA = {
  terms: num('Harmonics', 5, 1, 80, 1),
  wave: choice('Waveform', 'square', [
    { value: 'square', label: 'Square' },
    { value: 'sawtooth', label: 'Sawtooth' },
    { value: 'triangle', label: 'Triangle' },
  ]),
};

const TARGETS = {
  square: (x: number) => Math.sign(Math.sin(x)) || 1,
  sawtooth: (x: number) => wrapAngle(x) / Math.PI,
  triangle: (x: number) => (2 / Math.PI) * Math.asin(Math.sin(x)),
} as const;

const PARTIAL_SUMS = {
  square: squareWavePartialSum,
  sawtooth: sawtoothPartialSum,
  triangle: trianglePartialSum,
} as const;

/** Non-zero sine coefficients bₙ, as (harmonic number, amplitude) pairs. */
function coefficients(wave: keyof typeof TARGETS, terms: number): [number[], number[]] {
  const n: number[] = [];
  const b: number[] = [];
  for (let k = 1; k <= terms; k++) {
    if (wave === 'square') {
      const harmonic = 2 * k - 1;
      n.push(harmonic);
      b.push(4 / (harmonic * Math.PI));
    } else if (wave === 'sawtooth') {
      n.push(k);
      b.push((2 * (-1) ** (k + 1)) / (k * Math.PI));
    } else {
      const harmonic = 2 * k - 1;
      n.push(harmonic);
      b.push((8 * (-1) ** (k - 1)) / (Math.PI ** 2 * harmonic ** 2));
    }
  }
  return [n, b];
}

export default function FourierSeries() {
  const params = useParams(SCHEMA);
  const terms = params.values.terms;
  const wave = params.values.wave as keyof typeof TARGETS;

  const curves = useMemo(
    () => [
      { id: 'target', label: 'Target', f: TARGETS[wave], color: seriesColor(7), dash: '4 3' },
      {
        id: 'partial',
        label: `Partial sum (${terms} harmonic${terms === 1 ? '' : 's'})`,
        f: (x: number) => PARTIAL_SUMS[wave](x, terms),
        color: seriesColor(0),
        width: 2,
      },
    ],
    [wave, terms],
  );

  const spectrum = useMemo<Series[]>(() => {
    const [n, b] = coefficients(wave, terms);
    const stemX: number[] = [];
    const stemY: number[] = [];
    // Draw each coefficient as a stem by inserting a NaN break between segments.
    for (let i = 0; i < n.length; i++) {
      stemX.push(n[i]!, n[i]!, NaN);
      stemY.push(0, Math.abs(b[i]!), NaN);
    }
    return [
      { id: 'stems', x: Float64Array.from(stemX), y: Float64Array.from(stemY), width: 1.5 },
      {
        id: 'tips',
        x: Float64Array.from(n),
        y: Float64Array.from(b, Math.abs),
        type: 'scatter',
        width: 3,
      },
    ];
  }, [wave, terms]);

  return (
    <Figure
      title="Fourier series convergence"
      controls={<Controls params={params} />}
      caption={
        <>
          Adding harmonics converges to the target everywhere except at the jumps. Near a
          discontinuity the overshoot never shrinks below about 9% of the jump height no matter
          how many terms you add — it only gets narrower. That is the Gibbs phenomenon, and it
          is why the square wave needs far more harmonics than the triangle, whose coefficients
          fall off as 1/n² rather than 1/n.
        </>
      }
    >
      <FunctionPlot
        curves={curves}
        domain={[-Math.PI, 3 * Math.PI]}
        samples={1200}
        yDomain={[-1.45, 1.45]}
        xLabel="x"
        yLabel="f(x)"
        height={260}
      />
      <Plot2D
        series={spectrum}
        xLabel="harmonic n"
        yLabel="|bₙ|"
        height={160}
        legend={false}
        xDomain={[0, Math.max(5, wave === 'sawtooth' ? terms + 1 : 2 * terms)]}
      />
    </Figure>
  );
}
