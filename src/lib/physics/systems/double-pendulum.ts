import type { ODESystem } from '../system';
import { G_EARTH } from './pendulum';

export interface DoublePendulumParams {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  gravity: number;
}

export const defaultDoublePendulum: DoublePendulumParams = {
  m1: 1,
  m2: 1,
  l1: 1,
  l2: 1,
  gravity: G_EARTH,
};

/**
 * State is `[theta1, theta2, omega1, omega2]`.
 *
 * Both accelerations depend on both angular velocities, so this system is *not* separable
 * and velocity Verlet does not apply — use RK4, and watch the energy drift.
 */
export function doublePendulum(params: DoublePendulumParams): ODESystem {
  const { m1, m2, l1, l2, gravity: g } = params;
  const M = m1 + m2;

  return {
    name: 'Double pendulum',
    dim: 4,
    labels: ['θ₁', 'θ₂', 'ω₁', 'ω₂'],

    derivative(_t, y, out) {
      const [t1, t2, w1, w2] = [y[0]!, y[1]!, y[2]!, y[3]!];
      const d = t1 - t2;
      const sd = Math.sin(d);
      const cd = Math.cos(d);
      const denom = 2 * m1 + m2 - m2 * Math.cos(2 * d);

      out[0] = w1;
      out[1] = w2;
      out[2] =
        (-g * (2 * m1 + m2) * Math.sin(t1) -
          m2 * g * Math.sin(t1 - 2 * t2) -
          2 * sd * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * cd)) /
        (l1 * denom);
      out[3] =
        (2 * sd * (w1 * w1 * l1 * M + g * M * Math.cos(t1) + w2 * w2 * l2 * m2 * cd)) /
        (l2 * denom);
    },

    energy(y) {
      const [t1, t2, w1, w2] = [y[0]!, y[1]!, y[2]!, y[3]!];
      const kinetic =
        0.5 * M * l1 * l1 * w1 * w1 +
        0.5 * m2 * l2 * l2 * w2 * w2 +
        m2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2);
      const potential = -M * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
      return kinetic + potential;
    },
  };
}

/** Cartesian bob positions, with the pivot at the origin and +y upward. */
export function bobPositions(
  params: DoublePendulumParams,
  y: Readonly<Float64Array>,
): [number, number, number, number] {
  const { l1, l2 } = params;
  const x1 = l1 * Math.sin(y[0]!);
  const y1 = -l1 * Math.cos(y[0]!);
  return [x1, y1, x1 + l2 * Math.sin(y[1]!), y1 - l2 * Math.cos(y[1]!)];
}
