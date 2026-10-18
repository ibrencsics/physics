import { describe, expect, it } from 'vitest';

import { fft, spectrum, squareWavePartialSum } from '../fft';
import { bisect, linspace, newton, wrapAngle } from '../util';
import { pendulumPeriod } from '../../physics/systems/pendulum';

describe('fft', () => {
  it('round-trips a signal through the inverse transform', () => {
    const n = 64;
    const re = Float64Array.from({ length: n }, (_, i) => Math.sin((3 * 2 * Math.PI * i) / n));
    const im = new Float64Array(n);
    const original = Float64Array.from(re);

    fft(re, im);
    fft(re, im, true);

    for (let i = 0; i < n; i++) expect(re[i]).toBeCloseTo(original[i]!, 10);
  });

  it('rejects non-power-of-two lengths', () => {
    expect(() => fft(new Float64Array(6), new Float64Array(6))).toThrow(/power of two/);
  });

  it('recovers the amplitude and frequency of a pure tone', () => {
    const n = 1024;
    const sampleRate = 256;
    const freq = 10;
    const amp = 2.5;
    const signal = Float64Array.from(
      { length: n },
      (_, i) => amp * Math.sin((2 * Math.PI * freq * i) / sampleRate),
    );

    const { frequencies, amplitudes } = spectrum(signal, 1 / sampleRate);
    let peak = 0;
    for (let k = 1; k < amplitudes.length; k++) if (amplitudes[k]! > amplitudes[peak]!) peak = k;

    expect(frequencies[peak]).toBeCloseTo(freq, 6);
    expect(amplitudes[peak]).toBeCloseTo(amp, 6);
  });

  it('finds the odd-harmonic structure of a square wave', () => {
    const n = 2048;
    const cycles = 4;
    const period = n / cycles;
    // Built from integer arithmetic rather than sign(sin(x)): a single sample landing on
    // the wrong side of a zero crossing leaks ~1e-3 into every even harmonic.
    const signal = Float64Array.from({ length: n }, (_, i) => (i % period < period / 2 ? 1 : -1));
    const { amplitudes } = spectrum(signal);

    // The DFT of a *sampled* square wave is 4/(P·sin(πn/P)), which tends to the continuous
    // 4/(nπ) only as P → ∞. Compare against the exact discrete value.
    const exact = (n_: number) => 4 / (period * Math.sin((Math.PI * n_) / period));
    expect(amplitudes[cycles]).toBeCloseTo(exact(1), 12);
    expect(amplitudes[3 * cycles]).toBeCloseTo(exact(3), 12);
    expect(amplitudes[cycles]).toBeCloseTo(4 / Math.PI, 4);
    expect(amplitudes[2 * cycles]!).toBeLessThan(1e-12);
  });
});

describe('fourier partial sums', () => {
  it('converges to the square wave away from the discontinuity', () => {
    expect(squareWavePartialSum(Math.PI / 2, 500)).toBeCloseTo(1, 2);
    expect(squareWavePartialSum(-Math.PI / 2, 500)).toBeCloseTo(-1, 2);
  });

  it('exhibits Gibbs overshoot near the jump', () => {
    let peak = 0;
    for (let i = 1; i < 400; i++) peak = Math.max(peak, squareWavePartialSum(i / 2000, 200));
    // The Gibbs constant: the overshoot settles near 1.17898, not 1.
    expect(peak).toBeGreaterThan(1.16);
    expect(peak).toBeLessThan(1.19);
  });
});

describe('util', () => {
  it('linspace includes both endpoints', () => {
    const xs = linspace(0, 1, 5);
    expect([...xs]).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it('wrapAngle maps into [-π, π)', () => {
    expect(wrapAngle(3 * Math.PI)).toBeCloseTo(-Math.PI, 12);
    expect(wrapAngle(-3 * Math.PI)).toBeCloseTo(-Math.PI, 12);
    expect(wrapAngle(0.5)).toBeCloseTo(0.5, 12);
    expect(wrapAngle(Math.PI / 2 + 4 * Math.PI)).toBeCloseTo(Math.PI / 2, 12);
  });

  it('bisect and newton agree on a root', () => {
    const f = (x: number) => Math.cos(x) - x;
    expect(bisect(f, 0, 1)).toBeCloseTo(0.7390851332, 9);
    expect(newton(f, 0.5)).toBeCloseTo(0.7390851332, 9);
  });

  it('bisect requires a bracketing interval', () => {
    expect(() => bisect((x) => x * x + 1, 0, 1)).toThrow(/opposite signs/);
  });
});

describe('pendulumPeriod', () => {
  it('reduces to the small-angle result', () => {
    const small = pendulumPeriod(1, 9.80665, 1e-4);
    expect(small).toBeCloseTo(2 * Math.PI * Math.sqrt(1 / 9.80665), 8);
  });

  it('grows with amplitude', () => {
    const t1 = pendulumPeriod(1, 9.80665, 0.1);
    const t2 = pendulumPeriod(1, 9.80665, (2 * Math.PI) / 3);
    expect(t2).toBeGreaterThan(t1);
    // At 120° the period is about 1.3731× the small-angle value.
    expect(t2 / (2 * Math.PI * Math.sqrt(1 / 9.80665))).toBeCloseTo(1.3731, 3);
  });
});
