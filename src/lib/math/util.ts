export const TAU = 2 * Math.PI;

export const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Maps `x` from one interval to another without clamping. */
export const remap = (x: number, inMin: number, inMax: number, outMin: number, outMax: number) =>
  outMin + ((x - inMin) * (outMax - outMin)) / (inMax - inMin);

/** Wraps an angle into [-π, π). */
export function wrapAngle(theta: number): number {
  const wrapped = ((theta + Math.PI) % TAU + TAU) % TAU;
  return wrapped - Math.PI;
}

export function linspace(start: number, stop: number, count: number): Float64Array {
  const out = new Float64Array(count);
  if (count === 1) {
    out[0] = start;
    return out;
  }
  const step = (stop - start) / (count - 1);
  for (let i = 0; i < count; i++) out[i] = start + i * step;
  return out;
}

export function arange(start: number, stop: number, step: number): Float64Array {
  const count = Math.max(0, Math.ceil((stop - start) / step));
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) out[i] = start + i * step;
  return out;
}

/** Central difference — second-order accurate, and good enough for plotting derivatives. */
export function derivative(f: (x: number) => number, x: number, h = 1e-5): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** Bisection: robust, requires a sign change across [a, b]. */
export function bisect(
  f: (x: number) => number,
  a: number,
  b: number,
  tolerance = 1e-12,
  maxIterations = 200,
): number {
  let fa = f(a);
  if (fa * f(b) > 0) throw new Error('bisect: f(a) and f(b) must have opposite signs');

  let lo = a;
  let hi = b;
  for (let i = 0; i < maxIterations && hi - lo > tolerance; i++) {
    const mid = 0.5 * (lo + hi);
    const fm = f(mid);
    if (fm === 0) return mid;
    if (fa * fm < 0) {
      hi = mid;
    } else {
      lo = mid;
      fa = fm;
    }
  }
  return 0.5 * (lo + hi);
}

export function newton(
  f: (x: number) => number,
  x0: number,
  tolerance = 1e-12,
  maxIterations = 100,
): number {
  let x = x0;
  for (let i = 0; i < maxIterations; i++) {
    const fx = f(x);
    if (Math.abs(fx) < tolerance) break;
    const dfx = derivative(f, x);
    if (dfx === 0) break;
    x -= fx / dfx;
  }
  return x;
}
