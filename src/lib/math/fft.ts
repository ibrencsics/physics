/** In-place iterative radix-2 Cooley–Tukey FFT. `re`/`im` must have power-of-two length. */
export function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length;
  if (n !== im.length) throw new Error('fft: re and im must have the same length');
  if (n === 0) return;
  if ((n & (n - 1)) !== 0) throw new Error(`fft: length must be a power of two, got ${n}`);

  // Bit-reversal permutation.
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }

  const sign = inverse ? 1 : -1;
  for (let len = 2; len <= n; len <<= 1) {
    const theta = (sign * 2 * Math.PI) / len;
    const wRe = Math.cos(theta);
    const wIm = Math.sin(theta);
    for (let i = 0; i < n; i += len) {
      let curRe = 1;
      let curIm = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tRe = re[b]! * curRe - im[b]! * curIm;
        const tIm = re[b]! * curIm + im[b]! * curRe;
        re[b] = re[a]! - tRe;
        im[b] = im[a]! - tIm;
        re[a]! += tRe;
        im[a]! += tIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }

  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i]! /= n;
      im[i]! /= n;
    }
  }
}

export interface Spectrum {
  /** Frequency of each bin, in the same units as `1 / sampleSpacing`. */
  frequencies: Float64Array;
  /** Single-sided amplitude, scaled so a pure sine of amplitude A peaks at A. */
  amplitudes: Float64Array;
  phases: Float64Array;
}

/** Single-sided amplitude spectrum of a real signal. Length must be a power of two. */
export function spectrum(signal: Float64Array, sampleSpacing = 1): Spectrum {
  const n = signal.length;
  const re = Float64Array.from(signal);
  const im = new Float64Array(n);
  fft(re, im);

  const bins = n / 2;
  const frequencies = new Float64Array(bins);
  const amplitudes = new Float64Array(bins);
  const phases = new Float64Array(bins);

  for (let k = 0; k < bins; k++) {
    frequencies[k] = k / (n * sampleSpacing);
    // DC and Nyquist are not duplicated in the second half, so they are not doubled.
    const scale = k === 0 ? 1 / n : 2 / n;
    amplitudes[k] = scale * Math.hypot(re[k]!, im[k]!);
    phases[k] = Math.atan2(im[k]!, re[k]!);
  }

  return { frequencies, amplitudes, phases };
}

/** Partial sum of the Fourier series of a square wave — the classic Gibbs demonstration. */
export function squareWavePartialSum(x: number, terms: number): number {
  let sum = 0;
  for (let k = 1; k <= terms; k++) {
    const n = 2 * k - 1;
    sum += Math.sin(n * x) / n;
  }
  return (4 / Math.PI) * sum;
}

export function sawtoothPartialSum(x: number, terms: number): number {
  let sum = 0;
  for (let n = 1; n <= terms; n++) sum += ((-1) ** (n + 1) * Math.sin(n * x)) / n;
  return (2 / Math.PI) * sum;
}

export function trianglePartialSum(x: number, terms: number): number {
  let sum = 0;
  for (let k = 0; k < terms; k++) {
    const n = 2 * k + 1;
    sum += ((-1) ** k * Math.sin(n * x)) / (n * n);
  }
  return (8 / Math.PI ** 2) * sum;
}
