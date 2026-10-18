import type { MechanicalSystem } from '../system';

export const G_EARTH = 9.80665;

export interface PendulumParams {
  length: number;
  mass: number;
  gravity: number;
  /** Linear damping coefficient on angular velocity. */
  damping: number;
}

export const defaultPendulum: PendulumParams = {
  length: 1,
  mass: 1,
  gravity: G_EARTH,
  damping: 0,
};

/** State is `[theta, omega]`, with theta measured from the downward vertical. */
export function pendulum(params: PendulumParams): MechanicalSystem {
  const { length, mass, gravity, damping } = params;
  const k = gravity / length;

  return {
    name: 'Simple pendulum',
    dim: 2,
    dof: 1,
    labels: ['θ', 'ω'],

    derivative(_t, y, out) {
      out[0] = y[1]!;
      out[1] = -k * Math.sin(y[0]!) - damping * y[1]!;
    },

    acceleration(_t, q, out) {
      out[0] = -k * Math.sin(q[0]!);
    },

    energy(y) {
      const kinetic = 0.5 * mass * length * length * y[1]! * y[1]!;
      const potential = mass * gravity * length * (1 - Math.cos(y[0]!));
      return kinetic + potential;
    },
  };
}

/**
 * Exact period via the complete elliptic integral of the first kind (AGM method).
 * Reduces to the familiar 2π√(L/g) as the amplitude goes to zero.
 */
export function pendulumPeriod(length: number, gravity: number, amplitude: number): number {
  const k = Math.sin(amplitude / 2);
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15; i++) {
    const nextA = 0.5 * (a + b);
    b = Math.sqrt(a * b);
    a = nextA;
  }
  const ellipticK = Math.PI / (2 * a);
  return 4 * Math.sqrt(length / gravity) * ellipticK;
}
